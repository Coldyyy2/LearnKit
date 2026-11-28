// @ts-check
/**
 * One-time provisioning: creates the sandbox environment and every agent in
 * src/agents.js, and records their IDs in data/agent-hub.lock.json. Later runs only
 * call the API for definitions that changed (an update makes a new agent version),
 * so it is safe to run on every start. Sessions then reuse the stored IDs.
 *
 *   npm run setup
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { SPECIALISTS, LEAD, buildAgentParams, buildEnvironmentParams } from "./agents.js";

/**
 * @typedef {{ id: string, version: number, hash: string }} AgentLock
 * @typedef {{ environment?: { id: string, hash: string }, agents: Record<string, AgentLock> }} Lock
 * @typedef {{ network: "limited" | "unrestricted", webHosts: string[] }} NetConfig
 */

/** @param {unknown} value */
export function hashOf(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

/** @param {string | null} lockPath @returns {Lock} */
export function readLock(lockPath) {
  if (!lockPath || !fs.existsSync(lockPath)) return { agents: {} };
  const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
  return { environment: lock.environment, agents: lock.agents ?? {} };
}

/** @param {string | null} lockPath @param {Lock} lock */
function writeLock(lockPath, lock) {
  if (!lockPath) return;
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + "\n");
}

/** @param {unknown} err */
const isNotFound = (err) => err instanceof Anthropic.NotFoundError;

/**
 * Create or update the environment and all agents so they match src/agents.js.
 * @param {Anthropic} client
 * @param {{ lockPath: string | null, net: NetConfig, log?: (msg: string) => void }} opts
 * @returns {Promise<Lock>}
 */
export async function syncAgents(client, { lockPath, net, log = console.log }) {
  const lock = readLock(lockPath);

  // 1. Environment
  const envParams = buildEnvironmentParams(net);
  const envHash = hashOf(envParams);
  if (!lock.environment) {
    const env = await client.beta.environments.create(envParams);
    lock.environment = { id: env.id, hash: envHash };
    log(`Created environment ${env.id} (${net.network} networking)`);
  } else if (lock.environment.hash !== envHash) {
    try {
      await client.beta.environments.update(lock.environment.id, envParams);
      log(`Updated environment ${lock.environment.id} (${net.network} networking)`);
    } catch (err) {
      if (!isNotFound(err)) throw err;
      const env = await client.beta.environments.create(envParams);
      log(`Environment ${lock.environment.id} is gone; created ${env.id}`);
      lock.environment = { id: env.id, hash: envHash };
    }
    lock.environment.hash = envHash;
  }
  writeLock(lockPath, lock);

  // 2. Specialists first: the Team Lead's roster needs their IDs and versions.
  for (const def of [...SPECIALISTS, LEAD]) {
    const roster = Object.fromEntries(
      SPECIALISTS.map((s) => [s.key, lock.agents[s.key]]).filter(([, v]) => v),
    );
    const params = buildAgentParams(def, { ...net, roster });
    const hash = hashOf(params);
    const current = lock.agents[def.key];
    if (current?.hash === hash) continue;

    let saved;
    try {
      saved = await saveAgent(client, current, params, log);
    } catch (err) {
      // Organizations without the newer multiagent type get the older `coordinator` roster.
      if (!params.multiagent || !needsCoordinatorForm(err)) throw err;
      log(`${def.name}: this organization doesn't have dynamic workflows yet, so it uses the older "coordinator" roster (delegation works; workflow runs are off).`);
      saved = await saveAgent(client, current, toCoordinatorForm(params), log);
    }
    lock.agents[def.key] = { id: saved.agent.id, version: saved.agent.version, hash };
    log(`${saved.created ? "Created" : "Updated"} ${def.name} (${saved.agent.id}, version ${saved.agent.version})`);
    writeLock(lockPath, lock); // persist after every step so a failure never orphans an agent
  }
  return lock;
}

/**
 * @param {Anthropic} client
 * @param {AgentLock | undefined} current
 * @param {import("@anthropic-ai/sdk/resources/beta/agents/agents").AgentCreateParams} params
 * @param {(msg: string) => void} log
 */
async function saveAgent(client, current, params, log) {
  if (current) {
    try {
      return { agent: await updateAgent(client, current, params, log), created: false };
    } catch (err) {
      if (!isNotFound(err)) throw err;
      log(`${params.name} agent ${current.id} is gone; creating it again`);
    }
  }
  return { agent: await client.beta.agents.create(params), created: true };
}

/** @param {unknown} err */
export function needsCoordinatorForm(err) {
  if (!(err instanceof Anthropic.BadRequestError)) return false;
  const body = /** @type {any} */ (err.error);
  const text = `${body?.error?.message ?? ""} ${err.message}`;
  return /multiagent/.test(text) && /must be \\?"coordinator|Extra inputs are not permitted/.test(text);
}

/** @param {import("@anthropic-ai/sdk/resources/beta/agents/agents").AgentCreateParams} params */
function toCoordinatorForm(params) {
  const m = /** @type {any} */ (params.multiagent);
  return { ...params, multiagent: { type: /** @type {const} */ ("coordinator"), agents: m.subagents.predefined_agents } };
}

/**
 * Update in place with optimistic concurrency. A 409 means the agent was changed
 * elsewhere (e.g. in the Console); src/agents.js is the source of truth, so re-read
 * the version and apply ours on top.
 * @param {Anthropic} client
 * @param {AgentLock} current
 * @param {import("@anthropic-ai/sdk/resources/beta/agents/agents").AgentCreateParams} params
 * @param {(msg: string) => void} log
 */
async function updateAgent(client, current, params, log) {
  try {
    return await client.beta.agents.update(current.id, { ...params, version: current.version });
  } catch (err) {
    if (!(err instanceof Anthropic.ConflictError)) throw err;
    const latest = await client.beta.agents.retrieve(current.id);
    log(`${params.name} was changed outside Agent Hub; replacing it with src/agents.js`);
    return client.beta.agents.update(current.id, { ...params, version: latest.version });
  }
}

// CLI: `npm run setup`
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { config } = await import("./config.js");
  const { createClient } = await import("./client.js");
  if (config.demo) {
    console.log("Demo mode (no Anthropic credentials found) - nothing to set up.");
    console.log("Add ANTHROPIC_API_KEY to agent-hub/.env, then run `npm run setup` again.");
    process.exit(0);
  }
  try {
    const lock = await syncAgents(createClient(), {
      lockPath: path.join(config.dataDir, "agent-hub.lock.json"),
      net: config,
    });
    console.log(`Ready: ${Object.keys(lock.agents).length} agents in environment ${lock.environment?.id}.`);
  } catch (err) {
    console.error(`Setup failed: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  }
}

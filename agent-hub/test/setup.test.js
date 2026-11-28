import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { syncAgents, readLock } from "../src/setup.js";
import { ALL_AGENTS, LEAD, SPECIALISTS } from "../src/agents.js";

/** Records every API call; agents get versions like the real API. */
function recordingClient() {
  const calls = [];
  const agents = new Map();
  let n = 0;
  const client = {
    calls,
    agents,
    failNextUpdateWith: null,
    beta: {
      environments: {
        create: async (p) => (calls.push(["env.create", p]), { id: `env_${++n}` }),
        update: async (id, p) => (calls.push(["env.update", id, p]), { id }),
      },
      agents: {
        create: async (p) => {
          calls.push(["agents.create", p.name]);
          const a = { id: `agent_${++n}`, version: 1, ...p };
          agents.set(a.id, a);
          return a;
        },
        update: async (id, p) => {
          calls.push(["agents.update", p.name, p.version]);
          if (client.failNextUpdateWith) {
            const err = client.failNextUpdateWith;
            client.failNextUpdateWith = null;
            throw err;
          }
          const prev = agents.get(id);
          if (p.version !== prev.version) throw new Anthropic.ConflictError(409, {}, "version mismatch", new Headers());
          const a = { ...prev, ...p, version: prev.version + 1 };
          agents.set(id, a);
          return a;
        },
        retrieve: async (id) => (calls.push(["agents.retrieve", id]), agents.get(id)),
      },
    },
  };
  return client;
}

const net = { network: "limited", webHosts: ["wikipedia.org"] };
const tmpLock = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), "agent-hub-")), "lock.json");
const quiet = () => {};

test("first run creates the environment and every agent, specialists before the Team Lead", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  const lock = await syncAgents(client, { lockPath, net, log: quiet });
  const creates = client.calls.filter((c) => c[0] === "agents.create").map((c) => c[1]);
  assert.deepEqual(creates, ALL_AGENTS.map((a) => a.name));
  assert.equal(creates.at(-1), LEAD.name);
  assert.equal(client.calls.filter((c) => c[0] === "env.create").length, 1);
  assert.deepEqual(readLock(lockPath), lock);
  assert.equal(Object.keys(lock.agents).length, ALL_AGENTS.length);
});

test("a second run with no changes makes no API calls", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  await syncAgents(client, { lockPath, net, log: quiet });
  client.calls.length = 0;
  await syncAgents(client, { lockPath, net, log: quiet });
  assert.deepEqual(client.calls, []);
});

test("changing a specialist updates it in place and re-sends the Team Lead's roster", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  await syncAgents(client, { lockPath, net, log: quiet });
  client.calls.length = 0;
  const writer = SPECIALISTS.find((s) => s.key === "writer");
  const original = writer.system;
  writer.system += "\nAlways sign off warmly.";
  try {
    const lock = await syncAgents(client, { lockPath, net, log: quiet });
    assert.deepEqual(client.calls.map((c) => c.slice(0, 2)), [["agents.update", "Writer"], ["agents.update", "Team Lead"]]);
    assert.equal(lock.agents.writer.version, 2);
    const leadAgent = client.agents.get(lock.agents.lead.id);
    const writerRef = leadAgent.multiagent.subagents.predefined_agents.find((r) => r.id === lock.agents.writer.id);
    assert.equal(writerRef.version, 2, "the Team Lead now points at the new Writer version");
  } finally {
    writer.system = original;
  }
});

test("networking changes update the environment, not recreate it", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  const first = await syncAgents(client, { lockPath, net, log: quiet });
  client.calls.length = 0;
  const lock = await syncAgents(client, { lockPath, net: { network: "unrestricted", webHosts: [] }, log: quiet });
  assert.equal(client.calls[0][0], "env.update");
  assert.equal(lock.environment.id, first.environment.id);
});

test("a 409 from an edit made elsewhere is resolved by re-reading the version", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  const lock = await syncAgents(client, { lockPath, net, log: quiet });
  const tutor = client.agents.get(lock.agents.tutor.id);
  tutor.version = 5; // someone edited it in the Console
  const def = SPECIALISTS.find((s) => s.key === "tutor");
  const original = def.effort;
  def.effort = "medium";
  try {
    const next = await syncAgents(client, { lockPath, net, log: quiet });
    assert.equal(next.agents.tutor.version, 6);
    assert.ok(client.calls.some((c) => c[0] === "agents.retrieve"));
  } finally {
    def.effort = original;
  }
});

test("an agent deleted on the server is recreated", async () => {
  const client = recordingClient();
  const lockPath = tmpLock();
  const lock = await syncAgents(client, { lockPath, net, log: quiet });
  const def = SPECIALISTS.find((s) => s.key === "planner");
  const original = def.effort;
  def.effort = "high";
  client.failNextUpdateWith = new Anthropic.NotFoundError(404, {}, "not found", new Headers());
  try {
    const next = await syncAgents(client, { lockPath, net, log: quiet });
    assert.notEqual(next.agents.planner.id, lock.agents.planner.id);
  } finally {
    def.effort = original;
  }
});

test("organizations without the newer multiagent type fall back to the coordinator roster", async () => {
  const client = recordingClient();
  const create = client.beta.agents.create;
  client.beta.agents.create = async (p) => {
    if (p.multiagent?.type === "multiagent_20261001") {
      const body = { type: "error", error: { type: "invalid_request_error", message: 'multiagent.type: must be "coordinator"' } };
      throw new Anthropic.BadRequestError(400, body, undefined, new Headers());
    }
    return create(p);
  };
  const lock = await syncAgents(client, { lockPath: tmpLock(), net, log: quiet });
  const lead = client.agents.get(lock.agents.lead.id);
  assert.equal(lead.multiagent.type, "coordinator");
  assert.equal(lead.multiagent.agents.length, SPECIALISTS.length + 1);
  assert.deepEqual(lead.multiagent.agents.at(-1), { type: "self" });
});

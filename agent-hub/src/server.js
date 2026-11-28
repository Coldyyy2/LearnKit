// @ts-check
/**
 * Agent Hub server: serves the web UI and a small JSON + Server-Sent-Events API on
 * top of Claude Managed Agents. Your API key stays here; the browser never sees it.
 *
 *   npm start   ->  http://localhost:8787
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";
import Anthropic, { toFile } from "@anthropic-ai/sdk";
import { ALL_AGENTS, getAgentDef, publicAgentInfo } from "./agents.js";
import { config, ROOT } from "./config.js";
import { createClient } from "./client.js";
import { syncAgents } from "./setup.js";
import { SessionIndex } from "./session-index.js";

const PUBLIC_DIR = path.join(ROOT, "public");
const VENDOR = {
  "/vendor/marked.js": path.join(ROOT, "node_modules/marked/lib/marked.esm.js"),
  "/vendor/purify.js": path.join(ROOT, "node_modules/dompurify/dist/purify.es.mjs"),
};
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
};
const PAGE_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self'; " +
  "frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

/** Thrown by route handlers to send a specific status. */
class HttpError extends Error {
  /** @param {number} status @param {string} message */
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * @typedef {import("./setup.js").Lock} Lock
 * @typedef {{ client: Anthropic, lock: Lock | null, setupError: string | null, index: SessionIndex }} State
 */

/** @param {State} state */
export function createAppServer(state) {
  const { client, index } = state;

  /** @param {string} id */
  const consoleUrl = (id) => (config.demo ? null : `https://platform.claude.com/workspaces/${config.workspace}/sessions/${id}`);

  /** @param {string} agentKey */
  function agentRef(agentKey) {
    const ref = state.lock?.agents[agentKey];
    if (!ref || !state.lock?.environment) {
      throw new HttpError(503, state.setupError ?? "Agents are not set up yet. Run `npm run setup`.");
    }
    return { agent: { type: /** @type {const} */ ("agent"), id: ref.id, version: ref.version }, environment_id: state.lock.environment.id };
  }

  /** @param {string} sessionId */
  function known(sessionId) {
    const entry = index.get(sessionId);
    if (!entry) throw new HttpError(404, "Unknown session");
    return entry;
  }

  /** @param {Array<{ id: string, filename: string }>} files */
  function mounts(files) {
    const used = new Set();
    return files.map((f) => {
      let name = String(f.filename || "file").replace(/[^\w.\-]+/g, "_").replace(/^\.+/, "") || "file";
      while (used.has(name)) name = `1_${name}`;
      used.add(name);
      // A file's mount_path is rooted under /mnt/session/uploads/.
      return { file_id: String(f.id), mount_path: `/${name}`, fullPath: `/mnt/session/uploads/${name}` };
    });
  }

  /** @param {string} text @param {Array<{ fullPath: string }>} attached */
  function messageText(text, attached) {
    if (!attached.length) return text;
    return `${text}\n\n[Attached files: ${attached.map((a) => a.fullPath).join(", ")}]`;
  }

  /** @type {Array<[string, RegExp, (ctx: { req: http.IncomingMessage, res: http.ServerResponse, params: string[], url: URL }) => Promise<unknown>]>} */
  const routes = [
    ["GET", /^\/api\/config$/, async () => ({
      demo: config.demo,
      network: config.network,
      webHosts: config.network === "limited" ? config.webHosts : [],
      ready: Boolean(state.lock?.environment && ALL_AGENTS.every((a) => state.lock?.agents[a.key])),
      setupError: state.setupError,
      budgets: { specialist: config.specialistBudgetUsd, team: config.teamBudgetUsd },
    })],

    ["GET", /^\/api\/agents$/, async () => ALL_AGENTS.map(publicAgentInfo)],

    ["GET", /^\/api\/sessions$/, async () => index.list()],

    ["POST", /^\/api\/sessions$/, async ({ req }) => {
      const body = await readJson(req);
      const def = getAgentDef(String(body.agentKey));
      if (!def) throw new HttpError(400, "Unknown agent");
      const files = mounts(Array.isArray(body.files) ? body.files : []);
      const budgetUsd = def.role === "lead" ? config.teamBudgetUsd : config.specialistBudgetUsd;
      const title = String(body.title || def.name).slice(0, 80);
      const session = await client.beta.sessions.create({
        ...agentRef(def.key),
        title,
        // Hard spend cap for the whole session (all threads), in cents.
        budget: { type: "limit", max_list_cost: { amount: String(Math.round(budgetUsd * 100)), currency: "USD" } },
        metadata: { app: "agent-hub", agent: def.key },
        resources: files.map((f) => ({ type: /** @type {const} */ ("file"), file_id: f.file_id, mount_path: f.mount_path })),
      });
      const entry = index.add({ id: session.id, agentKey: def.key, title });
      const trace = consoleUrl(session.id);
      if (trace) console.log(`New ${def.name} session ${session.id} - trace: ${trace}`);
      return { ...entry, consoleUrl: trace, attached: files.map((f) => f.fullPath) };
    }],

    ["GET", /^\/api\/sessions\/([\w-]+)$/, async ({ params: [id] }) => {
      const entry = known(id);
      const s = await client.beta.sessions.retrieve(id);
      return {
        ...entry,
        status: s.status,
        usage: s.usage ?? null,
        budget: s.budget ?? null,
        consoleUrl: consoleUrl(id),
      };
    }],

    ["DELETE", /^\/api\/sessions\/([\w-]+)$/, async ({ params: [id] }) => {
      // Only hides it here. The session itself stays in your Anthropic account (Console).
      index.remove(id);
      return { ok: true };
    }],

    ["POST", /^\/api\/sessions\/([\w-]+)\/messages$/, async ({ req, params: [id] }) => {
      const entry = known(id);
      const body = await readJson(req);
      const text = String(body.text ?? "").trim();
      if (!text) throw new HttpError(400, "Message is empty");
      const files = mounts(Array.isArray(body.files) ? body.files : []);
      for (const f of files) {
        await client.beta.sessions.resources.add(id, { type: "file", file_id: f.file_id, mount_path: f.mount_path });
      }
      // Files mounted when the session was created are only announced with the first message.
      const earlier = (Array.isArray(body.attachedPaths) ? body.attachedPaths : [])
        .map(String)
        .filter((p) => p.startsWith("/mnt/session/uploads/"))
        .map((fullPath) => ({ fullPath }));
      const attached = [...earlier, ...files];
      await client.beta.sessions.events.send(id, {
        events: [{ type: "user.message", content: [{ type: "text", text: messageText(text, attached) }] }],
      });
      if (entry.title === getAgentDef(entry.agentKey)?.name) index.update(id, { title: text.slice(0, 80) });
      index.touch(id);
      return { ok: true };
    }],

    ["POST", /^\/api\/sessions\/([\w-]+)\/interrupt$/, async ({ params: [id] }) => {
      known(id);
      await client.beta.sessions.events.send(id, { events: [{ type: "user.interrupt" }] });
      return { ok: true };
    }],

    ["POST", /^\/api\/sessions\/([\w-]+)\/confirm$/, async ({ req, params: [id] }) => {
      known(id);
      const body = await readJson(req);
      const result = body.result === "allow" ? "allow" : "deny";
      await client.beta.sessions.events.send(id, {
        events: [{
          type: "user.tool_confirmation",
          tool_use_id: String(body.toolUseId), // the sevt_ id of the agent.tool_use event
          result,
          ...(result === "deny" && body.denyMessage ? { deny_message: String(body.denyMessage).slice(0, 2000) } : {}),
        }],
      });
      return { ok: true };
    }],

    ["POST", /^\/api\/sessions\/([\w-]+)\/budget$/, async ({ req, params: [id] }) => {
      known(id);
      const body = await readJson(req);
      const addCents = Math.round(Math.min(Math.max(Number(body.addUsd) || 0, 0.5), 100) * 100);
      const s = await client.beta.sessions.retrieve(id);
      // The new cap must exceed what the session has already spent.
      const spent = Number(s.usage?.list_cost?.amount ?? 0);
      const amount = String(Math.max(spent, Number(s.budget?.max_list_cost?.amount ?? 0)) + addCents);
      await client.beta.sessions.update(id, { budget: { type: "limit", max_list_cost: { amount, currency: "USD" } } });
      return { ok: true, budgetCents: Number(amount) };
    }],

    ["GET", /^\/api\/sessions\/([\w-]+)\/files$/, async ({ params: [id] }) => {
      known(id);
      const out = [];
      // Files the agents saved under /mnt/session/outputs/.
      for await (const f of client.beta.files.list({ scope_id: id, betas: ["managed-agents-2026-04-01"] })) {
        out.push({ id: f.id, filename: f.filename, size: f.size_bytes, mime: f.mime_type, createdAt: f.created_at, downloadable: f.downloadable !== false });
      }
      return out;
    }],

    ["GET", /^\/api\/sessions\/([\w-]+)\/threads$/, async ({ params: [id] }) => {
      known(id);
      const out = [];
      for await (const t of client.beta.sessions.threads.list(id)) {
        out.push({ id: t.id, agentName: t.agent && "name" in t.agent ? t.agent.name : null, status: t.status, parentThreadId: t.parent_thread_id ?? null });
      }
      return out;
    }],

    ["GET", /^\/api\/sessions\/([\w-]+)\/threads\/([\w-]+)\/events$/, async ({ params: [id, threadId] }) => {
      known(id);
      const out = [];
      for await (const ev of client.beta.sessions.threads.events.list(threadId, { session_id: id })) out.push(ev);
      return out;
    }],

    ["POST", /^\/api\/uploads$/, async ({ req }) => {
      const filename = decodeURIComponent(String(req.headers["x-filename"] ?? "")).slice(0, 200);
      if (!filename) throw new HttpError(400, "Missing x-filename header");
      const data = await readBody(req, config.maxUploadBytes);
      const type = String(req.headers["content-type"] || "application/octet-stream");
      const file = await client.beta.files.upload({ file: await toFile(data, filename, { type }) });
      return { id: file.id, filename: file.filename, size: file.size_bytes };
    }],
  ];

  /** @param {http.IncomingMessage} req @param {http.ServerResponse} res */
  async function handle(req, res) {
    const url = new URL(req.url ?? "/", "http://local");
    try {
      guard(req);
      const sse = url.pathname.match(/^\/api\/sessions\/([\w-]+)\/stream$/);
      if (req.method === "GET" && sse) {
        known(sse[1]);
        return await streamSession(req, res, sse[1]);
      }
      const download = url.pathname.match(/^\/api\/files\/([\w-]+)\/content$/);
      if (req.method === "GET" && download) return await sendFile(res, download[1], url);

      for (const [method, pattern, fn] of routes) {
        const m = url.pathname.match(pattern);
        if (m && req.method === method) {
          const result = await fn({ req, res, params: m.slice(1), url });
          return sendJson(res, 200, result);
        }
      }
      if (req.method === "GET" && !url.pathname.startsWith("/api/")) return serveStatic(res, url.pathname);
      throw new HttpError(404, "Not found");
    } catch (err) {
      const { status, message } = describeError(err);
      if (status >= 500) console.error(err);
      if (!res.headersSent) sendJson(res, status, { error: message });
      else res.end();
    }
  }

  /**
   * Relay one session's events to the browser. Opens the upstream stream first,
   * then replays history (deduped), so nothing emitted in between is lost.
   * @param {http.IncomingMessage} req @param {http.ServerResponse} res @param {string} id
   */
  async function streamSession(req, res, id) {
    const abort = new AbortController();
    req.on("close", () => abort.abort());
    res.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    });
    res.write("retry: 3000\n\n");
    const send = (/** @type {unknown} */ ev) => res.write(`data: ${JSON.stringify(ev)}\n\n`);
    const ping = setInterval(() => res.write(": ping\n\n"), 15000);
    try {
      const stream = await client.beta.sessions.events.stream(id, { event_deltas: ["agent.message"] }, { signal: abort.signal });
      const seen = new Set();
      const key = (/** @type {any} */ ev) => (ev.id ? `${ev.id}|${ev.processed_at ?? ""}` : null);
      for await (const ev of client.beta.sessions.events.list(id)) {
        const k = key(ev);
        if (k) seen.add(k);
        send(ev);
      }
      send({ type: "hub.ready" });
      for await (const ev of stream) {
        const k = key(ev);
        if (k && seen.has(k)) continue;
        if (k) seen.add(k);
        send(ev);
      }
      if (!abort.signal.aborted) send({ type: "hub.stream_end" });
    } catch (err) {
      if (!abort.signal.aborted) send({ type: "hub.error", message: describeError(err).message });
    } finally {
      clearInterval(ping);
      res.end();
    }
  }

  /** @param {http.ServerResponse} res @param {string} fileId @param {URL} url */
  async function sendFile(res, fileId, url) {
    const upstream = await client.beta.files.download(fileId);
    const name = (url.searchParams.get("name") || fileId).replace(/["\r\n]/g, "");
    const type = upstream.headers.get("content-type") || "application/octet-stream";
    const inline = url.searchParams.get("inline") === "1" && /^image\/(png|jpeg|gif|webp|svg\+xml)/.test(type);
    res.writeHead(200, {
      "content-type": type,
      "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}`,
      // Agent-written files are untrusted: never let them run script on this origin.
      "content-security-policy": "sandbox",
      "x-content-type-options": "nosniff",
    });
    if (!upstream.body) return res.end();
    Readable.fromWeb(/** @type {any} */ (upstream.body)).pipe(res);
  }

  return http.createServer((req, res) => void handle(req, res));
}

/* --------------------------------- helpers ---------------------------------- */

/**
 * The server holds your API key, so only same-origin requests from this machine
 * may drive it (blocks DNS rebinding and cross-site POSTs).
 * @param {http.IncomingMessage} req
 */
function guard(req) {
  const host = String(req.headers.host ?? "").replace(/:\d+$/, "").toLowerCase();
  if (LOOPBACK.has(config.host) && !LOOPBACK.has(host)) throw new HttpError(403, "Forbidden host");
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) throw new HttpError(403, "Cross-origin request blocked");
    const type = String(req.headers["content-type"] ?? "");
    const isUpload = req.url?.startsWith("/api/uploads");
    if (!isUpload && req.method === "POST" && !type.startsWith("application/json")) throw new HttpError(415, "Expected JSON");
    if (isUpload && !req.headers["x-filename"]) throw new HttpError(400, "Missing x-filename header");
  }
}

/** @param {unknown} err */
function describeError(err) {
  if (err instanceof HttpError) return { status: err.status, message: err.message };
  if (err instanceof Anthropic.APIError) {
    const status = typeof err.status === "number" ? err.status : 502;
    return { status: status >= 400 && status < 600 ? status : 502, message: err.message };
  }
  const e = /** @type {any} */ (err);
  if (e && typeof e.status === "number") return { status: e.status, message: String(e.message) };
  return { status: 500, message: e instanceof Error ? e.message : "Unexpected error" };
}

/** @param {http.ServerResponse} res @param {number} status @param {unknown} body */
function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

/** @param {http.IncomingMessage} req @param {number} limit @returns {Promise<Buffer>} */
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    /** @type {Buffer[]} */ const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new HttpError(413, `Too large (max ${Math.round(limit / 1024 / 1024)} MB)`));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

/** @param {http.IncomingMessage} req @returns {Promise<Record<string, any>>} */
async function readJson(req) {
  const raw = (await readBody(req, 1024 * 1024)).toString("utf8");
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? value : {};
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}

/** @param {http.ServerResponse} res @param {string} pathname */
function serveStatic(res, pathname) {
  const vendor = VENDOR[/** @type {keyof typeof VENDOR} */ (pathname)];
  const file = vendor ?? path.join(PUBLIC_DIR, path.normalize(decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
  if (!vendor && !file.startsWith(PUBLIC_DIR + path.sep)) throw new HttpError(404, "Not found");
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new HttpError(404, "Not found");
  const ext = /** @type {keyof typeof MIME} */ (path.extname(file));
  res.writeHead(200, {
    "content-type": MIME[ext] ?? "application/octet-stream",
    "cache-control": "no-cache",
    "x-content-type-options": "nosniff",
    ...(ext === ".html" ? { "content-security-policy": PAGE_CSP } : {}),
  });
  fs.createReadStream(file).pipe(res);
}

/* ---------------------------------- main ------------------------------------ */

export async function main() {
  const client = createClient();
  const index = new SessionIndex(config.demo ? null : path.join(config.dataDir, "sessions.json"));
  /** @type {State} */
  const state = { client, lock: null, setupError: null, index };

  try {
    state.lock = await syncAgents(client, {
      lockPath: config.demo ? null : path.join(config.dataDir, "agent-hub.lock.json"),
      net: config,
      log: config.demo ? () => {} : (msg) => console.log(`  ${msg}`),
    });
  } catch (err) {
    state.setupError = `Could not set up the agents: ${describeError(err).message}`;
    console.error(state.setupError);
  }

  const server = createAppServer(state);
  server.listen(config.port, config.host, () => {
    const where = `http://${config.host === "127.0.0.1" ? "localhost" : config.host}:${config.port}`;
    console.log(`\nAgent Hub is running at ${where}`);
    if (config.demo) console.log("Demo mode: no Anthropic credentials found, so replies are samples. See README to connect a key.");
    else console.log(`Live mode: ${ALL_AGENTS.length} agents on Claude Managed Agents (${config.network} networking).`);
    if (!LOOPBACK.has(config.host)) console.warn("Warning: listening beyond this machine. Anyone who can reach it can use your API key.");
  });
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();

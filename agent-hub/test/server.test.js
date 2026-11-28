import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { DemoClient } from "../src/demo-client.js";
import { createAppServer } from "../src/server.js";
import { syncAgents } from "../src/setup.js";
import { SessionIndex } from "../src/session-index.js";

let server;
let base;

before(async () => {
  const client = new DemoClient();
  const lock = await syncAgents(client, { lockPath: null, net: { network: "limited", webHosts: ["wikipedia.org"] }, log: () => {} });
  server = createAppServer({ client, lock, setupError: null, index: new SessionIndex(null) });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

async function call(path, body, method = body ? "POST" : "GET") {
  const res = await fetch(base + path, {
    method,
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

/** Read SSE events until `until(ev)` is true. */
async function readStream(sessionId, until, onEvent = () => {}) {
  const controller = new AbortController();
  const res = await fetch(`${base}/api/sessions/${sessionId}/stream`, { signal: controller.signal });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const events = [];
  let buf = "";
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        const line = chunk.split("\n").find((l) => l.startsWith("data: "));
        if (!line) continue;
        const ev = JSON.parse(line.slice(6));
        events.push(ev);
        await onEvent(ev);
        if (until(ev)) return events;
      }
    }
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
  return events;
}

test("config and agents", async () => {
  const cfg = await call("/api/config");
  assert.equal(cfg.body.ready, true);
  const agents = await call("/api/agents");
  assert.equal(agents.body.length, 8);
  assert.equal(agents.body.find((a) => a.key === "lead").role, "lead");
});

test("a full chat: stream, approval, reply, files", async () => {
  const { body: session } = await call("/api/sessions", { agentKey: "coder", title: "Build a CLI" });
  assert.match(session.id, /^sesn_/);

  let sent = false;
  const events = await readStream(
    session.id,
    (ev) => ev.type === "session.status_idle" && ev.stop_reason?.type === "end_turn",
    async (ev) => {
      if (ev.type === "hub.ready" && !sent) {
        sent = true;
        const r = await call(`/api/sessions/${session.id}/messages`, { text: "Build a CLI" });
        assert.equal(r.status, 200);
      }
      if (ev.type === "agent.tool_use" && ev.evaluated_permission === "ask") {
        const r = await call(`/api/sessions/${session.id}/confirm`, { toolUseId: ev.id, result: "allow" });
        assert.equal(r.status, 200);
      }
    },
  );
  const types = events.map((e) => e.type);
  assert.ok(types.includes("event_delta"), "live previews are relayed");
  assert.ok(types.includes("agent.message"));
  assert.ok(types.includes("user.tool_confirmation"));
  const result = events.find((e) => e.type === "agent.tool_result" && e.content?.[0]?.text.includes("pass 3"));
  assert.ok(result, "the approved command ran");

  const files = await call(`/api/sessions/${session.id}/files`);
  assert.equal(files.body.length, 1);
  const download = await fetch(`${base}/api/files/${files.body[0].id}/content?name=README.md`);
  assert.equal(download.status, 200);
  assert.equal(download.headers.get("content-security-policy"), "sandbox");
  assert.match(await download.text(), /To-do CLI/);

  const listed = await call("/api/sessions");
  assert.equal(listed.body[0].title, "Build a CLI");
  const info = await call(`/api/sessions/${session.id}`);
  assert.equal(info.body.status, "idle");
  assert.equal(info.body.budget.max_list_cost.amount, "300");
});

test("reconnecting replays history without duplicates", async () => {
  const { body: session } = await call("/api/sessions", { agentKey: "writer" });
  let sent = false;
  await readStream(session.id, (ev) => ev.type === "session.status_idle" && ev.stop_reason?.type === "end_turn", async (ev) => {
    if (ev.type === "hub.ready" && !sent) {
      sent = true;
      await call(`/api/sessions/${session.id}/messages`, { text: "Write an email" });
    }
  });
  const replay = await readStream(session.id, (ev) => ev.type === "hub.ready");
  const keys = replay.filter((e) => e.id).map((e) => `${e.id}|${e.processed_at}`);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(replay.some((e) => e.type === "agent.message"));
});

test("the Team Lead delegates and exposes its teammates' threads", async () => {
  const { body: session } = await call("/api/sessions", { agentKey: "lead", title: "Memo" });
  let sent = false;
  const events = await readStream(session.id, (ev) => ev.type === "session.status_idle" && ev.stop_reason?.type === "end_turn", async (ev) => {
    if (ev.type === "hub.ready" && !sent) {
      sent = true;
      await call(`/api/sessions/${session.id}/messages`, { text: "Write a memo" });
    }
  });
  assert.equal(events.filter((e) => e.type === "agent.thread_message_sent").length, 2);
  const threads = await call(`/api/sessions/${session.id}/threads`);
  const child = threads.body.find((t) => t.agentName === "Researcher");
  assert.ok(child);
  const threadEvents = await call(`/api/sessions/${session.id}/threads/${child.id}/events`);
  assert.ok(threadEvents.body.some((e) => e.type === "agent.tool_use"));
  const info = await call(`/api/sessions/${session.id}`);
  assert.equal(info.body.budget.max_list_cost.amount, "1000", "team sessions get the team budget");
});

test("uploads are mounted and announced to the agent", async () => {
  const up = await fetch(`${base}/api/uploads`, { method: "POST", headers: { "x-filename": encodeURIComponent("sales data.csv"), "content-type": "text/csv" }, body: "a,b\n1,2\n" });
  const file = await up.json();
  assert.equal(up.status, 200);
  const { body: session } = await call("/api/sessions", { agentKey: "analyst", files: [{ id: file.id, filename: file.filename }] });
  assert.deepEqual(session.attached, ["/mnt/session/uploads/sales_data.csv"]);
  let echoed;
  await readStream(session.id, (ev) => ev.type === "user.message", async (ev) => {
    if (ev.type === "hub.ready") await call(`/api/sessions/${session.id}/messages`, { text: "Summarize", attachedPaths: session.attached });
    if (ev.type === "user.message") echoed = ev.content[0].text;
  });
  assert.match(echoed, /\[Attached files: \/mnt\/session\/uploads\/sales_data\.csv\]/);
});

test("requests from other sites or hosts are refused", async () => {
  const cross = await fetch(`${base}/api/sessions`, { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" });
  assert.equal(cross.status, 403);
  const form = await fetch(`${base}/api/sessions`, { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
  assert.equal(form.status, 415);
  const unknown = await call("/api/sessions/sesn_nope/messages", { text: "hi" });
  assert.equal(unknown.status, 404);
  const badAgent = await call("/api/sessions", { agentKey: "nope" });
  assert.equal(badAgent.status, 400);
  const traversal = await fetch(`${base}/..%2Fsrc%2Fconfig.js`);
  assert.equal(traversal.status, 404);
});

test("raising the budget sets a cap above what was spent", async () => {
  const { body: session } = await call("/api/sessions", { agentKey: "tutor" });
  const r = await call(`/api/sessions/${session.id}/budget`, { addUsd: 5 });
  assert.equal(r.body.budgetCents, 800);
});

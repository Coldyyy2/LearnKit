import { test } from "node:test";
import assert from "node:assert/strict";
import { createTimeline, applyEvent, addLocalMessage, isBusy, describeTool } from "../public/js/timeline.js";

const text = (t) => [{ type: "text", text: t }];

test("user messages: optimistic bubble, queued, then processed", () => {
  const t = createTimeline();
  const local = addLocalMessage(t, "Hello there");
  applyEvent(t, { id: "e1", type: "user.message", processed_at: null, content: text("Hello there\n\n[Attached files: /mnt/session/uploads/a.csv]") });
  assert.equal(t.byId.has(local), false, "optimistic bubble replaced");
  const item = t.byId.get("e1");
  assert.equal(item.text, "Hello there");
  assert.deepEqual(item.attachments, ["/mnt/session/uploads/a.csv"]);
  assert.equal(item.queued, true);
  applyEvent(t, { id: "e1", type: "user.message", processed_at: "2026-01-01T00:00:00Z", content: text("Hello there") });
  assert.equal(item.queued, false);
  assert.equal(t.items.length, 1);
});

test("duplicate events (history + live overlap) are ignored", () => {
  const t = createTimeline();
  const ev = { id: "m1", type: "agent.message", processed_at: "x", content: text("Hi") };
  assert.deepEqual(applyEvent(t, ev), ["m1"]);
  assert.deepEqual(applyEvent(t, ev), []);
  assert.equal(t.items.length, 1);
});

test("live preview deltas are replaced by the final message", () => {
  const t = createTimeline();
  applyEvent(t, { type: "event_start", event: { type: "agent.message", id: "m1" } });
  applyEvent(t, { type: "event_delta", event_id: "m1", delta: { type: "content_delta", index: 0, content: { type: "text", text: "Hel" } } });
  applyEvent(t, { type: "event_delta", event_id: "m1", delta: { type: "content_delta", index: 0, content: { type: "text", text: "lo" } } });
  assert.equal(t.byId.get("m1").text, "Hello");
  assert.equal(t.byId.get("m1").streaming, true);
  applyEvent(t, { id: "m1", type: "agent.message", processed_at: "x", content: text("Hello, world") });
  assert.equal(t.byId.get("m1").text, "Hello, world");
  assert.equal(t.byId.get("m1").streaming, false);
  assert.equal(t.items.length, 1);
});

test("an unfinished preview is closed (or dropped if empty) at model_request_end", () => {
  const t = createTimeline();
  applyEvent(t, { type: "event_start", event: { type: "agent.message", id: "a" } });
  applyEvent(t, { type: "event_delta", event_id: "a", delta: { index: 0, content: { type: "text", text: "partial" } } });
  applyEvent(t, { type: "event_start", event: { type: "agent.message", id: "b" } });
  applyEvent(t, { id: "s", type: "span.model_request_end", processed_at: "x", model_usage: { input_tokens: 10, output_tokens: 5 } });
  assert.equal(t.byId.get("a").interrupted, true);
  assert.equal(t.byId.has("b"), false);
  assert.equal(t.usage.outputTokens, 5);
});

test("tool calls pair with results, and approvals are tracked", () => {
  const t = createTimeline();
  applyEvent(t, { id: "u1", type: "agent.tool_use", processed_at: "x", name: "bash", input: { command: "ls" }, evaluated_permission: "ask" });
  applyEvent(t, { id: "i1", type: "session.status_idle", processed_at: "x", stop_reason: { type: "requires_action", event_ids: ["u1"] } });
  assert.ok(t.pending.has("u1"));
  applyEvent(t, { id: "c1", type: "user.tool_confirmation", processed_at: "x", tool_use_id: "u1", result: "allow" });
  assert.equal(t.pending.size, 0);
  assert.equal(t.byId.get("u1").decision, "allow");
  applyEvent(t, { id: "r1", type: "agent.tool_result", processed_at: "x", tool_use_id: "u1", content: text("file.txt"), is_error: false });
  assert.deepEqual(t.byId.get("u1").result, { text: "file.txt", isError: false });
});

test("calls the server denies under auto show as blocked", () => {
  const t = createTimeline();
  applyEvent(t, { id: "u1", type: "agent.tool_use", processed_at: "x", name: "bash", input: { command: "rm -rf /" }, evaluated_permission: "deny" });
  assert.equal(t.pending.size, 0);
  assert.equal(t.byId.get("u1").result.isError, true);
});

test("multiagent: delegations, threads and workflow runs", () => {
  const t = createTimeline();
  applyEvent(t, { id: "t1", type: "session.thread_created", processed_at: "x", session_thread_id: "th1", agent_name: "Researcher", workflow_run_id: null });
  applyEvent(t, { id: "d1", type: "agent.thread_message_sent", processed_at: "x", to_session_thread_id: "th1", to_agent_name: "Researcher", content: text("Find X") });
  applyEvent(t, { id: "d2", type: "agent.thread_message_received", processed_at: "x", from_session_thread_id: "th1", from_agent_name: "Researcher", content: text("Found X") });
  applyEvent(t, { id: "t2", type: "session.thread_status_idle", processed_at: "x", session_thread_id: "th1", agent_name: "Researcher", stop_reason: { type: "end_turn" } });
  assert.equal(t.threads.get("th1").status, "idle");
  assert.equal(t.byId.get("d1").direction, "to");
  assert.equal(t.byId.get("d2").text, "Found X");

  applyEvent(t, { id: "w0", type: "workflow_run.created", processed_at: "x", workflow_run_id: "wrun_1", name: "Review", description: null, phases: [{ id: "p1", name: "Read" }, { id: "p2", name: "Combine" }] });
  applyEvent(t, { id: "w1", type: "workflow_run.phase_started", processed_at: "x", workflow_run_id: "wrun_1", workflow_run_phase_id: "p1" });
  assert.equal(t.byId.get("wrun_1").phases[0].state, "running");
  applyEvent(t, { id: "w2", type: "workflow_run.status_ended", processed_at: "x", workflow_run_id: "wrun_1", result: { type: "completed" } });
  const run = t.byId.get("wrun_1");
  assert.equal(run.status, "ended");
  assert.equal(run.result, "completed");
  assert.equal(run.phases[0].state, "done");
});

test("status, budget pause, refusal and usage", () => {
  const t = createTimeline();
  applyEvent(t, { id: "s1", type: "session.status_running", processed_at: "x" });
  assert.ok(isBusy(t));
  applyEvent(t, { id: "u", type: "session.usage", processed_at: "x", usage: { list_cost: { amount: "312", currency: "USD" } } });
  assert.equal(t.usage.costCents, 312);
  applyEvent(t, { id: "s2", type: "session.status_idle", processed_at: "x", stop_reason: { type: "budget_reached" } });
  assert.equal(isBusy(t), false);
  assert.equal(t.byId.get("s2").action, "budget");
  applyEvent(t, { id: "s3", type: "session.status_idle", processed_at: "y", stop_reason: { type: "refusal" } });
  assert.equal(t.byId.get("s3").level, "warn");
});

test("tool labels", () => {
  assert.equal(describeTool("web_search", { query: "bees" }).summary, "bees");
  assert.equal(describeTool("bash", { command: "ls" }).ask, "run a command");
  assert.equal(describeTool("mystery").label, "Used mystery");
});

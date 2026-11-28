// @ts-check
/**
 * Turns the raw Managed Agents event stream into a list of chat items.
 * Pure logic (no DOM), shared by the browser and the Node tests.
 *
 * @typedef {Record<string, any>} Ev
 * @typedef {{ kind: "user", id: string, text: string, attachments: string[], queued: boolean, local?: boolean }} UserItem
 * @typedef {{ kind: "agent", id: string, parts: string[], text: string, streaming: boolean, interrupted?: boolean }} AgentItem
 * @typedef {{ kind: "tool", id: string, name: string, input: Record<string, any>, permission: string, evaluation: any,
 *             decision: "allow" | "deny" | null, result: { text: string, isError: boolean } | null, threadId: string | null }} ToolItem
 * @typedef {{ kind: "delegation", id: string, direction: "to" | "from", agentName: string, threadId: string, text: string }} DelegationItem
 * @typedef {{ id: string, name: string, description: string, state: "pending" | "running" | "done" }} Phase
 * @typedef {{ kind: "workflow", id: string, name: string, description: string, phases: Phase[], status: string, result: string | null, error: string | null }} WorkflowItem
 * @typedef {{ kind: "notice", id: string, level: "info" | "warn" | "error", text: string, action?: "budget" }} NoticeItem
 * @typedef {UserItem | AgentItem | ToolItem | DelegationItem | WorkflowItem | NoticeItem} Item
 *
 * @typedef {object} Timeline
 * @property {Item[]} items
 * @property {Map<string, Item>} byId
 * @property {Set<string>} seen
 * @property {string} status          idle | running | rescheduling | terminated
 * @property {any} stopReason
 * @property {Set<string>} pending    tool events waiting for your approval
 * @property {Map<string, { id: string, agentName: string, status: string, workflowRunId: string | null }>} threads
 * @property {{ costCents: number | null, inputTokens: number, outputTokens: number }} usage
 * @property {string | null} activity
 */

const ATTACH_RE = /\n*\[Attached files: ([^\]]+)\]\s*$/;

/** @returns {Timeline} */
export function createTimeline() {
  return {
    items: [],
    byId: new Map(),
    seen: new Set(),
    status: "idle",
    stopReason: null,
    pending: new Set(),
    threads: new Map(),
    usage: { costCents: null, inputTokens: 0, outputTokens: 0 },
    activity: null,
  };
}

/** @param {any[] | undefined} blocks */
export function textOf(blocks) {
  return (blocks ?? [])
    .map((b) => (b?.type === "text" ? b.text : b?.type === "redacted" ? "" : ""))
    .join("");
}

/** Human label + one-line summary for a tool call. @param {string} name @param {Record<string, any>} input */
export function describeTool(name, input = {}) {
  const pick = (/** @type {string[]} */ ...keys) => {
    for (const k of keys) if (typeof input[k] === "string" && input[k]) return input[k];
    return "";
  };
  switch (name) {
    case "bash": return { icon: "terminal", label: "Ran a command", ask: "run a command", summary: pick("command") };
    case "read": return { icon: "file", label: "Read a file", ask: "read a file", summary: pick("file_path", "path") };
    case "write": return { icon: "pencil", label: "Wrote a file", ask: "write a file", summary: pick("file_path", "path") };
    case "edit": return { icon: "pencil", label: "Edited a file", ask: "edit a file", summary: pick("file_path", "path") };
    case "glob": return { icon: "folder", label: "Looked for files", ask: "look for files", summary: pick("pattern") };
    case "grep": return { icon: "search", label: "Searched in files", ask: "search in files", summary: pick("pattern") };
    case "web_search": return { icon: "globe", label: "Searched the web", ask: "search the web", summary: pick("query") };
    case "web_fetch": return { icon: "globe", label: "Read a web page", ask: "open a web page", summary: pick("url") };
    default: return { icon: "tool", label: `Used ${name}`, ask: `use ${name}`, summary: "" };
  }
}

/** @param {Timeline} t @param {Item} item */
function add(t, item) {
  t.items.push(item);
  t.byId.set(item.id, item);
  return item.id;
}

/** @param {Timeline} t @param {string} id */
function remove(t, id) {
  const item = t.byId.get(id);
  if (!item) return;
  t.byId.delete(id);
  t.items.splice(t.items.indexOf(item), 1);
}

/** Close previews whose final message never came (error or interrupt). @param {Timeline} t */
function closePreviews(t) {
  const changed = [];
  for (const item of t.items) {
    if (item.kind === "agent" && item.streaming) {
      item.streaming = false;
      item.interrupted = true;
      changed.push(item.id);
    }
  }
  return changed;
}

/**
 * Add an optimistic bubble for a message that is still being sent.
 * @param {Timeline} t @param {string} text @param {string[]} attachments
 */
export function addLocalMessage(t, text, attachments = []) {
  const id = `local_${Math.random().toString(36).slice(2)}`;
  add(t, { kind: "user", id, text, attachments, queued: true, local: true });
  return id;
}

/** @param {Timeline} t @param {string} id */
export function dropLocalMessage(t, id) {
  remove(t, id);
}

/**
 * Apply one event. Returns the ids of items that were added or changed, plus
 * "meta" when status, usage, threads or approvals changed.
 * @param {Timeline} t @param {Ev} ev
 * @returns {string[]}
 */
export function applyEvent(t, ev) {
  if (!ev || typeof ev.type !== "string") return [];
  if (ev.id) {
    const key = `${ev.id}|${ev.processed_at ?? ""}`;
    if (t.seen.has(key)) return [];
    t.seen.add(key);
  }

  switch (ev.type) {
    case "user.message": {
      const raw = textOf(ev.content);
      const m = raw.match(ATTACH_RE);
      const text = m ? raw.slice(0, m.index) : raw;
      const attachments = m ? m[1].split(",").map((s) => s.trim()).filter(Boolean) : [];
      const existing = /** @type {UserItem | undefined} */ (t.byId.get(ev.id));
      if (existing) {
        existing.queued = ev.processed_at == null;
        return [ev.id];
      }
      // Replace the optimistic bubble for this message, if any.
      const local = t.items.find((i) => i.kind === "user" && i.local && i.text.trim() === text.trim());
      const changed = [];
      if (local) {
        remove(t, local.id);
        changed.push(local.id);
      }
      add(t, { kind: "user", id: ev.id, text, attachments, queued: ev.processed_at == null });
      return [...changed, ev.id];
    }

    case "user.interrupt":
      return [add(t, { kind: "notice", id: ev.id || `interrupt_${t.items.length}`, level: "info", text: "You stopped the agent." }), ...closePreviews(t)];

    case "user.tool_confirmation": {
      const tool = /** @type {ToolItem | undefined} */ (t.byId.get(ev.tool_use_id));
      t.pending.delete(ev.tool_use_id);
      if (!tool) return ["meta"];
      tool.decision = ev.result;
      return [tool.id, "meta"];
    }

    case "event_start": {
      if (ev.event?.type !== "agent.message") return [];
      const id = ev.event.id;
      if (t.byId.has(id)) return [];
      t.activity = "Writing…";
      return [add(t, { kind: "agent", id, parts: [], text: "", streaming: true }), "meta"];
    }

    case "event_delta": {
      const item = /** @type {AgentItem | undefined} */ (t.byId.get(ev.event_id));
      if (!item || item.kind !== "agent" || !item.streaming) return [];
      const index = ev.delta?.index ?? 0;
      const piece = ev.delta?.content?.type === "text" ? ev.delta.content.text ?? "" : "";
      item.parts[index] = (item.parts[index] ?? "") + piece;
      item.text = item.parts.join("");
      return [item.id];
    }

    case "agent.message": {
      const text = textOf(ev.content);
      const existing = /** @type {AgentItem | undefined} */ (t.byId.get(ev.id));
      if (existing && existing.kind === "agent") {
        existing.text = text;
        existing.parts = [text];
        existing.streaming = false;
        existing.interrupted = false;
        return [ev.id];
      }
      return [add(t, { kind: "agent", id: ev.id, parts: [text], text, streaming: false })];
    }

    case "agent.thinking":
      t.activity = "Thinking…";
      return ["meta"];

    case "agent.tool_use":
    case "agent.mcp_tool_use":
    case "agent.custom_tool_use": {
      const permission = ev.evaluated_permission ?? "allow";
      const name = ev.type === "agent.mcp_tool_use" ? `${ev.mcp_server_name ?? "mcp"}: ${ev.name}` : ev.name;
      add(t, {
        kind: "tool",
        id: ev.id,
        name,
        input: ev.input ?? {},
        permission,
        evaluation: ev.evaluation ?? null,
        decision: null,
        result: permission === "deny" ? { text: "Blocked: the server judged this call too risky to run.", isError: true } : null,
        threadId: ev.session_thread_id ?? null,
      });
      if (permission === "ask") t.pending.add(ev.id);
      t.activity = `${describeTool(ev.name, ev.input).label}…`;
      return [ev.id, "meta"];
    }

    case "agent.tool_result":
    case "agent.mcp_tool_result": {
      const tool = /** @type {ToolItem | undefined} */ (t.byId.get(ev.tool_use_id ?? ev.mcp_tool_use_id));
      if (!tool) return [];
      tool.result = { text: textOf(ev.content), isError: Boolean(ev.is_error) };
      t.pending.delete(tool.id);
      return [tool.id, "meta"];
    }

    case "agent.thread_message_sent":
      t.activity = `Briefing ${ev.to_agent_name ?? "a teammate"}…`;
      return [add(t, { kind: "delegation", id: ev.id, direction: "to", agentName: ev.to_agent_name ?? "Teammate", threadId: ev.to_session_thread_id, text: textOf(ev.content) }), "meta"];

    case "agent.thread_message_received":
      return [add(t, { kind: "delegation", id: ev.id, direction: "from", agentName: ev.from_agent_name ?? "Teammate", threadId: ev.from_session_thread_id, text: textOf(ev.content) })];

    case "agent.thread_context_compacted":
      return [add(t, { kind: "notice", id: ev.id, level: "info", text: "The conversation was condensed to make room for more." })];

    case "session.thread_created":
      t.threads.set(ev.session_thread_id, { id: ev.session_thread_id, agentName: ev.agent_name, status: "running", workflowRunId: ev.workflow_run_id ?? null });
      return ["meta"];

    case "session.thread_status_running":
    case "session.thread_status_idle":
    case "session.thread_status_rescheduled":
    case "session.thread_status_terminated": {
      const status = ev.type.replace("session.thread_status_", "");
      const thread = t.threads.get(ev.session_thread_id);
      if (thread) thread.status = status;
      else t.threads.set(ev.session_thread_id, { id: ev.session_thread_id, agentName: ev.agent_name ?? "Agent", status, workflowRunId: null });
      return ["meta"];
    }

    case "session.status_running":
      t.status = "running";
      t.stopReason = null;
      t.activity ??= "Working…";
      return ["meta"];

    case "session.status_rescheduled":
      t.status = "rescheduling";
      t.activity = "Retrying after a hiccup…";
      return ["meta"];

    case "session.status_idle": {
      t.status = "idle";
      t.stopReason = ev.stop_reason ?? null;
      t.activity = null;
      const changed = ["meta", ...closePreviews(t)];
      const type = ev.stop_reason?.type;
      if (type === "budget_reached") {
        changed.push(add(t, { kind: "notice", id: ev.id, level: "warn", text: "This chat reached its spending limit, so the agent paused. Raise the limit to let it continue.", action: "budget" }));
      } else if (type === "retries_exhausted") {
        changed.push(add(t, { kind: "notice", id: ev.id, level: "error", text: "The agent stopped after repeated errors. Send a message to try again." }));
      } else if (type === "refusal") {
        changed.push(add(t, { kind: "notice", id: ev.id, level: "warn", text: "The agent declined this request." }));
      }
      return changed;
    }

    case "session.status_terminated":
      t.status = "terminated";
      t.activity = null;
      return ["meta", add(t, { kind: "notice", id: ev.id, level: "info", text: "This session has ended. Start a new chat to continue." }), ...closePreviews(t)];

    case "session.error": {
      const err = ev.error ?? {};
      const retrying = /overloaded|rate_limited|model_request_failed/.test(String(err.type));
      return [add(t, { kind: "notice", id: ev.id, level: retrying ? "warn" : "error", text: `${err.message || err.type || "Something went wrong"}${retrying ? " (retrying)" : ""}` })];
    }

    case "session.usage": {
      const cents = Number(ev.usage?.list_cost?.amount);
      if (Number.isFinite(cents)) t.usage.costCents = cents;
      if (typeof ev.usage?.input_tokens === "number") t.usage.inputTokens = ev.usage.input_tokens;
      if (typeof ev.usage?.output_tokens === "number") t.usage.outputTokens = ev.usage.output_tokens;
      return ["meta"];
    }

    case "span.model_request_end": {
      if (ev.model_usage) {
        t.usage.inputTokens += (ev.model_usage.input_tokens ?? 0) + (ev.model_usage.cache_read_input_tokens ?? 0);
        t.usage.outputTokens += ev.model_usage.output_tokens ?? 0;
      }
      // A preview still open here never got its final message (error or interrupt).
      const changed = ["meta"];
      for (const id of closePreviews(t)) {
        const item = t.byId.get(id);
        if (item?.kind === "agent" && !item.text) remove(t, id);
        changed.push(id);
      }
      return changed;
    }

    case "workflow_run.created":
      return [add(t, {
        kind: "workflow",
        id: ev.workflow_run_id,
        name: ev.name || "Workflow run",
        description: ev.description ?? "",
        phases: (ev.phases ?? []).map((/** @type {any} */ p) => ({ id: p.id, name: p.name || p.id, description: p.description ?? "", state: "pending" })),
        status: "created",
        result: null,
        error: null,
      })];

    case "workflow_run.status_running":
    case "workflow_run.status_idle":
    case "workflow_run.status_ended":
    case "workflow_run.phase_started":
    case "workflow_run.phase_ended":
    case "workflow_run.error": {
      const run = /** @type {WorkflowItem | undefined} */ (t.byId.get(ev.workflow_run_id));
      if (!run) {
        if (ev.type === "workflow_run.error") return [add(t, { kind: "notice", id: ev.id, level: "warn", text: `A workflow run could not start: ${ev.error?.message ?? "unknown error"}` })];
        return [];
      }
      if (ev.type === "workflow_run.status_running") run.status = "running";
      if (ev.type === "workflow_run.status_idle") run.status = "paused";
      if (ev.type === "workflow_run.status_ended") {
        run.status = "ended";
        run.result = ev.result?.type ?? "completed";
        if (ev.result?.error) run.error = ev.result.error.message;
        for (const p of run.phases) if (p.state === "running") p.state = "done";
      }
      if (ev.type === "workflow_run.error") run.error = ev.error?.message ?? "Error";
      if (ev.type === "workflow_run.phase_started" || ev.type === "workflow_run.phase_ended") {
        let phase = run.phases.find((p) => p.id === ev.workflow_run_phase_id);
        if (!phase) {
          phase = { id: ev.workflow_run_phase_id, name: ev.workflow_run_phase_id, description: "", state: "pending" };
          run.phases.push(phase);
        }
        phase.state = ev.type === "workflow_run.phase_started" ? "running" : "done";
      }
      return [run.id];
    }

    default:
      return [];
  }
}

/** @param {Timeline} t */
export function isBusy(t) {
  return t.status === "running" || t.status === "rescheduling";
}

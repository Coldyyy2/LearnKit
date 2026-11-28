// @ts-check
/**
 * Demo mode: a stand-in for the parts of the Anthropic client that Agent Hub uses,
 * so the app runs (and its tests pass) without an API key. It emits the same event
 * shapes as Claude Managed Agents, with canned replies that say they are samples.
 * Nothing here calls the network.
 */
import { getAgentDef, SPECIALISTS } from "./agents.js";

const SPEED = Number(process.env.AGENT_HUB_DEMO_SPEED ?? 1);
const DEMO_NOTE = "_Demo mode: this is a sample reply. Add your Anthropic API key to get real answers._";

let counter = 0;
/** @param {string} prefix */
const newId = (prefix) => `${prefix}_demo${Date.now().toString(36)}${(counter++).toString(36)}`;
const now = () => new Date().toISOString();
/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));

/** @typedef {Record<string, any>} Ev */

/**
 * @typedef {object} DemoThread
 * @property {string} id
 * @property {string} agent_name
 * @property {string} status
 * @property {string | null} parent_thread_id
 * @property {Ev[]} events
 *
 * @typedef {object} DemoSession
 * @property {string} id
 * @property {string} title
 * @property {string} status
 * @property {string} agentKey
 * @property {any} agent
 * @property {any} budget
 * @property {Record<string, string>} metadata
 * @property {any[]} resources
 * @property {string} created_at
 * @property {Ev[]} events
 * @property {Set<(ev: Ev) => void>} subscribers
 * @property {Map<string, DemoThread>} threads
 * @property {{ input: number, output: number, cents: number }} usage
 * @property {Map<string, (result: "allow" | "deny") => void>} pendingConfirmations
 * @property {{ cancelled: boolean } | null} run
 * @property {Ev[]} queue
 */

export class DemoClient {
  constructor() {
    /** @type {Map<string, any>} */ this.agentsById = new Map();
    /** @type {Map<string, DemoSession>} */ this.sessions = new Map();
    /** @type {Map<string, { id: string, filename: string, mime_type: string, size_bytes: number, created_at: string, scope_id?: string, data: Buffer }>} */
    this.files = new Map();
    const self = this;

    this.beta = {
      environments: {
        /** @param {any} params */
        create: async (params) => ({ id: newId("env"), ...params }),
        /** @param {string} id @param {any} params */
        update: async (id, params) => ({ id, ...params }),
      },
      agents: {
        /** @param {any} params */
        create: async (params) => {
          const agent = { id: newId("agent"), version: 1, ...params };
          self.agentsById.set(agent.id, agent);
          return agent;
        },
        /** @param {string} id @param {any} params */
        update: async (id, params) => {
          const prev = self.agentsById.get(id) ?? { id, version: 0 };
          const agent = { ...prev, ...params, id, version: prev.version + 1 };
          self.agentsById.set(id, agent);
          return agent;
        },
        /** @param {string} id */
        retrieve: async (id) => self.agentsById.get(id),
      },
      sessions: {
        /** @param {any} params */
        create: async (params) => self.#createSession(params),
        /** @param {string} id */
        retrieve: async (id) => self.#sessionView(self.#session(id)),
        /** @param {string} id @param {any} params */
        update: async (id, params) => {
          const s = self.#session(id);
          if ("budget" in params) s.budget = params.budget;
          if (params.title) s.title = params.title;
          return self.#sessionView(s);
        },
        events: {
          /** @param {string} id */
          list: (id) => iterate(self.#session(id).events),
          /** @param {string} id @param {{ events: Ev[] }} params */
          send: async (id, params) => self.#send(self.#session(id), params.events),
          /** @param {string} id @param {any} [_params] @param {{ signal?: AbortSignal }} [options] */
          stream: async (id, _params, options) => subscribe(self.#session(id), options?.signal),
        },
        threads: {
          /** @param {string} id */
          list: (id) => {
            const s = self.#session(id);
            // Same shape as the API: the thread's agent is a snapshot that carries its name.
            const primary = { id: `${s.id}_primary`, agent: { name: getAgentDef(s.agentKey)?.name }, status: s.status, parent_thread_id: null };
            const children = [...s.threads.values()].map((t) => ({ id: t.id, agent: { name: t.agent_name }, status: t.status, parent_thread_id: t.parent_thread_id }));
            return iterate([primary, ...children]);
          },
          events: {
            /** @param {string} threadId @param {{ session_id: string }} params */
            list: (threadId, params) => iterate(self.#session(params.session_id).threads.get(threadId)?.events ?? []),
          },
        },
        resources: {
          /** @param {string} id @param {any} params */
          add: async (id, params) => {
            const s = self.#session(id);
            const resource = { id: newId("sesrsc"), type: "file", ...params };
            s.resources.push(resource);
            return resource;
          },
        },
      },
      files: {
        /** @param {{ file: any }} params */
        upload: async ({ file }) => {
          const data = Buffer.from(await file.arrayBuffer());
          const meta = { id: newId("file"), filename: file.name, mime_type: file.type || "application/octet-stream", size_bytes: data.length, created_at: now(), data };
          self.files.set(meta.id, meta);
          const { data: _d, ...rest } = meta;
          return { type: "file", ...rest };
        },
        /** @param {{ scope_id?: string }} [params] */
        list: (params) =>
          iterate(
            [...self.files.values()]
              .filter((f) => !params?.scope_id || f.scope_id === params.scope_id)
              .map(({ data, ...meta }) => ({ type: "file", ...meta, downloadable: true })),
          ),
        /** @param {string} id */
        download: async (id) => {
          const f = self.files.get(id);
          if (!f) throw new Error("File not found");
          return new Response(new Uint8Array(f.data), { headers: { "content-type": f.mime_type } });
        },
      },
    };
  }

  /** @param {string} id */
  #session(id) {
    const s = this.sessions.get(id);
    if (!s) throw Object.assign(new Error(`Session ${id} not found`), { status: 404 });
    return s;
  }

  /** @param {DemoSession} s */
  #sessionView(s) {
    return {
      type: "session",
      id: s.id,
      title: s.title,
      status: s.status,
      created_at: s.created_at,
      agent: s.agent,
      budget: s.budget ?? null,
      metadata: s.metadata,
      resources: s.resources,
      usage: {
        input_tokens: s.usage.input,
        output_tokens: s.usage.output,
        list_cost: { amount: String(s.usage.cents), currency: "USD" },
      },
    };
  }

  /** @param {any} params */
  #createSession(params) {
    const agentRef = typeof params.agent === "string" ? { id: params.agent } : params.agent;
    const agent = this.agentsById.get(agentRef.id) ?? {};
    /** @type {DemoSession} */
    const s = {
      id: newId("sesn"),
      title: params.title ?? "Untitled",
      status: "idle",
      agentKey: agent.metadata?.agent_key ?? params.metadata?.agent ?? "coder",
      agent: { id: agentRef.id, version: agent.version ?? 1, name: agent.name },
      budget: params.budget ?? null,
      metadata: params.metadata ?? {},
      resources: (params.resources ?? []).map((/** @type {any} */ r) => ({ id: newId("sesrsc"), ...r })),
      created_at: now(),
      events: [],
      subscribers: new Set(),
      threads: new Map(),
      usage: { input: 0, output: 0, cents: 0 },
      pendingConfirmations: new Map(),
      run: null,
      queue: [],
    };
    this.sessions.set(s.id, s);
    return this.#sessionView(s);
  }

  /** @param {DemoSession} s @param {Ev[]} events */
  async #send(s, events) {
    const echoed = [];
    for (const ev of events) {
      if (ev.type === "user.tool_confirmation") {
        const resolve = s.pendingConfirmations.get(ev.tool_use_id);
        if (!resolve) throw Object.assign(new Error("No tool call is waiting for confirmation with that id"), { status: 400 });
        const echo = { id: newId("sevt"), processed_at: now(), ...ev };
        emit(s, echo);
        s.pendingConfirmations.delete(ev.tool_use_id);
        resolve(ev.result);
        echoed.push(echo);
      } else if (ev.type === "user.interrupt") {
        if (s.run) s.run.cancelled = true;
        for (const resolve of s.pendingConfirmations.values()) resolve("deny");
        s.pendingConfirmations.clear();
        const echo = { id: newId("sevt"), processed_at: now(), type: "user.interrupt" };
        emit(s, echo);
        echoed.push(echo);
      } else if (ev.type === "user.message") {
        if (s.pendingConfirmations.size) {
          throw Object.assign(new Error("The session is waiting for a tool confirmation; answer it first."), { status: 400 });
        }
        const echo = { id: newId("sevt"), processed_at: null, ...ev };
        emit(s, echo);
        echoed.push(echo);
        s.queue.push(echo);
        if (!s.run) this.#drain(s);
      }
    }
    return { data: echoed };
  }

  /** @param {DemoSession} s */
  async #drain(s) {
    while (s.queue.length) {
      const msg = /** @type {Ev} */ (s.queue.shift());
      const run = { cancelled: false };
      s.run = run;
      emit(s, { ...msg, processed_at: now() });
      setStatus(s, "running");
      try {
        const text = (msg.content ?? []).filter((/** @type {any} */ b) => b.type === "text").map((/** @type {any} */ b) => b.text).join("\n");
        await runScript(this, s, run, text);
      } catch (err) {
        emit(s, { id: newId("sevt"), processed_at: now(), type: "session.error", error: { type: "unknown_error", message: String(err) } });
      }
      s.run = null;
      s.usage.cents += 4;
      emit(s, { id: newId("sevt"), processed_at: now(), type: "session.usage", usage: { input_tokens: s.usage.input, output_tokens: s.usage.output, list_cost: { amount: String(s.usage.cents), currency: "USD" } }, budget: s.budget });
      setStatus(s, "idle", { type: "end_turn" });
    }
  }

  /**
   * @param {DemoSession} s
   * @param {string} filename
   * @param {string} content
   * @param {string} mime
   */
  writeOutput(s, filename, content, mime) {
    const data = Buffer.from(content);
    const id = newId("file");
    this.files.set(id, { id, filename, mime_type: mime, size_bytes: data.length, created_at: now(), scope_id: s.id, data });
  }
}

/* ----------------------------------------------------------------------------- */

/** @param {any[]} items */
async function* iterate(items) {
  for (const item of [...items]) yield item;
}

/** @param {DemoSession} s @param {Ev} ev @param {{ persist?: boolean }} [opts] */
function emit(s, ev, { persist = true } = {}) {
  if (persist) s.events.push(ev);
  for (const sub of s.subscribers) sub(ev);
}

/** @param {DemoSession} s @param {string} status @param {any} [stopReason] */
function setStatus(s, status, stopReason) {
  s.status = status;
  const ev = { id: newId("sevt"), processed_at: now(), type: `session.status_${status}` };
  emit(s, stopReason ? { ...ev, stop_reason: stopReason, stop_details: null } : ev);
}

/** @param {DemoSession} s @param {AbortSignal} [signal] */
function subscribe(s, signal) {
  /** @type {Ev[]} */ const queue = [];
  /** @type {(() => void) | null} */ let wake = null;
  let done = false;
  const push = (/** @type {Ev} */ ev) => {
    queue.push(ev);
    wake?.();
  };
  const close = () => {
    done = true;
    s.subscribers.delete(push);
    wake?.();
  };
  s.subscribers.add(push);
  signal?.addEventListener("abort", close, { once: true });
  return {
    controller: { abort: close },
    async *[Symbol.asyncIterator]() {
      try {
        while (!done) {
          if (queue.length) {
            yield /** @type {Ev} */ (queue.shift());
            continue;
          }
          await new Promise((r) => (wake = () => r(undefined)));
          wake = null;
        }
      } finally {
        close();
      }
    },
  };
}

/* ------------------------------- scripted runs -------------------------------- */

/**
 * @typedef {{ cancelled: boolean }} Run
 * @typedef {{ name: string, input: Record<string, unknown>, output: string, ask?: boolean }} ToolStep
 */

/** @param {Run} run */
function check(run) {
  if (run.cancelled) throw new Interrupted();
}
class Interrupted extends Error {}

/**
 * @param {DemoSession} s @param {Run} run @param {ToolStep} step @param {(ev: Ev) => void} [sink]
 * @returns {Promise<boolean>} whether the tool ran
 */
async function toolCall(s, run, step, sink = (ev) => emit(s, ev)) {
  const use = {
    id: newId("sevt"),
    processed_at: now(),
    type: "agent.tool_use",
    name: step.name,
    input: step.input,
    evaluated_permission: step.ask ? "ask" : "allow",
    evaluation: { type: "auto", reason_code: step.ask ? "indeterminate" : "safe" },
  };
  sink(use);
  let allowed = true;
  if (step.ask) {
    const decision = new Promise((resolve) => s.pendingConfirmations.set(use.id, resolve));
    setStatus(s, "idle", { type: "requires_action", event_ids: [use.id] });
    allowed = (await decision) === "allow";
    check(run);
    setStatus(s, "running");
  } else {
    await sleep(500);
  }
  check(run);
  sink({
    id: newId("sevt"),
    processed_at: now(),
    type: "agent.tool_result",
    tool_use_id: use.id,
    is_error: !allowed,
    content: [{ type: "text", text: allowed ? step.output : "The user denied this tool call." }],
  });
  return allowed;
}

/** @param {DemoSession} s @param {Run} run @param {string} text */
async function say(s, run, text) {
  emit(s, { id: newId("sevt"), processed_at: now(), type: "span.model_request_start" });
  const id = newId("sevt");
  emit(s, { type: "event_start", event: { type: "agent.message", id } }, { persist: false });
  const words = text.split(/(?<=\s)/);
  let sent = 0;
  while (sent < words.length) {
    check(run);
    const chunk = words.slice(sent, sent + 6).join("");
    sent += 6;
    emit(s, { type: "event_delta", event_id: id, delta: { type: "content_delta", index: 0, content: { type: "text", text: chunk } } }, { persist: false });
    await sleep(45);
  }
  emit(s, { id, processed_at: now(), type: "agent.message", content: [{ type: "text", text }] });
  s.usage.input += 2400;
  s.usage.output += Math.round(text.length / 4);
  emit(s, { id: newId("sevt"), processed_at: now(), type: "span.model_request_end", is_error: false, model_usage: { input_tokens: 2400, output_tokens: Math.round(text.length / 4), cache_read_input_tokens: 1800, cache_creation_input_tokens: 0 } });
}

/** @param {DemoSession} s */
function thinking(s) {
  emit(s, { id: newId("sevt"), processed_at: now(), type: "agent.thinking" });
}

/** @param {string} text */
function topicOf(text) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 90 ? `${t.slice(0, 87)}...` : t || "your request";
}

/** @param {string} text */
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "task";

/**
 * @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} text
 */
async function runScript(client, s, run, text) {
  try {
    thinking(s);
    await sleep(600);
    check(run);
    const topic = topicOf(text);
    switch (s.agentKey) {
      case "lead":
        return await leadScript(client, s, run, topic);
      case "coder":
        return await coderScript(client, s, run, topic);
      case "analyst":
        return await analystScript(client, s, run, topic);
      case "researcher":
        return await researcherScript(client, s, run, topic);
      default:
        return await writingScript(client, s, run, topic);
    }
  } catch (err) {
    if (!(err instanceof Interrupted)) throw err;
  }
}

/** @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} topic */
async function coderScript(client, s, run, topic) {
  await toolCall(s, run, { name: "write", input: { file_path: "/workspace/todo/todo.js", content: "// ..." }, output: "File written: /workspace/todo/todo.js (64 lines)" });
  const ran = await toolCall(s, run, {
    name: "bash",
    input: { command: "cd /workspace/todo && node --test && cp -r /workspace/todo /mnt/session/outputs/" },
    output: "✔ adds a task (1.2ms)\n✔ completes a task (0.4ms)\n✔ lists open tasks (0.3ms)\nℹ tests 3\nℹ pass 3\nℹ fail 0",
    ask: true,
  });
  client.writeOutput(s, "todo/README.md", `# To-do CLI (demo)\n\nSample output for: ${topic}\n\n    node todo.js add "Buy milk"\n    node todo.js list\n`, "text/markdown");
  await say(
    s,
    run,
    `${DEMO_NOTE}\n\nHere's what I built for **${topic}**:\n\n` +
      "```js\n// todo.js - add, list and complete tasks\nconst [cmd, ...args] = process.argv.slice(2);\n```\n\n" +
      (ran
        ? "**Tested:** 3 of 3 tests pass (`node --test`).\n\n"
        : "You denied the test run, so the code is **untested**. Ask me to run the tests when you're ready.\n\n") +
      "**How to run:** download `todo/README.md` from the Files panel and follow the steps.",
  );
}

/** @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} topic */
async function analystScript(client, s, run, topic) {
  await toolCall(s, run, { name: "bash", input: { command: "python3 analyze.py --input /mnt/session/uploads/ --out /mnt/session/outputs/" }, output: "rows=1200 cols=6 missing=0\nsaved revenue-by-month.svg, summary.csv" });
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const values = [42, 45, 51, 49, 58, 63, 61, 66, 72, 70, 81, 94];
  const bars = values
    .map((v, i) => `<rect x="${40 + i * 45}" y="${220 - v * 2}" width="32" height="${v * 2}" fill="#059669"/><text x="${56 + i * 45}" y="238" font-size="11" text-anchor="middle">${months[i]}</text>`)
    .join("");
  client.writeOutput(s, "revenue-by-month.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="250" font-family="sans-serif"><text x="40" y="20" font-size="14">Revenue by month (k$), demo data</text>${bars}</svg>`, "image/svg+xml");
  client.writeOutput(s, "summary.csv", "month,revenue_k\n" + months.map((m, i) => `${m},${values[i]}`).join("\n") + "\n", "text/csv");
  await say(
    s,
    run,
    `${DEMO_NOTE}\n\nFindings for **${topic}**:\n\n| Metric | Value |\n|---|---|\n| Total revenue | $752k |\n| Best month | Dec ($94k) |\n| Growth Jan→Dec | +124% |\n\n` +
      "- Revenue rises steadily, with a dip in April and October.\n- Q4 is the strongest quarter (35% of the year).\n\n**Files:** `revenue-by-month.svg`, `summary.csv`.",
  );
}

/** @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} topic */
async function researcherScript(client, s, run, topic) {
  await toolCall(s, run, { name: "web_search", input: { query: topic }, output: "1. en.wikipedia.org - Overview\n2. nature.com - Review article (2025)\n3. who.int - Fact sheet" });
  await toolCall(s, run, { name: "web_fetch", input: { url: "https://en.wikipedia.org/wiki/Special:Search" }, output: "Fetched 18,240 characters." });
  client.writeOutput(s, `research-${slug(topic)}.md`, `# Research brief (demo)\n\nTopic: ${topic}\n\n- Finding one [1]\n- Finding two [2]\n\n[1] https://en.wikipedia.org/\n[2] https://www.who.int/\n`, "text/markdown");
  await say(
    s,
    run,
    `${DEMO_NOTE}\n\n## ${topic}\n\n1. **Main point.** A sample finding with a citation. [Wikipedia](https://en.wikipedia.org/)\n2. **Second point.** Another finding, dated 2025. [WHO](https://www.who.int/)\n\n> Sources disagree on one detail; I note both views in the brief.\n\nFull brief: \`research-${slug(topic)}.md\`.`,
  );
}

/** @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} topic */
async function writingScript(client, s, run, topic) {
  const name = getAgentDef(s.agentKey)?.name ?? "Agent";
  const file = `${s.agentKey}-${slug(topic)}.md`;
  await toolCall(s, run, { name: "write", input: { file_path: `/mnt/session/outputs/${file}`, content: "..." }, output: `File written: /mnt/session/outputs/${file}` });
  client.writeOutput(s, file, `# ${name} (demo)\n\n${topic}\n\nThis is sample content.\n`, "text/markdown");
  const bodies = {
    writer: "**Subject:** A quick request\n\nHi Sam,\n\nI hope you're well. I'm writing about ... _(sample draft)_\n\nBest,\nAlex",
    translator: "**Polish:** Hej! Bardzo dziękuję za zaproszenie — chętnie przyjdę.\n\n_Note: \"chętnie przyjdę\" keeps the warm, casual tone._",
    tutor: "### The big idea\nThink of it like a recipe... _(sample explanation)_\n\n### Quick check\n1. What goes in?\n2. What comes out?",
    planner: "| Week | Milestone |\n|---|---|\n| 1 | Set the goal and budget |\n| 2 | Book the essentials |\n| 3 | Final checks |\n\n**Start today:** 1) pick dates 2) set a budget 3) make a list",
  };
  await say(s, run, `${DEMO_NOTE}\n\n**${topic}**\n\n${bodies[/** @type {keyof typeof bodies} */ (s.agentKey)] ?? "Here is a sample response."}\n\nSaved as \`${file}\`.`);
}

/** @param {DemoClient} client @param {DemoSession} s @param {Run} run @param {string} topic */
async function leadScript(client, s, run, topic) {
  const team = SPECIALISTS.filter((a) => a.key === "researcher" || a.key === "writer");
  await say(s, run, `I'll split this up: the **Researcher** gathers facts while the **Writer** prepares the structure, then I'll combine and check their work.`);
  await Promise.all(
    team.map(async (agent, i) => {
      const thread = { id: newId("sthr"), agent_name: agent.name, status: "running", parent_thread_id: `${s.id}_primary`, events: /** @type {Ev[]} */ ([]) };
      s.threads.set(thread.id, thread);
      emit(s, { id: newId("sevt"), processed_at: now(), type: "session.thread_created", session_thread_id: thread.id, agent_name: agent.name, workflow_run_id: null });
      const brief = agent.key === "researcher" ? `Research: ${topic}. Report 3-5 key facts with source URLs; save /mnt/session/outputs/research.md.` : `Outline a one-page memo on: ${topic}. Leave placeholders for facts; save /mnt/session/outputs/outline.md.`;
      emit(s, { id: newId("sevt"), processed_at: now(), type: "agent.thread_message_sent", to_session_thread_id: thread.id, to_agent_name: agent.name, content: [{ type: "text", text: brief }] });
      emit(s, { id: newId("sevt"), processed_at: now(), type: "session.thread_status_running", session_thread_id: thread.id, agent_name: agent.name });
      thread.events.push({ id: newId("sevt"), processed_at: now(), type: "user.message", content: [{ type: "text", text: brief }] });
      await sleep(400 + i * 500);
      const sink = (/** @type {Ev} */ ev) => thread.events.push(ev);
      if (agent.key === "researcher") {
        await toolCall(s, run, { name: "web_search", input: { query: topic }, output: "3 relevant results" }, sink);
      } else {
        await toolCall(s, run, { name: "write", input: { file_path: "/mnt/session/outputs/outline.md", content: "..." }, output: "File written" }, sink);
      }
      check(run);
      const report = agent.key === "researcher" ? "Found 4 key facts with sources (saved research.md)." : "Outline ready with 4 sections (saved outline.md).";
      thread.events.push({ id: newId("sevt"), processed_at: now(), type: "agent.message", content: [{ type: "text", text: `${DEMO_NOTE}\n\n${report}` }] });
      thread.status = "idle";
      emit(s, { id: newId("sevt"), processed_at: now(), type: "agent.thread_message_received", from_session_thread_id: thread.id, from_agent_name: agent.name, content: [{ type: "text", text: report }] });
      emit(s, { id: newId("sevt"), processed_at: now(), type: "session.thread_status_idle", session_thread_id: thread.id, agent_name: agent.name, stop_reason: { type: "end_turn" } });
    }),
  );
  await toolCall(s, run, { name: "read", input: { file_path: "/mnt/session/outputs/research.md" }, output: "(research notes)" });
  client.writeOutput(s, "memo.md", `# Memo (demo)\n\n${topic}\n\nCombined from the Researcher's facts and the Writer's outline.\n`, "text/markdown");
  await say(
    s,
    run,
    `${DEMO_NOTE}\n\n## Result\nThe finished memo is in \`memo.md\`.\n\n## Who did what\n- 🔎 **Researcher**: gathered 4 sourced facts\n- ✍️ **Writer**: drafted the outline\n- 🧭 **Team Lead**: checked the facts and assembled the memo`,
  );
}

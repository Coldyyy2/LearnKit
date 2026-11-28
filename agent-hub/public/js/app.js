import { createTimeline, applyEvent, describeTool, isBusy, addLocalMessage, dropLocalMessage } from "./timeline.js";
import { renderMarkdown } from "./markdown.js";
import { api, uploadFile } from "./api.js";

/* --------------------------------- helpers ---------------------------------- */

const $ = (sel, root = document) => root.querySelector(sel);

/**
 * Tiny element builder. Children may be strings, nodes, arrays, or null.
 * @param {string} tag @param {Record<string, any>} [attrs] @param {...any} children
 */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style" && typeof v === "object") {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith("--")) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    }
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Replace an element's children, skipping null/false like h() does. */
function fill(el, ...children) {
  el.replaceChildren(...children.flat(Infinity).filter((c) => c != null && c !== false).map((c) => (c instanceof Node ? c : String(c))));
  return el;
}

const ICONS = {
  terminal: "M4 17l6-5-6-5M12 19h8",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5",
  pencil: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  tool: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z",
  check: "M5 12l5 5L20 7",
  x: "M6 6l12 12M18 6L6 18",
  arrow: "M5 12h14M13 6l6 6-6 6",
  send: "M5 12h14M13 6l6 6-6 6",
  stop: "M7 7h10v10H7z",
  paperclip: "M21 12.5l-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5",
  files: "M8 3h8l5 5v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM16 3v5h5",
  team: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  external: "M14 3h7v7M10 14L21 3M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  workflow: "M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
};
/** @param {keyof typeof ICONS} name */
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name] ?? ICONS.tool);
  svg.append(path);
  return svg;
}

/** @param {{ emoji: string, color: string }} agent @param {string} [size] */
function avatar(agent, size = "") {
  return h("span", { class: `avatar ${size}`, style: { "--c": agent?.color ?? "#4f46e5" }, "aria-hidden": "true" }, agent?.emoji ?? "🤖");
}

function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}
const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const bytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

let toastTimer;
function toast(message) {
  let el = $("#toast");
  if (!el) {
    el = h("div", { id: "toast", role: "status", class: "toast" });
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

/* ---------------------------------- state ----------------------------------- */

const app = {
  config: null,
  agents: [],
  byKey: new Map(),
  byName: new Map(),
  sessions: [],
  /** @type {ChatView | null} */
  chat: null,
};

/* --------------------------------- sidebar ---------------------------------- */

function renderSidebar() {
  const route = parseRoute();
  const activeKey = route.name === "agent" ? route.key : null;
  const activeSession = route.name === "session" ? route.id : app.chat?.session?.id;

  fill($("#agent-list"), 
    ...app.agents.map((a) =>
      h("li", {}, h("a", { class: `side-item${a.key === activeKey ? " active" : ""}`, href: `#/agent/${a.key}` },
        avatar(a), h("span", { class: "text" }, h("span", { class: "name" }, a.name), h("span", { class: "sub" }, a.tagline)))),
    ),
  );

  const list = $("#chat-list");
  if (!app.sessions.length) {
    fill(list, h("li", { class: "empty-note" }, "Your chats will appear here."));
    return;
  }
  fill(list, 
    ...app.sessions.slice(0, 40).map((s) => {
      const a = app.byKey.get(s.agentKey);
      return h("li", { class: "chat-row" },
        h("a", { class: `side-item${s.id === activeSession ? " active" : ""}`, href: `#/session/${s.id}` },
          avatar(a, "sm"),
          h("span", { class: "text" }, h("span", { class: "name" }, s.title), h("span", { class: "sub" }, `${a?.name ?? "Agent"} · ${timeAgo(s.updatedAt)}`))),
        h("button", {
          class: "icon-btn hide-btn", "aria-label": `Remove "${s.title}" from the list`, title: "Remove from list",
          onclick: async () => {
            await api(`/api/sessions/${s.id}`, { method: "DELETE" }).catch((e) => toast(e.message));
            await loadSessions();
            if (activeSession === s.id) location.hash = "#/";
          },
        }, icon("x")),
      );
    }),
  );
}

async function loadSessions() {
  app.sessions = await api("/api/sessions").catch(() => app.sessions);
  renderSidebar();
}

function setSidebar(open) {
  $("#app").classList.toggle("sidebar-open", open);
  $("#scrim").hidden = !open;
}

/* ---------------------------------- banner ---------------------------------- */

function renderBanner() {
  const b = $("#banner");
  const c = app.config;
  if (c?.setupError) {
    b.className = "banner error";
    fill(b, c.setupError);
    b.hidden = false;
  } else if (c?.demo) {
    b.className = "banner";
    fill(b, 
      h("strong", {}, "Demo mode. "),
      "Replies are samples. To use the real agents, put your Anthropic API key in ",
      h("code", {}, "agent-hub/.env"), " (", h("code", {}, "ANTHROPIC_API_KEY=..."), ") and restart.",
    );
    b.hidden = false;
  } else b.hidden = true;
}

/* ----------------------------------- home ----------------------------------- */

function renderHome() {
  app.chat?.destroy();
  app.chat = null;
  closePanel();
  fill($("#topbar-title"), h("span", { class: "t" }, "Your AI team"));
  fill($("#topbar-actions"));
  const lead = app.agents.find((a) => a.role === "lead");
  const specialists = app.agents.filter((a) => a.role !== "lead");
  fill($("#view"), 
    h("div", { class: "home" }, h("div", { class: "home-inner" },
      h("h1", {}, "What should your team work on?"),
      h("p", { class: "lede" }, "Pick a specialist for a focused task, or give a big job to the Team Lead and it will split the work across the whole team."),
      h("div", { class: "agent-grid" },
        lead && h("a", { class: "agent-card featured", href: `#/agent/${lead.key}`, style: { "--c": lead.color } },
          avatar(lead, "lg"),
          h("div", { class: "grow" }, h("h3", {}, lead.name), h("p", {}, lead.tagline),
            h("div", { class: "chips" }, specialists.map((s) => h("span", { class: "chip" }, `${s.emoji} ${s.name}`))))),
        specialists.map((a) =>
          h("a", { class: "agent-card", href: `#/agent/${a.key}`, style: { "--c": a.color } },
            h("div", { class: "head" }, avatar(a), h("h3", {}, a.name)),
            h("p", {}, a.tagline),
            h("div", { class: "chips" }, a.capabilities.map((c) => h("span", { class: "chip" }, c))))),
      ),
    )),
  );
}

/* ------------------------------- chat view ---------------------------------- */

class ChatView {
  /** @param {any} agent @param {any | null} session */
  constructor(agent, session) {
    this.agent = agent;
    this.session = session;
    this.timeline = createTimeline();
    /** @type {Map<string, HTMLElement>} */
    this.itemEls = new Map();
    this.dirty = new Set();
    this.es = null;
    this.ready = false;
    this.pendingFirst = null;
    this.meta = null; // server-side session info (usage, budget)
    this.files = [];
    this.threadsInfo = [];
    /** @type {Array<{ key: string, name: string, status: string, id?: string, filename?: string }>} */
    this.attachments = [];
    this.sending = false;
    this.destroyed = false;
    this.build();
    if (session) this.connect();
  }

  build() {
    this.list = h("div", { class: "timeline", "aria-live": "polite" });
    this.activityEl = h("div", { class: "activity", hidden: true });
    this.scroller = h("div", { class: "scroller" }, this.list);
    this.input = h("textarea", {
      rows: 1, placeholder: `Message ${this.agent.name}…`, "aria-label": `Message ${this.agent.name}`,
      oninput: () => { this.autosize(); this.renderComposer(); },
      onkeydown: (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          this.submit();
        }
      },
    });
    this.fileInput = h("input", { type: "file", multiple: true, hidden: true, onchange: () => this.addFiles([...this.fileInput.files]) });
    this.attachRow = h("div", { class: "attachments" });
    this.sendBtn = h("button", { class: "send-btn", "aria-label": "Send", onclick: () => this.submit() }, icon("send"));
    this.stopBtn = h("button", { class: "send-btn stop", "aria-label": "Stop the agent", title: "Stop", hidden: true, onclick: () => this.interrupt() }, icon("stop"));
    const composer = h("div", { class: "composer-wrap" }, h("div", { class: "composer" },
      this.attachRow,
      this.input,
      h("div", { class: "row" },
        h("button", { class: "icon-btn", "aria-label": "Attach files", title: "Attach files", onclick: () => this.fileInput.click() }, icon("paperclip")),
        this.fileInput,
        h("span", { class: "grow hint" }, "Enter to send · Shift+Enter for a new line"),
        this.stopBtn,
        this.sendBtn,
      ),
    ));
    this.el = h("div", { class: "chat" }, this.scroller, composer);
    this.el.addEventListener("dragover", (e) => e.preventDefault());
    this.el.addEventListener("drop", (e) => {
      e.preventDefault();
      if (e.dataTransfer?.files?.length) this.addFiles([...e.dataTransfer.files]);
    });
    if (!this.session) this.list.append(this.intro());
    this.list.append(this.activityEl);
    fill($("#view"), this.el);
    this.renderTopbar();
    this.renderComposer();
    setTimeout(() => this.input.focus(), 0);
  }

  intro() {
    const a = this.agent;
    return h("div", { class: "intro" },
      avatar(a, "lg"),
      h("h2", {}, a.name),
      h("p", {}, a.description),
      h("div", { class: "chips" }, a.capabilities.map((c) => h("span", { class: "chip" }, c))),
      h("div", { class: "starters" }, a.starters.map((s) =>
        h("button", { class: "starter", onclick: () => { this.input.value = s; this.autosize(); this.renderComposer(); this.input.focus(); } }, s))),
    );
  }

  autosize() {
    this.input.style.height = "auto";
    this.input.style.height = `${Math.min(this.input.scrollHeight, 220)}px`;
  }

  /* ---- topbar ---- */
  renderTopbar() {
    const t = this.timeline;
    const status = !this.session ? null
      : t.pending.size ? ["waiting", "Needs your approval"]
      : t.status === "running" ? ["running", "Working"]
      : t.status === "rescheduling" ? ["running", "Retrying"]
      : t.status === "terminated" ? ["ended", "Ended"]
      : t.stopReason?.type === "budget_reached" ? ["waiting", "Paused at limit"]
      : ["idle", "Ready"];
    fill($("#topbar-title"), 
      avatar(this.agent),
      h("span", { class: "tt" },
        h("span", { class: "t" }, this.session?.title && this.session.title !== this.agent.name ? this.session.title : this.agent.name),
        h("span", { class: "s" }, this.session ? this.agent.name : this.agent.tagline)),
      status && h("span", { class: `pill ${status[0]}` }, h("span", { class: "dot" }), status[1]),
    );
    if (!this.session) return fill($("#topbar-actions"));
    const cents = t.usage.costCents ?? (this.meta?.usage?.list_cost ? Number(this.meta.usage.list_cost.amount) : null);
    const cap = this.meta?.budget?.max_list_cost ? Number(this.meta.budget.max_list_cost.amount) : null;
    const threads = new Set([...t.threads.keys(), ...this.threadsInfo.filter((x) => x.parentThreadId).map((x) => x.id)]).size;
    fill($("#topbar-actions"), 
      cents != null && h("span", { class: "pill", title: "Spent so far (list price) of this chat's limit" }, cap ? `${money(cents)} of ${money(cap)}` : money(cents)),
      h("button", { class: "btn", onclick: () => openPanel("files") }, icon("files"), h("span", { class: "lbl" }, "Files"), this.files.length ? h("span", { class: "count" }, this.files.length) : null),
      this.agent.role === "lead" && h("button", { class: "btn", onclick: () => openPanel("team") }, icon("team"), h("span", { class: "lbl" }, "Team"), threads ? h("span", { class: "count" }, threads) : null),
      this.session.consoleUrl && h("a", { class: "icon-btn", href: this.session.consoleUrl, target: "_blank", rel: "noopener", title: "Open the full trace in the Claude Console", "aria-label": "Open trace in Console" }, icon("external")),
    );
  }

  /* ---- composer ---- */
  renderComposer() {
    const busy = this.session && isBusy(this.timeline);
    const uploading = this.attachments.some((a) => a.status === "uploading");
    const ended = this.timeline.status === "terminated";
    const notReady = !app.config?.ready;
    this.stopBtn.hidden = !busy;
    this.sendBtn.disabled = this.sending || uploading || ended || notReady || !this.input.value.trim();
    this.input.disabled = ended;
    fill(this.attachRow, 
      ...this.attachments.map((a) =>
        h("span", { class: `attachment ${a.status}` },
          h("span", { class: "n" }, a.status === "failed" ? `${a.name} (failed)` : a.name),
          a.status === "uploading" ? h("span", { class: "spin" }) : h("button", { "aria-label": `Remove ${a.name}`, onclick: () => { this.attachments = this.attachments.filter((x) => x !== a); this.renderComposer(); } }, icon("x")))),
    );
  }

  /** @param {File[]} files */
  addFiles(files) {
    for (const file of files) {
      const att = { key: Math.random().toString(36).slice(2), name: file.name, status: "uploading" };
      this.attachments.push(att);
      uploadFile(file)
        .then((r) => Object.assign(att, { status: "ready", id: r.id, filename: r.filename }))
        .catch((e) => { att.status = "failed"; toast(e.message); })
        .finally(() => this.renderComposer());
    }
    this.fileInput.value = "";
    this.renderComposer();
  }

  async submit() {
    const text = this.input.value.trim();
    if (!text || this.sendBtn.disabled) return;
    const files = this.attachments.filter((a) => a.status === "ready").map((a) => ({ id: a.id, filename: a.filename }));
    this.sending = true;
    this.input.value = "";
    this.autosize();
    const localId = addLocalMessage(this.timeline, text, files.map((f) => f.filename));
    this.attachments = [];
    this.queue([localId]);
    this.renderComposer();
    try {
      if (!this.session) {
        const created = await api("/api/sessions", { method: "POST", body: { agentKey: this.agent.key, title: text.slice(0, 80), files } });
        this.session = created;
        this.pendingFirst = { text, attachedPaths: created.attached, localId };
        $(".intro", this.list)?.remove();
        history.replaceState(null, "", `#/session/${created.id}`);
        loadSessions();
        this.connect(); // the first message is sent once the stream is open
      } else {
        await api(`/api/sessions/${this.session.id}/messages`, { method: "POST", body: { text, files } });
      }
    } catch (e) {
      dropLocalMessage(this.timeline, localId);
      this.queue([localId]);
      this.input.value = text;
      toast(e.message);
    } finally {
      this.sending = false;
      this.renderComposer();
    }
  }

  async interrupt() {
    if (!this.session) return;
    await api(`/api/sessions/${this.session.id}/interrupt`, { method: "POST", body: {} }).catch((e) => toast(e.message));
  }

  /* ---- stream ---- */
  connect() {
    this.es?.close();
    const es = new EventSource(`/api/sessions/${this.session.id}/stream`);
    this.es = es;
    es.onmessage = (m) => {
      if (this.destroyed) return;
      let ev;
      try { ev = JSON.parse(m.data); } catch { return; }
      this.onEvent(ev);
    };
    es.onerror = () => {
      if (this.destroyed) return;
      if (es.readyState === EventSource.CLOSED) toast("Lost the connection to the server.");
    };
  }

  onEvent(ev) {
    if (ev.type === "hub.ready") {
      this.ready = true;
      this.refreshMeta();
      this.refreshFiles();
      if (this.agent.role === "lead") this.refreshThreads();
      if (this.pendingFirst) {
        const first = this.pendingFirst;
        this.pendingFirst = null;
        api(`/api/sessions/${this.session.id}/messages`, { method: "POST", body: { text: first.text, files: [], attachedPaths: first.attachedPaths } })
          .catch((e) => { dropLocalMessage(this.timeline, first.localId); this.queue([first.localId]); toast(e.message); });
      }
      this.scrollToBottom(true);
      return;
    }
    if (ev.type === "hub.error") return toast(`Stream error: ${ev.message}`);
    if (ev.type === "hub.stream_end") return this.es?.close();

    const changed = applyEvent(this.timeline, ev);
    if (changed.length) this.queue(changed);
    if (ev.type === "session.status_idle" || ev.type === "session.status_terminated") {
      this.refreshMeta();
      this.refreshFiles(true);
      loadSessions();
    }
    if (this.agent.role === "lead" && ev.type?.startsWith("session.thread_")) this.refreshThreads();
  }

  async refreshMeta() {
    if (!this.session) return;
    try {
      this.meta = await api(`/api/sessions/${this.session.id}`);
      this.session.consoleUrl ??= this.meta.consoleUrl;
      this.renderTopbar();
    } catch { /* keep the last known values */ }
  }

  async refreshFiles(retry = false) {
    if (!this.session) return;
    const before = this.files.length;
    try {
      this.files = await api(`/api/sessions/${this.session.id}/files`);
      this.renderTopbar();
      renderPanel();
    } catch { return; }
    // Outputs are indexed a moment after the agent goes idle.
    if (retry && this.files.length === before) setTimeout(() => !this.destroyed && this.refreshFiles(false), 2500);
  }

  async refreshThreads() {
    if (!this.session) return;
    try {
      this.threadsInfo = await api(`/api/sessions/${this.session.id}/threads`);
      this.renderTopbar();
      renderPanel();
    } catch { /* ignore */ }
  }

  /* ---- rendering ---- */
  queue(ids) {
    for (const id of ids) this.dirty.add(id);
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = null;
      this.flush();
    });
  }

  nearBottom() {
    const s = this.scroller;
    return s.scrollHeight - s.scrollTop - s.clientHeight < 140;
  }

  scrollToBottom(force = false) {
    if (force || this.stick) this.scroller.scrollTop = this.scroller.scrollHeight;
  }

  flush() {
    this.stick = this.nearBottom();
    let meta = false;
    for (const id of this.dirty) {
      if (id === "meta") { meta = true; continue; }
      const item = this.timeline.byId.get(id);
      const old = this.itemEls.get(id);
      if (!item) {
        old?.remove();
        this.itemEls.delete(id);
        continue;
      }
      const el = renderItem(item, this);
      this.itemEls.set(id, el);
      if (old) old.replaceWith(el);
      else this.list.insertBefore(el, this.activityEl);
    }
    this.dirty.clear();
    if (meta) {
      this.renderTopbar();
      renderPanel();
    }
    this.renderActivity();
    this.renderComposer();
    this.scrollToBottom();
  }

  renderActivity() {
    const t = this.timeline;
    const streaming = t.items.some((i) => i.kind === "agent" && i.streaming);
    if (t.pending.size) {
      this.activityEl.hidden = false;
      fill(this.activityEl, "Waiting for your approval above.");
    } else if (isBusy(t) && !streaming) {
      this.activityEl.hidden = false;
      fill(this.activityEl, h("span", { class: "dots" }, h("i"), h("i"), h("i")), t.activity ?? "Working…");
    } else this.activityEl.hidden = true;
  }

  async confirm(item, result) {
    item.decision = result;
    this.timeline.pending.delete(item.id);
    this.queue([item.id, "meta"]);
    try {
      await api(`/api/sessions/${this.session.id}/confirm`, { method: "POST", body: { toolUseId: item.id, result } });
    } catch (e) {
      item.decision = null;
      this.timeline.pending.add(item.id);
      this.queue([item.id, "meta"]);
      toast(e.message);
    }
  }

  async raiseBudget() {
    try {
      const r = await api(`/api/sessions/${this.session.id}/budget`, { method: "POST", body: { addUsd: 5 } });
      toast(`Limit raised to ${money(r.budgetCents)}. The agent will continue.`);
      this.refreshMeta();
    } catch (e) { toast(e.message); }
  }

  destroy() {
    this.destroyed = true;
    this.es?.close();
    if (this.raf) cancelAnimationFrame(this.raf);
  }
}

/* ------------------------------ item rendering ------------------------------ */

/** @param {any} item @param {ChatView | null} view null = read-only (thread viewer) */
function renderItem(item, view, agent = view?.agent) {
  switch (item.kind) {
    case "user":
      return h("div", { class: `msg-user${item.queued ? " queued" : ""}` },
        item.attachments.length ? h("div", { class: "msg-attachments" }, item.attachments.map((p) => h("span", { class: "attachment" }, h("span", { class: "n" }, p.split("/").pop())))) : null,
        h("div", { class: "bubble" }, item.text),
        item.local ? h("span", { class: "msg-meta" }, "Sending…") : item.queued ? h("span", { class: "msg-meta" }, "Queued") : null);

    case "agent":
      return h("div", { class: "msg-agent" }, avatar(agent),
        h("div", { class: "content" },
          h("div", { class: `md${item.streaming ? " cursor" : ""}`, html: renderMarkdown(item.text) }),
          item.interrupted && item.text ? h("div", { class: "interrupted-note" }, "(stopped before finishing)") : null));

    case "tool": {
      const d = describeTool(item.name, item.input);
      const waiting = item.permission === "ask" && !item.decision && !item.result;
      const state = item.result
        ? item.result.isError ? h("span", { class: "state err" }, icon("x"), item.decision === "deny" ? "Denied" : "Failed") : h("span", { class: "state ok" }, icon("check"), "Done")
        : waiting ? h("span", { class: "state wait" }, "Needs approval")
        : item.decision === "deny" ? h("span", { class: "state err" }, "Denied")
        : h("span", { class: "state" }, h("span", { class: "spin" }));
      const who = item.threadId && view ? view.timeline.threads.get(item.threadId)?.agentName : null;
      const input = item.name === "bash" && item.input.command ? item.input.command : JSON.stringify(item.input, null, 2);
      const result = item.result?.text ?? "";
      return h("div", { class: `tool${waiting ? " ask" : ""}` },
        h("details", { open: waiting ? true : null },
          h("summary", {}, icon(d.icon), h("span", { class: "label" }, d.label), who ? h("span", { class: "who" }, who) : null, h("span", { class: "summary" }, d.summary), state),
          h("div", { class: "body" },
            h("div", { class: "k" }, "Input"), h("pre", {}, input.length > 6000 ? `${input.slice(0, 6000)}\n…` : input),
            item.result ? [h("div", { class: "k" }, "Result"), h("pre", {}, result.length > 8000 ? `${result.slice(0, 8000)}\n…` : result || "(no output)")] : null)),
        waiting && view ? h("div", { class: "approval" },
          h("p", {}, `${who ?? agent?.name ?? "The agent"} wants to ${d.ask}. Allow it?`),
          h("button", { class: "btn", onclick: () => view.confirm(item, "deny") }, "Deny"),
          h("button", { class: "btn primary", onclick: () => view.confirm(item, "allow") }, "Allow")) : null);
    }

    case "delegation": {
      const lead = app.agents.find((a) => a.role === "lead");
      const other = app.byName.get(item.agentName) ?? { emoji: "🤖", color: "#64748b" };
      const [from, fromName, to, toName] = item.direction === "to"
        ? [lead, lead?.name ?? "Team Lead", other, item.agentName]
        : [other, item.agentName, lead, lead?.name ?? "Team Lead"];
      const long = item.text.length > 420;
      const box = h("div", { class: `delegation${long ? " clamped" : ""}` },
        h("div", { class: "route" }, avatar(from, "sm"), fromName, icon("arrow"), avatar(to, "sm"), toName,
          view && item.threadId ? h("button", { class: "link-btn", onclick: () => openThread(view, item.threadId, item.agentName) }, "View work") : null),
        h("div", { class: "md", html: renderMarkdown(item.text) }));
      if (long) {
        box.append(h("button", { class: "link-btn", onclick: (e) => { box.classList.remove("clamped"); e.currentTarget.remove(); } }, "Show all"));
      }
      return box;
    }

    case "workflow": {
      const label = item.status === "ended" ? (item.result === "completed" ? "Finished" : item.result === "stopped" ? "Stopped" : "Failed") : item.status === "paused" ? "Paused" : "Running";
      return h("div", { class: "workflow" },
        h("div", { class: "head" }, icon("workflow"), item.name, h("span", { class: `pill ${item.status === "ended" ? "ended" : "running"}` }, h("span", { class: "dot" }), label)),
        item.description ? h("p", {}, item.description) : null,
        item.phases.length ? h("ul", { class: "phases" }, item.phases.map((p) =>
          h("li", { class: p.state }, h("span", { class: "mark" }, p.state === "done" ? icon("check") : p.state === "running" ? h("span", { class: "spin" }) : "•"), p.name))) : null,
        item.error ? h("p", {}, item.error) : null);
    }

    case "notice":
      return h("div", { class: `notice ${item.level}` }, item.text,
        item.action === "budget" && view ? h("button", { class: "btn", onclick: () => view.raiseBudget() }, "Raise limit by $5") : null);

    default:
      return h("div");
  }
}

/* ---------------------------------- panel ----------------------------------- */

let panelTab = "files";

function openPanel(tab) {
  panelTab = tab;
  $("#panel").hidden = false;
  $("#app").classList.add("with-panel");
  renderPanel();
}

function closePanel() {
  $("#panel").hidden = true;
  $("#app").classList.remove("with-panel");
}

function renderPanel() {
  const panel = $("#panel");
  const view = app.chat;
  if (panel.hidden || !view?.session) return;
  const isLead = view.agent.role === "lead";
  if (!isLead) panelTab = "files";
  const tab = (id, label) => h("button", { class: "tab", role: "tab", "aria-selected": String(panelTab === id), onclick: () => { panelTab = id; renderPanel(); } }, label);

  let body;
  if (panelTab === "files") {
    body = view.files.length
      ? view.files.map((f) => {
          const url = `/api/files/${f.id}/content?name=${encodeURIComponent(f.filename)}`;
          const image = /^image\/(png|jpeg|gif|webp|svg\+xml)/.test(f.mime ?? "");
          return h("div", { class: "file-row" },
            h("div", {}, h("div", { class: "fname" }, f.filename), h("div", { class: "fmeta" }, `${bytes(f.size ?? 0)} · ${timeAgo(f.createdAt)}`)),
            f.downloadable ? h("a", { class: "icon-btn", href: url, download: f.filename, "aria-label": `Download ${f.filename}`, title: "Download" }, icon("download")) : null,
            image && f.downloadable ? h("img", { src: `${url}&inline=1`, alt: f.filename, loading: "lazy" }) : null);
        })
      : [h("p", { class: "panel-note" }, "Files the agent saves (reports, code, charts) will appear here for download.")];
  } else {
    const threads = new Map();
    for (const t of view.threadsInfo) if (t.parentThreadId) threads.set(t.id, { id: t.id, agentName: t.agentName, status: t.status });
    for (const [id, t] of view.timeline.threads) threads.set(id, { ...threads.get(id), ...t });
    const label = { running: "Working", idle: "Done", rescheduled: "Retrying", terminated: "Finished" };
    body = threads.size
      ? [...threads.values()].map((t) => {
          const a = app.byName.get(t.agentName) ?? { emoji: "🤖", color: "#64748b" };
          return h("button", { class: "thread-row", onclick: () => openThread(view, t.id, t.agentName) },
            avatar(a), h("span", { class: "text" }, h("span", { class: "name" }, t.agentName ?? "Agent"), h("span", { class: "sub" }, label[t.status] ?? t.status)),
            t.status === "running" ? h("span", { class: "spin" }) : null);
        })
      : [h("p", { class: "panel-note" }, "When the Team Lead hands work to a specialist, it shows up here. Click one to see what it did.")];
  }
  fill(panel, 
    h("div", { class: "panel-head" },
      h("div", { class: "tabs", role: "tablist" }, tab("files", "Files"), isLead ? tab("team", "Team") : null),
      h("button", { class: "icon-btn", "aria-label": "Close panel", onclick: closePanel }, icon("x"))),
    h("div", { class: "panel-body" }, body),
  );
}

/** Show what one teammate did (read-only). */
async function openThread(view, threadId, agentName) {
  const dialog = /** @type {HTMLDialogElement} */ ($("#thread-dialog"));
  const agent = app.byName.get(agentName) ?? { emoji: "🤖", color: "#64748b", name: agentName };
  fill($("#thread-dialog-title"), `${agent.emoji ?? ""} ${agentName}'s work`);
  const body = $("#thread-dialog-body");
  fill(body, h("p", { class: "panel-note" }, "Loading…"));
  if (!dialog.open) dialog.showModal();
  try {
    const events = await api(`/api/sessions/${view.session.id}/threads/${threadId}/events`);
    const t = createTimeline();
    for (const ev of events) applyEvent(t, ev);
    fill(body, ...(t.items.length ? t.items.map((i) => renderItem(i, null, agent)) : [h("p", { class: "panel-note" }, "Nothing here yet.")]));
  } catch (e) {
    fill(body, h("p", { class: "panel-note" }, e.message));
  }
}

/* ---------------------------------- router ---------------------------------- */

function parseRoute() {
  const [, kind, id] = location.hash.match(/^#\/(agent|session)\/([\w-]+)/) ?? [];
  if (kind === "agent") return { name: "agent", key: id };
  if (kind === "session") return { name: "session", id };
  return { name: "home" };
}

async function route() {
  setSidebar(false);
  const r = parseRoute();
  if (r.name === "session" && app.chat?.session?.id === r.id) return renderSidebar();
  app.chat?.destroy();
  app.chat = null;
  closePanel();

  if (r.name === "agent") {
    const agent = app.byKey.get(r.key);
    if (!agent) return void (location.hash = "#/");
    app.chat = new ChatView(agent, null);
  } else if (r.name === "session") {
    let entry = app.sessions.find((s) => s.id === r.id);
    if (!entry) {
      await loadSessions();
      entry = app.sessions.find((s) => s.id === r.id);
    }
    const agent = entry && app.byKey.get(entry.agentKey);
    if (!entry || !agent) {
      toast("That chat isn't available any more.");
      return void (location.hash = "#/");
    }
    app.chat = new ChatView(agent, { ...entry });
  } else {
    renderHome();
  }
  renderSidebar();
}

/* ----------------------------------- boot ----------------------------------- */

async function boot() {
  $("#open-sidebar").addEventListener("click", () => setSidebar(true));
  $("#close-sidebar").addEventListener("click", () => setSidebar(false));
  $("#scrim").addEventListener("click", () => setSidebar(false));
  $("#thread-dialog-close").addEventListener("click", () => $("#thread-dialog").close());
  $("#thread-dialog").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  try {
    const [config, agents, sessions] = await Promise.all([api("/api/config"), api("/api/agents"), api("/api/sessions")]);
    app.config = config;
    app.agents = [...agents.filter((a) => a.role === "lead"), ...agents.filter((a) => a.role !== "lead")];
    app.byKey = new Map(agents.map((a) => [a.key, a]));
    app.byName = new Map(agents.map((a) => [a.name, a]));
    app.sessions = sessions;
  } catch (e) {
    fill($("#view"), h("div", { class: "home" }, h("p", {}, `Could not reach the Agent Hub server: ${e.message}`)));
    return;
  }
  renderBanner();
  window.addEventListener("hashchange", route);
  await route();
}

boot();

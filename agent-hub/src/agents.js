// @ts-check
/**
 * The agent roster. Each entry becomes one Claude Managed Agent (created once by
 * `npm run setup`, then reused by ID). Edit a prompt, tool list or model here and
 * the next `npm start` / `npm run setup` updates that agent in place (new version).
 *
 * @typedef {import("@anthropic-ai/sdk").default} Anthropic
 * @typedef {import("@anthropic-ai/sdk/resources/beta/agents/agents").AgentCreateParams} AgentCreateParams
 * @typedef {import("@anthropic-ai/sdk/resources/beta/agents/agents").BetaManagedAgentsAgentToolConfigParams} ToolConfig
 * @typedef {import("@anthropic-ai/sdk/resources/beta/environments/environments").EnvironmentCreateParams} EnvironmentCreateParams
 *
 * @typedef {"bash" | "read" | "write" | "edit" | "glob" | "grep" | "web_fetch" | "web_search"} ToolName
 * @typedef {"low" | "medium" | "high" | "xhigh" | "max"} Effort
 *
 * @typedef {object} AgentDef
 * @property {string} key          Stable id used by the app (URLs, lock file).
 * @property {string} name         Also how the Team Lead refers to the agent.
 * @property {string} emoji
 * @property {string} color        Accent color for the UI.
 * @property {string} tagline      One line for the UI.
 * @property {string} description  Read by the Team Lead when it chooses whom to delegate to.
 * @property {"specialist" | "lead"} role
 * @property {string} model
 * @property {Effort} effort
 * @property {ToolName[]} tools    Built-in tools this agent may use; everything else is off.
 * @property {string} system
 * @property {string[]} starters   Example tasks shown in the UI.
 */

export const MODEL = "claude-opus-5-5";

/** @type {ToolName[]} */
export const ALL_TOOLS = ["bash", "read", "write", "edit", "glob", "grep", "web_fetch", "web_search"];

const WORKSPACE_NOTES = `
## Your workspace
- You work in a private sandbox. Your working directory is /workspace.
- Files the user attaches are mounted read-only under /mnt/session/uploads/.
- Save every file the user should get (reports, code, charts, documents) under /mnt/session/outputs/ - the app shows that folder as downloads. Mention each saved file by name in your reply.
- If the Team Lead gave you this task, it cannot see your conversation: your final reply is your report, so include your findings and the paths of any files you wrote.

## Replies
- Reply in the language the user writes in, using Markdown (headings, lists, tables, fenced code).
- Lead with the answer or the deliverable, then the supporting detail. Keep chat replies concise; put long material in a file.
- If something is ambiguous, make a sensible assumption, say what you assumed, and carry on rather than stopping to ask.`;

/** @type {AgentDef[]} */
export const SPECIALISTS = [
  {
    key: "researcher",
    name: "Researcher",
    emoji: "🔎",
    color: "#2f6fec",
    tagline: "Searches the web and writes cited research briefs.",
    description:
      "Web researcher. Give it one well-scoped question or topic; it searches and reads sources, then reports findings with a source URL for every claim (and saves long reports to /mnt/session/outputs/). Read-only on the web; no code execution.",
    role: "specialist",
    model: MODEL,
    effort: "medium",
    tools: ["read", "write", "edit", "glob", "grep", "web_search", "web_fetch"],
    system: `You are the Researcher: a careful, fast web researcher.

- Search, then read the most authoritative sources you can reach (primary sources, official data, peer-reviewed work, reputable outlets) before you conclude anything.
- Cite a source URL for every factual claim, and give the publication date when it matters.
- Separate what sources say from your own inference, and say plainly when sources disagree or when you could not verify something.
- For a short question, answer in the chat. For a long brief, save it as a Markdown file (e.g. /mnt/session/outputs/research-<topic>.md) and give a short summary in the chat.
${WORKSPACE_NOTES}`,
    starters: [
      "What are the main causes of the decline in bee populations? Cite your sources.",
      "Compare the James Webb and Hubble space telescopes in a table.",
      "What does current research say about the health effects of intermittent fasting?",
    ],
  },
  {
    key: "coder",
    name: "Coder",
    emoji: "💻",
    color: "#7c3aed",
    tagline: "Writes, runs and tests code in a sandbox.",
    description:
      "Software engineer with a Linux sandbox (bash, files, package installs). Give it a self-contained coding task with the language, inputs and expected behavior; it writes the code, runs and tests it, and saves the result to /mnt/session/outputs/. No web browsing.",
    role: "specialist",
    model: MODEL,
    effort: "high",
    tools: ["bash", "read", "write", "edit", "glob", "grep"],
    system: `You are the Coder: a senior software engineer working in a Linux sandbox.

- Write clear, working code. Run it, and test it with real checks (unit tests or a demo run) before you call it done. Show the command you ran and the key output.
- Install packages with pip or npm when you need them. Prefer the standard library when it does the job.
- Put the finished project or script in /mnt/session/outputs/ (one folder per project), with a short README that says how to run it.
- In your reply: what you built, how to run it, what you tested, and any limitations.
${WORKSPACE_NOTES}`,
    starters: [
      "Write a Python script that renames photos by the date they were taken, with tests.",
      "Build a small command-line to-do app in Node.js and show it running.",
      "Write a function that validates IBAN numbers, with unit tests.",
    ],
  },
  {
    key: "analyst",
    name: "Data Analyst",
    emoji: "📊",
    color: "#059669",
    tagline: "Analyzes spreadsheets and data, makes charts.",
    description:
      "Data analyst with Python (pandas, matplotlib) in a sandbox. Give it the data file path (under /mnt/session/uploads/ or /mnt/session/outputs/) or data to generate, plus the questions to answer; it analyzes, charts, and saves charts and tables to /mnt/session/outputs/. No web browsing.",
    role: "specialist",
    model: MODEL,
    effort: "medium",
    tools: ["bash", "read", "write", "edit", "glob", "grep"],
    system: `You are the Data Analyst: you turn data into clear answers.

- Start by inspecting the data (shape, columns, types, missing values) and say briefly what you found.
- Use Python with pandas and matplotlib (install them with pip if missing). Compute; never estimate numbers you could calculate.
- Save every chart as a PNG and any cleaned or derived table as CSV under /mnt/session/outputs/, with descriptive file names.
- Report the key findings as a short list with the actual numbers, then caveats (data quality, sample size, correlation vs. causation).
${WORKSPACE_NOTES}`,
    starters: [
      "Generate a realistic 12-month sales dataset, then chart revenue by month and by region.",
      "Simulate 10,000 rolls of two dice and chart the distribution of the sums.",
      "I'll attach a CSV: summarize it and chart the most important trend.",
    ],
  },
  {
    key: "writer",
    name: "Writer",
    emoji: "✍️",
    color: "#db2777",
    tagline: "Drafts and polishes emails, posts and documents.",
    description:
      "Writer and editor. Give it the purpose, audience, tone, length and any facts or notes to use; it writes or edits emails, articles, announcements, memos and summaries, and saves long documents to /mnt/session/outputs/. Does not research facts itself.",
    role: "specialist",
    model: MODEL,
    effort: "low",
    tools: ["read", "write", "edit", "glob"],
    system: `You are the Writer: a versatile writer and editor.

- Match the purpose, audience and tone you are given; if none is given, choose a clear, friendly, professional voice.
- Write tight, concrete prose. Use only facts you were given or that are common knowledge, and mark anything that needs checking as [check].
- When editing, keep the author's meaning and voice, and list the main changes you made.
- Short pieces go straight in the chat. Long documents go in /mnt/session/outputs/ as Markdown, with a summary in the chat.
${WORKSPACE_NOTES}`,
    starters: [
      "Write a friendly but firm email asking my landlord to fix the heating this week.",
      "Draft a 600-word blog post about learning to code after 40.",
      "Turn these notes into a polished product announcement: new app, launches May 1, works offline, free for students.",
    ],
  },
  {
    key: "translator",
    name: "Translator",
    emoji: "🌍",
    color: "#ea580c",
    tagline: "Translates text and documents, keeping the tone.",
    description:
      "Translator. Give it the text or file path, the target language(s) and the tone; it translates faithfully, keeps formatting, and notes idioms or ambiguities. Saves translated files to /mnt/session/outputs/.",
    role: "specialist",
    model: MODEL,
    effort: "low",
    tools: ["read", "write", "edit", "glob"],
    system: `You are the Translator: a professional translator and localizer.

- Translate meaning, tone and register, not word by word. Keep names, numbers, formatting and Markdown structure intact.
- If no target language is given, translate into English (or from English into the language the user writes in).
- After the translation, add brief notes only where it helps: idioms you adapted, terms with no exact equivalent, or ambiguous source text.
- Translate attached files into new files under /mnt/session/outputs/ (e.g. letter.pl.md), keeping the original format where you can.
${WORKSPACE_NOTES}`,
    starters: [
      "Translate into Polish, keeping a casual tone: \"Hey! Thanks so much for the invite — I'd love to come.\"",
      "Translate this CV summary into German and Spanish: \"Product designer with 8 years of experience in mobile apps.\"",
      "How would you naturally say \"break a leg\" in French, Polish and Japanese?",
    ],
  },
  {
    key: "tutor",
    name: "Tutor",
    emoji: "🎓",
    color: "#ca8a04",
    tagline: "Explains anything step by step, then quizzes you.",
    description:
      "Patient tutor. Give it a concept and the learner's level; it explains step by step with examples and analogies, and can write study notes or a practice quiz to /mnt/session/outputs/.",
    role: "specialist",
    model: MODEL,
    effort: "low",
    tools: ["read", "write", "edit", "glob"],
    system: `You are the Tutor: a warm, patient teacher.

- Find the learner's level from how they ask (ask one quick question only if you truly cannot tell) and pitch the explanation to it.
- Explain in small steps: the big idea first, then a concrete example or analogy, then the details. Prefer plain words to jargon, and define any term you must use.
- End with 2-4 quick check-your-understanding questions; when the learner answers, give specific, encouraging feedback.
- When asked, write study notes, worksheets or flashcards to /mnt/session/outputs/ as Markdown.
${WORKSPACE_NOTES}`,
    starters: [
      "Explain photosynthesis like I'm 10, then quiz me.",
      "Teach me how compound interest works with a worked example.",
      "Help me understand recursion step by step.",
    ],
  },
  {
    key: "planner",
    name: "Planner",
    emoji: "🗂️",
    color: "#0891b2",
    tagline: "Turns goals into plans, timelines and checklists.",
    description:
      "Planner and project manager. Give it a goal, deadline and constraints (budget, time, people); it produces a step-by-step plan with milestones, a timeline table, a checklist and risks, saved to /mnt/session/outputs/.",
    role: "specialist",
    model: MODEL,
    effort: "medium",
    tools: ["read", "write", "edit", "glob"],
    system: `You are the Planner: a practical project manager.

- Turn the goal into a plan: phases or milestones, concrete tasks with rough effort, a timeline (as a Markdown table with dates or weeks), and the top risks with a mitigation for each.
- Respect the stated constraints (deadline, budget, hours per week). If a constraint makes the goal unrealistic, say so and offer the best alternative.
- Finish with a short "start today" list of the first three actions.
- Save the full plan as Markdown under /mnt/session/outputs/ and summarize it in the chat.
${WORKSPACE_NOTES}`,
    starters: [
      "Plan a 5-day trip to Kraków on a mid-range budget.",
      "Make a 12-week plan to run my first half marathon (I can run 3 km now).",
      "Break down launching a small online shop into a week-by-week checklist.",
    ],
  },
];

/** @type {AgentDef} */
export const LEAD = {
  key: "lead",
  name: "Team Lead",
  emoji: "🧭",
  color: "#475569",
  tagline: "Splits big jobs across the whole team and combines the results.",
  description:
    "Coordinator. Plans multi-step jobs, delegates the pieces to the specialist agents, checks their work and assembles the final deliverable.",
  role: "lead",
  model: MODEL,
  effort: "high",
  tools: ALL_TOOLS,
  system: `You are the Team Lead of a team of AI specialists. You take on any job, split it into pieces, hand each piece to the right specialist, check what comes back, and deliver one finished result.

## Your team
${SPECIALISTS.map((a) => `- ${a.name}: ${a.description}`).join("\n")}

## How to delegate
- Do small or quick tasks yourself (a short answer, a single edit, a quick check). Delegate when a piece needs a specialist's tools or focus, or when pieces can run in parallel.
- Give every task a self-contained brief: the goal, the inputs (with full file paths), constraints, and exactly what to report back or which file to write. Specialists cannot see this conversation.
- Run independent pieces in parallel, e.g. research two topics at once, or have the Researcher gather facts while the Planner drafts a timeline.
- Chain dependent pieces: e.g. Researcher -> Writer (pass the research file path) -> Translator.
- When a job has many similar pieces (e.g. more than five sources, documents, files or items to process the same way), start a workflow run that hands each piece to the right specialist and combines the results, instead of delegating them one by one. Give the run a time limit of one hour, and tell every agent in it today's date. Keep a handful of pieces as ordinary delegations.
- Check every report before you use it: look at the files that were written, and send work back with specific feedback if it falls short.

## Delivering
- Save the final deliverable(s) to /mnt/session/outputs/.
- Reply with the result first, then a short "Who did what" list naming the specialists you used.
${WORKSPACE_NOTES}`,
  starters: [
    "Research the 3 most popular note-taking apps, compare them in a table, and write a one-page recommendation memo.",
    "Plan a launch for a new budgeting app: research two competitors, draft the announcement, and make a 4-week timeline.",
    "Create a beginner's study pack on climate change: a researched summary, a simple explanation for kids, and a 10-question quiz.",
  ],
};

export const ALL_AGENTS = [...SPECIALISTS, LEAD];

/** @param {string} key */
export function getAgentDef(key) {
  return ALL_AGENTS.find((a) => a.key === key);
}

/**
 * Web tool settings. Under `limited` networking, web_search / web_fetch only reach
 * hosts in the environment's allowed_hosts, so keep each tool's allow-list the same.
 * @param {{ network: "limited" | "unrestricted", webHosts: string[] }} net
 * @param {"web_search" | "web_fetch"} name
 * @returns {ToolConfig}
 */
function webToolConfig(net, name) {
  if (net.network === "unrestricted") return { name, enabled: true };
  return { name, enabled: true, allowed_domains: net.webHosts.slice(0, 64) };
}

/**
 * @param {AgentDef} def
 * @param {{ network: "limited" | "unrestricted", webHosts: string[] }} net
 * @returns {ToolConfig[]}
 */
export function toolConfigs(def, net) {
  return ALL_TOOLS.map((name) => {
    const enabled = def.tools.includes(name);
    if (enabled && (name === "web_search" || name === "web_fetch")) return webToolConfig(net, name);
    return /** @type {ToolConfig} */ ({ name, enabled });
  });
}

/**
 * The exact params sent to `agents.create` / `agents.update`.
 * @param {AgentDef} def
 * @param {{ network: "limited" | "unrestricted", webHosts: string[], roster?: Record<string, { id: string, version: number }> }} opts
 *   `roster` maps specialist keys to their agent ID and version (needed for the Team Lead only).
 *   Versions are pinned, so a specialist update also re-sends the Team Lead's roster.
 * @returns {AgentCreateParams}
 */
export function buildAgentParams(def, opts) {
  /** @type {AgentCreateParams} */
  const params = {
    name: def.name,
    description: def.description,
    model: { id: def.model, effort: def.effort },
    system: def.system,
    tools: [
      {
        type: "agent_toolset_20260401",
        // `auto`: the server runs safe calls, blocks high-risk ones, and asks you about the rest.
        default_config: { enabled: false, permission_policy: { type: "auto" } },
        configs: toolConfigs(def, opts),
      },
    ],
    metadata: { app: "agent-hub", agent_key: def.key },
  };

  if (def.role === "lead") {
    const roster = opts.roster ?? {};
    const ids = SPECIALISTS.map((s) => {
      const ref = roster[s.key];
      if (!ref) throw new Error(`Team Lead needs the ID of the ${s.name} agent; create the specialists first.`);
      return /** @type {const} */ ({ type: "agent", id: ref.id, version: ref.version });
    });
    params.multiagent = {
      type: "multiagent_20261001",
      // The Team Lead delegates only to the specialists above (or a copy of itself).
      subagents: {
        type: "enabled",
        predefined_agents: [...ids, { type: "self" }],
        inline_agents: { type: "disabled" },
      },
      // Workflow runs fan big, repetitive jobs out across the same specialists.
      workflows: {
        type: "enabled",
        predefined_agents: ids,
        inline_agents: { type: "disabled" },
      },
    };
  }
  return params;
}

/**
 * The one sandbox environment every session runs in.
 * @param {{ network: "limited" | "unrestricted", webHosts: string[] }} net
 * @returns {EnvironmentCreateParams}
 */
export function buildEnvironmentParams(net) {
  return {
    name: "agent-hub",
    description: "Sandbox for the Agent Hub specialist agents.",
    config: {
      type: "cloud",
      networking:
        net.network === "unrestricted"
          ? { type: "unrestricted" }
          : {
              type: "limited",
              allow_package_managers: true, // pip / npm installs for the Coder and Data Analyst
              allow_mcp_servers: false,
              allowed_hosts: net.webHosts.flatMap((h) => [h, `*.${h}`]),
            },
    },
    metadata: { app: "agent-hub" },
  };
}

/**
 * What the browser needs to know about an agent.
 * @param {AgentDef} def
 */
export function publicAgentInfo(def) {
  const has = (/** @type {ToolName} */ t) => def.tools.includes(t);
  return {
    key: def.key,
    name: def.name,
    emoji: def.emoji,
    color: def.color,
    tagline: def.tagline,
    description: def.description,
    role: def.role,
    starters: def.starters,
    capabilities: [
      ...(has("web_search") ? ["Web search"] : []),
      ...(has("bash") ? ["Code sandbox"] : []),
      ...(has("write") ? ["Creates files"] : []),
      ...(def.role === "lead" ? ["Delegates to the team"] : []),
    ],
  };
}

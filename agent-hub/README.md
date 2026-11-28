# Agent Hub

**A team of AI agents for different tasks.** Pick a specialist for a focused job, or hand a big job to the **Team Lead**, which splits it across the whole team and combines the results.

Built on [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview). Every agent works in its own cloud sandbox, where it can run code, read and write files, and search the web.

<img src="docs/home.png" alt="Agent Hub home screen listing the Team Lead and seven specialist agents" width="860">

## The team

| Agent | What it does | Tools |
|---|---|---|
| 🧭 **Team Lead** | Plans multi-step jobs, delegates the pieces to the specialists (in parallel where it can), checks their work and delivers one result | Delegation, workflow runs, web, sandbox |
| 🔎 **Researcher** | Searches the web and writes research briefs, with a source for every claim | Web search and fetch, files |
| 💻 **Coder** | Writes, runs and tests code | Linux sandbox, package installs |
| 📊 **Data Analyst** | Analyzes the spreadsheets you attach, and makes charts | Python (pandas, matplotlib) |
| ✍️ **Writer** | Drafts and edits emails, posts, memos and documents | Files |
| 🌍 **Translator** | Translates text and documents while keeping the tone | Files |
| 🎓 **Tutor** | Explains things step by step, then quizzes you | Files |
| 🗂️ **Planner** | Turns goals into plans, timelines and checklists | Files |

Each agent has its own instructions, model settings and tools, all in one file: [`src/agents.js`](src/agents.js).

<img src="docs/team.png" alt="A Team Lead chat: briefs sent to the Researcher and the Writer, their reports, and the Team panel" width="860">

## Quick start

You need Node.js 20.12 or newer.

```bash
cd agent-hub
npm install
npm run demo        # try it without an API key: replies are samples
```

Open http://localhost:8787.

**To use the real agents**, add your Anthropic API key:

```bash
cp .env.example .env     # then put your key in ANTHROPIC_API_KEY=
npm start
```

On its first start, Agent Hub creates the agents and their sandbox environment in your Anthropic account. This takes a few seconds, and the IDs are saved in `data/agent-hub.lock.json`. Every chat after that reuses them. If you have signed in with the `ant` CLI (`ant auth login`), you can skip the key: the SDK finds that login on its own.

## What you can do

- **Chat with any agent.** Each agent page shows example tasks to start from.
- **Attach files.** Click the paperclip or drop files onto the chat. They're mounted in the agent's sandbox at `/mnt/session/uploads/`.
- **Download results.** Anything an agent saves to `/mnt/session/outputs/` appears under **Files**, with previews for images.
- **Watch the team work.** In Team Lead chats, each brief and report appears in the chat. **Team** lists the teammates, and **View work** opens everything one of them did.
- **Stay in control.** Each tool call is checked by the server. Safe calls run, high-risk calls are blocked, and anything uncertain waits for you to choose **Allow** or **Deny**. **Stop** (■) interrupts the agent at any time.
- **Pick up where you left off.** Chats are listed in the sidebar, and reopening one replays its full history.

<img src="docs/approval.png" alt="The Coder waiting for approval before running a command" width="860">

## Costs and limits

Claude Managed Agents is **in beta**. A chat is billed for model tokens (all agents use Claude Opus 5.5) and web searches, plus session runtime ($0.08 per hour while the sandbox is active).

- **Every chat has a spending cap**: $3 for a specialist chat and $10 for a Team Lead chat, which covers the whole team. The cap is shown in the header. When a chat reaches it, the agent pauses, and **Raise limit by $5** lets it continue. You can change the defaults in `.env`.
- **The Team Lead can start workflow runs.** For big, repetitive jobs (for example, many sources or files handled the same way), it can run many specialists in parallel phases in the background. Every agent in a run uses tokens, which the chat's cap covers. To turn workflow runs off, change `workflows` to `{ type: "disabled" }` in `buildAgentParams` in `src/agents.js`.
- To lower costs, switch some specialists to `claude-sonnet-5-5` or `claude-haiku-5-5` in `src/agents.js`, or lower their `effort`.
- **Sessions stay in your Anthropic account** until you delete them, which also makes them useful for debugging. **Remove from list** in the sidebar only hides a chat here. The ↗ button in a chat opens its full trace in the Claude Console.

## Web access

By default the sandbox uses **limited** networking:

- Package installs (pip, npm) work.
- The Researcher and Team Lead can only search and read a list of reference sites: Wikipedia, arXiv, GitHub, MDN, WHO, NIH, NASA, Reuters, AP, BBC and a few others. The full list is in `src/config.js`.

To allow more sites, add them to `.env`:

```bash
AGENT_HUB_ALLOWED_HOSTS=example.com,docs.example.org
```

To let the agents reach any site, set `AGENT_HUB_NETWORK=unrestricted`. Be aware that this gives the **whole sandbox** full internet access, not just the web search tools. Don't attach files there that you wouldn't want to leave your control. After changing either setting, restart: the next start updates the environment.

## Customize the team

Everything about the agents is in [`src/agents.js`](src/agents.js): name, emoji, instructions (`system`), `model`, `effort`, `tools` and example tasks.

- **Change an agent:** edit its entry and restart. The agent is updated in place as a new version, and chats already running keep their version.
- **Add an agent:** add an entry to `SPECIALISTS`. It shows up in the app, and the Team Lead can delegate to it automatically. The Team Lead picks agents by their `description`, so describe what the agent is good at and what to give it.
- **Tools** are the built-in Managed Agents tools: `bash`, `read`, `write`, `edit`, `glob`, `grep`, `web_search` and `web_fetch`. Any tool not listed for an agent is off.

## Configuration

| Variable | Default | |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | Without credentials, Agent Hub runs in demo mode |
| `AGENT_HUB_BUDGET_USD` | `3` | Spending cap per specialist chat |
| `AGENT_HUB_TEAM_BUDGET_USD` | `10` | Spending cap per Team Lead chat |
| `AGENT_HUB_NETWORK` | `limited` | `limited` or `unrestricted` (see [Web access](#web-access)) |
| `AGENT_HUB_ALLOWED_HOSTS` | none | Extra sites for limited networking, comma-separated |
| `ANTHROPIC_WORKSPACE_ID` | `default` | Used in Console trace links |
| `AGENT_HUB_DEMO` | auto | `1` forces demo mode, `0` turns it off |
| `PORT` / `HOST` | `8787` / `127.0.0.1` | |

## How it works

```
browser ──HTTP/SSE──▶ src/server.js ──Anthropic SDK──▶ Claude Managed Agents
 (public/)            holds your API key               agents · sessions · sandboxes
```

- **Agents are created once** (`npm run setup`, which also runs on every start) and reused by ID. Setup only calls the API for agents whose definition changed.
- **Each chat is a session** pinned to an agent version, with its own sandbox and a spending cap.
- **Live streaming:** the server opens the session's event stream, replays the history and relays everything to the browser, including word-by-word text. If the connection drops, reconnecting replays the history without losing or duplicating events.
- **The Team Lead** is a multi-agent coordinator whose roster is the seven specialists (plus copies of itself). Its delegations, the specialists' reports, and any workflow runs come through on the same stream.
- **Demo mode** (`src/demo-client.js`) stands in for the API with the same event shapes, so the app and its tests run offline.

## Security notes

- Your API key stays on the server. By default it only listens on `localhost`, and it refuses requests from other websites or host names. Don't expose it to a network unless you put authentication in front of it.
- Agent output is treated as untrusted. Markdown is sanitized, and downloaded files are served with a sandboxing Content-Security-Policy.

## Tests

```bash
npm test            # unit + API tests (offline, demo client)
npm run typecheck   # checks the server code against the Anthropic SDK's types
npm run e2e         # drives the UI in a headless browser (needs Playwright)
```

## Project structure

```
agent-hub/
├── src/
│   ├── agents.js        # the team: prompts, tools, models, Team Lead roster
│   ├── setup.js         # creates/updates the environment and agents (npm run setup)
│   ├── server.js        # web server, JSON API, event-stream relay
│   ├── config.js        # settings from .env
│   ├── client.js        # real Anthropic client, or the demo one
│   ├── demo-client.js   # offline stand-in for demo mode and tests
│   └── session-index.js # the sidebar's chat list
├── public/              # the web app (no build step)
│   ├── js/app.js        # UI
│   ├── js/timeline.js   # turns the event stream into chat items
│   └── styles.css
├── test/
└── docs/                # screenshots
```

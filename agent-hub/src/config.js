// @ts-check
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Load agent-hub/.env if present (Node 20.12+ has this built in, no dotenv needed).
const envFile = path.join(ROOT, ".env");
if (fs.existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch (err) {
    console.warn(`Could not read ${envFile}: ${/** @type {Error} */ (err).message}`);
  }
}

/** @param {string | undefined} value @param {number} fallback */
function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * Reference sites the Researcher (and the Team Lead) may search and read while the
 * environment uses `limited` networking. Add your own with AGENT_HUB_ALLOWED_HOSTS,
 * or set AGENT_HUB_NETWORK=unrestricted to let the web tools reach any site.
 */
export const DEFAULT_WEB_HOSTS = [
  "wikipedia.org",
  "wikimedia.org",
  "britannica.com",
  "arxiv.org",
  "github.com",
  "githubusercontent.com",
  "stackoverflow.com",
  "stackexchange.com",
  "developer.mozilla.org",
  "python.org",
  "nodejs.org",
  "who.int",
  "nih.gov",
  "nasa.gov",
  "worldbank.org",
  "europa.eu",
  "bbc.co.uk",
  "reuters.com",
  "apnews.com",
];

const network = process.env.AGENT_HUB_NETWORK === "unrestricted" ? "unrestricted" : "limited";
const extraHosts = (process.env.AGENT_HUB_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim().toLowerCase().replace(/^\*\./, ""))
  .filter(Boolean);

function hasCredentials() {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return true;
  if (process.env.ANTHROPIC_PROFILE || process.env.ANTHROPIC_FEDERATION_RULE_ID) return true;
  // `ant auth login` stores a profile here, and the SDK picks it up automatically.
  return fs.existsSync(path.join(os.homedir(), ".config", "anthropic"));
}

const demoFlag = process.env.AGENT_HUB_DEMO;
const demo = demoFlag === "1" || demoFlag === "true" || (demoFlag !== "0" && !hasCredentials());

export const config = {
  port: num(process.env.PORT, 8787),
  host: process.env.HOST || "127.0.0.1",
  dataDir: process.env.AGENT_HUB_DATA_DIR || path.join(ROOT, "data"),
  demo,
  network: /** @type {"limited" | "unrestricted"} */ (network),
  webHosts: [...new Set([...DEFAULT_WEB_HOSTS, ...extraHosts])],
  /** Per-session spend caps in US dollars. The Team Lead's covers its whole crew. */
  specialistBudgetUsd: num(process.env.AGENT_HUB_BUDGET_USD, 3),
  teamBudgetUsd: num(process.env.AGENT_HUB_TEAM_BUDGET_USD, 10),
  /** Console workspace for trace links ("default" unless your key lives elsewhere). */
  workspace: process.env.ANTHROPIC_WORKSPACE_ID || "default",
  maxUploadBytes: 100 * 1024 * 1024,
};

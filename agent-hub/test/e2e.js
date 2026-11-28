// Browser walkthrough in demo mode: starts its own server, drives the UI with
// Playwright, and fails on any page error. `npm run e2e -- --screenshots` also
// refreshes the README screenshots in docs/.
//
//   npm run e2e
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = process.argv.includes("--screenshots") ? path.join(ROOT, "docs") : null;
const PORT = 8790 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/`;

const server = spawn(process.execPath, ["src/server.js"], {
  cwd: ROOT,
  env: { ...process.env, AGENT_HUB_DEMO: "1", PORT: String(PORT), AGENT_HUB_DEMO_SPEED: SHOTS ? "1" : "0.3" },
  stdio: ["ignore", "pipe", "inherit"],
});
await new Promise((resolve, reject) => {
  server.stdout.on("data", (d) => String(d).includes("running at") && resolve());
  server.on("exit", (code) => reject(new Error(`server exited (${code})`)));
});

const errors = [];
const browser = await chromium.launch();
const step = (msg) => console.log(`  ✓ ${msg}`);

/** @param {import("playwright").Page} page @param {string} name */
async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto(BASE);
  await page.waitForSelector(".agent-card");
  if ((await page.locator(".agent-card").count()) !== 8) throw new Error("expected 8 agent cards");
  step("home lists all 8 agents");
  await shot(page, "home");

  // A specialist, with a tool call that needs approval.
  await page.click('a.agent-card[href="#/agent/coder"]');
  await page.click(".starter >> nth=1");
  await page.click(".send-btn:not(.stop)");
  await page.waitForSelector(".approval .btn.primary", { timeout: 20000 });
  step("Coder asks for approval before running a command");
  await shot(page, "approval");
  await page.click(".approval .btn.primary");
  await page.waitForFunction(() => document.querySelector(".topbar .pill")?.textContent.includes("Ready") && document.querySelector(".msg-agent"), null, { timeout: 30000 });
  await page.click('.topbar-actions .btn:has-text("Files")');
  await page.waitForSelector(".file-row", { timeout: 10000 });
  step("Coder replies and its file appears in the Files panel");

  // The Team Lead delegates to the specialists.
  await page.goto(`${BASE}#/agent/lead`);
  await page.waitForSelector(".starter");
  await page.click(".starter >> nth=0");
  await page.click(".send-btn:not(.stop)");
  await page.waitForFunction(() => document.querySelectorAll(".delegation").length >= 4, null, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector(".topbar .pill")?.textContent.includes("Ready"), null, { timeout: 30000 });
  await page.click('.topbar-actions .btn:has-text("Team")');
  await page.waitForSelector(".thread-row");
  step("Team Lead delegates to the Researcher and the Writer");
  await page.waitForTimeout(300);
  await shot(page, "team");
  await page.click(".thread-row >> nth=0");
  await page.waitForSelector("#thread-dialog[open] .tool", { timeout: 10000 });
  step("a teammate's own work can be opened");
  await page.click("#thread-dialog-close");

  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll(".delegation").length >= 4, null, { timeout: 15000 });
  if ((await page.locator(".msg-user").count()) !== 1) throw new Error("history replayed with duplicates");
  step("reloading replays the chat history once");

  // Phone layout and dark mode.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 3 : 1, colorScheme: "dark", isMobile: true, hasTouch: true });
  const m = await phone.newPage();
  m.on("pageerror", (e) => errors.push(String(e)));
  await m.goto(`${BASE}#/agent/analyst`);
  await m.waitForSelector(".starter");
  if (await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) throw new Error("horizontal scroll on a phone");
  await m.click(".starter >> nth=0");
  await m.click(".send-btn:not(.stop)");
  await m.waitForFunction(() => document.querySelector(".topbar .pill")?.textContent.includes("Ready") && document.querySelector(".msg-agent"), null, { timeout: 30000 });
  step("phone layout (dark mode) works without horizontal scroll");

  if (errors.length) throw new Error(`page errors:\n${errors.join("\n")}`);
  console.log("e2e passed");
} catch (err) {
  console.error(`e2e failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
}

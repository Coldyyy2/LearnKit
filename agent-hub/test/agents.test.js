import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_AGENTS, ALL_TOOLS, LEAD, SPECIALISTS, buildAgentParams, buildEnvironmentParams, publicAgentInfo } from "../src/agents.js";

const limited = { network: "limited", webHosts: ["wikipedia.org", "who.int"] };
const roster = Object.fromEntries(SPECIALISTS.map((s, i) => [s.key, { id: `agent_${s.key}`, version: i + 1 }]));

test("agents have unique keys and names, and complete metadata", () => {
  assert.equal(new Set(ALL_AGENTS.map((a) => a.key)).size, ALL_AGENTS.length);
  assert.equal(new Set(ALL_AGENTS.map((a) => a.name)).size, ALL_AGENTS.length);
  for (const a of ALL_AGENTS) {
    assert.ok(a.system.length > 200, `${a.key} has a real system prompt`);
    assert.ok(a.description.length > 40, `${a.key} has a description the Team Lead can use`);
    assert.ok(a.starters.length >= 3, `${a.key} has starter tasks`);
    assert.equal(a.model, "claude-opus-5-5");
    for (const t of a.tools) assert.ok(ALL_TOOLS.includes(t), `${a.key}: unknown tool ${t}`);
  }
});

test("every built-in tool is listed explicitly, and only the agent's tools are on", () => {
  for (const def of SPECIALISTS) {
    const params = buildAgentParams(def, limited);
    const toolset = params.tools[0];
    assert.equal(toolset.type, "agent_toolset_20260401");
    assert.equal(toolset.default_config.enabled, false);
    assert.deepEqual(toolset.default_config.permission_policy, { type: "auto" });
    assert.deepEqual(toolset.configs.map((c) => c.name).sort(), [...ALL_TOOLS].sort());
    for (const c of toolset.configs) assert.equal(c.enabled, def.tools.includes(c.name), `${def.key}.${c.name}`);
    assert.equal(params.multiagent, undefined, "specialists cannot have their own team");
  }
});

test("web tools follow the networking mode", () => {
  const researcher = SPECIALISTS.find((s) => s.key === "researcher");
  const lim = buildAgentParams(researcher, limited).tools[0].configs.find((c) => c.name === "web_search");
  assert.deepEqual(lim.allowed_domains, ["wikipedia.org", "who.int"]);
  const open = buildAgentParams(researcher, { network: "unrestricted", webHosts: [] }).tools[0].configs.find((c) => c.name === "web_search");
  assert.equal(open.allowed_domains, undefined);

  const coder = SPECIALISTS.find((s) => s.key === "coder");
  const off = buildAgentParams(coder, limited).tools[0].configs.filter((c) => c.name.startsWith("web_"));
  assert.ok(off.every((c) => c.enabled === false), "the Coder has no web access");
});

test("the Team Lead rosters every specialist, pinned by version, with workflows on", () => {
  const params = buildAgentParams(LEAD, { ...limited, roster });
  const m = params.multiagent;
  assert.equal(m.type, "multiagent_20261001");
  assert.equal(m.subagents.type, "enabled");
  assert.deepEqual(m.subagents.inline_agents, { type: "disabled" });
  assert.deepEqual(m.subagents.predefined_agents.at(-1), { type: "self" });
  assert.deepEqual(
    m.subagents.predefined_agents.slice(0, -1),
    SPECIALISTS.map((s) => ({ type: "agent", id: roster[s.key].id, version: roster[s.key].version })),
  );
  assert.equal(m.workflows.type, "enabled");
  assert.equal(m.workflows.predefined_agents.length, SPECIALISTS.length);
  assert.ok(m.subagents.predefined_agents.length <= 20, "roster limit");
  assert.match(LEAD.system, /workflow run/, "the system prompt says when to start a workflow run");
  for (const s of SPECIALISTS) assert.ok(LEAD.system.includes(s.name), `Team Lead knows about ${s.name}`);
});

test("the Team Lead cannot be built before its specialists exist", () => {
  assert.throws(() => buildAgentParams(LEAD, limited), /create the specialists first/);
});

test("environment networking", () => {
  const env = buildEnvironmentParams(limited);
  assert.equal(env.config.type, "cloud");
  assert.equal(env.config.networking.type, "limited");
  assert.equal(env.config.networking.allow_package_managers, true);
  assert.deepEqual(env.config.networking.allowed_hosts, ["wikipedia.org", "*.wikipedia.org", "who.int", "*.who.int"]);
  assert.deepEqual(buildEnvironmentParams({ network: "unrestricted", webHosts: [] }).config.networking, { type: "unrestricted" });
});

test("public info hides prompts", () => {
  const info = publicAgentInfo(LEAD);
  assert.equal(info.system, undefined);
  assert.ok(info.capabilities.includes("Delegates to the team"));
});

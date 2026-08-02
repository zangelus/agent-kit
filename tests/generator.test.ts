import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { installRoots, renderAgent, type AgentDefinition } from "../scripts/lib.js";

const agent: AgentDefinition = {
  name: "reviewer",
  description: "Reviews changes for material problems.",
  capabilities: ["read", "search", "execute"],
  skills: ["code-review"],
  instructions: ["Report evidence-backed findings."]
};

test("renders a read-only Codex agent", () => {
  const result = renderAgent("codex", agent);
  assert.match(result, /sandbox_mode = "read-only"/);
  assert.match(result, /name = "reviewer"/);
});

test("renders Claude tools and preloaded skills", () => {
  const result = renderAgent("claude", agent);
  assert.match(result, /  - Grep/);
  assert.match(result, /skills:\n  - code-review/);
});

test("renders a portable Copilot profile", () => {
  const result = renderAgent("copilot", agent);
  assert.match(result, /^---\nname: reviewer/m);
  assert.match(result, /Report evidence-backed findings/);
});

test("resolves project installation paths", () => {
  const target = path.resolve("example-project");
  assert.equal(installRoots("codex", "project", target).skills, path.join(target, ".agents", "skills"));
  assert.equal(installRoots("claude", "project", target).agents, path.join(target, ".claude", "agents"));
  assert.equal(installRoots("copilot", "project", target).agents, path.join(target, ".github", "agents"));
});

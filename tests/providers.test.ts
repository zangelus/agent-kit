import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { inspectProviders, loadToolkit, type AgentDefinition } from "../scripts/lib.js";

interface ProviderPolicy {
  path: string;
  skills: Array<string | { name: string; installAs?: string }>;
  agents: Array<{ name: string; path: string; installAs?: string }>;
}

interface TestPolicy {
  name: string;
  version: string;
  vendors: string[];
  providers: Record<string, ProviderPolicy>;
}

async function createFixture(): Promise<string> {
  return mkdtemp(path.join(os.tmpdir(), "agent-kit-provider-test-"));
}

async function writePolicy(directory: string, providers: Record<string, ProviderPolicy>): Promise<void> {
  const policy: TestPolicy = {
    name: "test-toolkit",
    version: "1.0.0",
    vendors: ["codex", "claude", "copilot"],
    providers
  };
  await writeFile(path.join(directory, "toolkit.json"), `${JSON.stringify(policy, null, 2)}\n`, "utf8");
}

async function writeSkill(directory: string, relativePath: string, name: string): Promise<void> {
  const skillDirectory = path.join(directory, relativePath);
  await mkdir(skillDirectory, { recursive: true });
  await writeFile(
    path.join(skillDirectory, "SKILL.md"),
    `---\nname: ${name}\ndescription: Test skill ${name}.\n---\n\nFollow the test workflow.\n`,
    "utf8"
  );
}

async function writeAgent(directory: string, relativePath: string, definition: AgentDefinition): Promise<void> {
  const agentFile = path.join(directory, relativePath);
  await mkdir(path.dirname(agentFile), { recursive: true });
  await writeFile(agentFile, `${JSON.stringify(definition, null, 2)}\n`, "utf8");
}

function agent(name: string, skills: string[]): AgentDefinition {
  return {
    name,
    description: `Portable test agent ${name}.`,
    capabilities: ["read"],
    skills,
    instructions: ["Return an evidence-backed result."]
  };
}

test("discovers recursive skills, applies allowlists and aliases, and loads an explicitly located agent", async () => {
  const directory = await createFixture();
  try {
    await writeSkill(directory, "providers/example/skills/engineering/build", "build");
    await writeSkill(directory, "providers/example/skills/in-progress/ignored", "ignored");
    await writeAgent(directory, "providers/example/arbitrary/location/AGENT.json", agent("builder", ["build"]));
    await writePolicy(directory, {
      example: {
        path: "providers/example",
        skills: [{ name: "build", installAs: "provider-build" }],
        agents: [{ name: "builder", path: "arbitrary/location/AGENT.json", installAs: "provider-builder" }]
      }
    });

    const toolkit = await loadToolkit(directory);
    assert.deepEqual(toolkit.skills.map((skill) => skill.installName), ["provider-build"]);
    assert.deepEqual(toolkit.agents.map((entry) => entry.definition.name), ["provider-builder"]);
    assert.deepEqual(toolkit.agents[0]?.definition.skills, ["provider-build"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("supports explicit cross-provider skill dependencies", async () => {
  const directory = await createFixture();
  try {
    await writeSkill(directory, "providers/skills/skills/shared", "shared");
    await mkdir(path.join(directory, "providers/agents/skills"), { recursive: true });
    await writeAgent(directory, "providers/agents/agents/worker/AGENT.json", agent("worker", ["skills:shared"]));
    await writePolicy(directory, {
      skills: { path: "providers/skills", skills: ["shared"], agents: [] },
      agents: {
        path: "providers/agents",
        skills: [],
        agents: [{ name: "worker", path: "agents/worker/AGENT.json" }]
      }
    });

    const toolkit = await loadToolkit(directory);
    assert.deepEqual(toolkit.agents[0]?.definition.skills, ["shared"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects unavailable providers with recursive submodule guidance", async () => {
  const directory = await createFixture();
  try {
    await writePolicy(directory, { missing: { path: "providers/missing", skills: [], agents: [] } });
    await assert.rejects(loadToolkit(directory), /git submodule update --init --recursive/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects selected skills that are absent", async () => {
  const directory = await createFixture();
  try {
    await mkdir(path.join(directory, "providers/example/skills"), { recursive: true });
    await writePolicy(directory, { example: { path: "providers/example", skills: ["missing"], agents: [] } });
    await assert.rejects(loadToolkit(directory), /does not contain selected skill missing/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects agent paths that escape their provider", async () => {
  const directory = await createFixture();
  try {
    await mkdir(path.join(directory, "providers/example/skills"), { recursive: true });
    await writeAgent(directory, "providers/outside/AGENT.json", agent("escape", []));
    await writePolicy(directory, {
      example: { path: "providers/example", skills: [], agents: [{ name: "escape", path: "../outside/AGENT.json" }] }
    });
    await assert.rejects(loadToolkit(directory), /escapes/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects policy and AGENT.json name mismatches", async () => {
  const directory = await createFixture();
  try {
    await mkdir(path.join(directory, "providers/example/skills"), { recursive: true });
    await writeAgent(directory, "providers/example/agents/worker/AGENT.json", agent("other-name", []));
    await writePolicy(directory, {
      example: { path: "providers/example", skills: [], agents: [{ name: "worker", path: "agents/worker/AGENT.json" }] }
    });
    await assert.rejects(loadToolkit(directory), /name does not match/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects installed skill name collisions", async () => {
  const directory = await createFixture();
  try {
    await writeSkill(directory, "providers/one/skills/shared", "shared");
    await writeSkill(directory, "providers/two/skills/shared", "shared");
    await writePolicy(directory, {
      one: { path: "providers/one", skills: ["shared"], agents: [] },
      two: { path: "providers/two", skills: ["shared"], agents: [] }
    });
    await assert.rejects(loadToolkit(directory), /collides between one:shared and two:shared/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects agents that depend on disabled skills", async () => {
  const directory = await createFixture();
  try {
    await writeSkill(directory, "providers/example/skills/disabled", "disabled");
    await writeAgent(directory, "providers/example/agents/worker/AGENT.json", agent("worker", ["disabled"]));
    await writePolicy(directory, {
      example: { path: "providers/example", skills: [], agents: [{ name: "worker", path: "agents/worker/AGENT.json" }] }
    });
    await assert.rejects(loadToolkit(directory), /references disabled skill disabled/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("inspection reports available skills and unselected portable agents without changing policy", async () => {
  const directory = await createFixture();
  try {
    await writeSkill(directory, "providers/example/skills/available", "available");
    await writeAgent(directory, "providers/example/agents/candidate/AGENT.json", agent("candidate", []));
    await writePolicy(directory, { example: { path: "providers/example", skills: [], agents: [] } });

    const report = await inspectProviders(directory);
    assert.match(report, /skills available: available/);
    assert.match(report, /agents unselected: agents[\\/]candidate[\\/]AGENT\.json/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  adapterFile,
  loadAgents,
  loadSkillNames,
  renderAgent,
  rootDir,
  vendors,
  type AgentDefinition
} from "./lib.js";

interface SourceValidation {
  agents: AgentDefinition[];
  skills: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function sameNames(actual: string[], expected: string[]): boolean {
  return actual.length === expected.length && [...actual].sort().every((name, index) => name === [...expected].sort()[index]);
}

function throwProblems(label: string, problems: string[]): void {
  if (problems.length) throw new Error(`${label}:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
}

export async function validateSource(): Promise<SourceValidation> {
  const agents = await loadAgents();
  const skills = await loadSkillNames();
  const problems: string[] = [];

  for (const agent of agents) {
    for (const skill of agent.skills) {
      if (!skills.includes(skill)) problems.push(`${agent.name}: unknown skill ${skill}`);
    }
  }

  for (const skill of skills) {
    const rawContents = await readFile(path.join(rootDir, "skills", skill, "SKILL.md"), "utf8");
    const contents = rawContents.replaceAll("\r\n", "\n");
    if (!contents.startsWith("---\n")) problems.push(`${skill}: SKILL.md must start with YAML frontmatter`);
    if (!contents.includes(`\nname: ${skill}\n`)) problems.push(`${skill}: frontmatter name must match its directory`);
    if (!/\ndescription: .+\n/.test(contents)) problems.push(`${skill}: description is required`);
  }

  const catalog: unknown = JSON.parse(await readFile(path.join(rootDir, "toolkit.json"), "utf8"));
  if (!isRecord(catalog)) {
    problems.push("toolkit.json must contain an object");
  } else {
    if (!isStringArray(catalog.skills) || !sameNames(catalog.skills, skills)) {
      problems.push("toolkit.json skills must match the skill directories");
    }
    const agentNames = agents.map((agent) => agent.name);
    if (!isStringArray(catalog.agents) || !sameNames(catalog.agents, agentNames)) {
      problems.push("toolkit.json agents must match the neutral agent definitions");
    }
    if (!isStringArray(catalog.vendors) || !sameNames(catalog.vendors, [...vendors])) {
      problems.push("toolkit.json vendors must match the supported vendors");
    }
  }

  throwProblems("Source validation failed", problems);
  console.log(`Validated generic source: ${skills.length} skills and ${agents.length} agents.`);
  return { agents, skills };
}

export async function validateToolkit(): Promise<void> {
  const { agents, skills } = await validateSource();
  const problems: string[] = [];

  for (const agent of agents) {
    for (const vendor of vendors) {
      const expected = renderAgent(vendor, agent);
      try {
        const actual = await readFile(adapterFile(vendor, agent.name), "utf8");
        if (actual !== expected) problems.push(`${vendor}/${agent.name}: generated adapter is stale`);
      } catch {
        problems.push(`${vendor}/${agent.name}: generated adapter is missing`);
      }
    }
  }

  throwProblems("Generated adapter validation failed", problems);
  console.log(`Validated ${agents.length * vendors.length} generated adapters.`);
}

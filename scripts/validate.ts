import { readFile } from "node:fs/promises";
import {
  adapterFile,
  loadToolkit,
  renderAgent,
  vendors,
  type AgentDefinition,
  type SkillDefinition
} from "./lib.js";

interface SourceValidation {
  agents: AgentDefinition[];
  skills: SkillDefinition[];
}

function throwProblems(label: string, problems: string[]): void {
  if (problems.length) throw new Error(`${label}:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
}

export async function validateSource(): Promise<SourceValidation> {
  const toolkit = await loadToolkit();
  const agents = toolkit.agents.map((agent) => agent.definition);
  console.log(`Validated provider composition: ${toolkit.skills.length} skills and ${agents.length} agents.`);
  return { agents, skills: toolkit.skills };
}

export async function validateToolkit(): Promise<void> {
  const { agents } = await validateSource();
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

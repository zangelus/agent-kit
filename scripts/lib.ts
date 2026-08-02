import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const vendors = ["codex", "claude", "copilot"] as const;
export type Vendor = (typeof vendors)[number];

export const capabilities = ["read", "search", "execute", "edit", "web"] as const;
export type Capability = (typeof capabilities)[number];
export type InstallScope = "user" | "project";

export interface AgentDefinition {
  name: string;
  description: string;
  capabilities: Capability[];
  skills: string[];
  instructions: string[];
}

export interface CopyOptions {
  dryRun?: boolean;
  force?: boolean;
}

interface VendorPathSegments {
  skills: string[];
  agents: string[];
}

export interface InstallPaths {
  skills: string;
  agents: string;
}

export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const vendorLocations: Record<Vendor, Record<InstallScope, VendorPathSegments>> = {
  codex: {
    user: { skills: [".agents", "skills"], agents: [".codex", "agents"] },
    project: { skills: [".agents", "skills"], agents: [".codex", "agents"] }
  },
  claude: {
    user: { skills: [".claude", "skills"], agents: [".claude", "agents"] },
    project: { skills: [".claude", "skills"], agents: [".claude", "agents"] }
  },
  copilot: {
    user: { skills: [".copilot", "skills"], agents: [".copilot", "agents"] },
    project: { skills: [".github", "skills"], agents: [".github", "agents"] }
  }
};

const claudeTools: Record<Capability, readonly string[]> = {
  read: ["Read"],
  search: ["Grep", "Glob"],
  execute: ["Bash"],
  edit: ["Edit", "Write"],
  web: ["WebFetch", "WebSearch"]
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function isVendor(value: string): value is Vendor {
  return vendors.some((vendor) => vendor === value);
}

export async function loadAgents(): Promise<AgentDefinition[]> {
  const directory = path.join(rootDir, "src", "agents");
  const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();

  return Promise.all(files.map(async (file) => {
    const agent: unknown = JSON.parse(await readFile(path.join(directory, file), "utf8"));
    validateAgent(agent, file);
    return agent;
  }));
}

export async function loadSkillNames(): Promise<string[]> {
  const directory = path.join(rootDir, "skills");
  const entries = await readdir(directory);
  const names: string[] = [];

  for (const entry of entries.sort()) {
    const skillPath = path.join(directory, entry);
    if ((await stat(skillPath)).isDirectory() && existsSync(path.join(skillPath, "SKILL.md"))) names.push(entry);
  }

  return names;
}

export function validateAgent(agent: unknown, source = "agent"): asserts agent is AgentDefinition {
  if (!isRecord(agent)) throw new Error(`${source}: definition must be an object`);
  if (typeof agent.name !== "string" || !/^[a-z][a-z0-9-]*$/.test(agent.name)) {
    throw new Error(`${source}: invalid name`);
  }
  if (typeof agent.description !== "string" || agent.description.length < 10) {
    throw new Error(`${source}: invalid description`);
  }
  if (!isStringArray(agent.capabilities)) throw new Error(`${source}: capabilities must be an array of strings`);
  if (!isStringArray(agent.skills)) throw new Error(`${source}: skills must be an array of strings`);
  if (!isStringArray(agent.instructions) || agent.instructions.length === 0) {
    throw new Error(`${source}: instructions must be a non-empty array of strings`);
  }
  for (const capability of agent.capabilities) {
    if (!capabilities.some((supported) => supported === capability)) {
      throw new Error(`${source}: unsupported capability ${capability}`);
    }
  }
}

function instructionBody(agent: AgentDefinition): string {
  const skillNote = agent.skills.length ? `Apply these relevant skills when available: ${agent.skills.join(", ")}.` : "";
  return [skillNote, ...agent.instructions].filter(Boolean).join("\n\n");
}

export function renderAgent(vendor: Vendor, agent: AgentDefinition): string {
  validateAgent(agent);
  const body = instructionBody(agent);

  if (vendor === "codex") {
    const sandbox = agent.capabilities.includes("edit") ? "workspace-write" : "read-only";
    return [
      `name = ${JSON.stringify(agent.name)}`,
      `description = ${JSON.stringify(agent.description)}`,
      `sandbox_mode = ${JSON.stringify(sandbox)}`,
      "developer_instructions = \"\"\"",
      body,
      "\"\"\"",
      ""
    ].join("\n");
  }

  if (vendor === "claude") {
    const tools = [...new Set(agent.capabilities.flatMap((capability) => claudeTools[capability]))];
    return [
      "---",
      `name: ${agent.name}`,
      `description: ${JSON.stringify(agent.description)}`,
      ...(tools.length ? ["tools:", ...tools.map((tool) => `  - ${tool}`)] : []),
      ...(agent.skills.length ? ["skills:", ...agent.skills.map((skill) => `  - ${skill}`)] : []),
      "---",
      "",
      body,
      ""
    ].join("\n");
  }

  return [
    "---",
    `name: ${agent.name}`,
    `description: ${JSON.stringify(agent.description)}`,
    "---",
    "",
    body,
    ""
  ].join("\n");
}

export function adapterFile(vendor: Vendor, agentName: string): string {
  const extension = vendor === "codex" ? ".toml" : vendor === "copilot" ? ".agent.md" : ".md";
  return path.join(rootDir, "adapters", vendor, "agents", `${agentName}${extension}`);
}

export async function generateAdapters(): Promise<number> {
  const agents = await loadAgents();
  for (const vendor of vendors) {
    const directory = path.join(rootDir, "adapters", vendor, "agents");
    await mkdir(directory, { recursive: true });
    for (const agent of agents) {
      await writeFile(adapterFile(vendor, agent.name), renderAgent(vendor, agent), "utf8");
    }
  }
  return agents.length * vendors.length;
}

export function installRoots(vendor: Vendor, scope: InstallScope, target?: string): InstallPaths {
  const base = target ? path.resolve(target) : scope === "user" ? os.homedir() : process.cwd();
  const locations = vendorLocations[vendor][scope];
  return {
    skills: path.join(base, ...locations.skills),
    agents: path.join(base, ...locations.agents)
  };
}

export async function copyManagedItem(
  source: string,
  destination: string,
  { dryRun = false, force = false }: CopyOptions = {}
): Promise<void> {
  if (existsSync(destination) && !force) {
    throw new Error(`Refusing to overwrite ${destination}; pass --force to upgrade it.`);
  }
  if (!dryRun) {
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(source, destination, { recursive: true, force: true });
  }
}

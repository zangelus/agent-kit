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

export interface SkillDefinition {
  provider: string;
  name: string;
  installName: string;
  sourceDirectory: string;
}

export interface EnabledAgent {
  provider: string;
  sourceFile: string;
  definition: AgentDefinition;
}

export interface EffectiveToolkit {
  skills: SkillDefinition[];
  agents: EnabledAgent[];
}

export interface CopyOptions {
  dryRun?: boolean;
  force?: boolean;
}

interface SkillSelectionObject {
  name: string;
  installAs?: string;
}

type SkillSelection = string | SkillSelectionObject;

interface AgentSelection {
  name: string;
  path: string;
  installAs?: string;
}

interface ProviderConfiguration {
  path: string;
  skills: SkillSelection[];
  agents: AgentSelection[];
}

interface ToolkitConfiguration {
  name: string;
  version: string;
  vendors: Vendor[];
  providers: Record<string, ProviderConfiguration>;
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

function isName(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9-]*$/.test(value);
}

function isSkillReference(value: string): boolean {
  return /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)?$/.test(value);
}

function assertInside(parent: string, candidate: string, label: string): void {
  const relative = path.relative(parent, candidate);
  if (relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))) return;
  throw new Error(`${label} escapes ${parent}`);
}

function validateSkillSelection(value: unknown, label: string): asserts value is SkillSelection {
  if (isName(value)) return;
  if (!isRecord(value) || !isName(value.name)) throw new Error(`${label}: invalid skill selection`);
  if (value.installAs !== undefined && !isName(value.installAs)) throw new Error(`${label}: invalid installAs`);
}

function validateAgentSelection(value: unknown, label: string): asserts value is AgentSelection {
  if (!isRecord(value) || !isName(value.name) || typeof value.path !== "string" || value.path.length === 0) {
    throw new Error(`${label}: invalid agent selection`);
  }
  if (value.installAs !== undefined && !isName(value.installAs)) throw new Error(`${label}: invalid installAs`);
}

function validateConfiguration(value: unknown, source: string): asserts value is ToolkitConfiguration {
  if (!isRecord(value)) throw new Error(`${source}: configuration must be an object`);
  if (typeof value.name !== "string" || value.name.length === 0 || typeof value.version !== "string" || value.version.length === 0) {
    throw new Error(`${source}: invalid metadata`);
  }
  const configuredVendors = value.vendors;
  if (
    !isStringArray(configuredVendors)
    || configuredVendors.length !== vendors.length
    || !vendors.every((vendor) => configuredVendors.includes(vendor))
  ) throw new Error(`${source}: vendors must list codex, claude, and copilot exactly once`);
  if (!isRecord(value.providers) || Object.keys(value.providers).length === 0) throw new Error(`${source}: providers are required`);

  for (const [providerId, rawProvider] of Object.entries(value.providers)) {
    if (!isName(providerId) || !isRecord(rawProvider) || typeof rawProvider.path !== "string" || rawProvider.path.length === 0) {
      throw new Error(`${source}: invalid provider ${providerId}`);
    }
    if (!Array.isArray(rawProvider.skills) || !Array.isArray(rawProvider.agents)) {
      throw new Error(`${source}: provider ${providerId} requires skills and agents arrays`);
    }
    rawProvider.skills.forEach((selection, index) => validateSkillSelection(selection, `${providerId}.skills[${index}]`));
    rawProvider.agents.forEach((selection, index) => validateAgentSelection(selection, `${providerId}.agents[${index}]`));
  }
}

export function isVendor(value: string): value is Vendor {
  return vendors.some((vendor) => vendor === value);
}

async function walkForFile(directory: string, fileName: string): Promise<string[]> {
  const matches: string[] = [];
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) matches.push(...await walkForFile(entryPath, fileName));
    else if (entry.isFile() && entry.name === fileName) matches.push(entryPath);
  }
  return matches;
}

function skillFrontmatter(contents: string, source: string): { name: string; description: string } {
  const normalized = contents.replaceAll("\r\n", "\n");
  if (!normalized.startsWith("---\n")) throw new Error(`${source}: SKILL.md must start with YAML frontmatter`);
  const end = normalized.indexOf("\n---\n", 4);
  if (end < 0) throw new Error(`${source}: SKILL.md frontmatter is not terminated`);
  const frontmatter = normalized.slice(4, end);
  const name = /^name:\s*["']?([^\s"']+)["']?\s*$/m.exec(frontmatter)?.[1];
  const description = /^description:\s*(.+)$/m.exec(frontmatter)?.[1]?.trim();
  if (!isName(name)) throw new Error(`${source}: invalid or missing skill name`);
  if (!description) throw new Error(`${source}: description is required`);
  return { name, description };
}

async function discoverSkills(providerId: string, providerRoot: string): Promise<Map<string, string>> {
  const skillsRoot = path.join(providerRoot, "skills");
  if (!existsSync(skillsRoot)) return new Map();
  const discovered = new Map<string, string>();
  for (const skillFile of await walkForFile(skillsRoot, "SKILL.md")) {
    const { name } = skillFrontmatter(await readFile(skillFile, "utf8"), skillFile);
    const sourceDirectory = path.dirname(skillFile);
    if (path.basename(sourceDirectory) !== name) throw new Error(`${skillFile}: name must match its directory`);
    const previous = discovered.get(name);
    if (previous) throw new Error(`Provider ${providerId} defines duplicate skill ${name}: ${previous} and ${skillFile}`);
    discovered.set(name, sourceDirectory);
  }
  return discovered;
}

function installedName(selection: SkillSelection): string {
  return typeof selection === "string" ? selection : selection.installAs ?? selection.name;
}

function selectedName(selection: SkillSelection): string {
  return typeof selection === "string" ? selection : selection.name;
}

export async function loadToolkit(baseDirectory = rootDir): Promise<EffectiveToolkit> {
  const configPath = path.join(baseDirectory, "toolkit.json");
  const config: unknown = JSON.parse(await readFile(configPath, "utf8"));
  validateConfiguration(config, configPath);

  const skills: SkillDefinition[] = [];
  const rawAgents: Array<EnabledAgent & { originalSkills: string[] }> = [];
  const installedSkillIdentities = new Map<string, string>();
  const installedAgentIdentities = new Map<string, string>();
  const selectedSkills = new Map<string, SkillDefinition>();
  const selectedAgents = new Set<string>();

  for (const [providerId, provider] of Object.entries(config.providers).sort(([left], [right]) => left.localeCompare(right))) {
    const providerRoot = path.resolve(baseDirectory, provider.path);
    assertInside(baseDirectory, providerRoot, `Provider ${providerId}`);
    if (!existsSync(providerRoot) || !(await stat(providerRoot)).isDirectory()) {
      throw new Error(`Provider ${providerId} is unavailable at ${provider.path}. Run: git submodule update --init --recursive`);
    }

    const availableSkills = await discoverSkills(providerId, providerRoot);
    for (const selection of provider.skills) {
      const name = selectedName(selection);
      const sourceDirectory = availableSkills.get(name);
      if (!sourceDirectory) throw new Error(`Provider ${providerId} does not contain selected skill ${name}`);
      const installName = installedName(selection);
      const identity = `${providerId}:${name}`;
      if (selectedSkills.has(identity)) throw new Error(`Skill ${identity} is selected more than once`);
      const collision = installedSkillIdentities.get(installName);
      if (collision) throw new Error(`Installed name ${installName} collides between ${collision} and ${identity}`);
      installedSkillIdentities.set(installName, identity);
      const skill = { provider: providerId, name, installName, sourceDirectory };
      skills.push(skill);
      selectedSkills.set(identity, skill);
    }

    for (const selection of provider.agents) {
      const sourceFile = path.resolve(providerRoot, selection.path);
      assertInside(providerRoot, sourceFile, `Agent ${providerId}:${selection.name}`);
      if (path.basename(sourceFile) !== "AGENT.json") throw new Error(`Agent ${providerId}:${selection.name} must point to AGENT.json`);
      if (!existsSync(sourceFile)) throw new Error(`Agent ${providerId}:${selection.name} is missing at ${selection.path}`);
      const definition: unknown = JSON.parse(await readFile(sourceFile, "utf8"));
      validateAgent(definition, sourceFile);
      if (definition.name !== selection.name) throw new Error(`Agent ${providerId}:${selection.name} name does not match ${sourceFile}`);
      const installName = selection.installAs ?? selection.name;
      const identity = `${providerId}:${selection.name}`;
      if (selectedAgents.has(identity)) throw new Error(`Agent ${identity} is selected more than once`);
      const collision = installedAgentIdentities.get(installName);
      if (collision) throw new Error(`Installed name ${installName} collides between ${collision} and ${identity}`);
      installedAgentIdentities.set(installName, identity);
      selectedAgents.add(identity);
      rawAgents.push({ provider: providerId, sourceFile, definition: { ...definition, name: installName }, originalSkills: definition.skills });
    }
  }

  const agents = rawAgents.map(({ originalSkills, ...agent }) => ({
    ...agent,
    definition: { ...agent.definition, skills: originalSkills.map((reference) => resolveAgentSkill(reference, agent.provider, selectedSkills)) }
  }));

  return {
    skills: skills.sort((left, right) => left.installName.localeCompare(right.installName)),
    agents: agents.sort((left, right) => left.definition.name.localeCompare(right.definition.name))
  };
}

function resolveAgentSkill(reference: string, providerId: string, selected: Map<string, SkillDefinition>): string {
  if (reference.includes(":")) {
    const skill = selected.get(reference);
    if (!skill) throw new Error(`Agent in provider ${providerId} references disabled skill ${reference}`);
    return skill.installName;
  }
  const local = selected.get(`${providerId}:${reference}`);
  if (local) return local.installName;
  const matches = [...selected.values()].filter((skill) => skill.name === reference);
  if (matches.length === 1) return matches[0]!.installName;
  throw new Error(`Agent in provider ${providerId} references ${matches.length ? "ambiguous" : "disabled"} skill ${reference}`);
}

export async function loadAgents(): Promise<AgentDefinition[]> {
  return (await loadToolkit()).agents.map((agent) => agent.definition);
}

export async function loadSkills(): Promise<SkillDefinition[]> {
  return (await loadToolkit()).skills;
}

export async function loadSkillNames(): Promise<string[]> {
  return (await loadSkills()).map((skill) => skill.installName);
}

export async function inspectProviders(baseDirectory = rootDir): Promise<string> {
  const configPath = path.join(baseDirectory, "toolkit.json");
  const config: unknown = JSON.parse(await readFile(configPath, "utf8"));
  validateConfiguration(config, configPath);
  const lines: string[] = [];
  for (const [providerId, provider] of Object.entries(config.providers).sort(([left], [right]) => left.localeCompare(right))) {
    const providerRoot = path.resolve(baseDirectory, provider.path);
    assertInside(baseDirectory, providerRoot, `Provider ${providerId}`);
    if (!existsSync(providerRoot)) {
      lines.push(`${providerId}: unavailable (${provider.path})`);
      continue;
    }
    const availableSkills = await discoverSkills(providerId, providerRoot);
    const selected = new Set(provider.skills.map(selectedName));
    const agentCandidates = await walkForFile(providerRoot, "AGENT.json");
    const configuredAgents = new Set(provider.agents.map((agent) => path.resolve(providerRoot, agent.path)));
    lines.push(`${providerId}:`);
    lines.push(`  skills selected: ${[...selected].sort().join(", ") || "(none)"}`);
    lines.push(`  skills available: ${[...availableSkills.keys()].sort().join(", ") || "(none)"}`);
    lines.push(`  agents configured: ${provider.agents.map((agent) => agent.name).sort().join(", ") || "(none)"}`);
    const unselectedAgents = agentCandidates.filter((candidate) => !configuredAgents.has(candidate)).map((candidate) => path.relative(providerRoot, candidate));
    lines.push(`  agents unselected: ${unselectedAgents.join(", ") || "(none)"}`);
  }
  return `${lines.join("\n")}\n`;
}

export function validateAgent(agent: unknown, source = "agent"): asserts agent is AgentDefinition {
  if (!isRecord(agent)) throw new Error(`${source}: definition must be an object`);
  if (!isName(agent.name)) throw new Error(`${source}: invalid name`);
  if (typeof agent.description !== "string" || agent.description.length < 10) throw new Error(`${source}: invalid description`);
  if (!isStringArray(agent.capabilities)) throw new Error(`${source}: capabilities must be an array of strings`);
  if (!isStringArray(agent.skills) || !agent.skills.every(isSkillReference)) throw new Error(`${source}: skills must contain portable skill references`);
  if (!isStringArray(agent.instructions) || agent.instructions.length === 0) {
    throw new Error(`${source}: instructions must be a non-empty array of strings`);
  }
  for (const capability of agent.capabilities) {
    if (!capabilities.some((supported) => supported === capability)) throw new Error(`${source}: unsupported capability ${capability}`);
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
    for (const agent of agents) await writeFile(adapterFile(vendor, agent.name), renderAgent(vendor, agent), "utf8");
  }
  return agents.length * vendors.length;
}

export function installRoots(vendor: Vendor, scope: InstallScope, target?: string): InstallPaths {
  const base = target ? path.resolve(target) : scope === "user" ? os.homedir() : process.cwd();
  const locations = vendorLocations[vendor][scope];
  return { skills: path.join(base, ...locations.skills), agents: path.join(base, ...locations.agents) };
}

export async function copyManagedItem(source: string, destination: string, { dryRun = false, force = false }: CopyOptions = {}): Promise<void> {
  if (existsSync(destination) && !force) throw new Error(`Refusing to overwrite ${destination}; pass --force to upgrade it.`);
  if (!dryRun) {
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(source, destination, { recursive: true, force: true });
  }
}

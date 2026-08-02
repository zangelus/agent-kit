import path from "node:path";
import {
  adapterFile,
  copyManagedItem,
  installRoots,
  isVendor,
  loadAgents,
  loadSkillNames,
  rootDir,
  vendors,
  type CopyOptions,
  type InstallScope,
  type Vendor
} from "./lib.js";

interface CliOptions extends CopyOptions {
  scope?: InstallScope;
  selectedVendors: Vendor[];
  target?: string;
  help: boolean;
}

function usage(): string {
  return `Internal usage: tsx scripts/install.ts --scope <user|project> [options]

Options:
  --vendors <all|list>   Comma-separated vendors (default: all)
  --target <path>        Override the home or project target
  --force                Overwrite matching installed items
  --dry-run              Print actions without writing
  --help                 Show this help`;
}

function argumentValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value`);
  return value;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    selectedVendors: [...vendors],
    force: false,
    dryRun: false,
    help: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--scope") {
      const value = argumentValue(argv, index, argument);
      if (value !== "user" && value !== "project") throw new Error("--scope must be user or project");
      options.scope = value;
      index += 1;
    } else if (argument === "--vendors") {
      const value = argumentValue(argv, index, argument);
      const requested = value === "all" ? [...vendors] : value.split(",").map((item) => item.trim()).filter(Boolean);
      if (!requested.every(isVendor)) throw new Error(`Unsupported vendor list: ${value}`);
      options.selectedVendors = requested;
      index += 1;
    } else if (argument === "--target") {
      options.target = argumentValue(argv, index, argument);
      index += 1;
    } else if (argument === "--force") options.force = true;
    else if (argument === "--dry-run") options.dryRun = true;
    else if (argument === "--help") options.help = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }

  if (!options.help && !options.scope) throw new Error("--scope must be user or project");
  return options;
}

let options: CliOptions;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(usage());
  process.exit(1);
}

if (options.help) {
  console.log(usage());
  process.exit(0);
}

const scope = options.scope;
if (!scope) throw new Error("Installation scope was not resolved.");

const skills = await loadSkillNames();
const agents = await loadAgents();

for (const vendor of options.selectedVendors) {
  const destinations = installRoots(vendor, scope, options.target);
  for (const skill of skills) {
    const source = path.join(rootDir, "skills", skill);
    const destination = path.join(destinations.skills, skill);
    console.log(`${options.dryRun ? "Would install" : "Installing"} ${vendor} skill: ${destination}`);
    await copyManagedItem(source, destination, options);
  }
  for (const agent of agents) {
    const source = adapterFile(vendor, agent.name);
    const destination = path.join(destinations.agents, path.basename(source));
    console.log(`${options.dryRun ? "Would install" : "Installing"} ${vendor} agent: ${destination}`);
    await copyManagedItem(source, destination, options);
  }
}

console.log(`Completed ${options.dryRun ? "dry run" : "materialization"} for ${options.selectedVendors.join(", ")}.`);
if (!options.dryRun) {
  console.log("Author changes in agent-kit only. Commit generated vendor files only when a remote deployment explicitly requires them.");
}

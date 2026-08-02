# Agent Kit

## Quick start: deployment

From the target repository root:

```sh
git submodule add <agent-kit-repo-url> agent-kit
git submodule update --init --recursive
cd agent-kit
npm install
npm run install:codex
```

Replace `install:codex` with:

```sh
npm run install:claude
npm run install:copilot
npm run install:all
```

The install command converts the generic skills and agents and writes them into the parent repository's vendor directories.

## Quick start: editing

### 1. Add a generic skill

Create `skills/<skill-name>/SKILL.md`:

```md
---
name: skill-name
description: Explain what this skill does and when it applies.
---

1. Follow the workflow.
2. Produce the expected result.
3. Report anything that could not be completed.
```

### 2. Add a generic agent

Create `src/agents/<agent-name>.json`:

```json
{
  "name": "agent-name",
  "description": "Explain when this agent should be used.",
  "capabilities": ["read", "search", "execute"],
  "skills": ["skill-name"],
  "instructions": [
    "Inspect the relevant context before acting.",
    "Follow repository guidance and the selected skill.",
    "Return a concise result with evidence."
  ]
}
```

Supported capabilities: `read`, `search`, `execute`, `edit`, and `web`.

Add the new skill and agent names to `toolkit.json`.

### 3. Validate and generate

```sh
npm run check
```

This type-checks the toolkit, validates the generic skills and agents, generates and validates all vendor adapters, and runs the tests.

### 4. Update the target vendor

```sh
npm run install:codex
```

Run the install command for each vendor you want to update. Author changes only in `skills/` and `src/agents/`; vendor files are generated output.

### 5. Push Agent Kit

From inside the `agent-kit` submodule:

```sh
git add .
git commit -m "Add agent and skill"
git push
```

### 6. Push the submodule update

From the parent repository:

```sh
cd ..
git add agent-kit
git commit -m "Update Agent Kit"
git push
```

Do not commit generated vendor folders by default. Commit them only when a remote or cloud agent must read them directly from the repository.

## Commands

| Command | Action |
| --- | --- |
| `npm run install:codex` | Generate, validate, and install Codex files. |
| `npm run install:claude` | Generate, validate, and install Claude Code files. |
| `npm run install:copilot` | Generate, validate, and install Copilot files. |
| `npm run install:all` | Generate, validate, and install all vendors. |
| `npm run validate` | Validate generic skills, agents, references, and catalog entries. |
| `npm run generate` | Generate and validate all adapters. |
| `npm run check` | Type-check, validate, generate, and test. |
| `npm test` | Run tests. |

## Target directories

| Vendor | Skills | Agents |
| --- | --- | --- |
| Codex | `.agents/skills` | `.codex/agents` |
| Claude Code | `.claude/skills` | `.claude/agents` |
| GitHub Copilot | `.github/skills` | `.github/agents` |

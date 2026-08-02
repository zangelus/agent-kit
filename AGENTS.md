# Repository Guide

## Purpose

Maintain portable AI-agent skills and neutral agent definitions that can be installed for Codex, Claude Code, and GitHub Copilot.

## Source of truth

- `skills/` contains portable Agent Skills. Keep their required frontmatter vendor-neutral.
- `src/agents/` contains neutral agent definitions.
- `adapters/` is generated output. Do not edit generated agent files manually.
- Vendor folders installed into a consuming project are generated materializations, never authoring sources.

## Working agreement

- Keep the toolkit free of runtime dependencies. Limit development dependencies to the TypeScript toolchain unless another dependency has a clear portability benefit.
- Put vendor-specific translation in `scripts/lib.ts`, not in portable skills.
- After changing a skill, agent, or adapter, run `npm run check`.
- Do not add credentials, machine-specific absolute paths, or generated dependency folders.

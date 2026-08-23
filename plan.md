# Provider-Based Skill and Agent Composition

## Summary

Refactor `agent-kit` into an aggregator of provider plugins. Providers expose available content, while `toolkit.json` explicitly allowlists every skill and agent published by the toolkit.

## Configuration and interfaces

- Replace the flat `skills` and `agents` inventories in `toolkit.json` with provider entries containing:
  - Provider-relative `path`.
  - Allowlisted skill names.
  - Agent selections containing both `name` and provider-relative `path`.
  - Optional `installAs` aliases for explicitly resolved collisions.
- Use `providers/core/skills/**/SKILL.md` and `providers/core/agents/<agent-name>/AGENT.json` for the built-in provider.
- Place the Matt Pocock Git submodule at `providers/mattpocock`.
- Require enabled agents to satisfy the portable agent schema and match their policy names.
- Treat skill-adjacent `agents/openai.yaml` files as skill metadata, not standalone agents.

## Discovery and installation

- Recursively discover `SKILL.md` files within each provider, index them by frontmatter name, and enable only names listed in `toolkit.json`.
- Load agents only from explicit paths in `toolkit.json`.
- Build and validate the entire enabled catalog before generating or copying anything.
- Reject missing providers or selections, invalid metadata, paths escaping provider roots, unresolved skill dependencies, and duplicate installed names.
- Generate Codex, Claude, and Copilot adapters from selected portable agents.
- Provide a read-only inspection command that reports available skills, configured agents, and unselected `AGENT.json` candidates without modifying policy.

## Migration and verification

- Move current skills into `providers/core/skills/`.
- Move neutral agents into `providers/core/agents/<name>/AGENT.json`.
- Relocate the existing submodule from `providers` to `providers/mattpocock`.
- Update scripts, schemas, tests, and documentation for provider-based composition and recursive submodule initialization.
- Test discovery, allowlisting, arbitrary explicit agent paths, missing submodules, name mismatches, path traversal, collisions, aliases, disabled dependencies, generation, and installation for all harnesses.
- Run `npm run check` and correct all failures.

## Assumptions

- `toolkit.json` is deliberate composition policy and changes whenever content is enabled or disabled.
- Provider updates do not automatically publish newly discovered content.
- V1 supports portable `AGENT.json` definitions only.
- The Matt Pocock provider currently contributes skills but no portable agents.

---
name: code-review
description: Review a change for correctness, security, regressions, maintainability risks, and missing tests. Use when asked to review a diff, branch, pull request, or implementation.
---

1. Read repository guidance and establish the intended behavior.
2. Inspect the complete diff and enough surrounding code to understand its execution paths.
3. Check correctness, edge cases, security boundaries, persistence, compatibility, and recovery behavior.
4. Verify whether tests exercise the important changed behavior and failure paths.
5. Validate every finding against the current code; do not report speculative issues as defects.
6. Report findings first, ordered by severity, with precise file and line references.
7. Include a short summary and validation gaps after the findings.

Do not edit files during a review unless the user explicitly asks you to fix the findings. Avoid style-only comments unless they create a concrete maintenance or correctness risk.

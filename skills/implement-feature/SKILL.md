---
name: implement-feature
description: Implement a scoped feature or behavior change in an existing repository and verify it. Use when asked to build, add, change, or fix product behavior.
---

1. Read the repository guidance, requirements, architecture notes, and nearby implementation.
2. State which requirements and boundaries the change affects.
3. Inspect the working tree and preserve unrelated user changes.
4. Implement the smallest cohesive change that fully satisfies the request.
5. Keep domain rules outside UI or transport layers and follow existing dependency direction.
6. Add or update focused tests for changed behavior.
7. Run the narrowest relevant validation first, followed by the broader available test and build checks.
8. Report the outcome, important files changed, checks run, and any remaining limitations.

Do not broaden the product scope, add infrastructure, or change public behavior without clear authorization.

---
description: Run the full CI checks (format, lint, typecheck, tests, build)
---

Run the same checks as CI, in order, and fix what fails:

1. `npm run format:check` (run `npm run format` if only formatting is off)
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run build`

Rules:

- Fix the root cause. Do not disable lint rules, weaken types, skip tests or delete assertions to
  make a check pass.
- If a failure is pre-existing and unrelated to the current change, say so and leave it alone.
- Finish with a short summary: each check's status and any remaining failure with its `file:line`.

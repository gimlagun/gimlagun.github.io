---
description: Run a focused test file or pattern
argument-hint: <file-or-pattern>
---

Run `npx vitest run $ARGUMENTS` and fix any failures, then re-run it until it passes.

Keep the scope narrow: do not run the whole suite unless the change affects shared code. If the
pattern matches no test, list the closest matching test files and ask which one to run.

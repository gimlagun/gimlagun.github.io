# CLAUDE.md

Guidance for Claude Code in this repository. Keep this file short: the shared agent guide is the
source of truth for the project, stack and conventions, and is imported below.

@AGENTS.md

## Claude Code workflow

- Definition of done matches CI (`.github/workflows/ci.yml`):
  `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`.
  Use the `/check` command to run them all.
- While iterating, run the single relevant test file (`npx vitest run src/lib/workout.test.ts`)
  instead of the full suite.
- The dev server is rarely needed: prefer tests and `npm run build`. If you start `npm run dev`,
  run it in the background and stop it when you are done.
- Read `docs/workout-model.md` before changing block kinds or the workout engine, and
  `docs/training-plans.md` before changing training plans, and `docs/plan-generator.md` before
  working on the plan generator.
- Never hardcode user-facing copy: update `src/i18n/locales/{en,es,eu}.json` together (English is
  the reference catalog).

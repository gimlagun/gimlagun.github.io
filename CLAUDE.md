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

## Big changes: keep the cost down

For work that needs several packages or releases. Every step re-reads the whole conversation, so long
ones cost the most.

- Agree the design and the plan with the strongest model first, and save them in
  `../gimlagun-personas/planning/` (private, see Planned work in `AGENTS.md`) with the state of
  each package, so a new conversation can go on from the file alone.
- One conversation per release. When a release is live, update the plan and suggest starting a new
  conversation for the next one, and for unrelated small jobs.
- When the user wants subagents, use the cheapest model that can do the job: Sonnet for code, Haiku for
  docs and mechanical edits. Suggest a cheaper model for releases and cleanup too.
- Keep packages small: one area, with the files to read and the decisions already made in the brief.
  Split a package that would need more than about 150,000 tokens of context.
- The lead reviews the diff, not whole files again, and finishes a review before starting other work.
- Tests do not replace a browser trial at 320px and 1920px before a release. Reuse one script kept in the
  repository instead of writing a new one each time.

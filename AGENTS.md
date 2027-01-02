# AGENTS.md

Working guide for AI agents in this repository.

## Project

Gimlagun is a routine tracker for the gym and other sports, built as a responsive single-page web
app for phones, tablets and displays. It is a static React app: no backend, no SSR. Keep it that way
unless a feature clearly needs a server.

The product is frontend only: no Gimlagun backend, accounts or database. App data is persisted in
the user's browser through `src/lib/storage.ts`. The network features are optional sync with the
user's own Google Drive (`docs/cloud-sync.md`) via a small Cloudflare auth worker, off unless the build has `VITE_SYNC_API_URL`,
and anonymous usage counts (`docs/usage-counts.md`), off unless it has `VITE_GOATCOUNTER_URL`. Never
add anything to the counts that the privacy policy does not list.

## Planned work

Plans are not in this repository, which is public. They are in the private `gimlagun-personas`, checked out next to
this one: `../gimlagun-personas/planning/roadmap.md` has the next releases, their state and how a session takes one,
`proposals/` the designs behind them, and `todo.md` the ideas without a release. `docs/` here only describes what is
built. Write new plans and proposals there, and do not link to them from here.

## Data and routes

- `src/lib/profile.ts` is the optional user profile (level, equipment, go easy on, balance work, sports, birth year,
  body weight): generators start from it over the remembered answers and never write it: only `/profile`, opened from Settings, does.
- `src/lib/routines.ts` defines `Routine`, `PerformedItem` and `WorkoutSession` plus load/save helpers.
  The block types are in `src/lib/blockModel.ts`: a `Block` is exercises, a format and a repeat, and
  names such as "sets" or "EMOM" are derived by `src/lib/blockPreset.ts`. Components never touch
  localStorage directly. `src/lib/runState.ts` is the workout in progress, `src/lib/runClock.ts` the pure
  engine over the segments of `src/lib/timeline.ts`, and `src/lib/activeWorkout.ts` persists it. The
  `WorkoutTicker` in `App` keeps a started workout going on every screen and `TrainingBar` in
  `AppShell` shows it away from `/workout/*`. Read a running workout through `sessionBlocks(run)`
  (loads applied, blocks in session order after Do later), never `run.routine.blocks`.
  `docs/workout-model.md` describes the model and has the checklist for adding a format. Training plans
  (`src/lib/plans.ts`, `planOrder.ts`, `planSource.ts`, `planBlock.ts`, `planPrompt.ts`, `planGenerator.ts`,
  `planDays.ts`, `planVolume.ts`, with rules in `src/data/planTemplates.ts` and ready-made plans in
  `src/data/libraryPlans.ts`) are described in `docs/training-plans.md` and `docs/plan-generator.md`.
  Tailoring a library routine or a saved one (swap, sets, reps, Undo, the user's version) is described
  in `docs/routine-tailoring.md`.
- Exercise animations: every animated exercise shows the colored character of its file in
  `src/lib/character/scenes/`. Its flat movement data (`src/lib/exerciseAnimations/`) is not drawn, but
  it sets the length of the loop and some scenes are made from it. Read `docs/exercise-figures.md`
  before adding or changing one.
- The first-run path (pick, train, repeat, plan) is described in `docs/start-flow.md`.
- Routes: `/` (landing page), `/routines` (home: next workout, the user's routines, recent
  activity), `/routines/new`, `/routines/generate` (one routine for today, `docs/routine-generator.md`), `/routines/import` (change or create a routine with the user's own AI, `docs/routine-tailoring.md`), `/routines/:routineId`, `/routines/:routineId/edit`, `/workout/:routineId`, `/plans`,
  `/plans/generate` (the way to create a plan, with links to the others), `/plans/new/manual`, `/plans/import`, `/plans/:planId`,
  `/plans/:planId/edit`, `/plans/:planId/refresh` (same plan, fresh exercises), `/plans/library/:libraryPlanId`, `/library`, `/library/:routineId`,
  `/sports/:sportId` (how to train for a sport, with its plans and routines, `docs/start-flow.md`),
  `/shared` (a routine that came in a link, `docs/start-flow.md`), `/history`, `/progress` (exercises to scan),
  `/progress/:exerciseSlug` (one exercise; link to it with `exercisePath`), `/log` (results done outside the app, `docs/workout-model.md`), `/about`, `/privacy` (privacy policy: keep it true when data handling
  changes), `/terms`, `/settings` (appearance, language, sound, app), `/install` (how to install the app, public, `docs/start-flow.md`), `/profile` (the optional profile), `/data` (backup & data management),
  `/feedback` (bug reports and ideas → prefilled GitHub issue), `*` (404).
- Public pages also have Spanish and Basque addresses (`/es/rutinas/...`, "Deployment" in `README.md`). Always link
  to the English path: `AddressRouter` translates it. A new library routine or plan needs its names in
  `src/data/addressNames.ts`, never changed once live, and its search titles in `src/data/pageTitles.ts`.
- Data lives on the device: routines and finished sessions. Clearing site data deletes it unless
  Drive sync is on. Screens that keep a copy of stored data must refresh it on
  `subscribeDataReplaced` (`src/lib/dataEvents.ts`) so a sync never gets overwritten; read sessions
  with `useSessions`. Sync UI is in `src/components/sync/`. Copy that says data exists only on the
  device needs a variant for when `useSync().available`.
- The exercise catalog is in `src/data/exercises.ts`: entries carry a category, description,
  default metric and value. Category labels are translated under `catalog.categories`; exercise
  names and descriptions are localized in the data file (`LocalizedText`), not in the locale
  catalogs. Exercises stay free text - selecting from the catalog only fills the name, metric and
  starting value.

## Commands

Use npm (a `package-lock.json` is the source of truth for installs).

Node 22+ is required; `.nvmrc` pins the current LTS (`nvm use`).

```sh
npm run dev          # dev server (http://localhost:5173)
npm run build        # tsc --noEmit && vite build
npm test             # vitest run
npm run lint         # eslint .
npm run typecheck    # tsc --noEmit
npm run format       # prettier --write .

npx vitest run src/lib/workout.test.ts   # a single test file
```

Definition of done for any change: `npm run lint && npm run typecheck && npm test && npm run build`
all pass.

## Stack

- Vite 6, React 19, TypeScript 5.8 (strict, `verbatimModuleSyntax`)
- Tailwind CSS 4 through `@tailwindcss/vite` (no `tailwind.config.js`; theme lives in CSS)
- i18next + react-i18next, with English, Spanish and Basque catalogs
- React Router 7 (`BrowserRouter` in `src/main.tsx`)
- Vitest + Testing Library (jsdom), setup in `src/test/setup.ts`
- vite-plugin-pwa for the offline service worker and installable web manifest

## Conventions

- Function components only, named exports for components and hooks (except `App`, which is the
  default export used by the entry point).
- TypeScript: no `any`, no non-null assertions unless unavoidable. Use `import type` for types.
- Prettier: no semicolons, single quotes in TS, double quotes in JSX attributes, 100 columns.
- Imports: use the `@/` alias (mapped to `src/`) when crossing folders; keep same-folder imports
  relative (`./storage`).
- Styling: Tailwind utilities directly in `className`. Use semantic color tokens
  (`bg-surface`, `text-ink-muted`, `border-line`, `bg-accent`, ...), not raw palette classes.
- Text: Archivo, kept in the app (`public/fonts`), with four sizes that `src/index.css` describes: `text-title` (the h1),
  `text-heading` (sections, cards, key numbers), `text-reading` (16 px: what people read or type) and `text-detail`
  (14 px: labels, chips, buttons). `text-xs` is only for what nobody needs to read. What people choose by, such as time,
  level and equipment, goes in normal ink. Numbers that change or line up take `tabular-nums`, never `font-mono`. The
  running workout has its own sizes, which follow the screen.
- Shared parts, one of each. `useConfirm` asks before what cannot be undone, with buttons that name the action, and never
  `window.confirm` (only `AppErrorBoundary`, which works when the app does not). A routine or a workout is deleted at once, with
  `UndoNotice`. `Disclosure` is what opens in place, or `Chevron` when the line that opens it is not a plain `<details>`. `Question` and
  `Choices` ask something in a form, and `PersonalQuestions` what the generators and the profile share. `choiceChip` is every chip, `MoveButtons` reorders, `dangerButton` deletes or removes, and `bottomBar` holds the main action of a long page.
- Color: `accent` (indigo) is only for the main action, the chosen option and links. `effort` (orange) is for effort,
  progress and records: `bg-effort` as a fill, `text-effort-strong` for text and thin lines, `bg-effort-soft` behind them.
- Responsive: mobile-first. Default styles target phones; add `sm:`, `md:`, `lg:` and `display:`
  overrides as the viewport grows. The custom `display` breakpoint is 1920px.
- Width: a form or a page of text is a centered column, `mx-auto max-w-3xl`. Lists and pages with a second column use the whole width.
- Accessibility: every interactive element must be keyboard reachable with a visible focus state;
  use landmarks, real buttons and links, and label icon-only controls.
- i18n: never hardcode user-facing copy. Use `useTranslation()` and add the key to all catalogs in
  `src/i18n/locales/{en,es,eu}.json`. English is the reference catalog and the fallback.
- Basque terminology: follow the
  [Nudo Cero glossary](https://nudocero.es/glosario-deportivo-castellano-euskera/) for sports and
  anatomy terms (`squata`, `ohola`, `dominada`, `luzaketa`, `gerrialdea`, ...), in the locale catalog
  and in `src/data/`. `docs/basque-terminology.md` has the reasons, the alternatives and what to do with a word it lacks.
- Persistence: keep browser storage behind `src/lib/storage.ts` (JSON values, `gimlagun:`
  namespace) and the load/save helpers in `src/lib`. Never store secrets or credentials.
- Tests: colocate as `*.test.tsx` next to the code or under `src/`. Render routed components inside
  `MemoryRouter`. `matchMedia` is mocked in the test setup.

## Layout

```
src/
├── App.tsx         route table
├── main.tsx        entry point
├── index.css       Tailwind import, @theme tokens, base styles
├── components/     shared UI (workout/ holds the workout widgets)
├── hooks/          reusable behavior
├── i18n/           i18next setup + en/es/eu catalogs
├── lib/            storage, data model, block registry, workout engine, formatting, styles
├── pages/          one component per route
└── test/           test setup
```

## Adding a page

1. Create `src/pages/FooPage.tsx` (named export).
2. Register it in `src/App.tsx` with a `<Route path="/foo" ... />`.
3. Add it to `navItems` in `src/components/AppShell.tsx` only if it belongs in the main nav.
   Otherwise, add its path to the `sections` of the item it belongs to. Give the page one `<h1>`: it
   names the browser tab and receives focus after navigation.
4. Add a smoke test if the page has behavior worth protecting.
5. If search engines should find it, add it to `publicPages` in `tools/publicPages.ts`, and its route to
   `src/pages/publicRoutes.ts` instead of `src/App.tsx`: its content is then in the HTML. Otherwise its address
   answers with a 404, which still opens the app. Give it its Spanish and Basque addresses in `src/lib/publicAddress.ts`.

## Guardrails

- Keep the codebase clean: do not add backward-compatibility shims. Stored data of the old block model
  is converted once by `src/lib/upgrade/` (`docs/workout-model.md`, Existing data), the only code that
  reads that shape. Do not add other migrations. Change other stored shapes and APIs directly.
- Do not add a backend, auth or a database unless explicitly requested: the app is static and
  local-first. Never store secrets. Sync access tokens stay in memory; the opaque worker session id is stored locally for autosync and revoked on disconnect.
- Do not edit `package-lock.json` by hand; change `package.json` and run `npm install`.
- Do not commit `dist/`, `coverage/` or `node_modules/`.
- Keep dependencies lean. Prefer platform APIs and existing packages over a new UI kit.
- Keep the shell working at 320px wide and at 1920px wide after every layout change.

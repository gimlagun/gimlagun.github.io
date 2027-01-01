# Gimlagun

A routine tracker for the gym and other sports, built for phones, tablets and large displays.
Mobile-first, multilingual (English, Spanish, Basque) and frontend only for now: data lives in the
user's browser, so the app deploys as static files and needs no server.

## Stack

| Layer     | Choice                   | Why                                                      |
| --------- | ------------------------ | -------------------------------------------------------- |
| Build     | Vite 6                   | Instant dev server, plain static output                  |
| UI        | React 19 + TypeScript    | Component model agents know well, strict typing          |
| Styling   | Tailwind CSS 4           | Utility classes keep styles local and easy to diff       |
| Languages | i18next + react-i18next  | English, Spanish and Basque, selected and remembered     |
| Storage   | Browser localStorage     | Frontend-only iterations; swap for IndexedDB when needed |
| Routing   | React Router 7           | Small, declarative, no server required                   |
| Tests     | Vitest + Testing Library | Fast, jsdom-based, same config as Vite                   |
| Quality   | ESLint 9 + Prettier      | Flat config, formatting settled once                     |

No backend is assumed. The app builds to static files, so it can be deployed to any static host,
CDN or kiosk player. Add a server (or serverless functions) when a feature actually needs one.

## Features

- **Routine management** - create, edit, reorder and delete routines made of exercises with a
  target metric (reps, time, distance or calories), weight, sets and rest.
- **Exercise catalog** - pick from a categorized, searchable catalog with descriptions and
  sensible defaults, or type any exercise name.
- **Default routines library** - ready-made routines grouped by category and covering every block format, addable in one tap and shareable with a link.
- **Share your routines** - a link that carries the routine itself, with or without your weights. The recipient previews it, then starts or saves it.
- **Exercise details** - descriptions from the catalog or your own notes, shown during the
  workout: always visible on tablet and desktop, collapsible on phones.
- **Workout mode** - start a routine and tick off sets, adjusting reps and weight set by set, with a
  rest timer, elapsed time and progress.
- **Circuits** - group exercises into rounds with rest between exercises or rounds, plus an
  optional per-round time cap.
- **Intervals** - running repeats or work/rest intervals with a built-in work timer.
- **AMRAP & EMOM** - open formats with a block timer and round tracking.
- **Ladders & for time** - 21-15-9 schemes with per-round targets, and timed "for time" blocks
  with an optional time cap.
- **Resume anywhere** - an in-progress workout survives a reload, so a locked phone does not lose
  your sets.
- **Activity history** - finished sessions are summarized on the home screen, with a full history
  page including per-set details.
- **Log results from outside** - record exercises you did away from the app; they feed progress
  charts and last-performance hints like a finished workout.
- **Backup & restore** - export everything as JSON and import it on another device or after
  clearing browser data. Where the browser allows it, share the backup file from the share sheet.
- **History as CSV** - one row per set, downloaded from Progress, for a spreadsheet or another app.
- **Google Drive sync (optional)** - keep a copy in a hidden folder of your own Drive and merge
  changes across devices. No Gimlagun server is involved. It is off unless the build has a Google
  client ID; see [docs/cloud-sync.md](docs/cloud-sync.md) for setup.
- **Every screen** - responsive shell for phones, tablets and wall displays, installable via the
  web manifest.
- **Settings** - language, light / dark / system theme, weight unit and workout sounds, remembered on
  the device.
- **Feedback** - send a bug report or an idea; the app opens a prefilled GitHub issue.

## Getting started

Requires Node 22 or newer. `.nvmrc` pins the current LTS, so `nvm use` picks it up automatically.

```sh
npm install
npm run dev
```

Open the printed URL and create a routine to try the workout flow. Use the browser dev tools
device toolbar to check phone, tablet and desktop widths.

## Scripts

| Command                | What it does                       |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Start the Vite dev server with HMR |
| `npm run build`        | Type-check, then build to `dist/`  |
| `npm run preview`      | Serve the production build locally |
| `npm run typecheck`    | Run TypeScript with no emit        |
| `npm run lint`         | Run ESLint over the project        |
| `npm run format`       | Format everything with Prettier    |
| `npm run format:check` | Check formatting without writing   |
| `npm test`             | Run the test suite once            |
| `npm run test:watch`   | Run tests in watch mode            |

## Deployment

The app is static: `npm run build` outputs `dist/`, deployable to any static host or CDN.

GitHub Pages is wired up in `.github/workflows/deploy.yml`: every push to `main` runs the checks
and the build, then publishes `dist/` with `actions/deploy-pages`. In the repository settings, set
**Pages → Build and deployment → Source** to **GitHub Actions**.

- For a root URL (`https://<org>.github.io/`), name the repository `<org>.github.io`. No `base`
  config is needed.
- For a project page (`https://<org>.github.io/<repo>/`), set `base: '/<repo>/'` in
  `vite.config.ts`, otherwise assets 404.
- Deep links work because the build copies `index.html`, without the content of the home, to `404.html`; GitHub Pages serves that for
  unknown paths and React Router takes over. Search engines skip it, because it answers with a 404.
- So the build also writes a page for each public address, with its own title, description and
  canonical address, and `sitemap.xml` from the same list (`publicPages` in `tools/publicPages.ts`).
  New library routines, ready-made plans and sport pages get theirs by themselves; add any other public page
  there. Personal screens such as `/history` stay out.
- Each public page has an address in every language: `/library/push-day` is `/es/rutinas/dia-de-empuje` and
  `/eu/errutinak/bultza-egiteko-eguna`, and the home is also `/es` and `/eu`. They are linked with `hreflang`.
  The app only knows the English path, and links to it: `src/components/AddressRouter.tsx` shows the address in
  the language on screen, and `src/lib/publicAddress.ts` translates. **A new routine, plan or sport page needs its names in
  `src/data/addressNames.ts`, and a name never changes once it is live,** because links and search engines have it.
- The language that the user picked wins over the one of the address, which wins over the browser's and lasts for
  the tab. English addresses ask for no language, so they still open in the browser's.
- Those pages have their content in the HTML too, so they can be read without JavaScript. It is the app
  itself, drawn at build time in the language of the address for someone new (`tools/prerender.tsx`), and stays on screen
  until the app can show the same page (`src/main.tsx`). People who get the app in another language do not
  see it. Whatever these pages show at first must therefore render without `window`; the build fails
  otherwise. Offline, the service worker opens every screen with `app.html`, which is `index.html` without the
  content of the home.
- Titles and descriptions are for search results: at most 60 and 160 characters. **A new routine, plan or sport page needs a title in
  `src/data/pageTitles.ts`,** with what people would search for, and the app shows the same one in the browser tab. Its description is
  made of the first sentences of its own texts that fit (`shortDescription` in `tools/publicPages.ts`).
- Routines, plans and sport pages also say which list they are in, as structured data (`breadcrumbsScript` in `tools/publicPages.ts`), which search
  engines can show instead of the address. The app removes it, with the canonical address, after a navigation.
- `public/robots.txt` points to the sitemap, and `public/google*.html` proves to Google Search Console
  who owns the site: keep both. The site's address is in `tools/publicPages.ts`, `index.html` and
  `robots.txt`.

Data lives in `localStorage`, which is scoped to the origin: each deployed URL starts empty, and
the backup export/import on `/data` moves routines and history between origins or devices, and
the optional Google Drive sync does it automatically. Its setup (a Google client ID passed as the
`SYNC_API_URL` repository variable) is in [docs/cloud-sync.md](docs/cloud-sync.md).

## Structure

```
.
├── docs/                   workout model design notes
├── public/                 static assets (icons, a web manifest per language)
├── src/
│   ├── components/         shared UI (AppShell, LanguageSwitcher, RoutineCard, ...)
│   ├── data/               exercise catalog and default routines library
│   ├── hooks/              reusable behavior (useRoutines, useStoredState, useBreakpoint)
│   ├── i18n/               i18next setup + en/es/eu catalogs
│   ├── lib/                storage, routine data model, backup, formatting, shared styles
│   ├── pages/              one component per route
│   ├── test/               test setup
│   ├── App.tsx             route table
│   ├── index.css           Tailwind import + design tokens
│   └── main.tsx            entry point
├── AGENTS.md               working guide for AI agents
├── vite.config.ts          Vite + Vitest config
└── tsconfig.json           strict TypeScript config
```

## Responsive strategy

- Mobile-first Tailwind utilities, with default breakpoints `sm` 640, `md` 768, `lg` 1024,
  `xl` 1280 and `2xl` 1536, plus a custom `display` breakpoint at 1920px for wall displays.
- Safe-area insets (`env(safe-area-inset-*)`) and `dvh` units keep the shell usable on notched
  phones and in fullscreen.
- Touch targets are at least 44px tall on primary actions.
- A web app manifest plus a Workbox service worker (via `vite-plugin-pwa`) make the app installable
  and usable offline. The service worker is generated at build time - inspect `dist/sw.js` after a
  build rather than editing generated files.

## Design tokens

Semantic colors are defined in `src/index.css` as CSS custom properties and exposed to Tailwind via
`@theme`: `surface`, `surface-raised`, `ink`, `ink-muted`, `line`, `accent`, `accent-ink` and
`accent-soft`. They switch automatically with `prefers-color-scheme`. Use the semantic names rather
than raw palette classes so theming stays in one place.

## Languages

English, Spanish and Basque (Euskara) are supported. The interface starts in the
first supported language among the browser's preferred ones (usually the operating system's), or
English if there is none. An explicit choice is remembered in `localStorage` under `gimlagun:lang`
and always wins. All text, numbers and dates are formatted with the language in use. The switcher lives in the header next to the main navigation.

- Catalogs: `src/i18n/locales/{en,es,eu}.json` (English is the reference catalog)
- Setup: `src/i18n/index.ts`
- To add a locale: add the catalog, register it in `supportedLanguages` and the `resources` map,
  and extend `supportedLngs`.

## Local-first data

The app is frontend only: no backend, no database and no Gimlagun accounts. Anything the app needs to
remember is stored in the user's browser through `src/lib/storage.ts`.

- `readJson`, `writeJson` and `removeStored` are namespaced under `gimlagun:` and never throw when
  storage is unavailable (private mode, embedded webviews) or full.
- `useStoredState` is a `useState` that survives reloads:
  `const [draft, setDraft] = useStoredState('draft', initialValue)`.
- Data stays on the device: clearing site data deletes it. It only leaves the device through a
  backup file or the optional Google Drive sync, which talks to Google directly from the browser
  (`docs/cloud-sync.md`). Without sync, nothing syncs across devices.
- When data outgrows localStorage (roughly 5 MB) or needs structured queries, swap the
  implementation behind `src/lib/storage.ts` for IndexedDB. Callers keep the same module.

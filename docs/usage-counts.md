# Usage counts

Anonymous counts of how many visits Gimlagun gets and which parts are used, kept by
[GoatCounter](https://www.goatcounter.com). The dashboard is <https://gimlagun.goatcounter.com>.

Nothing is sent unless the build has `VITE_GOATCOUNTER_URL`. Only `deploy.yml` sets it, so
development, tests and other builds count nothing.

## What is sent

`src/lib/usage.ts` is the only place that sends anything:

- **Screens:** the route pattern (`/workout/:routineId`), never the real address. An unknown address
  is `/not-found`.
- **Events:** `workout-started`, `workout-finished`, and where a new routine comes from:
  `routine-library`, `routine-generated` or `routine-own` (written in the editor). Routines made
  by a plan or an import, and copies of the user's own, are not counted.
- The site the visit came from (not the page) and the screen width. GoatCounter works out the
  country, language, browser and system from the request itself.

GoatCounter's own `count.js` is not used. It counts only the first page of a single-page app, and it
sends the full address and the tab title, which here can be the name of a user's routine.

## Rules

- Never send names, exercises, results, notes, typed text or any identifier.
- Before adding a count, add it to "Usage counts" in the privacy policy (three languages) and change
  `UPDATED_ON` in `PrivacyPage.tsx`.
- Do not rename an event: its history would be split in two.
- In GoatCounter's settings, leave the collection of individual page views off: the policy says that
  only totals are kept.

## Reading the numbers

Totals are not linked to each other, so compare them (`workout-finished` / `workout-started`) rather
than look for a person's path. Offline use and blockers are not counted. Going back from the summary
and finishing again counts as two finished workouts.

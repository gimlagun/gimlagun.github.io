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
  `routine-library`, `routine-generated`, `routine-imported` (a new one written by the user's AI) or
  `routine-own` (written in the editor). Routines made by a plan, routines changed with AI and copies
  of the user's own are not counted, except that a changed library routine is `routine-library`.
- **Where a new plan comes from:** `plan-library` (also from the offer after a workout), `plan-generated`,
  `plan-imported` or `plan-own` (the editor). Refreshing or changing a plan the user has is not counted.
- **What brings people here:** `reason-sport`, `reason-gym`, `reason-home`, `reason-log` or
  `reason-other`, when somebody answers the optional question on the first-run home
  (`docs/start-flow.md`). The sport chosen afterwards is not counted.
- **Installs:** `app-installed`, when the browser says that the app was installed (`src/lib/installPrompt.ts`). iPhones and
  iPads never say it, so the total leaves them out.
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
than look for a person's path. They cannot tell whether the people who gave an answer finished a
workout: do not add an identifier to find out. Offline use and blockers are not counted. Going back from the summary
and finishing again counts as two finished workouts.

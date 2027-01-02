# Start flow

How a new user learns what to do, without guides or tooltips: the next step is always the biggest
thing on the screen. The path is **pick → train → follow a plan**. The first workout comes before
the plan, because it asks for less commitment and shows what the app does.

## Landing page (`/`)

It shows the product instead of describing it. The first view asks what to train today next to
`WorkoutPreview` (`src/components/landing/`), a short workout with the character that plays like the workout
screen does, and holds the same `StarterPicker` as the first-run home, so a visitor is one tap from a workout.
The preview loads the figures after the page, stops when it leaves the screen, can be paused, and
starts paused for people who prefer reduced motion. "Open Gimlagun" in the header is for people
who already use the app.

Then come three promises (know what to do, know what comes next, see progress), each beside a piece of the app
with an example in it (`PromisePieces`): the steps of an exercise, the next session of a plan, and the line of
an exercise with the next weight. The pieces use the app's own parts and texts, cannot be pressed, and are
hidden from screen readers, because the text beside them says the same.

Last, links to the library filtered for who the visitor is, or to [the page of their sport](#sport-pages), in short groups (`audienceGroups`), and a section for
people who bring their own training. The links name
only sports with routines written for them, not those that only have general routines with their tag.
Format names such as AMRAP belong only in the last section: they put beginners off.

The build (`tools/publicPages.ts`) writes the pictures shown when a link is shared, drawn by
`tools/sharePicture.tsx`, and the tags that name them, in the language of each address. `share.png`,
`share.es.png` and `share.eu.png` ask what to train today and are for every page without its own.
Library routines have theirs at their address with `.png`: the name, time, equipment and an exercise figure.

## Home (`/routines`, "Train" in the navigation)

The home answers "what do I train now?" and always offers a Start button. The first card depends
on the user's situation; the first match wins:

| Situation                                   | Card                                                  |
| ------------------------------------------- | ----------------------------------------------------- |
| A plan in use                               | `PlanNextCard`: its next session, **Start**           |
| No routines (and no plan in use)            | `StarterPicker`                                       |
| Routines, no plan, something finished today | Done today, and the next routine with a quieter Start |
| Routines, no plan                           | The next routine, **Start**                           |

- **The next workout** shows the still figure of its first exercise (`RoutineFigure`) and has the only solid button of the page.
- **Your routines** are rows (`RoutineRow`): figure, name, exercises and time, a quiet Start (an icon on a phone) and the menu. The
  description is only on the routine's page. The routines of the plan in use are folded under its name; a search looks at all of
  them. Below them, the last three workouts, each a link to its row in Activity.
- **Deleting a routine** asks nothing. `UndoNotice`, a bar at the bottom, says it and puts it back in its place until the user
  goes to another screen (`undoDelete` of `RoutinesProvider`). Deleting it on its own page opens the home, with the same bar. A
  routine that a plan uses only leaves the list, and the bar says so.
- **`PlanCheckNote`**, one line under `PlanNextCard` about the plan's optional check ("Seeing that it worked" in
  `docs/training-plans.md`), never before the first workout.
- **`InstallInvitation`**, one row under the card for people who came back ("Installing the app", below).
- **`StarterPicker`** asks for equipment and time, both preselected, so there are matches before
  the first tap. `starterRoutines` (`src/lib/starter.ts`) ranks the library: close to the time,
  beginner first, no sport-specific routines. It never offers the ones in `notForFirstVisit` (add-ons to another
  session, routines for one group of people or one test, and the barbell lifts), nor the second day of a pair before the first. The answers are stored under `starter` and prefill
  the plan generator until it has answers of its own.
- **What brings you here?** (`VisitReasonQuestion`, `src/lib/visitReason.ts`): an optional question below the
  `StarterPicker` of the first-run home, not on the landing page. Each answer leads somewhere: a sport
  (`sportsWithRoutines`, the list the landing page also uses) or the gym or short workouts at home to the library with
  filters, own training to the editor, and anything else to the whole library. It is gone once answered
  or after the first workout. Only the fact that it was answered is stored (`visit-reason-answered`); the answer
  is counted (`docs/usage-counts.md`).
- **Next routine without a plan** (`src/lib/nextRoutine.ts`): one saved since the last workout,
  otherwise the one done longest ago.
- **With a plan**: the next session waits for the user, on whatever day. "Choose another" opens the others, and after enough
  training the card suggests rest with a quieter Start ([training-plans.md](training-plans.md), What comes next).
- **Fancy something else?** (`SuggestedRoutines`, `src/lib/suggestions.ts`): below the card, with or
  without a plan, three library routines the user does not have yet. Never the one for entry tests, which nothing the user tells the app asks for.
  They fit the answers of the plan in use (or the generator's last ones, or the first-run ones):
  equipment and areas to go easy on always, then sport, goal, level and time. They change every
  day. On a phone their purpose is left out. Start is quieter than the plan's, and the workout counts for the plan only if it has that routine.

While a workout is in progress, the training bar is the way back to it, and nothing else is
suggested.

The user's routines and recent activity stay below the card once there are any.

## Choosing in the library

A card describes the library routine: a still figure of its first exercise, the title, the levels and time, what the routine is for (`purpose`, one sentence), the first three
exercise names with "+N more" (not on a phone), and the sport and equipment tags. The whole card opens the routine's page, and a quiet Start opens the
workout. The purpose of a second day names the first one, so when the filters leave the first day out the card shows
the exercise names instead. On the routine's page the purpose and the time come first, then the exercises, each with its figure, and last the description
(`RoutineAbout`): a line or two that the purpose does not say, without the list of exercises, and then short points under a label, always in the same order: Check first, Set up,
Make it easier, How hard, Progress and When. The labels are in `src/data/descriptionPoints.ts`, a library routine has its own `points` (the ones several routines give in the same words are in
`src/data/defaultRoutines/sharedAdvice.ts`), and its `cue` adds the two on effort and progress unless the routine has
its own. Generated routines use the same labels. The result is still one plain string, with paragraphs, lines that start with `- ` and `**bold**`, which `src/lib/formattedText.ts` reads and `FormattedText` draws, never as
HTML. What a person types is read the same way, line breaks included. Places that need plain words use `withoutFormatting`. A saved routine's page has the same order. Figures load only
once near the screen.

Under the text there is a way on (`RelatedToRoutine`): the ready-made plans that have the routine, if any, and four similar ones, which also link the pages to each other for
search engines. `src/data/relatedRoutines.ts` ranks them by the exercises, sports, equipment, levels and time they share, and by being in the same plan, so the other day of a pair and the version
for home come early. They always share a level. Going back from one of them keeps the filters of the library. Last come links to the pages of its sports.

**Search** puts the best match first, in one list instead of the category sections (`rankItems` in `src/lib/filter.ts`): the
exact name, then every word in the name, then in the purpose, then in the description and its points, and last what matched a tag or an exercise. So
"rodilla" finds the routine for knees before those that mention push-ups on the knees. Ties go by minutes. Without words to search, the categories stay, shortest first. Either way the second day of a
pair goes right after the first (`pairDays` in `src/lib/starter.ts`), even when it is shorter.

The equipment the user already told the app (`swapPreferences`) is applied when the address has no
filters, and only when it leaves some routines out and keeps at least one. A chip under the search
field, "Only with my equipment", switches it off. Off is written as `equipment=any` so it survives
opening a routine and coming back. While the selection is exactly that set it does not count on
"More filters" and does not show "Clear filters"; "Clear filters" clears equipment too.

## Sport pages

`/sports/:sportId` is a page for each sport with a ready-made plan (`sportPageIds` in `src/data/sportsWithRoutines.ts`), so that search engines
have more to list than a filter. Padel and tennis share theirs, because they have the same plan and routines. It says how strength helps the sport, what to train and when
(`src/data/sportPages.ts`, from "Sport by sport" in `docs/routine-criteria.md`, with no promises about injuries), and then lists the plans and the
routines, those written only for the sport first. The landing page and the routines of the sport link to it. The question on the home still
opens the filtered library. A sport gets its page when it has a plan: add its texts, its title in
`src/data/pageTitles.ts` and its addresses in `src/data/addressNames.ts`.

A page with a `hub` (`src/data/sportHubs/`, one file for each page, running, skiing and padel with tennis for now) says how to train for the whole sport instead of two short texts, and `SportHub.tsx` draws it: where you are in the year, which leads to a plan or a
routine and is not saved; three to five qualities in order, each with its dose, exercises, routine and how sure we are; the ways of doing the sport; a week around the sport, without weekdays;
questions; and what was studied, with its sources. An exercise opens in place. An empty list of variants or questions is not shown. Mobility is a short text, with exercises and routines of its own (`mobilityTraining`) where the sport asks for more, as in running. `alsoUseful` lists general routines that help in the sport, under its own ones: they get no sport tag, which would rank them lower for everyone else. `cardioDay` names the easy cardio of the week, such as an easy run. A `picture` shows the character doing the sport, under the introduction; running, skiing and padel with tennis have one for now. `tools/sportPictures.ts` draws
them, light and dark, in `public/pictures`, from one file for each in `tools/sportPictures/`. `when` is then the rule under the weeks. The tests check that every link fits the sport, that names in the texts are real, and that jump days keep two days between.

## Starting from the library

Start is on every library card, quiet because there are many, and is the main action of a routine's page. `useStartLibraryRoutine` saves the routine to
the user's list, unless it is there already, and opens the workout. "Save for later" and "Make a
copy", the way to change it (`docs/routine-tailoring.md`), are on the routine's own page.

## Sharing a library routine

**Share**, in the bottom bar of a library routine's page, hands its address (`/library/<id>`) to the
share sheet, or copies it where there is none (`src/lib/shareLink.ts`). The link carries no user
data. Whoever opens it can press Start right away.

The build makes a page for every routine in `defaultRoutines` (`tools/publicPages.ts`), so a new
routine gets one by itself, once it has a title in `src/data/pageTitles.ts`. It is `index.html` with that title and a short description, in English,
in the title and the preview tags that search engines and chat apps read, and with the page itself. Without it GitHub Pages
would answer with its 404 page. Ready-made plans and the other public pages get one too (`README.md`,
Deployment).

## Sharing the user's own routine

**Share**, in the bottom bar of a saved routine's page, makes a link that carries the routine:
`/shared#r=<code>` (`src/lib/routineLink.ts`). There is no server, and browsers never send the part
after `#`, so nobody but the people with the link can read it.

- **The code** is a format digit and the name, description and blocks as compressed JSON in
  base64url, without ids. The digit is `2`, for the blocks of the current model. A link of format `1` is
  read through the conversion (`docs/workout-model.md`, Existing data). Change the digit when older
  versions could not read a new format.
- **Weights** are left out. A routine that has any opens a small panel first, with "Include my
  weights" unticked.
- **Opening it** shows a preview with Start and "Save to my routines". Nothing is stored before one
  of them, and both make a copy with new ids and no `libraryRoutineId`. If the user already has a routine
  with that name and those blocks, Start and Open use it instead.
- **Reading it** treats the link as untrusted: size limits (also while unpacking), the storage
  validators, then the rules and ranges of the editor. A link is either _damaged_ or _unsupported_,
  which means that it needs a newer version of the app.
- It is a snapshot: later changes do not reach it. Chat previews are the generic one, because no
  server sees the name. The build copies `index.html`, without the content of the home, to `shared.html` so the page is not a 404.

**The installed app.** On iPhone a link opens in Safari, whose data is separate from the installed
app. So only the installed app (`isStandalone`) offers **Paste a link** on the home, which takes
links to shared and library routines. In Safari the preview has a hint with "Copy link".

**Its icon, shortcuts and install dialog** come from the manifests in `public/`: one for each language, because a manifest
has only one. `src/i18n/index.ts` points the page to the one in use. They are the same app: all have the `id` `/routines`,
which is what browsers worked out before there was one, so never change it. `tools/manifests.test.ts` keeps them equal but for
their texts. An installed app may take days to show a change, and Chrome on a computer keeps the icon it has.

- **Shortcuts**, on a long press of the icon (a right click on a computer; iPhones have none): workout for today, log a
  result and progress. Android shows three at most.
- **An app that is already open** is not loaded again (`focus-existing`), so a workout goes on. `AppLaunches` opens the
  screen of the shortcut or link. The icon on its own changes nothing.
- **The pictures** in `public/icons` and `public/screenshots` are drawn by `tools/installPictures.ts`. Run it again when the
  logo or one of those screens changes.

## Installing the app

**`/install`** (`InstallPage`) is opened from the "Install app" row of Settings, which every browser has and the installed
app does not, and from the foot of the landing page. It is a public page, so its address can be shared. `installWay` (`src/lib/installPrompt.ts`) decides what it shows:
the button where the browser offers its own dialog (`beforeinstallprompt`), the steps for this browser where it does not
(`src/lib/installWay.ts` reads the user agent), or "open this page in your browser" inside Instagram and similar apps,
which cannot install. The HTML that the build writes has the steps for all of them. On an iPhone or iPad it
says that the app starts empty, because its data is apart from the browser's.

**The invitation** (`InstallInvitation`, rules in `src/lib/installInvitation.ts`) is one row on the home, below the next workout and
never above it. It appears after finished workouts on two different days, where the app can be installed: with the browser's
offer, or in Firefox on Android, which has none. It goes for good with "No, thanks", when the browser's dialog is
refused, once the app is installed, or after five days of being shown. It never shows on the first-run home, during a
workout, in the installed app, on large displays, or on an iPhone or iPad, where the app starts empty.

## After a workout

The summary shows the next session of the plan, with its figure and its time, and a link to the plan. Without a plan in use it offers to follow one in a tap: "Next time: Full body
B? Follow Beginner full body". The workout just done counts already. See [training-plans.md](training-plans.md), What
comes next.

## The optional profile

Nobody has to fill it in. **Your profile** (`/profile`), the first row of Settings, holds level, equipment, what
to go easy on, balance work, cardio outside the app, birth year and body weight (`src/lib/profile.ts`), each of them
optional. Every answer is saved at once, and the page says so; the numbers on blur or Enter. Balance work goes by age unless
the user says always or never. The age is worked out each time (`profileAge`) and never stored. It changes no other answer. A new visit to the routine,
plan or AI import form starts from the last answers with the profile's answers over them; a plan
being refreshed or changed and a restored draft keep their own. Changing an answer there counts for
that visit only. Both generators fold what the profile answers into one line, **About you**, with "Change"
and a link to the profile inside. The preview of a plan says "For you: …" while its answers are the profile's, and links to it. Without a
profile, the results invite to set it up. Body weight
is only used in Progress, to show barbell lifts in body weights (`src/lib/strengthRatio.ts`); birth
year and body weight never go into the AI prompt.

## Creating a plan

"New plan" opens the generator. Ready-made plans, the AI import and the manual editor are links
below its form, under "Other ways to create a plan".

## Activity (`/history`)

One row per entry under its month: day, name, time, and the start of its note (`ActivityRow`). It opens in place with the sets, the note
and Delete, or with the sets and the links of a result logged by hand. An address with `#session-<id>` opens that row.

## Empty screens

Activity and Progress link back to the home while they are empty.

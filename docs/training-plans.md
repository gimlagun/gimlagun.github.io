# Training plans

A training plan is a list of routines that take turns. It answers _what do I do next?_, on whatever day the
user trains. Routines stay the unit of a workout; a plan only puts them in order.

**Status:** implemented. Update this file in the same change as the model.

## Model

`src/lib/plans.ts`:

```ts
export type TrainingPlan = {
  id: string
  name: string
  description: string
  routineIds: string[] // each routine once, in order
  timesPerWeek: number // 1..7, a guide
  replaced?: Record<string, string[]> // routines each one took the place of
  currentSince: string | null // null while the plan waits
  /** Answers and seed when the plan came from the generator, for Refresh. */
  generator: { options: GeneratorOptions; seed: number; custom?: boolean } | null
  /** Experience, minutes, equipment and areas to go easy on behind a plan made with AI. */
  answers?: PlanAnswers | null
  /** The check chosen to see how the plan goes. Null after a no, missing while not answered. */
  check?: PlanCheck | null
  createdAt: string
  updatedAt: string
}
```

A plan has no dates, weekdays or end. **One plan is in use** and the others wait: `currentPlan` is the one with
the latest `currentSince`, so two devices that each chose one agree after a sync. A new plan is put in use at once.
"Use this plan" and "Stop using" (`choosePlan`) change it, and nothing is lost by waiting. Plans are stored under the
`plans` key and are part of the JSON backup and of sync.

Plans from before this model had weekdays. They are not converted: loading skips them (what was on the device can be
downloaded under "Unreadable data" in `/data`), and a backup or a Drive file that has some gives everything else.

`generator` is set by the generate flow and by ready-made plans, so the plan
detail page can offer **Refresh exercises** (`/plans/:planId/refresh`: the plan's own routines with
close alternative exercises, see `docs/plan-generator.md`); `custom` tells the two apart. The
refresh reuses a routine kept only for the plan (`planOnly`) unchanged and leaves it as before. Backup validation
accepts the field.

The plan and routine editors, the plan generator's preview and the ready-made plan page keep
unsaved changes in `src/lib/formDrafts.ts` (key `form-drafts`, one draft per form) and offer to
restore them on the next visit. The AI page restores its draft without asking, with **Start over**
next to it: the flow sends the user to another app, and a phone may reload the page meanwhile.
Drafts are not part of the backup.

## Deleting and editing routines in use

A plan links to the live routines; plans never keep a copy of them.

- **Deleting** a routine that any plan uses, waiting ones included, sets `planOnly` on it instead
  of removing it. `useRoutines().routines` leaves those out, so lists, pickers and name matching
  ignore them; `getRoutine` still finds them, so the plan works as before. The routine page can put
  it back in the user's list. Backup and sync include them.
- A `planOnly` routine is removed for good when the user edits or deletes the last plan whose
  `routineIds` have it (`PlansProvider`). Never on load, reload or sync: a plan that is missing there may
  only be unreadable. A plan that waits keeps it.
- **Editing** a routine that plans use shows a notice, since the plans change too, and
  offers to save the changes as a new routine instead.
- The Edit link of a plan's routine opens the editor with `?plan=<id>`. When the plan has the routine, Save and
  Cancel return to it, and "Save a copy for this plan" replaces the generic save-as-new.
- The routines of the plan in use also offer Swap on each exercise (`swapExercise`), which edits the shared routine
  in place, with an Undo that only applies while the routine still holds what the swap wrote. A library routine offers
  "Make a copy" instead.
- A copy takes the place of the original in that plan (`replaceRoutine`), which notes it in `replaced`: the workouts of
  the original count as the copy's, so the copy does not come up as never done.

## Library routines

A routine added from the library has `libraryRoutineId`. It is read-only and follows
the library, so plans that use it improve with it; a copy made to change it has null
(`docs/routine-tailoring.md`). `materializeLibraryRoutine(id, routines, language)`
returns the one in the user's list, or a new `RoutineInput` built from the library. The plan editor offers library routines
directly and creates them only when the plan is saved.

## Ready-made plans

`src/data/libraryPlans.ts` holds curated plans built only from library routines,
each with goals, levels, the times a week it suits and a rotation. Equipment, sports
and the longest session are derived from the routines, never written by hand.
What a plan is (`description`, to choose by) and how to follow it (`advice`: where to put the sessions, when to add
weight) are two texts: the list shows only the first, the plan's page both, and a saved plan keeps them together.

On the Plans page (`src/components/ReadyMadePlans.tsx`) they come in four groups, `libraryPlanGroup`: to start, at home,
strength and muscle, and for a sport. Each plan is in one, worked out from its goals, levels and equipment. They share the
search, the filters and "Only with my equipment" with the library (`useLibraryFilters`, `LibraryFilterPanel`), kept in the
address so that coming back from a plan finds the same list. Nobody is asked for a wall: it never counts as equipment here.
Each has the figure of one of its exercises (`figure`, no two alike). On a phone a plan is a row without its description.

They are browsable at `/plans/library/:libraryPlanId`, where the user says how
many times a week and saves through the same preview as an import, without exercise
edits. The saved plan is the user's own: later changes to the rotation in the library do not reach
it, while changes to its library routines do.

## What comes next

`src/lib/planOrder.ts` works everything out from the plan and the finished sessions. Nothing is stored as a cursor:

- **Next** is the first routine never done, in the order of the plan, then the one done longest ago (`planQueue`). So
  two routines on three days a week take turns, training out of order needs no repair, and a routine added later comes first.
- **A workout counts by its routine**, wherever it was started from and also from before the plan. Sessions say nothing
  about plans; what older ones say is ignored.
- A routine that no longer exists is skipped.
- `planCounts` gives the sessions done since the day the plan was made, and those of this calendar week. There is no
  adherence: nothing is ever missed or late.
- **Rest** (`restReason`) is a suggestion after any workout today, after one yesterday when the plan leaves a day between
  (up to three times a week), or when the last seven days have as many days trained as the plan asks for. The card says
  so and Start gets quieter, but stays.
- Dates are handled as local date keys (`src/lib/dateKey.ts`). Day math goes through UTC on the y/m/d components, so
  DST never shifts a day; `useToday` refreshes the key at midnight and when the tab becomes visible.

`PlanNextCard` shows it on the home and on the plan's page: the next session with Start, the last workout, and "Choose
another", with the minutes, main muscles and last time of each of the others.

After a workout, `PlanAfterWorkout` says what comes next when it counts for the plan in use. Without a plan in use it offers one
(`src/lib/planOffer.ts`): a saved plan with that routine, else the ready-made plan with it that suits the known answers,
followed in one tap, else a link to the generator. With another plan in use it says nothing.

## The plan's page and its editor

`/plans/:planId` has what the user trains first, the next session and then all of them, and after it the counts, the check and the calendar. From
1024 px those go in a second column. The editor has the sessions, as rows with their figure, before the description, which a plan needs least.

## Seeing that it worked

Weights show their own progress; jumping and endurance do not. So a plan can go with one optional check
(`src/lib/planCheck.ts`), done at its start and again four weeks later: the longest of three jumps, or the distance in 12
minutes running, walking, rowing or on a bike.

- **Who is offered what:** no jump for beginners, for an unknown level or for somebody who goes easy on knees or jumps. The
  others follow `limitationRules` and the equipment too (`availableChecks`).
- **Where:** `PlanCheckCard` on the plan's page, after the sessions. `PlanCheckNote`, a line under the next workout on the home, appears only from the
  first workout on and in the first two weeks of the plan, and again when it is time to repeat, after at least four workouts.
- **One "No, thanks" ends it** for that plan (`check: null`). It never blocks a workout, and a waiting plan asks for nothing.
- **Results are logged results** (`docs/workout-model.md`), and the plan keeps only their ids: one deleted on `/log` is asked for again. They
  have a name of their own and no catalog id, because the history of "Broad jump" is in repetitions and that of "Running" in
  distances of any length. The name is in the language of that day, so a change of language starts another line in Progress; the plan
  still compares both.
- **A small difference is "about the same"**, a lower result is said without a judgment, and nothing says that the plan caused it. The limits
  and their sources are in "Checking a plan" of `docs/routine-criteria.md`.

## Training days in the calendar

`PlanCalendar`, on the page of the plan in use, saves an `.ics` file (`src/lib/planCalendar.ts`) with one "Training" event that
repeats every week. It is the only reminder there can be without a server.

- **The plan keeps no days.** They are chosen there and then, starting from `defaultWeekdays`, and are not stored. The event does not
  name a session, because the next one depends on what was done: its link opens the home, which says it.
- The event lasts as long as the longest session, begins on the first chosen day whose time is still to come, has no end date and no time
  zone, so 18:00 stays 18:00 all year and when traveling.
- **Taken again:** the `UID` comes from the plan and `SEQUENCE` grows, so a calendar may update the event it has. Not all of them do,
  so the screen says to delete the earlier one. The calendar never follows later changes to the plan, and the screen says that too.
- The installed app on an iPhone leaves the link out: it would open Safari, which has none of the app's data.
- Sharing the file is offered only where the browser takes it.

## Disclaimer

Plans are general guidance, not professional advice. `src/components/PlanDisclaimer.tsx` (copy
under `plans.disclaimer`) is shown on the plans list, the plan detail page and the import preview
above the save button. Any new plan surface, such as the generator, shows it too. It is there in full until the user
has a plan, and then as one line with a link to "Your health" in the terms (`/terms#health`), which say the same: keep both
texts in step.

## AI-assisted creation

The app never calls a model. It writes a prompt, the user runs it in their own AI, and the app
imports and validates the answer. No API keys or backend.

0. **Known answers** - the form starts from the generator's last answers, else the home's
   (`starter`). Areas to go easy on go into the notes, where the user sees them.
1. **Brief** - `src/lib/planPrompt.ts` builds an English prompt from goal, experience, times
   a week, session length and equipment. It asks for a short summary in the user's language and then the
   plan in one code block, so the user can judge it and ask for changes in the chat. Recent training
   (`src/lib/trainingSummary.ts`) is added only when the user ticks it, and never names or notes of
   sessions. `src/components/AiMessage.tsx` copies or shares it and says what comes next. The catalog is projected to a compact index
   (`id | name | default target`, grouped by category, filtered by equipment, bodyweight always
   included) - never the full catalog content. The prompt spells out block semantics, rest
   defaults, time estimation, how sessions take turns and the output language, which applies to plan and
   routine names, descriptions and free-text exercise names. It also asks for a hands-free flow:
   timed intervals, and blocks that share equipment placed together.
   The page has one main button at a time: Copy prompt, then Paste the answer once the prompt was copied or shared, or after a reload, and at the
   end Save. `/routines/import` does the same. Both pages share `src/components/AiRequest.tsx`: examples to tap under the request, and level, equipment and areas to go easy on folded into one line.
2. **Answer** - the AI returns a **plan source** (`src/lib/planSource.ts`), a small versioned
   format independent of the internal block model:

   ```ts
   {
     planSourceVersion: 2,
     name, description?, timesPerWeek,
     days: [{ routine: string } | { library: string }], // in order, each once
     routines: [{
       name, description?,
       blocks: PlanFormatBlock[] // the model's blocks (src/lib/planBlock.ts)
     }]
   }
   ```

   Answers from older prompts still import: days with `weekday` are put in that order, rest days (`routine: null`) and
   repeats are dropped, `startDate` is ignored, and without `timesPerWeek` it is the number of training days. Sets and rounds are capped at `MAX_SETS`, seconds at `MAX_SECONDS`, reps, meters and
   calories at `MAX_TARGET_VALUE` and `weightKg` at `MAX_WEIGHT_KG` (`src/lib/limits.ts`); a larger
   value is a normal field error. When an answer holds several JSON objects, the last one with
   `planSourceVersion` is used, so a whole copied chat gives its newest plan.

   **Version 2** (`src/lib/planBlock.ts`) is the one the prompts ask for. A block has the `format` of the
   model (`docs/workout-model.md`), its `exercises` and an optional `repeat`:

   | Format      | Fields, besides `rounds`                                                                   |
   | ----------- | ------------------------------------------------------------------------------------------ |
   | `untilDone` | `restBetweenExercisesSeconds` (0), `restBetweenRoundsSeconds` (90)                         |
   | `timed`     | `workSeconds`, `restSeconds` (0), `restBetweenRoundsSeconds`                               |
   | `every`     | `everySeconds` or `restSeconds`, `per` (`round` or `exercise`), `restBetweenRoundsSeconds` |
   | `amrap`     | `durationSeconds`, and no `rounds`                                                         |
   | `forTime`   | `timeCapSeconds`                                                                           |
   - An exercise has `exercise` (catalog id or name) and at most one of `reps`, `seconds`, `meters` and
     `calories`: a number, `"8-10"`, `"8+"` or `"max"`. Optional: `weightKg`, `rpe`, `note`, `warmup`, `name` (a
     name of its own for a catalog exercise), `workSeconds` (in `timed`) and `perSide` (free text).
   - A list gives one value per round, in the amount, `weightKg` and `rpe`: `"reps": [12, 10, "8+"]`. Its length
     must be the number of rounds. An `amrap` takes none.
   - `every` with `restSeconds` lets the app size the window, for the longest round. Models get sums wrong.
   - In `timed`, an exercise without an amount works for the time of the format.

   **Version 1** names its blocks by `kind` (`sets`, `circuit`, `interval`, `amrap`, `emom`, `ladder`, `forTime`), with
   one number per target. The plan generator writes it, and answers from older prompts still import. Each block is
   read by the field it has, `format` or `kind`, so an answer that mixes them imports too.

3. **Parse** - `parsePlanSource` accepts bare JSON, a fenced block or the first balanced object in
   prose. It validates structure, positive numbers, routine references
   (against the source or the user's routines), duplicate routine names and conflicting metrics.
   Slips with one sensible reading are put right first (`src/lib/planAnswer.ts`): curly quotes,
   comments, trailing commas, numbers written as text, empty fields. A range stays one in an amount of
   version 2; anywhere else "8-10" becomes its low end and the review says so. A pasted prompt is
   recognized, so its example plan is never imported. Errors are structured (`{ code, path, detail }`) and can be turned into a repair prompt.
4. **Resolve** - exercise queries match by exact id, then normalized name in en/es/eu.
   Plurals, hyphens and small words do not matter. Every other name is listed in the review with a
   first choice (`defaultExerciseChoices`): the same exercise without its equipment word, else the
   text as written. Similar exercises are only suggested. Nothing there blocks saving.
5. **Compile** - `compilePlanSource` builds real blocks with `buildFormatBlock` (version 2) or `buildSourceBlock` (version 1),
   creates a routine whose name is taken, by the user's list or a library routine, under a numbered one
   ("Full body A 2"; only a refresh reuses by name, see `reuseByName`), estimates session time and warns about long sessions, empty
   routines or a plan for seven times a week. In version 1, sets and circuits without an explicit duration are put on
   the clock like library routines (`setsBlock` and `circuitBlock` in `src/data/defaultRoutines/build.ts`), and a circuit with a hold gets 10 s to
   change exercises unless the source says otherwise. Saving creates the routines first and the plan last.

6. **Change** - the review edits like the generator's (swap, amounts, remove, Undo) and can ask the AI
   for a change: `buildChangePrompt` sends the plan as the review shows it, with the whole brief, so a
   new chat works too. **Change with AI** on a plan's page (`/plans/import?change=<planId>`) does the
   same for a saved plan. `src/lib/planExport.ts` writes routines as version 2, which loses only
   the description of a free-text exercise and the routine's own time to get ready. The prompt says that a window of `every` holds its rest too. Routines the answer does not change
   are reused, changed ones get a numbered name, and the old plan waits. The form starts
   from the plan's own answers (`generator` or `answers`), plus any newer area to go easy on. The
   goal and notes are not stored on the plan, since it travels in backups and sync.

The plan source format is versioned (`planSourceVersion`), so it can change without breaking
older answers.

The on-device plan generator, which produces the same plan source format without an AI, lives in
[plan-generator.md](plan-generator.md): `src/lib/planGenerator.ts` seeds its choices from
`src/data/planTemplates.ts`, and `src/components/PlanSourcePreview.tsx` is the review step shared
with the AI import and ready-made plans.

A library session is materialized by the compiler: the plan stores the routine like any other, and
reuses the one in the user's list with the same `libraryRoutineId`.

## Code map

- `src/lib/plans.ts` - model and storage.
- `src/lib/planOrder.ts` - what comes next, the counts and when to suggest rest.
- `src/lib/planCheck.ts`, `src/hooks/usePlanCheck.ts`, `src/components/PlanCheckCard.tsx`, `home/PlanCheckNote.tsx` - the check.
- `src/lib/planCalendar.ts`, `src/components/PlanCalendar.tsx` - training days as a calendar file.
- `src/lib/planOffer.ts` - the plan offered after a workout.
- `src/lib/planSource.ts` - plan source types, parser, catalog resolution, compiler.
- `src/lib/planPrompt.ts` - brief, catalog index, change and repair prompts.
- `src/lib/planAnswer.ts` - slips of an AI answer put right before validating it.
- `src/lib/planBlock.ts` - blocks of version 2: types, checks, to the model and back.
- `src/lib/routinePrompt.ts`, `routineSource.ts` - the same for one routine ([routine-tailoring.md](routine-tailoring.md#change-with-ai)).
- `src/lib/planExport.ts` - plans and routines written back as plan source.
- `src/lib/trainingSummary.ts` - recent training for the prompt, when the user adds it.
- `src/components/PlansProvider.tsx`, `src/hooks/usePlans.ts` - shared plan state.
- `src/components/PlanRoutines.tsx`, `PlanCard.tsx`, `TimesPerWeekPicker.tsx`, `PlanDisclaimer.tsx`,
  `home/PlanNextCard.tsx`, `workout/PlanAfterWorkout.tsx` - plan UI.
- `src/lib/planDays.ts` - the usual week for a number of times, for the generator's rules on rest.
- `src/lib/planVolume.ts` - weekly sets per muscle group for the preview.
- `src/lib/random.ts` - seeded random number generator (mulberry32).
- `src/data/planTemplates.ts`, `src/lib/planGenerator.ts` - generator rules and engine.
- `src/data/libraryPlans.ts`, `src/components/ReadyMadePlans.tsx` - ready-made plans built from library routines, and their list.
- `src/components/PlanSourcePreview.tsx` - the shared review and save step.
- `src/components/AiAnswerForm.tsx`, `UnknownExercises.tsx` - the pasted answer with its errors, and the names the catalog
  does not settle. Shared with the change of one routine.
- `src/pages/PlansPage.tsx`, `PlanDetailPage.tsx`, `PlanEditorPage.tsx`, `PlanImportPage.tsx`,
  `PlanGeneratorPage.tsx` - routes `/plans`, `/plans/:planId`,
  `/plans/:planId/edit`, `/plans/new/manual`, `/plans/generate`, `/plans/import`.
- `src/pages/LibraryPage.tsx`, `LibraryRoutinePage.tsx`, `LibraryPlanPage.tsx` - routes
  `/library`, `/library/:routineId`, `/plans/library/:libraryPlanId`.
- `src/hooks/useToday.ts` - the date key that survives midnight.

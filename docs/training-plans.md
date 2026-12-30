# Training plans

A training plan is a weekly schedule on top of routines: it answers _what should I do today, and
how far into the plan am I?_ Routines stay the unit of a workout; plans only schedule them.

**Status:** implemented. Update this file in the same change as the model.

## Model

`src/lib/plans.ts`:

```ts
export type PlanDay = { weekday: number; routineId: string | null } // ISO 1..7, null = rest

export type TrainingPlan = {
  id: string
  name: string
  description: string
  startDate: string // local date key, YYYY-MM-DD
  days: PlanDay[]
  status: 'active' | 'archived'
  archivedAt?: string | null // date key; adherence stops there
  dayHistory?: { until: string; days: PlanDay[] }[] // patterns that applied before `until`
  /** Answers and seed when the plan came from the generator, for Refresh. */
  generator: { options: GeneratorOptions; seed: number; custom?: boolean } | null
  /** Experience, minutes, equipment and areas to go easy on behind a plan made with AI. */
  answers?: PlanAnswers | null
  createdAt: string
  updatedAt: string
}
```

A plan has no end date or week count: it is a weekly pattern that repeats every
week until it is archived. Several plans can be active at once; the home card
lists one row per active plan: today's workout with Start, or "Rest day" or "Done today" with
the next session, plus the last planned workout when it was missed. Plans are stored under the `plans` key and are
part of the JSON backup (version 3). A rest day also offers the next planned workout with **Do it today**,
which counts for its own plan day. When no plan is active, the workout summary can turn the routine
into a weekly plan (**Repeat this every week?**), crediting today's session when today is one of the days.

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

A plan day links to the live routine; plans never keep a copy of it.

- **Deleting** a routine that any plan uses, archived ones included, sets `planOnly` on it instead
  of removing it. `useRoutines().routines` leaves those out, so lists, pickers and name matching
  ignore them; `getRoutine` still finds them, so the plan works as before. The routine page can put
  it back in the user's list. Backup and sync include them.
- A `planOnly` routine is removed for good when the user edits or deletes the last plan whose
  `days` use it (`PlansProvider`). Never on load, reload or sync: a plan that is missing there may
  only be unreadable. Archiving keeps it.
- **Editing** a routine that active plans use shows a notice, since the plans change too, and
  offers to save the changes as a new routine instead.
- A plan day's Edit link opens the editor with `?plan=<id>&weekday=<n>`. When that day uses the
  routine, Save and Cancel return to the plan, and on an active plan "Save a copy for this day"
  replaces the generic save-as-new: it points only that weekday at the numbered copy.
- Active plan days also offer Swap on each exercise (`swapExercise`), which edits the shared routine
  in place, with an Undo that only applies while the routine still holds what the swap wrote. A day
  with a library routine offers "Make a copy" instead, which takes its place in that plan.

## Library routines

A routine added from the library has `libraryRoutineId`. It is read-only and follows
the library, so plans that use it improve with it; a copy made to change it has null
(`docs/routine-tailoring.md`). `materializeLibraryRoutine(id, routines, language)`
returns the one in the user's list, or a new `RoutineInput` built from the library. The plan editor offers library routines
directly and creates them only when the plan is saved.

## Ready-made plans

`src/data/libraryPlans.ts` holds curated plans built only from library routines,
each with goals, levels, suitable day counts and a rotation. Equipment, sports
and the longest session are derived from the routines, never written by hand.
They are listed on the Plans page and browsable at `/plans/library/:libraryPlanId`, where a weekday picker
maps the rotation onto the week and saves through the same preview as an import, without exercise
edits. The saved plan is the user's schedule: later changes to the rotation in the library do not reach
it, while changes to its library routines do.

## Calendar semantics

`src/lib/planProgress.ts` derives everything from `(plan, sessions, today)`. Nothing is stored as
a cursor:

- Weeks are anchored to the **Monday of the start date's calendar week**, so the week strip is a
  real Monday-Sunday week even when the plan starts mid-week.
- `weekIndex = floor(daysBetween(anchor, today) / 7) + 1`; it keeps counting with no upper bound,
  since the plan only ends when the user archives it.
- Slots before `startDate` are never planned. The plan is a guide: any not-done
  planned slot of the current week can be started, including upcoming ones, and a
  started slot is credited to its day even when that day is still ahead. A picker
  under the week strip starts any routine off-plan.
- A slot is done when a session carries a matching `plan.planId` and slot `date`. Sessions
  without a date match by `weekIndex` and `weekday`; they are given their date before the plan's
  start date changes. Several sessions on one day count once.
- Editing the days applies from today on: the previous pattern is kept in `dayHistory`. Restoring
  an archived plan records the archived stretch as having nothing planned.
- An open day of an active plan can move its routine to another weekday (`moveDay` in
  `src/lib/planDays.ts`): a routine already there trades places, otherwise the day becomes rest. It
  saves through `updatePlan`, like any edit of the days, and offers Undo.
- Adherence counts elapsed, planned, non-rest slots against done ones, up to the archive date.
  Archived plans offer no next session.
- Days of the first week before the start date are labelled "Before start".
- Dates are handled as date keys only. Day math goes through UTC on the y/m/d components, so DST
  never shifts a day; `useToday` refreshes the key at midnight and when the tab becomes visible.

## Disclaimer

Plans are general guidance, not professional advice. `src/components/PlanDisclaimer.tsx` (copy
under `plans.disclaimer`) is shown on the plans list, the plan detail page and the import preview
above the save button. Any new plan surface, such as the generator, shows it too.

## Session context

`WorkoutSession` and the workout in progress (`Run` in `src/lib/runState.ts`) carry
`plan: { planId, planName, weekIndex, weekday, date? } | null`. The context is validated from the workout
URL (`?plan=&week=&weekday=`), kept in the active draft, and frozen into the session on finish.
The plan name is copied so history does not depend on the plan still existing. An untagged
finished session can be assigned to one of the current week's open slots from the finish screen.

## AI-assisted creation

The app never calls a model. It writes a prompt, the user runs it in their own AI, and the app
imports and validates the answer. No API keys or backend.

0. **Known answers** - the form starts from the generator's last answers, else the home's
   (`starter`). Areas to go easy on go into the notes, where the user sees them.
1. **Brief** - `src/lib/planPrompt.ts` builds an English prompt from goal, experience, training
   days, session length and equipment. It asks for a short summary in the user's language and then the
   plan in one code block, so the user can judge it and ask for changes in the chat. Recent training
   (`src/lib/trainingSummary.ts`) is added only when the user ticks it, and never names or notes of
   sessions. `src/components/AiMessage.tsx` copies or shares it and says what comes next. The catalog is projected to a compact index
   (`id | name | default target`, grouped by category, filtered by equipment, bodyweight always
   included) - never the full catalog content. The prompt spells out block semantics, rest
   defaults, time estimation, plan repetition and the output language, which applies to plan and
   routine names, descriptions and free-text exercise names. It also asks for a hands-free flow:
   timed intervals, and blocks that share equipment placed together.
2. **Answer** - the AI returns a **plan source** (`src/lib/planSource.ts`), a small versioned
   format independent of the internal block model:

   ```ts
   {
     planSourceVersion: 2,
     name, description?, startDate?,
     days: [{ weekday, routine: string | null } | { weekday, library: string }],
     routines: [{
       name, description?,
       blocks: PlanFormatBlock[] // the model's blocks (src/lib/planBlock.ts)
     }]
   }
   ```

   `startDate` must be a real calendar day (`isDateKey` in `src/lib/dateKey.ts`, leap days
   included). Sets and rounds are capped at `MAX_SETS`, seconds at `MAX_SECONDS`, reps, meters and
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
   prose. It validates structure, unique ISO weekdays, positive numbers, routine references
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
   creates a routine whose name is taken, by the user's list or a library day, under a numbered one
   ("Full body A 2"; only a refresh reuses by name, see `reuseByName`), estimates session time and warns about long sessions, empty
   routines or a plan without rest days. In version 1, sets and circuits without an explicit duration are put on
   the clock like library routines (`setsBlock` and `circuitBlock` in `src/data/defaultRoutines/build.ts`), and a circuit with a hold gets 10 s to
   change exercises unless the source says otherwise. Saving creates the routines first and the plan last.

6. **Change** - the review edits like the generator's (swap, amounts, remove, Undo) and can ask the AI
   for a change: `buildChangePrompt` sends the plan as the review shows it, with the whole brief, so a
   new chat works too. **Change with AI** on a plan's page (`/plans/import?change=<planId>`) does the
   same for a saved plan. `src/lib/planExport.ts` writes routines as version 2, which loses only
   the description of a free-text exercise and the routine's own time to get ready. The prompt says that a window of `every` holds its rest too. Routines the answer does not change
   are reused, changed ones get a numbered name, and saving archives the old plan. The form starts
   from the plan's own answers (`generator` or `answers`), plus any newer area to go easy on. The
   goal and notes are not stored on the plan, since it travels in backups and sync.

The plan source format is versioned (`planSourceVersion`), so it can change without breaking
older answers.

The on-device plan generator, which produces the same plan source format without an AI, lives in
[plan-generator.md](plan-generator.md): `src/lib/planGenerator.ts` seeds its choices from
`src/data/planTemplates.ts`, and `src/components/PlanSourcePreview.tsx` is the review step shared
with the AI import and ready-made plans.

A library day is materialized by the compiler: the plan stores the routine like any other, and
reuses the one in the user's list with the same `libraryRoutineId`.

## Code map

- `src/lib/plans.ts` - model and storage.
- `src/lib/planProgress.ts` - date keys, week index, week states, adherence, next slot.
- `src/lib/planSource.ts` - plan source types, parser, catalog resolution, compiler.
- `src/lib/planPrompt.ts` - brief, catalog index, change and repair prompts.
- `src/lib/planAnswer.ts` - slips of an AI answer put right before validating it.
- `src/lib/planBlock.ts` - blocks of version 2: types, checks, to the model and back.
- `src/lib/routinePrompt.ts`, `routineSource.ts` - the same for one routine ([routine-tailoring.md](routine-tailoring.md#change-with-ai)).
- `src/lib/planExport.ts` - plans and routines written back as plan source.
- `src/lib/trainingSummary.ts` - recent training for the prompt, when the user adds it.
- `src/components/PlansProvider.tsx`, `src/hooks/usePlans.ts` - shared plan state.
- `src/components/PlanWeekStrip.tsx`, `PlanSchedule.tsx`, `TodayPlanCard.tsx`, `PlanCard.tsx`,
  `PlanDisclaimer.tsx` - plan UI.
- `src/lib/planDays.ts` - maps a rotation onto the picked weekdays; default weekday patterns.
- `src/lib/planVolume.ts` - weekly sets per muscle group for the preview.
- `src/lib/random.ts` - seeded random number generator (mulberry32).
- `src/data/planTemplates.ts`, `src/lib/planGenerator.ts` - generator rules and engine.
- `src/data/libraryPlans.ts` - ready-made plans built from library routines.
- `src/components/PlanSourcePreview.tsx` - the shared review and save step.
- `src/components/AiAnswerForm.tsx`, `UnknownExercises.tsx` - the pasted answer with its errors, and the names the catalog
  does not settle. Shared with the change of one routine.
- `src/pages/PlansPage.tsx`, `PlanDetailPage.tsx`, `PlanEditorPage.tsx`, `PlanImportPage.tsx`,
  `PlanGeneratorPage.tsx` - routes `/plans`, `/plans/:planId`,
  `/plans/:planId/edit`, `/plans/new/manual`, `/plans/generate`, `/plans/import`.
- `src/pages/LibraryPage.tsx`, `LibraryRoutinePage.tsx`, `LibraryPlanPage.tsx` - routes
  `/library`, `/library/:routineId`, `/plans/library/:libraryPlanId`.
- `src/hooks/useToday.ts` - the date key that survives midnight.

# Workout model

The block-based model behind routines, the workout engine and session history. It covers strength
training, running, Hyrox, CrossFit and functional circuits.

**Status:** implemented. This file describes the code as it is; update it in the same change as the
model.

## Principles

- Discriminated unions per block kind, not optional-field soup.
- Separate **targets** (prescribed) from **actuals** (performed).
- The prescription is declarative; the workout engine derives steps, entries and timers from it.
- Sessions store a frozen prescription plus a flat list of performed items, so history and stats
  do not depend on the routine still existing.
- No backward compatibility while pre-release: replace formats outright.

## Core types

`src/lib/routines.ts` holds the data model:

```ts
export type Metric = 'reps' | 'time' | 'distance' | 'calories'

export type Target = {
  metric: Metric
  value: number // reps, seconds, meters or kcal
  weightKg: number | null
}

/** Link to the catalog definition, or free text. */
export type ExerciseRef =
  | { source: 'catalog'; catalogId: string; name: string | null } // name = user rename
  | { source: 'custom'; name: string; description: string }

export type Exercise = {
  id: string
  ref: ExerciseRef
  target: Target
  perSide: boolean // target applies to each side; one entry is logged per side
}

export type Routine = {
  id: string
  name: string
  description: string
  blocks: RoutineBlock[]
  createdAt: string
  updatedAt: string
}
```

## Definition, prescription, record

Three layers, each owning one thing:

- **Definition** - `CatalogExercise` in `src/data/exercises.ts` owns names, descriptions,
  instructions, muscles and equipment, localized. Nothing copies that prose into a routine.
- **Prescription** - `Exercise` (`src/lib/routines.ts`) is what a block asks for: a `ref`, a
  `target` and `perSide`. `src/lib/exerciseRef.ts` resolves a ref to a display name or
  description (`exerciseName`, `exerciseDescription`, `exerciseCatalogId`); the catalog id is the
  only bridge to the definition, and a catalog-backed exercise may carry a user rename.
- **Record** - `SetEntry` (live) and `PerformedItem` (frozen history). A performed item snapshots
  the name, catalog id and target, so history never depends on the catalog or the routine.

## Blocks

```ts
export type RoutineBlock =
  SetsBlock | CircuitBlock | IntervalBlock | AmrapBlock | EmomBlock | LadderBlock | ForTimeBlock
```

| Kind       | Fields                                                                                                   | Live entries keyed by        | Runtime                                           |
| ---------- | -------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------- |
| `sets`     | `exercise`, `warmup`, `sets`, `restSeconds`, `setDurationSeconds`                                        | exercise id (one per set)    | Step queue: set → rest → set, optional timed sets |
| `circuit`  | `exercises`, `rounds`, `restBetweenExercisesSeconds`, `restBetweenRoundsSeconds`, `roundDurationSeconds` | exercise id (one per round)  | Step queue, optional timed rounds                 |
| `interval` | `name`, `rounds`, `work: { metric: 'time' \| 'distance', value }`, `restSeconds`                         | block id (one per round)     | Countdown for time, stopwatch + Done for distance |
| `amrap`    | `exercises`, `durationSeconds`                                                                           | block id (open-ended)        | Block countdown, user logs rounds                 |
| `emom`     | `exercises`, `rounds`, `everySeconds`                                                                    | block id (one per round)     | Block timer auto-completes rounds                 |
| `ladder`   | `exercises`, `scheme: number[]`                                                                          | exercise id (one per scheme) | Step queue with per-round targets                 |
| `forTime`  | `exercises`, `rounds`, `timeCapSeconds`                                                                  | exercise id (one per round)  | Count-up block timer with optional cap            |

`Tabata` is an interval preset (8 rounds, 20 s work / 10 s rest), not a separate kind.

## Per-side exercises

Some exercises are unilateral (Bulgarian split squat, side plank, single-arm row): the target
applies to each side and each side is its own unit of work. An exercise marks this with
`perSide: true`. For catalog exercises the catalog entry decides and the editor does not offer the
choice (`exercisePerSide` in `src/lib/exerciseRef.ts`); only free-text exercises have the checkbox.

A catalog exercise with `assisted: true` (the assisted pull-up machine) logs help as `weightKg`: the
field is labelled Assistance, less is better in progress and starting weights, and it adds no volume
or estimated 1RM.

- Entry count per exercise is `occurrences × 2`, stored under the same key, ordered
  **left, right, left, right**. `entrySide` and `entryOccurrence` in `src/lib/blocks.ts` map an
  index back to its side and set/round, so the engine and UI never do the arithmetic themselves.
- `SetEntry.side` and `PerformedItem.side` record the side (`null` for bilateral work).
- Rest comes after the right side, not between sides; AMRAP and EMOM rounds stay one entry per
  round that covers both sides, and expand into one item per exercise and side when logged.
- Alternating exercises (walking lunge, dead bug) stay bilateral with a total target: only
  "the target is per side" is modeled.

`blockEntryLengths` is the single source for the expected entries per key, used when resuming a
draft. Per-side work doubles `blockTotalEntries`, time estimates and session sets.

## Warm-up, effort and cardio time

- **Warm-up sets** are a hint, not work: `SetsBlock.warmup` lists `{ value, weightKg }` ramp-up
  sets that the workout shows above the working sets. They never become entries, so they don't
  count toward sets, volume or records; they only add to the time estimate. Only exercises with a
  load to ramp up to allow them (`exerciseTakesWarmup`): free weights, cables and machines, except
  core, cardio and mobility work. `warmupSets` on a catalog entry overrides the rule (weighted
  pull-ups and dips allow them, wrist curls don't). Free-text exercises always allow them. The
  editor hides the field for the rest, and swapping or saving drops the sets.
- **Effort** is `rpe: number | null` (1-10) on `SetEntry` and `Actual`. The rest bar offers three
  quick chips (6 easy, 8 solid, 10 max); the exact value can be corrected in history. Tapping the
  selected chip clears it.
- **Confirmed** is `confirmed?: boolean` on `SetEntry` and `PerformedItem` (missing on data from
  before it existed; backups and sync carry it). It tells what the user or a clock that measured
  stands behind from what the clock only logged as planned. New entries start `false`. It is `true`
  when the user ticks the set (Done, or by hand in the full routine), corrects its value or weight,
  or rates it; and when the clock logs work for time (a hold or a time interval) with the workout
  page attended. It is `false` when the clock logs reps, distance or calories, or anything while
  unattended. Unticking makes it `false`. `buildSession` copies it to the items (an EMOM or AMRAP
  round to all its items; AMRAP rounds are tapped by the user, so `true`). History shows nothing
  of it; the finish screen asks about the `false` ones.
- **Cardio time** is `durationSeconds: number | null` on `SetEntry` and `Actual`. Completing a
  distance interval round stores the seconds its stopwatch ran, and the stopwatch starts again when
  the rest ends; pace is derived for display (`formatPace`), never stored.
- **Equipment** in the catalog is what an exercise needs, all of it. `optionalEquipment` is what can
  add load, such as dumbbells in a jump lunge: it is shown and searchable, and never decides who can do
  the exercise. `exerciseEquipment` counts it only when the exercise has a weight.
- **Load kind** is derived from the catalog equipment (`exerciseLoadKind`): bodyweight-based
  exercises label the weight field as added weight. It is never stored on the prescription.
  `exerciseTakesWeight` hides the field for bands, ab wheels, jump ropes, bikes and rowers, for
  mobility and cardio done without a load, and for catalog entries with `takesWeight: false` (dead
  bug, incline push-up), unless the exercise already has a weight.
- **Ladder and for-time times**: `buildSession` stores `blockTimes[blockId]` (rounded seconds of the
  block's own clock) only for a ladder or for-time block with every entry done and a clock that
  ran; the field is omitted when there is none, and older sessions and backups lack it. Ticking
  the last entry by hand while the block's clock runs stops (banks) the clock, without rest.
  `src/lib/blockTimes.ts` lists a session's times and finds `lastBlockTime` (latest session of the
  routine with the same kind, rounds or scheme, and exercises; weights and time cap are ignored),
  shown on the workout screen, the workout summary and the history card.
- `WorkoutSession.notes` is the one free-text note per session, written after the workout and
  editable in history. Item-level notes are not modeled.

## Library routines on the clock

Library sets and circuits are written with work and rest (`src/data/defaultRoutines/`), but
`createRoutineFromDefault` turns them into timed blocks, so a workout runs with one Start per block
instead of a tap per set:

- Each set, or each circuit round, gets one window that holds the estimated work and the
  rest, rounded up to 15 s (`setDurationSeconds` / `roundDurationSeconds`), and no separate rest.
  Users work at their own pace and rest for whatever time is left.
- Holds in straight sets are already timed: the window is the hold and the rest stays.
- A single set of reps stays untimed, as do the kinds with their own rules (ladder, for time).
- Distance repeats are EMOMs ("500 m every 3:45"), and easy cardio is prescribed by time. Nobody
  should tap a screen while rowing or running.
- Every exercise with a barbell, dumbbell, kettlebell, machine, cable or medicine ball has a starting
  weight for the routine's lowest level: light enough to begin with, and changed before Start.
- Exercises that share a round also share the load of the bar, so no plates change mid-series.

Routines compiled from a plan source (the on-device generator and AI imports) follow the same
rules: `compilePlanSource` applies `blockOnTheClock` from `src/lib/blockClock.ts`, unless the source
sets its own window. Circuits with a hold get a 10 s change between exercises by default.

A set's clock covers both sides of a per-side exercise.

## The workout screen

Read in the gym: a phone on the floor two meters away, or a display on the wall. **The figure and
the clock are always in sight.** The page never scrolls; while a workout is open the shell hides its
header and footer (`data-workout-stage`, the `staged:` variant) and the screen is one viewport:

- **Figure.** `StageFigures` shows what to do now and, while resting or changing over, what comes
  next, on a tinted background that can be told from across the room. One exercise fills the space.
  A list done at the user's own pace (superset, AMRAP, EMOM, ladder, for time) shows every
  exercise, each with its target. With no figure at all, the numbers take the whole width.
- **Numbers.** `NowPanel` has the name, the set and one clock, sized by the viewport (`stage-title`,
  `stage-clock`, `stage-target` in `src/index.css`), then the fields of the set, notes and small
  buttons. Only that lower part scrolls.
- **Main action.** `WorkoutBar` always has one big button for the thing to do now: Start workout,
  Start, Done, **Skip rest** while resting, Resume, or Finish workout. When the clock leads, it is
  Pause. Done never shows during a rest, so ending a rest cannot log a set by mistake, and a tap
  within half a second of the button changing does nothing.
  - **Done in a timed window.** While a timed round (`round` activity) of a sets block with reps,
    distance or calories runs, or of a circuit at the user's own pace (`blockRoundPhases` is
    null), the button is Done, with Pause beside it. `completeRound` logs every entry of the round
    (both sides, all exercises) as confirmed. The clock does not stop or change and the next round
    starts when it was due, also when the page catches up after sleeping. Without a tap, the
    round is logged as planned, `confirmed: false`, as before.
  - **Stopping a hold early.** During a `hold`, and during a timed round of a sets block whose
    target is time and not per side, Done logs the seconds held (rounded, at least 1, at most the
    planned ones) as the value, with `durationSeconds` the same, confirmed. From a `hold` the rest
    starts as planned; from a timed round the screen rests until the round ends plus its planned
    rest, and the next round starts when it was due. Unticking puts the planned value back.
    Per-side holds in a timed set and called-out circuits (rounds with phases) keep only Pause.
  - **The rest after Done.** No state is stored for it: a running timed round whose entries are
    all logged (`loggedRound`) is the rest. `workoutStage` then says `next` with the coming set
    and a `rest` clock of what is left of the window (`roundRestSeconds`), the training bar says
    "Rest" and what is next, and the main button is Pause alone (no Skip rest, no +/- 15 s). The
    bar shows the effort chips and the fields of the set just done; a circuit round is one row too,
    with one effort and one Undo for all, and Edit opens the fields of each exercise. There is no sound for Done itself; the warning before
    the next round and the 3-2-1 stay. After Done in the last round of a block, the engine does at
    the end of that round's clock what it always did.
- **Panels.** The full routine (button at the top, with Finish workout and Discard) and the session
  loads take the screen while they are open: on a phone inside a browser there are barely 580px,
  too few to share. `NowStrip` then keeps the workout in one row above them, with the figure still
  moving, the name and the clock. Beside the numbers (`wide:`) the figure keeps its full size.

The figure sits above the numbers, or beside them when the screen is wider than tall (`wide:`).
Above them it keeps at least a third of the height, and almost half when it is a list. `compact:` (under 40rem high) drops the labels.

`workoutStage` (`src/lib/workoutStage.ts`) decides all of it from the workout and the time, with no
React: which figures, which round and which clock. Interval blocks only have a name, so `catalogId`
on the block says which figure to show; without it, a name that matches the catalog does.

### The full routine

A map, not a second workout screen: the figure, the clock and the main button already lead the set
under way. It answers what is done, where the user is and what is left, with one row per block
(`RoutineOutline`): figure, target and whole sets or rounds done. The current block is highlighted
and in view when it opens; finished ones are dimmed.

One row opens at a time, for the two things the screen cannot do: **Do now**, when a machine is
free, and correcting any set, one line each with its tick and, on request, its fields. There are no
clocks or Start buttons here: Do now takes the block to the figure, which has them. An AMRAP only
has its rounds, and the clock logs those of an EMOM. Finish workout and Discard are at the end.

## Hands-free flow

The rule: **no tap in the middle of a series; a tap between blocks only when there is something to
prepare.**

- **Stations.** `blockRoundPhases` in `src/lib/roundPhases.ts` splits a timed circuit round into its
  exercises when `restBetweenExercisesSeconds` is above 0. The round clock calls out each one, with
  its time and what comes next. At 0 (supersets, complexes) the round runs at the user's pace.
  Timed per-side holds are split into left and right, also in straight sets. A clock too short for
  the work is not split. Phases are derived from the round clock, so pausing and reloading work.
- **Changing blocks.** `blockTransitionSeconds` in `src/lib/blocks.ts` returns the countdown to a
  block that starts on its own, or `null` when it waits for Start. It waits for equipment that the
  previous block did not use, for anything with a barbell, cable or machine, for warm-up sets, for
  custom exercises, and for blocks without a clock. While it waits, the screen names the
  equipment to set up. A `ready` activity is the countdown that leads into a block.
- **Time to get into position.** `Routine.readySeconds` (missing or null follows the device setting
  `ready-seconds`, default 10 s; 0 is off; `src/lib/readySeconds.ts`) is resolved into
  `ActiveWorkout.readySeconds` when the workout opens, and kept from Start on. The engine only reads
  `workout.readySeconds ?? DEFAULT_READY_SECONDS`, never storage. Every tap that starts a clock goes
  through an asked `ready` first, whatever the length of the work: timed rounds and restarts,
  intervals, AMRAP, EMOM, ladder, for time and holds. The work starts at the moment the countdown was
  due. **Skip rest** over a rest that leads into a round or a clock becomes `ready` of the shorter
  of the setting and the rest left; pressing it again (Start now) starts the work. Other rests end at
  once. **Resume** after a pause puts a round, a hold or a block clock behind `ready` and goes on
  exactly where it stopped; a paused rest or `ready` just goes on. A rest that ends by itself, sets
  of reps and the countdown between blocks (`blockTransitionSeconds`, not asked) never get one.
  It is not part of share links.
- **Ladder and for time** are one list: one Start, then one "Finish block" that logs everything left
  as prescribed and can be undone. Single rounds can still be ticked in the full routine.
- **AMRAP** rounds can be set after the clock runs out, until the next block begins.
- **Cues.** The user may be face down, on a bar or walking to the rack, so the sound says what to do.
  `cueForChange` (`src/lib/workoutCues.ts`) is the only place that picks it, from the state a change
  led to, so one moment makes one sound: `start` (work begins), `done` (stop), `switch` (other side),
  `turn` (nothing runs until Start is pressed) and `finish`. The last three seconds before a change
  tick, also of an AMRAP and a time cap; the estimated end of a set of reps does not. `soon` warns
  10 s before work that follows a break, or a window with the rest inside, of at least 20 s.
- **Voice.** Optional and off by default (`src/lib/spokenCues.ts`, `src/lib/voice.ts`): the browser's
  own speech says what a beep cannot, after it. Starting a workout names its first exercise,
  and whether to get ready or press Start; Do later, Do now and Resume say what is up now. What comes next is said when the break begins,
  with its reps and whether they are per side (a ladder says its scheme); also the set or round,
  "Switch sides", ten seconds, halfway and the last minute of long work. Only
  voices on the device are used: one on a server would send exercise names away. Without a voice
  for the app's language (common in Basque) it is not offered, never replaced by another language.
  The sound button beside the exercise name goes through beeps, voice and off.

## Time estimate

`routineEstimatedSeconds` in `src/lib/blocks.ts` sums one estimate per block, used on the routine
screens, in the editor, in plan schedules and in the library. It is deliberately **conservative**,
so a routine fits the time a user picks it for:

- Blocks with their own clock (AMRAP, EMOM, timed circuit rounds or sets) use it exactly. Rest
  counts between work, not after the last set or round.
- Targets without a clock assume 4 s per rep or calorie. Distance uses the catalog
  `paceSecondsPerMeter` of the exercise (running 6:00 min/km, rowing about 2:15/500 m, cycling
  about 24 km/h, carries 1 s/m), and the running pace when there is none, as in distance
  intervals.
- Every set adds 15 s of setup; every warm-up set adds its work plus 75 s of rest and setup.
- Moving between exercises of a circuit round takes at least 10 s, and ladders rest 30 s between
  rungs.
- For-time blocks with a cap plan for the whole cap.
- Each block adds a 60 s changeover. It starts in the time left on the clock of the last timed set
  or round, so only the remainder counts. A block that starts on its own takes at least 10 s.

`formatEstimate` shows the result rounded **up** to five-minute steps (`estimatedMinutes` in
`src/lib/format.ts`), prefixed with "≈". The estimate is derived on the fly and never stored, and
the library's duration bands (`routineDurationId` in `src/data/defaultRoutines.ts`) come from the
same number.

## Code map

- `src/lib/blockClock.ts` - `blockOnTheClock`: work + rest folded into one window per set or round,
  for library and compiled plan routines.
- `src/lib/routines.ts` - types, id/exercise factories and storage for routines and sessions.
- `src/lib/exerciseRef.ts` - resolving an `ExerciseRef` to a catalog id, name or description.
- `src/lib/blocks.ts` - one `BlockSpec` per kind (factory, exercises, occurrences, entry keys,
  total entries). This is the registry every consumer goes through.
- `src/lib/roundPhases.ts` - the exercises and sides a timed round calls out (`phaseCall` is what
  the workout screen and the training bar both say).
- `src/lib/workoutClock.ts` - the pure clock: `advance`, every action on the workout (Pause, Do
  later and the rest) and `sessionRoutine`, the routine in session order with the loads applied.
- `src/lib/activeWorkout.ts` - the store of the in-progress workout; `src/lib/workoutRun.ts` moves
  it; `src/lib/workoutCues.ts` plays its cues; `src/lib/nowClock.ts` is the shared beat.
- `src/lib/workout.ts` - initial entries, step queue, done-set count and session building from
  live entries.
- `src/lib/workoutStage.ts` - what the workout screen shows at a moment (see The workout screen).
- `src/pages/WorkoutPage.tsx` - the workout: its actions and the summary. `src/components/workout/`
  has its parts (`WorkoutHeader`, `StageFigures`, `NowPanel`, `NowStrip`, `RoutineOutline`, `WorkoutBar`),
  `WorkoutTicker` and `WorkoutAnnouncer` (mounted in `App`) and `TrainingBar` (in `AppShell`);
  `src/lib/tickLeader.ts` (one ticking tab), `trainingStatus.ts` (the bar's line) and
  `announcements.ts` (the live region). `src/pages/RoutineEditorPage.tsx` and
  `src/components/editor/` - editor UI; `src/lib/routineForm.ts` - its validation and summaries.

## Adding a block kind

1. Add the type to the union in `src/lib/routines.ts`.
2. Add a factory and a spec in `src/lib/blocks.ts` - the `BlockSpecMap` type fails until it exists.
3. Add a validator to `blockValidators` in `src/lib/backup.ts`.
4. Handle the kind in `src/lib/workout.ts` (initial entries, steps, session items).
5. Add editor fields in `src/components/editor/BlockFields.tsx`, and a legend key, a summary, a
   sanitizer case and any validation in `src/lib/routineForm.ts`.
6. Add a label and a one-line explanation to `src/i18n/locales/{en,es,eu}.json` under
   `editor.blockKinds` and `editor.blockHints`, and any new copy.
7. Add a workout UI branch in `src/pages/WorkoutPage.tsx` and a summary in
   `src/components/RoutineBlockSummary.tsx`.
8. Cover it in `src/App.test.tsx` and the relevant unit tests (`blocks`, `workout`, `backup`).

## Logging

```ts
export type Actual = {
  value: number | null
  weightKg: number | null
  rpe: number | null // effort 1-10, when the user rated the set
  durationSeconds: number | null // elapsed time for distance work, when timed
}

export type PerformedItem = {
  blockId: string
  exerciseName: string
  catalogId: string | null // catalog entry behind the name, when known
  roundIndex: number
  setIndex: number
  side: Side | null // left/right for per-side work, null when bilateral
  target: Target
  actual: Actual
  completedAt: string
}

export type WorkoutSession = {
  id: string
  routineId: string
  routineName: string
  startedAt: string
  finishedAt: string
  durationSeconds: number
  prescription: RoutineBlock[] // frozen copy
  items: PerformedItem[] // what actually happened
  plan: SessionPlanContext | null // plan slot this workout fulfilled, frozen
  notes: string // one free-text note, written after the workout
  blockTimes?: Record<string, number> // whole seconds per finished ladder / for-time block id
}
```

`SessionPlanContext` is `{ planId, planName, weekIndex, weekday }`, copied into the session so
history survives plan edits or deletion. Totals (sets done, volume, distance, rounds) are derived
from `items`, never stored separately. See `docs/training-plans.md` for plans.

## The finish screen

`WorkoutSummary` asks "Did it go as planned?" when the saved session has items with
`confirmed === false` (`ConfirmResults`): one row per exercise of a block, with its results such
as "10 · 10 · 10 reps, 60 kg", a one-line help and the button "All as planned", which confirms
them all. Each row has Edit, which opens the existing `SetFields` for each of its sets (amount and
weight); correcting one confirms the row. The rows are the ones pending when the screen opened,
so a row stays in place while it is corrected; up to six show, then "Show all". It never blocks
Finish or leaving the page. Changes are saved to the stored session like the notes. When nothing
is left, it says "Results confirmed" and takes the focus. Sessions from before `confirmed`
existed have it missing and are never asked about.

## Logged results

Exercises done outside the app are recorded by hand on `/log` and stored separately from workout
sessions (`src/lib/loggedResults.ts`, storage key `loggedResults`):

```ts
export type LoggedSet = { value: number; weightKg: number | null }

export type LoggedResult = {
  id: string
  exerciseName: string
  catalogId: string | null // same stable key as performed items
  metric: Metric
  sets: LoggedSet[]
  performedAt: string // when the exercise happened
  createdAt: string
}
```

`loggedResultItems` expands the sets into `PerformedItem`s, so progress (`buildExerciseProgress`)
and last-performance hints (`lastPerformedSets`) read them exactly like session items. Both accept
a structural source (`{ id, finishedAt, items }` / `{ finishedAt, items }`), so a logged result
needs no fake workout session. Logged results are included in the backup on `/data`.

## Active workout

The workout in progress is one value, `ActiveWorkout` (`src/lib/routines.ts`), stored under one key
and read by every screen:

```ts
export type ActiveWorkout = {
  routine: Routine // copy taken when the workout opens; from Start on only the copy counts
  blockOrder: string[] // block ids in session order
  startedAt: number | null // null until the workout starts
  pausedAt: number | null
  pausedMs: number // total of the pauses already over
  activity: Activity | null // the one thing happening now
  autoContinue: boolean // the current block was started, so its next round needs no tap
  blockElapsed: Record<string, number> // seconds run by block clocks that are not running
  loggedAway: { blockId: string; sets: { key: string; index: number }[] } | null
  entries: Record<string, SetEntry[]> // keyed per block kind, see the table above
  loads: SessionLoads // weight picked per exercise id, applied over the routine target
  plan: SessionPlanContext | null // kept with the workout across reloads
  readySeconds?: number // time to get into position, resolved when the workout opens
}
```

`ready` carries `then?: { spec: ActivitySpec; elapsed: number }` when it leads into something other
than the next round: the work to start (round, hold or block clock) and the seconds it had already
run. A block clock keeps what it ran in `blockElapsed` during the countdown, so `blockSeconds`
reads the same and nothing is lost if the countdown is cancelled, the block is done later, or the
workout is paused, reloaded or finished.

### Two clocks

- The **session clock** measures training time: `(pausedAt ?? now) - startedAt - pausedMs`. It
  stays `null` until the user presses Start or logs the first work, so configuring loads never
  counts. `buildSession` receives that duration; it does not work it out from timestamps.
- The **activity clock** is whatever happens now, and only one activity runs at a time:

| Activity | What it is                                                                     | When it ends                                           |
| -------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| `rest`   | Rest after a set or round                                                      | The next timed round starts, or the user is waited for |
| `ready`  | Countdown into work (`asked` when the user pressed Start; `then` is the work)  | The work starts; between blocks only if attended       |
| `hold`   | A timed set started with Start                                                 | The set is logged and its rest starts                  |
| `round`  | A timed circuit round, timed set or time interval                              | It is logged, then rest, next round or next block      |
| `block`  | AMRAP and EMOM countdown, or a stopwatch (distance interval, ladder, for time) | EMOM logs its rounds; AMRAP is marked as run           |

Starting an activity replaces the running one; a replaced block clock is saved in `blockElapsed`.
Time left, the EMOM round and the circuit station are derived, never stored. Ticking a set by hand
while a round or block clock runs logs it without starting a rest, so it never stops that clock. A
distance interval's stopwatch stops on Done and starts again when its rest ends, so a pace never
includes the rest. Done after the last interval round never rests: it leads on like a clock-ended
round (ready countdown, or waiting for Start). A time interval round ended early by Done logs the
seconds it ran as `value` (and `durationSeconds`); unticking restores the prescribed value, and
unticking while a round or block clock runs keeps `autoContinue`.

### Pause

One Pause freezes both clocks, for a call or a busy machine. It is the only Pause in the workout:
the timers, rounds and holds have a Start and a Reset or Restart, never their own Pause
(Stop cancels a running hold).

- The button sits in the last row of `WorkoutBar`, at the right of the main action, and takes the
  whole row when there is no other action. It appears from the start of the workout. The training bar has its own
  Pause/Resume on the other screens.
- Paused, `pausedAt` is set: nothing advances, the screen says "Paused" with the clock frozen, the main action becomes Resume at full width (Pause
  is hidden, so there is one Resume), the rest controls and Done are hidden, and the wake lock
  is released. Focus follows from Pause to Resume and back. Resume adds the length of the pause to
  `pausedMs` and to the activity's `startedAt`.
- Sets can still be corrected or ticked in the full routine: that starts no rest and does not
  resume.
- Finishing while paused ends the duration at the moment of the pause.
- There is no automatic pause when the screen locks: that is normal during a rest.

### The engine

`src/lib/workoutClock.ts` is pure: time is an argument and nothing reads `Date.now()`.
`advance(workout, now, attended)` applies everything due up to `now`, each transition at the time
it was due, so a phone that slept through three rounds ends up where one that stayed awake does. It
returns the workout and the cues as events. _Attended_ means the workout page is mounted and the
document visible: a block that ends then leads into the next, and otherwise waits for Start. EMOM
rounds are driven by the clock (`reported` on the block activity counts them), so an unticked round
is never logged again; an EMOM with a round left undone does not lead on. Sets the clock logs
while unattended are collected in `loggedAway`, and `undoLoggedAway` takes them back (an EMOM
clock resumes at its first undone round).

`blockTransitionSeconds` still decides whether a block needs a tap.

### Store, ticker and displays

- `src/lib/activeWorkout.ts` is the store over `storage.ts`: `getActiveWorkout`,
  `setActiveWorkout`, `clearActiveWorkout`, `subscribeActiveWorkout`, read in React with
  `useActiveWorkout` (`useSyncExternalStore`). `clearActiveWorkout()` from `backup.ts` therefore
  reaches every screen. It writes only when the state changed, never on a tick.
- `src/lib/workoutRun.ts` has the two ways to move a stored workout: `syncWorkout` (the ticker)
  and `runAction(change, now, attended)` (a user action: first `advance` up to now, then the
  change, then `advance` again for what the change made due, such as a skipped rest). The workout
  page acts attended; the training bar acts unattended. A gap of over 5 s since the last sync
  (a laptop that slept with the page visible) is applied as unattended first, in both.
- `WorkoutTicker` (`src/components/workout/`) is mounted once in `App`, above the landing and the
  shell, so no navigation stops it. It calls `advance` on the shared tick, plays cues (only events
  under 2 s old, so catching up is silent), the 3-2-1 ticks (`src/lib/workoutCues.ts`) and holds
  the wake lock once the workout has started and is not paused, on every screen (`useWakeLock` asks
  again when the browser denies or drops it). Attended is the
  workout page open in a visible document. When it mounts or the document becomes visible it
  catches up with `attended = false` first, then `true`.
- **Several tabs:** `useTickLeader` / `src/lib/tickLeader.ts` give the ticking to one tab with a
  Web Lock; the others follow through the `storage` event, and their actions still work because
  they read storage. A tab that becomes attended takes the lock (`steal`), so a hidden owner never
  leaves a visible workout tab unattended or silent; the tab that lost queues up again. Without
  Web Locks every tab ticks. Two attended windows at once: only the lock holder beeps.
- Away from the workout page nothing is attended: the current block runs to its end, the next one
  waits for the user, and the sets the clock logged are in `loggedAway`. The workout page offers
  "Sets logged while you were away: n" with Undo (`undoLoggedAway`). Seen and right, it is swept to
  either side or closed (`AwayNotice`, `keepLoggedAway`); the next logged set or Start clears it too. The same happens after a reload with the saved times in the past.
- While a page is still loading, the clocks on screen wait (`useHoldClocks` in `src/hooks/useNow.ts`):
  every tick makes React restart the unfinished page, so on a slow device a long one would never
  appear. The workout itself goes on. No clock runs at all without something to show.
- `TrainingBar` (`src/components/workout/`, in `AppShell`) shows on every shell screen except
  `/workout/*` once the workout has started. Its text comes from `trainingStatus`, in two lines: a
  main one (state and time, or the exercise: "Rest 1:28", "0:15 · Plank", a called-out circuit
  station, or "Get ready 0:07" while changing over, EMOM/AMRAP, "Ready: block", Paused) and a detail
  line ("Next: Squat · Set 2", the next station), with sets done and the away count, so a long
  name stays visible at 320 px. The text links to the workout; Pause/Resume sits beside it. It
  publishes its height as `--training-bar`, which the page padding, `scroll-padding-bottom` and the routine
  editor's save bar add to `--bottom-nav`. It does not show on the landing page.
- One live region (`WorkoutAnnouncer`, from `src/lib/announcements.ts`) exists for the whole app.
  It says events only (rest started or over, paused, block finished away from the page), never the
  ticking number, and clears itself after a few seconds so the same news can be said again.
- Displays (the workout screen and its panels) have
  no interval of their own: they read the workout and share one `useNow` hook over
  `src/lib/nowClock.ts`. An action of the user restarts that beat, so a countdown it started
  changes on the second exactly.
- A hold logs its set and survives leaving the page or a reload.

### Do later and Do now

A busy machine does not block the session: the current block can be left for the end. `blockOrder`
is the session order; `workout.routine` keeps the order it was opened with, and the saved routine
is never touched.

- `doLater` (`src/lib/workoutClock.ts`) moves the current block to the end of `blockOrder`, cancels
  the rest or countdown that led into it, and sets `autoContinue` to false, so the block that comes
  now waits for the user. Sets already done stay done and a stopped block clock keeps what it ran
  (`blockElapsed`). It also works while paused, and the pause goes on.
- `canDoLater` / `laterMove`: offered only when another block is unfinished, and never while a
  round, a hold or a block clock is the running activity (even paused). `undoDoLater(workout,
move)` puts the block back at its old index; work done since stays done, and the cancelled rest
  does not come back.
- `doNow` / `nowMove` bring a block picked in the full routine to just before the current one, which
  goes on afterwards. It was picked on purpose, so it is offered at any time and also stops a round,
  a hold or a block clock. `undoDoLater` takes it back too, but not what was stopped.
- Everything that reads the order follows it. `sessionRoutine(workout)` returns the routine with the
  session loads applied and the blocks in session order; the steps, the full routine, the next and
  previous block, the AMRAP just ended, the training bar and the saved session (its items and
  frozen prescription) all read that, never `workout.routine`. In the engine `currentBlock` and
  `flowSeconds` use the order, so a block starts on its own only if `blockTransitionSeconds` allows
  it after the block that now comes before it. Doing every remaining block later in turn cycles
  and never gets stuck.
- The button is one of the small ones of `NowPanel`, away from the main action in `WorkoutBar`. "Moved to the end · Undo" (or "Moved up")
  follows until the next
  logged set or Start (page state: a reload drops the offer, not the order). The move is announced
  through the live region and focus goes to the new current exercise heading.

### Opening and the copy of the routine

`openWorkout` (`src/lib/activeWorkout.ts`) runs when `/workout/:routineId` opens. Before Start the
draft follows the saved routine and the plan day in the link. From Start on only the copy counts:
editing or deleting the routine leaves the workout alone, and `/workout/:routineId` works from the
copy even when the routine was deleted. The editor says "Changes apply from your next workout"
when its routine is in progress.

There is one slot. An unstarted draft may be replaced by any other routine, but a started one
never is: opening another routine shows `WorkoutConflict`, which asks to resume, finish or discard
it first (`getConflictingWorkout`).

### Flow rules

The first timed round of a block (`roundDurationSeconds`, `setDurationSeconds` or a time interval)
waits for Start unless the block follows on its own (see Hands-free flow); the next ones always
follow. Distance intervals always wait for Done. Completing a set always restarts the rest, and
undoing the latest set cancels it.

An AMRAP is one step of the guided flow. It is over when its clock reaches the duration (by
running out or with "End AMRAP"); `isStepDone` in `src/lib/workout.ts` covers both kinds of step.
The screen holds the current block's clock and fields, and the full routine leaves that block's
timer out, so each clock is shown once.

Finishing asks first when sets or an AMRAP are missing and never saves an empty session. The
summary counts as a pause: "Back to workout" removes the saved session and restores the workout
without the time spent there.

## Session loads

Before starting, the workout screen lists every exercise with a weight field,
so a load is set once instead of per set. `SessionLoads` (`src/lib/routines.ts`) maps an exercise id
to the picked weight in kilograms, `null` included. `applySessionLoads` in `src/lib/workout.ts`
returns the routine with those weights applied, and the workout screen uses that routine (`sessionRoutine`) for
entries, steps, summaries and the saved session, so one adjusted prescription flows everywhere.
Changing a load also patches the live entries of that exercise that are not done yet; completed
sets keep the weight they were done with. Loads live in the active workout.

The loads panel is a setup step: the Session loads button opens it until the workout starts, which
closes it. Afterwards the set on screen is adjusted there: a set finished with Done shows its fields,
and one the clock logs shows its target as a button that opens them (`EditableTarget`; both sides
change together when they share the set). One tap moves a dumbbell by 0.5 kg or 1 lb and any other
load by 2.5 kg or 5 lb (`weightInputStep`). Reps change that set only; a weight goes through `setLoad`,
so it also applies to the sets still to come. Edits in the full routine or of the last set touch one
set. A new draft opens with the weights of the last time each block was done
(`startingLoads`, the heaviest set), unless the routine was edited since and has a weight. An
exercise without any borrows one from another routine, but only from sets of at least as many reps.
Any other last weight is shown and applied only on request. After finishing, weights that differ from what the workout prescribed can be saved
(`changedLoads`). They patch the weights of the **current** saved routine by exercise id, so edits
made to the routine since Start are kept; the action is hidden when the routine is gone or has none
of those exercises. `/workout/:routineId?adjust=1` (the Adjust loads action on a routine card) can
still open the panel once the workout is under way.

## Not covered

- Swapping a busy machine for an equivalent exercise, or moving one station out of a circuit: Do
  later moves the whole block.
- Pausing or finishing a forgotten workout automatically.
- Notifications while the app is closed (they need a server). A browser may silence or freeze a
  locked phone: cues are not guaranteed there, the state is.

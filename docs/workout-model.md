# Workout model

The model behind routines, the workout engine and session history. It covers strength training,
running, Hyrox, CrossFit and functional circuits.

**Status:** implemented. This file describes the code as it is. Update it in the same change as the
model.

## Principles

- One block shape for all work: exercises, a format and a repeat. Names such as "sets" or "EMOM" are
  worked out from the block. They are never stored.
- A format answers one question: **who ends the work**, the user or the clock.
- Separate **targets** (prescribed) from **actuals** (performed).
- The prescription is declarative. The timeline (segments) is derived from it and never stored.
- Sessions keep a frozen copy of the blocks and a flat list of performed items. History does not
  depend on the routine still existing.
- Old stored data is converted once, when the app starts (see Existing data). No other compatibility
  code is kept.

## The routine

`src/lib/blockModel.ts` has the block types. `src/lib/routines.ts` has the routine and session types.

```ts
type Routine = {
  id: string
  name: string
  description: string
  blocks: Block[]
  libraryRoutineId: string | null // the library routine it is, or null for the user's own
  readySeconds?: number | null // time to get into position; 0 is off; null uses the setting
  planOnly?: true // deleted by the user, but a plan still uses it
  createdAt: string
  updatedAt: string
}

type Block = {
  id: string
  exercises: Exercise[] // never empty in a saved routine
  format: Format
  repeat: Repeat
  readySeconds: number | null // null uses the routine's
}

type Repeat = { times: number; restSeconds: number } // the whole format again; times 1 is once

type Exercise = {
  id: string
  ref: ExerciseRef // catalog exercise (with an optional rename) or free text
  sides: 'together' | 'inTurn' | 'alternating' // see Sides
  note: string // how to do it: tempo, pauses, grip. Shown while working
  warmup: { value: number; weightKg: number | null }[] // ramp-up sets, never logged
  targets: Target[] // one for every round, or exactly one per round
  workSeconds: number | null // only in `timed`: its own work time; null uses the format's
}

type Target = {
  metric: 'reps' | 'time' | 'distance' | 'calories'
  value: Amount
  weightKg: number | null
  rpe: number | null // prescribed effort, 1-10: "2 reps in reserve" is 8
}

// null: as many, or as long, as possible. { min, max: null }: "min or more".
type Amount = number | { min: number; max: number | null } | null
```

### Formats

| Kind        | Fields                                                                            | The work ends                                      | Rest                                                 |
| ----------- | --------------------------------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------- |
| `untilDone` | `rounds`, `restBetweenExercises`, `restBetweenRounds`                             | The user taps Done, or the clock for a time target | Timed, may be 0                                      |
| `timed`     | `rounds`, `workSeconds`, `restSeconds`, `restBetweenRounds` (null: `restSeconds`) | The clock                                          | Timed, may be 0                                      |
| `every`     | `rounds`, `seconds`, `per` (`round` or `exercise`), `restBetweenRounds`           | The user finishes, or the window ends              | What is left of the window, then `restBetweenRounds` |
| `amrap`     | `seconds`                                                                         | The clock. The user counts the rounds              | None                                                 |
| `forTime`   | `rounds`, `capSeconds` (null: no cap)                                             | The user taps Finish. A cap is announced only      | None                                                 |

Rules:

- A round goes through every exercise once.
- `targets` holds one item, or one per round. An AMRAP has one per exercise.
- In `timed`, the format owns the length of the work. A hold there has `value: null`: the window.
- In `untilDone`, a time target with a value ends on the clock, at the top of its range. A time target
  with `null` is a stopwatch, and Done stops it. Distance is always a stopwatch.
- `every` windows hold both sides. The rest is inside the window. Done ends the work early and the
  rest of the window is rest. The window still ends on time, so the next block starts on time.
- `repeat.restSeconds` goes between repeats. It is not added after the last one.
- After the last round there is no rest, except after `untilDone`. Its last rest comes before the
  next block, because it was asked for after each set.

### Sides

| `sides`       | Example                  | The target is | What the workout does                                       |
| ------------- | ------------------------ | ------------- | ----------------------------------------------------------- |
| `together`    | Squat, dead bug          | The total     | One set, one entry per round                                |
| `inTurn`      | Row, side plank          | For one side  | Left, then right. Two entries per round                     |
| `alternating` | Jump lunge, shoulder tap | For one side  | Both sides change at each rep. One set, one entry per round |

- In `timed`, the work time is for each side when the sides go in turn, and for the whole set
  otherwise. Changing sides on the clock takes 5 s of its own (`SIDE_CHANGE_SECONDS`).
- The catalog decides for catalog exercises (`resolveSides` in `src/lib/exerciseRef.ts`). Catalog
  exercises marked `perSide` go in turn, except the ids in `alternatingExerciseIds`, which alternate.
  The editor does not offer the choice for them. Free text gets a "per side" checkbox, which means
  `inTurn`.
- Time and volume count both sides when the sides are not together (`bodySides`).

### Entries, rounds and repeats

- An exercise has one entry per round and side, for every repeat. `entryCount` is repeats × rounds ×
  entries per round. An AMRAP has no entries.
- Entries are ordered by repeat, then round, then side (`entryPosition` and `entryIndex` in
  `src/lib/blockHelpers.ts`). The engine and the UI never do that arithmetic themselves.
- Entries are keyed by exercise id, in every format.
- The totals (`totalSets`, the progress) count entries, so each side and each repeat counts.
- `countedSets` gives the sets for weekly volume (`src/lib/planVolume.ts`). When one exercise is
  repeated in `untilDone` or `timed` with under 30 s of rest between its rounds, the repeat is one
  set. Otherwise each round is a set. An AMRAP counts none. This does not change the totals above.

### Targets and amounts

- `targetForRound` gives the target of a round. With one target, it is used for every round.
- The editor shows the amount as exact, range, at least, or open (`amountKind`).
- A planned entry logs the **bottom** of its amount (`amountBottom`).
- A clock uses the **top** of a range, or its minimum when there is no maximum (`amountTop`). An open
  time on the clock uses the window.
- `normalizeTargets` collapses equal targets into one.

### Names

`blockPreset` (`src/lib/blockPreset.ts`) gives the name a block shows. Nothing stores it.

| Name               | When                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| `sets`             | One exercise in `untilDone` or `every`, or a hold on a `timed` clock               |
| `interval`         | One exercise on a `timed` clock that is not a hold, or a distance in `untilDone`   |
| `circuit`          | Several exercises in `untilDone` or `timed`, or in `every` with a window over 60 s |
| `emom`             | Several exercises in `every`, with a window of 60 s or less                        |
| `amrap`, `forTime` | The formats of the same name                                                       |
| `ladder`           | `forTime` where an exercise has a target per round                                 |

The editor offers ten starting points (`startingPoints`). Each only fills in a format and exercises
(`createPresetBlock`): `sets` (`untilDone`, 3 rounds, 90 s rest), `superset` and `circuit` (`untilDone`,
two exercises), `interval` (`timed`, 8 rounds of 60 s work and 60 s rest), `tabata` (`timed`, 8 rounds of
20 s and 10 s), `hiit` (`timed`, 3 rounds of 40 s and 20 s, three exercises), `emom` (`every`, 10 rounds
of 60 s), `amrap` (720 s), `forTime`, and `ladder` (21-15-9 with a target per round).

## Definition, prescription, record

Three layers, each owning one thing:

- **Definition**: `CatalogExercise` in `src/data/exercises.ts` owns names, descriptions, instructions,
  muscles and equipment, localized. Nothing copies that prose into a routine. How its instructions are
  written is in "Instructions" below.
- **Prescription**: `Exercise` in a block. `src/lib/exerciseRef.ts` resolves its `ref` to a name or a
  description (`exerciseName`, `exerciseDescription`, `exerciseCatalogId`). The catalog id is the only
  link to the definition. A catalog exercise may carry a user rename.
- **Record**: `RunEntry` while the workout runs, and `PerformedItem` in history. A performed item keeps
  the name, catalog id and target, so history does not depend on the catalog or the routine.

## Instructions

`instructions` in the catalog has three lists, and each item carries its three languages.
`src/components/ExerciseInstructions.tsx` shows them, in the details of an exercise and in "How to do it" of
the workout, where they take the place of the description. An exercise of the user has no steps: it shows its
own description.

- **Steps:** 2 to 6, in order, and the first is the starting position. One or two short sentences: a cue stays
  with the movement it is about. A safety limit is a step or part of one, never an option. "Finish and switch"
  is the last one of the exercises per side that say it.
- **Mistakes:** up to 3. Each reads alone, with its reason or its fix. The screen adds the "Common mistakes"
  label.
- **Options:** easier, harder, with weight, or another way to do it.

## Exercise rules

- **Warm-up sets** are a hint, not work. They are shown before the working sets and never logged, so they
  do not count toward sets, volume or records. They add to the time estimate. `exerciseTakesWarmup` allows
  them for loaded exercises (free weights, cables, machines), except core, cardio and mobility. `warmupSets`
  on a catalog entry overrides that. Free text always allows them.
- **Effort** is `rpe` on a target (prescribed) and on an entry (rated, 1-10). The rest bar offers three
  chips: 6 easy, 8 solid, 10 max. The same chip again clears the rating. One rating covers a whole round.
- **Confirmed**: `RunEntry.confirmed` is `true` when the user ticks, corrects or rates the set, or when the
  clock measured a time with the workout in view. It is `false` when the clock logged the set as planned
  (reps, distance, calories, or anything while unattended). New entries start `false`. Unticking makes it
  `false`. Sessions from before the field have it missing, and they are never asked about.
- **Cardio time**: the seconds of a stopwatch are stored as `durationSeconds`. Pace is derived for display
  (`formatPace`), never stored.
- **Equipment** in the catalog is what an exercise needs, all of it. `optionalEquipment` can add load. It is
  shown and searchable, and it never decides who can do the exercise.
- **Load kind** is derived from the catalog equipment (`exerciseLoadKind`), never stored. `exerciseTakesWeight`
  hides the weight field for bands, ab wheels, ropes, bikes, rowers, and for mobility and cardio done without a
  load. A weight that is already there stays editable.
- **Assisted** catalog exercises (`assisted: true`) log help as `weightKg`. Less is better for them, and they
  add no estimated 1RM.

## Segments

`compileTimeline(blocks, routineReadySeconds)` in `src/lib/timeline.ts` turns the blocks of a session
into a flat list of segments. It is pure, derived and never stored. The clock, the screen, the training
bar and the cues all read it.

```ts
type Segment = {
  id: string // block, repeat, round, exercise, side and role: stable while the block keeps its shape
  blockId: string
  repeat: number
  round: number
  role: 'setup' | 'ready' | 'work' | 'rest'
  ends: { by: 'clock'; seconds: number } | { by: 'user'; capSeconds: number | null }
  restInside: boolean // an `every` window: the rest is inside, and the end of the work is unknown
  stopwatch: boolean // the time it takes is a result: distance, a hold as long as possible, for time
  betweenBlocks: boolean // a countdown between two blocks
  exerciseIds: string[] // the work the segment covers, or the work that follows
  side: 'left' | 'right' | null
  logs: { exerciseId: string; index: number }[] // the entries it completes
}
```

- **setup** waits for Start. A block gets one when its first work is on the clock: every format except
  an `untilDone` block that starts with reps. It is followed by a **ready** countdown of the block's
  `readySeconds`, if that is above 0.
- **untilDone and timed**: one work segment per repeat, round, exercise and side. With the sides in
  turn, a 5 s **ready** segment comes before the second side. A rest follows each exercise: between
  exercises (`restBetweenExercises` or `restSeconds`), and after the last exercise of a round
  (`restBetweenRounds`, or `restSeconds` in `timed`). Between repeats the rest is `repeat.restSeconds`.
  An `untilDone` block whose clock work follows user-ended work gets a ready countdown first.
- **every**: one work segment per round that covers every exercise (`per: 'round'`), or one per
  exercise (`per: 'exercise'`). Each has `restInside`, and it logs the entries of its exercises. A rest
  follows each round: `restBetweenRounds`, or the repeat's rest after the last round.
- **amrap**: one work segment per repeat, ending on the clock. The user counts rounds during it.
- **forTime**: one work segment per repeat, ending with Done or the cap. It is a stopwatch, and it logs
  every entry of every round.
- **Between blocks**: `transitionSeconds` decides whether the next block starts on its own (see
  Changing blocks). If it does, the countdown is a **ready** segment with `betweenBlocks`. Otherwise
  the next block begins with a setup.

## Running a workout

`src/lib/runState.ts` has the types. `src/lib/runClock.ts` has the engine. `src/lib/runTimeline.ts`
reads a run over its timeline.

```ts
type Run = {
  routine: RunRoutine // copy taken when the workout opens; from Start on only the copy counts
  blockOrder: string[] // block ids in session order
  readySeconds: number // resolved when the workout opens
  startedAt: number | null // null until Start, so setting up loads never counts
  pausedAt: number | null
  pausedMs: number // total of the pauses already over
  position: Position | null // null once nothing is left
  entries: Record<string, RunEntry[]> // by exercise id
  amrapRounds: Record<string, number> // rounds counted per AMRAP segment
  amrapsOver: string[]
  banked: Record<string, number> // seconds a stopped stopwatch or clock had run, by segment id
  loggedAway: { blockId: string; sets: { exerciseId: string; index: number }[] } | null
  loads: Record<string, (number | null)[]> // a weight per target, by exercise id
  plan: SessionPlanContext | null
}

type Position = {
  segmentId: string
  startedAt: number | null // when the segment began, moved forward by pauses; null: waits
  seconds: number | null // its length now; null when the user ends it
  lead: { startedAt: number; seconds: number; elapsed: number } | null // countdown first
  workDone: boolean // the work of an `every` window is finished: what is left is rest
  capCued: boolean // the time cap has been announced
}

type RunEntry = {
  value: number | null
  weightKg: number | null
  done: boolean
  completedAt: number | null
  side: 'left' | 'right' | null
  rpe: number | null
  durationSeconds: number | null
  confirmed: boolean
}
```

### Two clocks

- The **session clock** measures training time: `now - startedAt - pausedMs`, with the pause held
  still. It starts at Start, or at the first work.
- The **position clock** runs the current segment. It is waiting when `startedAt` is null. It counts
  down a `lead` first when there is one. It ends by itself when `seconds` is set. When `seconds` is
  null, the user ends it with Done.

### Actions

Every action takes the run and the time, and returns a new run. Time is always an argument.

- `start`: starts the session clock. Then it begins the setup, or a countdown into clock work, or work
  that has no clock.
- `advance(run, now, attended)`: applies everything due up to `now`, each transition at the time it was
  due. So a phone that slept through three rounds ends where one that stayed awake does. It returns the
  events for the cues. _Attended_ means the workout page is open and the document is visible. When
  unattended, a ready between blocks waits for Start, and the sets the clock logs are collected in
  `loggedAway`.
- `finishWork` (Done): logs the entries of the current work as confirmed. A hold on the clock logs the
  seconds it ran. A stopwatch, or a `timed` rep or distance, or an `every` window, logs the entries and
  the clock goes on: the rest of the window is rest. For time logs everything left and banks the time.
- `cancelWork` (Stop): stops a hold or a clock and waits at it. A stopwatch, an AMRAP or a for-time
  banks its time.
- `restartWork`: starts the work again from zero. It counts down first when it is on a clock.
- `skip` (Skip rest): a rest ends and the work it leads to begins. When that work is on a clock, the
  countdown is `readySeconds`, or what is left of the rest if that is shorter. In a countdown, it
  begins the work at once. Pressing it again starts the work.
- `adjustRest`: moves the end of a rest, a ready or a lead by some seconds.
- `pause` and `resume`: freeze both clocks. Resume adds the pause to `pausedMs`. Work that ran on a clock
  gets a countdown with the time it had. A rest or a ready simply goes on.
- `toggleEntry` (tick by hand, in the full routine): a set that is ticked and was the last one of its
  work moves on. A window or timed work keeps its clock, so ticking a set does not stop it. Unticking
  puts the planned value back if the clock had written a time.
- `editEntry` corrects reps, time, distance or weight. A done set counts as confirmed. One still to do
  does not, so the clock logs it as planned later.
- `rateEntry`: sets the effort of an entry.
- `setLoad`: changes the weight of a round and of the later rounds that had the same weight, and of
  their sets not done yet.
- `addRound`, `removeRound`, `endAmrap`: count the rounds of an AMRAP, or end it early.
- `keepLoggedAway`, `undoLoggedAway`: the user has seen the sets the clock logged while away, or takes
  them back. The first undone round is where the clock waits.
- `snapshotWork` and `undoFinish`: take back finishing a for-time block in one tap.

### Entries

- A planned entry takes its value from the bottom of the amount, its weight from the target, and starts
  not done and not confirmed.
- A set the clock logs for time takes the seconds it measured, as `value` and `durationSeconds`. Other
  metrics keep the plan, unconfirmed. An `every` window logs its entries unconfirmed as planned.
- A set the user ends is confirmed. For a stopwatch, or a time target, it stores the seconds it ran.

### Pause

- One Pause freezes both clocks. It is the only pause: holds, rounds and timers have Start, Stop and
  Restart, never their own Pause.
- While paused, nothing advances, and the main action is Resume. The wake lock is released.
- Finishing while paused ends the duration at the moment of the pause. A screen lock is not a pause.

### Ready: time to get into position

- The length is `block.readySeconds`, else the routine's, else the device setting `ready-seconds` (default
  10 s; `src/lib/readySeconds.ts`). It is resolved when the workout opens and kept in the run.
- Every tap that starts a clock goes through a countdown first: timed rounds, holds, intervals, AMRAP, EMOM,
  for time and stopwatches. The work starts when the countdown was due.
- Skip rest into clock work, and Resume during clock work, also count down. Plain sets of reps, rests that
  end by themselves, and the countdown between blocks do not. "Start now" skips the countdown.

### Changing blocks

`transitionSeconds(previous, next)` in `src/lib/blockFlow.ts` returns the countdown to a block that
starts on its own, or `null` when the user must press Start. A block starts on its own only when:

- both blocks run on the clock (`timed` or `every`),
- the next block has no warm-up sets,
- every exercise of the next block is in the catalog,
- and its equipment is already at hand from the previous block, with no barbell, cable or machine to set
  up. Or the two are intervals of the same catalog exercise (or both free text).

The countdown is 60 s, less the time left in the last window of an `every` block, and at least 10 s
(`MIN_BLOCK_LEAD_IN_SECONDS`). While the user is asked to press Start, the screen names the equipment to
set up.

### Do later and Do now

A busy machine does not block the session. `blockOrder` is the session order. The saved routine is never touched.

- `laterMove` offers Do later when another block has work left and nothing of this one is running.
  `doLater` moves the current block to the end. Sets done stay done, and a stopped clock keeps its time.
  It also works while paused.
- `nowMove` and `doNow` bring a picked block to the front, and stop a running hold, round or clock.
- `undoDoLater` puts the block back where it was.
- Everything that reads the order uses `sessionBlocks(run)`, never `run.routine.blocks`.

### Opening a workout and the copy

- `openWorkout` (`src/lib/activeWorkout.ts`) runs when `/workout/:routineId` opens. Before Start, the draft
  follows the saved routine. From Start on, only the run's own copy counts.
  Editing or deleting the routine leaves the workout alone.
- A draft keeps the weights picked in it, unless the edited routine now asks for another weight. A new draft
  starts with the weights of the last time each block was done (`startingLoads`).
- One slot: a started workout is never replaced. `WorkoutConflict` asks to resume, finish or discard it first.

### Store, ticker and displays

- `src/lib/activeWorkout.ts` stores the run under `active-workout` (`getActiveWorkout`,
  `setActiveWorkout`, `useActiveWorkout`). A stored run is read only when it fits its routine copy and its
  position is one of that copy's segments.
- `runAction(change, now, attended)` in `src/lib/workoutRun.ts` brings the run up to now, applies the
  change, then advances again for what the change made due. The workout page acts attended. The training
  bar acts unattended.
- `WorkoutTicker` (mounted in `App`) advances the run on every screen, plays the cues (only events under
  2 s old, so catching up is silent), and holds the wake lock while the workout runs and is not paused.
- **Several tabs**: one tab ticks, through a Web Lock (`src/lib/tickLeader.ts`). A visible workout tab takes it.
- **Away from the workout page**, nothing is attended. The sets the clock logged are in `loggedAway`, and
  the page offers Undo (`AwayNotice`).
- `TrainingBar` (in `AppShell`) shows the workout on the other screens. `WorkoutAnnouncer` is the one live
  region, for events only.

## Cues

`cueForRunChange` reads the segment the workout arrived at and the events of the change. It returns one
cue per change, so one moment makes one sound.

| Cue      | When                                                                         |
| -------- | ---------------------------------------------------------------------------- |
| `finish` | Nothing is left                                                              |
| `done`   | Work ends: a rest, a countdown, or the time cap is reached                   |
| `switch` | The change of side begins                                                    |
| `turn`   | A setup begins: the workout waits for Start                                  |
| `start`  | Work begins                                                                  |
| `soon`   | 10 s before work that follows a break of at least 20 s, or an `every` window |
| `tick`   | The last 3 s of a segment the clock ends, or before a time cap               |

- Cues use only events under 2 s old (`FRESH_EVENT_MS`). What the clock did while nobody looked is not
  worth a beep.
- The estimated end of a set of reps does not tick. Inside an `every` window there is no `done`, because
  nobody knows when the work ended.
- The user may be face down or on a bar, so the sound says what to do.

**Voice** is optional and on by default (`src/lib/spokenCues.ts`, `src/lib/voice.ts`). The browser's own
speech says what a beep cannot: the first exercise, what comes next, the sides, halfway, and the last minute
of long work. Only voices on the device are used. Without a voice for the app's language it is not offered.

No device has a Basque voice, so **Basque plays recorded clips** of a synthetic voice, credited on `/about`:

- `spokenCues.ts` returns a `Speech`: the text for a voice of the device, and the clips that say the same. `src/lib/voiceClips.ts` names
  the clip of each piece. What has no clip, such as more than 100 reps, is not said. An exercise with a name of the user's own is "hurrengo
  ariketa" (next exercise), with its reps and set.
- `src/lib/clipPlayer.ts` plays them in a row through the audio of the beeps, without the silence an MP3 adds. What would come over a
  second late is dropped.
- `public/voice/eu-6.pack` has every clip in one file, so the host never learns which exercises somebody does. `src/lib/voicePack.ts`
  downloads it when Settings or a workout opens with the voice on, or when it is turned on, and keeps it in a cache of its own. The service worker
  does not precache it, and "Update the app" leaves it there.
- **A new or renamed exercise needs a new clip**, and so does a new phrase: `voicePack.test.ts` fails without it. The clips are made outside
  this repository. A changed pack gets the next number in its name, here and in `voicePack.ts`.

## The workout screen

Read in the gym: a phone on the floor two meters away, or a display on the wall. **The figure and the
clock are always in sight.** The page never scrolls. While a workout is open, the shell hides its header
and footer (`data-workout-stage`).

- **Figure.** `StageFigures` shows the exercises the current segment covers: one station, one exercise,
  or every exercise of a window or a list. While resting, it shows what comes next. A for-time block is one
  list (`isListBlock`): one Start, one Finish, and every exercise with its target.
- **Numbers.** `NowPanel` has the name, the set, one clock sized by the viewport, the fields of the set and
  small buttons. Only that part scrolls.
- **Main action.** `WorkoutBar` has one big button: Start workout, Start, Done, Skip rest, Resume, or
  Finish workout. When the clock leads, it is Pause. Done is never shown during a rest.
  - **Done in a timed window** logs every entry of the round as confirmed. The clock does not change, except after the
    last work of the workout, which ends there instead of waiting out the rest.
  - **Stopping a hold early**: Done logs the seconds held, at most the planned time.
  - **After Done in a window**: the rest is the window's rest. One effort rating and one Undo cover the round.
- **Panels.** The full routine and the session loads take the screen while open. `NowStrip` keeps the
  workout in one row above them.

The figure sits above the numbers, or beside them when the screen is wider than tall. `workoutStage`
(`src/lib/workoutStage.ts`) decides all of it from the run and the time, with no React.

### Before Start

Only what is needed to begin: the figure, the exercise, what its block asks for ("4 sets · New set every 3 min", from
`src/lib/blockMeta.ts`), the target, [the weights](#session-loads), [Shorter today](#shorter-today) and Start. Nothing runs yet, so there is
no clock, no time in the header and no set to edit.

The rest is folded under "Before you start": the user's notes, what to set up, the warm-up, the time cap, the last time and Do
later. A circuit says only its rounds, because all its rests take four lines on a phone. Nothing may be cut by the bar at 320 x 568 with the
fold closed: `tools/trial/finish.ts` says when it is.

### The full routine

A map, not a second screen. `RoutineOutline` has one row per block, with its figure, its target and how
many sets or rounds are done. One row opens at a time, for **Do now**, for correcting a set and for changing what is left (see below). An AMRAP
row has + and − for its rounds. There are no clocks or Start buttons here.

## Changes during a workout

`src/lib/runChanges.ts` changes the prescription of a started workout. It only changes `run.routine`, the copy of the workout,
**never the saved routine**. Before Start there is nothing to change here: the draft follows the routine, or
[its shorter version](#shorter-today).

- **Sets** (`setsChange`, `changeSets`): − and + under a block, for its sets, its rounds, or its repeats when it has several. A new
  one is like the last one, with its weight. Only a last one that is not done, and that no clock is running, can go. AMRAP and
  for-time blocks have no such buttons.
  - A block that was over comes again: at once if the next one only waits, and after the block under way if that one has begun.
- **Another exercise** (`canSwap`, `swapInWorkout`): **Swap** in the full routine, and on the main screen when one exercise is shown
  and no clock runs its work. The picker is the one routines use, and the new exercise opens with the weight of its last time.
  - **What is done stays with the old exercise.** With rounds done, the block is split: those rounds, then the ones left with the new
    exercise. In a circuit, the round under way goes with the ones left, with its ticks. Inside a repeat there can be four parts.
  - The first part keeps the ids of the block and its exercises, so history compares it. The new exercise always has a new id, so
    its weights are never saved to the old one.
  - Work of the old exercise under way stops, and the new one waits for Start when it is on a clock. A rest goes on if it is still there.
  - An AMRAP or for-time block can only be swapped before it begins.
  - **Undo** (`undoSwap`) is offered until the next set or Start.
- **Afterwards**: `nextSteps`, `startingLoads` and the weights saved to the routine read the sets that the routine asks for, and leave
  out the ones added.

## Shorter today

Before Start, a row under the weights says how long the workout takes and offers **Shorter today** (`src/lib/shorterToday.ts`,
`ShorterToday`). Each press takes about 10 minutes off with the rules of the "Shorter" button
([routine-generator.md](routine-generator.md#shorter-longer-easier-harder)), and the row says what it left out. It is not there when the
workout cannot lose 3 minutes.

- **Only this workout changes.** The run has the shorter blocks in `routine.blocks`, and the whole ones in `shortened.blocks`
  (`wholeBlocks`). The saved routine is never written. The session has the same `routineId`, so it counts for the plan.
- **Undo** (`wholeToday`) takes back every press. Weights set in between stay, and the sets that come back take them too.
- **Only today.** A draft that was not started is whole again the next day. Editing the routine also drops it.
- **The next load** is worked out from the whole blocks, so that a set missed the last time is still seen. The next time, a block
  that had fewer sets than the routine asks for gets no suggestion: it is not a miss, and not a success either. Blocks done whole get theirs.

## Session loads

Before Start, a row of the workout screen, "Weights for today", says the weights the workout will use and opens a panel with every
exercise that has a weight field, so a load is set once. It is the only way in, and it goes away with Start.

- The row shows only weights that are set, for every round when they differ. It has the accent background only with suggestions waiting.
- Before Start the bottom bar leaves out "Next" and the figures keep less of the height (`figureRows` in `WorkoutRun`), so that the
  whole row is in sight on a phone of 320 x 568.
- In the panel, bodyweight exercises with no added weight and no suggestion are closed below the others. They are open when there is
  nothing else. The lists are decided when the panel opens, so a field never moves while it is used.

`loads`
holds one weight per target. `sessionBlocks` applies them, so the adjusted prescription flows through the
entries, the steps, the summary and the saved session.

- `setLoad` applies a weight from its round on, to the later rounds that had the same weight, and to the sets
  not done yet. Done sets keep their weight.
- Reps change that set only. One tap moves a dumbbell by 0.5 kg or 1 lb, and any other load by 2.5 kg or 5 lb.
- After finishing, weights that differ from the routine can be saved (`changedLoads`, offered by
  `WorkoutSummary`). They patch the current saved routine by exercise id and target.

### The next load

`nextSteps` (`src/lib/nextStep.ts`) reads the last time each block was done, or the same sets in another routine, and says what to try now. The panel shows it with
its reason, and "Use" takes it (`acceptStep`). Undo goes back (`declineStep`). **No load changes without a tap.** The row that
opens the panel says how many suggestions there are.

| Last time                                                       | Suggests                                                      |
| --------------------------------------------------------------- | ------------------------------------------------------------- |
| Every set at the target, or at the top of the range             | One step more, with the reps back at the target or the bottom |
| Every set in the range, not all at the top                      | The same weight, one more rep in each set under the top       |
| Reps missed, or a set rated max                                 | The same weight                                               |
| Reps missed the last three times, at the same weight            | About 10% less, in whole steps                                |
| Four weeks or more ago, or just back from a break               | Nothing more: the same weight, or lighter (`trainingBreak`)   |
| A set not logged or not confirmed, or a target that has changed | Nothing. It does not look further back                        |

- **Which sets.** One exercise in reps, in `untilDone` or in `every` with windows over 60 s, compared with the same block when it has been done.
  Circuits, AMRAPs and EMOMs are limited by the clock. Jumps, power, mobility and cardio are left out. Both sides must get there.
- **A block never done** (`timesElsewhere`), as in a new plan, goes by the last time the exercise was done anywhere, and the reason
  says "in another routine". Only when that was in one block of straight sets with **the same sets, reps and sides**: 3 x 5 and
  3 x 12 do not share a weight. With anything else, a result logged by hand or an added set included, there is no suggestion and
  the starting weight is as always. The three misses are counted in that other block. Once a block has a time of its own, only that counts.
- **A weight the user has written** in the routine since then wins: there is no suggestion. In a block never done it wins whenever it was written.
- **Undo** goes back to the weight the workout opened with.
- **The step** (`weightStep`) is 2.5 kg or 5 lb. Dumbbells go by 2 kg or 5 lb, and kettlebells by 4 kg or 9 lb.
- **A large step**, over 15% of the weight, waits for 5 reps over a fixed target. A range has asked for more reps already.
- **Assisted exercises** go the other way, and never down to no help.
- **Without a weight** it suggests reps, up to 15. Exercises with no weight field appear in the panel only when they have a suggestion.
- **Reps taken** go to the entries, not to the target. So the next time is still compared with what the routine asks for.

The ACSM advises 2 to 10% more once the lifter can do one or two reps over the target
([2009](https://pubmed.ncbi.nlm.nih.gov/19204579/)). Three misses and 10% less is the rule of
[StrongLifts](https://support.stronglifts.com/article/71-increments). The 15%, the 5 extra reps and the steps are our choice.

## Finishing and history

`buildSession` (`src/lib/workout.ts`) freezes a finished run into a `WorkoutSession`. `prescription` is the
blocks as the session ran them, with the loads applied. `items` has one item per done entry. An AMRAP has one
item per round, exercise and side. `roundIndex` counts rounds across the repeats, and `setIndex` is the entry
index (for an AMRAP, the side). `blockTimes` holds the seconds of each repeat of a for-time block (`runTimes`).

`WorkoutSummary` asks "Did it go as planned?" when items have `confirmed === false` (`ConfirmResults`). "All as
planned" confirms them all, and each row has Edit. It never blocks Finish. Finishing asks first when sets or
an AMRAP are missing, and it never saves an empty session. "Back to workout" removes the saved session and
restores the workout without the time spent there.

### The finish screen

`WorkoutSummary` shows, in this order: the character, what was done, the sets to confirm, what improved and what comes next
(`PlanAfterWorkout`). Done is the only main button, in the bar at the bottom. The note is folded, and the other ways out are links.

- **The figure** does the exercise that improved first or, with no news, the first one done. It is chosen once, so that correcting a set does
  not change it.
- **Ended early** (`workoutProgress` under 100): "Workout saved", that it counts, the sets done out of the total, and a figure that stands still
  on a plain background. What improved still shows, because it is true.

`tools/trial/finish.ts` does whole workouts in Chrome: with records, with nothing improved, ended early and on the clock.

### What improved

`sessionImprovements` (`src/lib/improvements.ts`) gives the finish screen up to three lines, one per exercise
(`ImprovementsList`). It reads the session as it is now, so confirming or correcting a set changes them. With nothing good to say
there is no box, and it never says that something went worse.

| Line       | When                                                                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New record | Better than every earlier time, with at least two: heaviest weight, least help, or estimated 1RM (sets of up to 10 reps). Without a weight, the most in one set |
| Weight     | Heavier than the last time, or less help                                                                                                                        |
| Amount     | The same weight, and more reps or time in total. With two sides, the weaker one decides                                                                         |

- **Only confirmed sets** count as an improvement. If the last time has a set in doubt, there is no comparison, and it does not
  look further back. Old sessions, from before `confirmed`, are in doubt too.
- **A record must beat doubtful sets as well,** so that it never contradicts the best on `/progress`.
- **More sets** are better only in the same block of the same routine. Elsewhere the number of sets must be equal.
- **Left out:** stretches and cardio, and more reps of jumps and power, where speed matters and not the count. The time of a for-time
  block is in `BlockTimesList`.
- **Logged results** count as earlier times, and as confirmed.

### The summary of Progress

`progressSummary` (`src/lib/progressSummary.ts`) feeds the top of `/progress` (`ProgressSummary`). Each part shows only when it has
something to say, and an empty week is never mentioned.

- **The last weeks** (`workoutsPerWeek`, `WeekBars`): a bar with the workouts of each of the last 8 weeks, this one included and marked. It
  starts at the first workout, and appears once there is an earlier week with one. An empty week is a gap, and screen readers get the
  other weeks as a list with their dates. No streaks and no goals, on purpose.
- **This week**, from Monday: workouts, their time and, behind one tap, the sets done for each muscle. Sets count as in a plan (`countedSets`), so a
  cluster is one set and an AMRAP none, but never more than were done. The two sides of a set count once. Logged results add
  sets, not workouts.
- **Recent records:** up to three from the last 30 days, the newest of each exercise, with the rules of What improved
  (`recentRecords`). An exercise whose best is a set in doubt has none.

### The exercises of Progress

`buildExerciseProgress` (`src/lib/progression.ts`) gathers the results of each exercise, `/progress` lists them, and
`/progress/:exerciseSlug` (`ExerciseProgressPage`) has the figures, the chart and the sessions of one. Both read `useExerciseProgress`.

- **A row** (`ExerciseRow`) says the best set of the last session and the change of its line in the period. Starred exercises go first, then
  the latest. Other exercises is folded: not done for 6 weeks, mobility, and those with nothing to compare. If nothing else is left, they are
  all shown. Search appears from 10 exercises on and looks in the folded ones too.
- **Going back** from an exercise returns to the same place, search and period. `ProgressPage` keeps them in memory, by history entry.
- **The address** (`exercisePath`) is the catalog id, or a code for an exercise the user typed: the browser may send an address to the host,
  and the privacy policy says that training data is not part of those requests. The records, the finish screen and Activity link to it.
  Each session links back to its workout, `/history#session-<id>`.
- **Equal sets in a row** are one chip in the sessions, "4 × 6 × 65 kg" (`equalSets`).
- **Points of the chart** are hollow when nobody confirmed any set of that session (`confirmed: false`). Older sessions never asked, so they
  are filled. The session list says the same in words.
- **Figures:** the heaviest weight with the most reps done at it, or the least help, as in the records. Without a weight, the most in one
  set. The estimated maximum comes second. There is no total volume: it can only go up.
- **Estimated maximum** (Epley, `estimateOneRepMax`): only from sets of up to 10 reps, for the exercises and the records alike. Longer sets
  estimate it poorly: [Reynolds 2006](https://www.unm.edu/~rrobergs/478RMStrengthPrediction.pdf) advises no more than 10, and
  [Mayhew 2008](https://pubmed.ncbi.nlm.nih.gov/18714230/) found it more accurate below 10. A single is its own maximum.
- **The period** applies to the row and to every figure of the exercise (`progressSince`). It goes along when an exercise is opened.
- **The line** follows one number (`progressSeries`): the estimated maximum when every session with a weight has one, else the weight,
  or the reps or time while the weight stays the same. When nothing changed there is no line. Its scale covers at least 20% of the
  highest value, so that one rep more does not look like a mountain.
- **Names** are the catalog's, in the current language (`resultName`). A name the user gave stays.

### The history file

`historyCsv` (`src/lib/historyCsv.ts`) writes the sessions and the logged results as CSV, one row per set and oldest first. `/progress`
offers it once there is a history. It only goes out: it is not a backup, and nothing imports it.

- **Language:** headings, sides and the separator follow the app. Where decimals take a comma (Spanish and Basque), cells are separated by
  semicolons, as spreadsheets there expect. Weights are in the user's unit.
- **Set** counts each exercise, and each side, within the workout. The help of an assisted exercise has its own column.
- **Confirmed** is empty for sessions from before `confirmed`. Logged results are always confirmed.
- **Text that looks like a formula** gets a quote in front, because names can come from a shared routine.
- **Left out:** the plan of each set, the length of the workout and `blockTimes`. The backup has them.

## Logged results

Exercises done outside the app are recorded by hand on `/log`. They are stored apart from workout sessions
(`src/lib/loggedResults.ts`, key `loggedResults`):

```ts
type LoggedResult = {
  id: string
  exerciseName: string
  catalogId: string | null // same stable key as performed items
  metric: Metric
  sets: { value: number; weightKg: number | null }[]
  performedAt: string // when the exercise happened
  createdAt: string
}
```

`loggedResultItems` expands the sets into `PerformedItem`s. Progress and the last-performance hints read them
like session items. Both accept a structural source, so a logged result needs no fake session. Logged
results are in the backup on `/data`.

## Library routines on the clock

Library routines are written with the work and rest a coach would prescribe (`src/data/defaultRoutines/`,
`DefaultBlock`). `buildBlock` in `src/data/defaultRoutines/build.ts` turns them into blocks with their rest on
the clock. Nobody should tap a screen while rowing or running.

- **Sets** (`setsBlock`): each set gets one window that holds the estimated work and the rest, rounded up to
  15 s (`windowSeconds`). A single set of reps stays `untilDone`. Holds keep their own countdown.
- **Circuits** (`circuitBlock`): each round gets a window. Where the time to change exercises is above 0, the
  block is `timed` and the workout calls out every exercise. Otherwise the round is an `every` window.
- **Intervals**: time work is `timed`. Distance work is `untilDone`, with Done.
- `paces.ts` gives a cardio pace its note and target effort. The note shows while working.
- Each exercise with a load has a starting weight for the lowest level, changed before Start.

Plan sources compile with the same functions (see Plan source and export).

## Plan source and export

The AI-facing plan source writes a block as the model has it (`src/lib/planBlock.ts`, version 2), with ranges, a target
per round and repeats. `docs/training-plans.md` describes the format. `src/lib/planExport.ts` writes routines and plans
in it. It leaves out:

- the description of a free-text exercise;
- the routine's own ready time (a block's is kept);
- a metric that changes from round to round: all take the first one's.

The plan generator still writes version 1 (`src/lib/planSource.ts`), which names blocks by kind: `sets`, `circuit`,
`interval`, `amrap`, `emom`, `ladder`, `forTime`. `buildSourceBlock` compiles them. `sets` and `circuit` go through
`setsBlock` and `circuitBlock`, so they are on the clock.

## Time estimate

`blockEstimate` and `routineEstimate` in `src/lib/timeEstimate.ts` give the estimate shown on routine screens,
in the editor, in plan schedules and in the library. It is deliberately **conservative**:

- Blocks on the clock (`timed`, `every`) use the clock time of their timeline, without setup or countdown.
  Rest counts between work, not after the last set. An AMRAP counts its duration per repeat. A for-time
  block with a cap counts the cap per repeat.
- Work without a clock assumes 4 s per rep or calorie. Distance uses the catalog pace (`paceSecondsPerMeter`),
  or 0.36 s/m (6:00 min/km). Both sides count when the sides are not together.
- A single exercise in `untilDone` adds 15 s of setup per round. Each warm-up set adds its work plus 75 s.
  Moving between exercises takes at least 10 s.
- Each block adds a changeover before the next one: `transitionSeconds` or `changeoverSeconds`, which is 60 s
  less the spare time of an `every` block's last window. A block that starts on its own takes at least 10 s.

`formatEstimate` rounds **up** to five-minute steps (`estimatedMinutes` in `src/lib/format.ts`).
The estimate is derived when needed and never stored.

## The editor

`src/pages/RoutineEditorPage.tsx` and `src/components/editor/` draw the editor. `src/lib/editorBlock.ts` makes
its changes. `src/lib/routineForm.ts` validates them and cleans them up.

- **Adding a block**: `AddBlock` offers the starting points. `BlockCard` shows the name from `blockPreset`.
- **Fields by shape** (`BlockFields`): `amrap` shows its duration. `forTime` shows rounds and a time cap, or a
  ladder scheme. One exercise that is an interval shows `IntervalFields`. Other single exercises show
  `SetsFields`: the sets, and rest after each set or a new set every so many seconds. Several exercises show
  `CircuitFields`: rounds, rests, or time each round.
- **Each exercise** (`ExerciseFields`): name, metric, amount kind (exact, range, at least, open), a target
  per round when they differ, effort, and "per side" for free text only. "More options" holds the
  description (free text), the note, the warm-up, and the repeat (`RepeatFields`).
- **The routine**: the name first, and the description and the ready time after the blocks, because they can wait. Names and
  options are never cut: an exercise name takes a second line, and on a phone a list of options has a row of its own. A block's `readySeconds` is not in the editor.
- **Validation** (`routineFormError`) reports the first problem in reading order. `sanitizeBlock` keeps values
  within `src/lib/limits.ts`, and the ready time up to 120 s.

## Existing data

Data stored by the old block model is converted to this one. Nothing else reads the old shape. The
conversion lives in `src/lib/upgrade/` and `src/lib/convertBlocks.ts`. The old types are frozen in
`src/lib/upgrade/oldModel.ts`. Do not change them: a fix belongs in the conversion.

- **At start** (`upgradeStoredData`, called from `src/main.tsx` before anything reads storage): the routines
  and the sessions are converted and written together, or not at all. A refused write puts every value back.
  Values that nothing can read stay where they are.
- **An old workout in progress** becomes a session in history, with the sets done, and is removed from
  storage. It has no finished session if no set was done. If the sessions cannot be read, it stays.
- **Reads**: `readUpgradedList` converts each stored value on read. Values nothing can read are set aside
  (quarantined), and one bad routine never hides the rest.
- **Backups and sync files** are converted on read (`upgradeBackupValue`, used by `backup.ts` and `sync.ts`).
  Converting is not an edit. The sync meta keeps each item's change time (`upgradeMeta`), and the next sync
  uploads the converted data once.
- **Shared links**: format 1 is read through `upgradeSharedBlocks`. Format 2 is the current one
  (`src/lib/routineLink.ts`).

The conversion (`convertBlock`):

| Old kind                       | New block                                                                                |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| `sets`, no window              | `untilDone`, sets as rounds, rest as `restBetweenRounds`                                 |
| `sets`, a time with a window   | `timed`: work for each side, and the spare time as rest                                  |
| `sets`, reps with a window     | `every`, per round, with the window as its length                                        |
| `circuit`, no window           | `untilDone`, with the rests between exercises and rounds                                 |
| `circuit`, window and stations | `timed`: the most common work, the rest between exercises, the spare time between rounds |
| `circuit`, window, no stations | `every`, per round                                                                       |
| `interval`, time               | `timed`                                                                                  |
| `interval`, distance           | `untilDone`, with Done                                                                   |
| `amrap`                        | `amrap`                                                                                  |
| `emom`                         | `every`, per round, with no rest between rounds                                          |
| `ladder`                       | `forTime`, one round per scheme value, with a target each                                |
| `forTime`                      | `forTime`, with the cap                                                                  |

Other rules: old `perSide` becomes `inTurn`, except the catalog ids `jump-lunge` and
`plank-shoulder-tap`, which become `alternating` (`convertedAsAlternating`). Counts are rounded and at least 1.
Negative numbers become 0. Old interval items get the catalog id of their block. A block's old `blockTimes`
number becomes a list with one value per repeat.

## Code map

- Types: `src/lib/blockModel.ts`, `src/lib/routines.ts`, `src/lib/runState.ts`, `src/lib/segment.ts`.
- Blocks: `src/lib/blockHelpers.ts` (factories, entries, rounds), `src/lib/blockPreset.ts` (names),
  `src/lib/blockValidation.ts` (stored data), `src/lib/exerciseRef.ts` (sides, loads, warm-up).
- Engine: `src/lib/timeline.ts` (segments), `src/lib/runClock.ts` (actions), `src/lib/runTimeline.ts`
  (reading a run), `src/lib/runCues.ts` (cues), `src/lib/blockFlow.ts` (changing blocks),
  `src/lib/runChanges.ts` (sets and swaps during a workout), `src/lib/shorterToday.ts` (less time, before Start), `src/lib/workoutRun.ts` (actions and ticks), `src/lib/activeWorkout.ts` (store and opening),
  `src/lib/workout.ts` (sessions and loads), `src/lib/workoutStage.ts` (the screen's figures and clock).
- Estimate and plans: `src/lib/timeEstimate.ts`, `src/lib/planSource.ts`, `src/lib/planBlock.ts`, `src/lib/planExport.ts`,
  `src/data/defaultRoutines/build.ts`.
- Editor: `src/pages/RoutineEditorPage.tsx`, `src/components/editor/`, `src/lib/editorBlock.ts`,
  `src/lib/routineForm.ts`.
- Screen: `src/pages/WorkoutPage.tsx`, `src/components/workout/` (`WorkoutRun`, `StageFigures`,
  `NowPanel`, `WorkoutBar`, `RoutineOutline`, `WorkoutSummary`, `TrainingBar`, `WorkoutTicker`).
- Stored data: `src/lib/convertBlocks.ts`, `src/lib/upgrade/`.

## Adding a format

1. Add the type to the `Format` union in `src/lib/blockModel.ts`. Every `switch` on `format.kind` then fails
   to type-check until it is handled.
2. Add a case to `createFormat` and to `formatKinds` in `src/lib/blockHelpers.ts`, and a checker to
   `formatCheckers` in `src/lib/blockValidation.ts`.
3. Add the segments in `src/lib/timeline.ts` (`compileBlock`, and a function like `sequential`, `every` or
   `whole`). Use the existing roles and ends. Only add a new one if the workout must behave differently.
4. Add the rules of the run in `src/lib/runClock.ts`: what `finishWork`, `cancelWork` and `keepsRunning` do with
   it, and what it logs. Check `src/lib/blockHelpers.ts` (`entryCount`, `countedSets`, `restAfterRound`).
5. Add the estimate in `blockEstimate` (`src/lib/timeEstimate.ts`), and the summary in
   `src/components/RoutineBlockSummary.tsx`.
6. Add its name to `blockPreset` if the format needs one. Add a starting point to `startingPoints` and
   `createPresetBlock` if an editor should offer it. Add the label and the one-line hint to
   `src/i18n/locales/{en,es,eu}.json` under `editor.blockKinds` and `editor.blockHints`.
7. Add the editor fields in `src/components/editor/BlockFields.tsx`, and the cleanup in `sanitizeFormat`
   (`src/lib/routineForm.ts`).
8. Add it to version 2 of the plan source (`src/lib/planBlock.ts`: type, fields, build and export) and to the prompt
   (`src/lib/planPrompt.ts`), with an example.
9. Test it in `blockValidation`, `timeline`, `runClock`, `timeEstimate` and `BlockFields`.

To add a **starting point** only, do steps 6 and 7 for the editor. It is a format that already exists.

## Not covered

- Moving one station out of a circuit. Do later moves the whole block.
- Saving the changes made during a workout to the routine, except its weights.
- Pausing or finishing a forgotten workout automatically.
- Notifications while the app is closed (they need a server). A browser may silence or freeze a locked
  phone. Cues are not guaranteed there. The state is.

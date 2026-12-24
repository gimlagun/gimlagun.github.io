# Plan: one workout clock, Pause, training bar and Do later

Status: steps 1-4 are built (engine, workout page on it, Pause, training bar and the ticker above
the routes); step 5, Do later, is not. Written against `d6c89ce`. Once built, move what stays true to
`docs/workout-model.md` and delete this file.

## Goals

1. An interruption (a call, a chat) can be paused with one button, and does not count as training.
2. The workout keeps going while the user visits other screens, and its status is always visible.
3. A busy machine does not block the session: that block can be done later.
4. The app never logs a long stretch of work nobody did.

## What is wrong today

| Problem                                                                                     | Fixed in |
| ------------------------------------------------------------------------------------------- | -------- |
| Seven timers, three ways of storing time, nearly one ticking loop each                      | Step 1-2 |
| A hold logs its set from the set card, but only beeps from the Now card                     | Step 2   |
| The set card's hold is lost when leaving the page or reloading                              | Step 2   |
| A hold can run on top of a rest                                                             | Step 2   |
| Distance intervals: the stopwatch restarts on Done, so the next pace includes the rest (\*) | Step 2   |
| Changing the routine's exercises or sets mid-workout can discard the progress               | Step 2   |
| Rest, "Get ready" and the workout clock cannot be paused                                    | Step 3   |
| Timed rounds and blocks follow each other, so walking away logs sets that were not done     | Step 3-4 |
| Leaving the page stops cues and transitions; a rest or round that ends meanwhile is dropped | Step 4   |
| On phones the logo is the only way out of the workout page                                  | Step 4   |
| After doing another exercise, the guided flow goes back to the busy machine                 | Step 5   |

(\*) Found by reading the code. Reproduce it with a failing test first.

## Decisions

- **Two clocks.** The _session clock_ measures training time. The _activity clock_ is whatever
  happens now: rest, get ready, hold, round, or a block's own clock. Only one activity runs at a time.
- **One Pause**, in the bottom bar. It freezes both clocks and replaces every other Pause button.
- **Leaving the workout page:** the current block continues to its end; the next block waits for the
  user. The same rule covers a locked phone and a closed app.
- **The training bar** has one action, Pause/Resume. Sets are logged only on the workout page.
- **Do later** moves the whole block to the end of this session. The saved routine does not change.
- No automatic pause when the screen locks: that is normal during a rest.
- No migration: a workout in progress during the update is lost (pre-release guardrail).

## State

`ActiveWorkout` in `src/lib/routines.ts` changes once, in step 2:

```ts
export type Activity = { startedAt: number } & (
  | { kind: 'rest'; seconds: number }
  // Countdown into work. `asked`: the user pressed Start; otherwise one block follows another.
  | { kind: 'ready'; seconds: number; asked: boolean }
  | { kind: 'hold'; key: string; index: number; seconds: number }
  | { kind: 'round'; blockId: string; roundIndex: number; seconds: number }
  // AMRAP and EMOM have a length; distance intervals, ladder and for time count up (null).
  | { kind: 'block'; blockId: string; seconds: number | null }
)

export type ActiveWorkout = {
  routine: Routine // copy taken when the workout starts
  blockOrder: string[] // block ids in session order, changed by Do later
  startedAt: number | null
  pausedAt: number | null
  pausedMs: number // total of the pauses already over
  activity: Activity | null
  autoContinue: boolean // the current block was started, so its next round needs no tap
  blockElapsed: Record<string, number> // seconds run by block clocks that are not running
  loggedAway: { blockId: string; sets: { key: string; index: number }[] } | null
  entries: Record<string, SetEntry[]>
  loads: SessionLoads
  plan: SessionPlanContext | null
}
```

It replaces `routineId`, `restEndsAt`, `workEndsAt`, `roundTimer`, `armed` and `blockTimers`, plus the
page state `roundsRunning` and the set card's own timer.

- **Session time** = `(pausedAt ?? now) - startedAt - pausedMs`. `startedAt` stays the real start.
- **Resume** adds the length of the pause to `pausedMs` and to `activity.startedAt`.
- **Derived, never stored:** time left, EMOM round, circuit station and side (`roundPhases.ts`).

## Engine rules

New pure module `src/lib/workoutClock.ts`. Its core is
`advance(workout, now, attended): { workout, events }`, which applies everything due up to `now`.
_Attended_ means the workout page is open and the document is visible.

| When this ends            | Then                                                                |
| ------------------------- | ------------------------------------------------------------------- |
| Rest                      | Next timed round of the block starts; otherwise wait for the user   |
| Get ready, after Start    | The work starts                                                     |
| Get ready, between blocks | Starts if attended; otherwise waits for Start                       |
| Hold                      | Log the set and start its rest                                      |
| Round                     | Log it, then rest, next round, or get ready for the next block      |
| EMOM round                | Log it; after the last one, get ready for the next block            |
| AMRAP                     | Mark it as run; rounds can still be set until the next block begins |
| For-time cap              | Cue only; the user presses Finish block                             |

- Each transition uses the time it was due, not the time of the tick. A phone that slept through
  three rounds and their rests gets the same result as one that stayed awake.
- `advance` returns cues as events. Only cues due less than 2 s ago are played, so catching up is
  silent.
- When the user returns, catch up as unattended first, and only then mark the workout attended.
- Starting an activity replaces the running one. A replaced block clock is saved in `blockElapsed`.
- Ticking a set by hand while a round or a block clock runs logs it without starting a rest, so it
  never stops that clock.
- A distance interval's stopwatch stops on Done and starts again when the rest ends.
- Nothing advances while `pausedAt` is set.
- `blockTransitionSeconds` still decides whether a block needs a tap.

## Step 1: engine

- Add `workoutClock.ts`: `advance`, `startActivity`, `cancelActivity`, `adjustRest`, `pause`,
  `resume`, `sessionSeconds`, `activitySeconds`. No React, no `Date.now()`: time is an argument.
- Unit tests for every row above, plus catching up over several rounds, pausing in each activity,
  two pauses in a row, and attended against unattended block changes.

Nothing visible changes.

## Step 2: move the workout onto it

- `src/lib/activeWorkout.ts` becomes a small store (get, update, subscribe) over `storage.ts`, read
  with `useSyncExternalStore` as in `useInstallPrompt`. `clearActiveWorkout()` from `backup.ts` then
  reaches every screen too.
- One ticking component, `WorkoutTicker`, calls `advance`, plays cues and holds the wake lock. For now
  it is mounted by the workout page.
- Move the actions of `WorkoutPage` (toggle, start, finish block, undo) to functions over the store.
  The page keeps rendering, the summary and plan assignment.
- `BlockTimer`, `EmomTimer`, `RoundCountdown` and `SetCard` become displays with no interval of their
  own. They share one `useNow` hook for the numbers.
- Start in a set card starts the shared hold. The hold logs its set wherever it was started.
- Update `isActiveWorkout`, `isStepDone`, `unrunAmraps`, `workoutProgress` and `DataPage`.
- `buildSession` receives the duration instead of working it out from the clock.

Copy of the routine:

- Before Start, the draft follows the saved routine as it does today. From Start on, only the copy
  counts, so editing or deleting the routine leaves the workout alone.
- `/workout/:routineId` works from the copy even when the routine was deleted.
- "Save new loads to the routine" must patch the weights of the _current_ saved routine by exercise
  id. Writing the copy back would undo the user's edits. Hide it if the routine is gone.
- The editor says "Changes apply from your next workout" when that routine is in progress.

## Step 3: Pause

Release together with step 2, so no version is left with half of the old buttons.

- **Position:** an icon button with an accessible name, always in the same corner of `WorkoutBar`,
  from the start of the workout. It must fit beside −15 s, +15 s and Skip at 320 px.
- **Paused:** times freeze, the card and bar say "Paused", and the main action becomes Resume. Rest
  controls and Done are hidden, and the wake lock is released.
- Sets can still be corrected or ticked in the full routine; that starts no rest and does not resume.
  Pressing Start on a card resumes and starts it.
- Finishing while paused ends the duration at the moment of the pause. The summary also counts as a
  pause, so "Back to workout" does not add the time spent there.

| Today's button                                                | After                         |
| ------------------------------------------------------------- | ----------------------------- |
| Pause on timed sets, circuit rounds, time intervals           | Removed; Restart stays        |
| Pause on AMRAP, EMOM, for time, ladder and distance intervals | Removed; Reset stays          |
| Pause on timed sets in the full routine                       | Removed; Start and Reset stay |
| Stop on the Now card's hold                                   | Stays: it cancels the hold    |

## Step 4: keep going on other screens

- Mount `WorkoutTicker` in `App`, above the landing and shell branches, so no navigation unmounts it.
- Check the entry chunk: the ticker needs the engine and block labels. Load it on demand, only when
  there is a workout in progress, if it grows noticeably.
- The wake lock covers every screen while the workout is running.
- **Several tabs:** one tab ticks and beeps, chosen with the Web Locks API. The others follow through
  the `storage` event. Without Web Locks, every tab ticks as today.

New `TrainingBar` in `AppShell`, on every shell screen except `/workout/*`, once a workout started:

| State            | Text                                        |
| ---------------- | ------------------------------------------- |
| Rest             | Rest 0:42 · Next: Squat                     |
| Get ready        | Get ready 0:08 · Plank                      |
| Hold or round    | Plank · L 0:21, or the station of a circuit |
| EMOM, AMRAP      | EMOM 3 / 8 · 0:35, AMRAP 4:10               |
| Rep set, waiting | Squat · Set 3 / 5, or Ready: Rowing         |
| Paused           | Paused · Squat                              |

- It also shows sets done (7/18). The whole text is a link to the workout; Pause/Resume sits beside it.
- It is fixed above the phone navigation, and at the bottom on wider screens. Give it its own CSS
  height variable so page padding, focus scrolling and the routine editor's save bar clear it.
- Only events are announced to screen readers (rest over, block over), never the ticking number. The
  live region moves to the app level so it exists once.
- Remove the Resume card from `RoutinesPage`. Discard is already on the workout page.
- Add a visible back link to the workout page header, so phones have a clear way out.

**Sets logged while away.** `loggedAway` collects sets the clock logged unattended. The training bar
says so, and the workout page offers "3 sets logged while you were away · Undo". Undo unticks them
and leaves the block waiting for Start. The next logged set or Start clears the offer.

A browser may silence or freeze a locked phone. Cues are not guaranteed there; the state is.

## Step 5: Do later

- A secondary button on the Now card, next to "Set up: barbell…" when that shows.
- Available when another block is unfinished and the current one is waiting, resting or untimed. Not
  offered while a round or block clock runs.
- It cancels the rest or countdown and moves the block to the end of `blockOrder`. Sets already done
  stay done. A short "Moved to the end · Undo" follows.
- Steps, automatic block changes and the full routine all read the session order. So a block starts
  on its own only if it suits the block that now comes before it.
- The moved block is announced, and focus goes to the new current exercise.

## Copy

Add to the three catalogs together. Basque to be reviewed by a native speaker.

| Meaning        | English                              | Spanish                                              | Basque                                            |
| -------------- | ------------------------------------ | ---------------------------------------------------- | ------------------------------------------------- |
| Pause          | Pause                                | Pausar                                               | Pausatu                                           |
| Resume         | Resume                               | Reanudar                                             | Jarraitu                                          |
| Paused         | Paused                               | En pausa                                             | Pausatuta                                         |
| Bar name       | Workout in progress                  | Entrenamiento en curso                               | Entrenamendua martxan                             |
| Do later       | Do later                             | Hacer después                                        | Egin geroago                                      |
| Moved          | Moved to the end                     | Movido al final                                      | Amaierara eramanda                                |
| Logged away    | Sets logged while you were away: {n} | Series registradas mientras no estabas: {n}          | Kanpoan zinela erregistratutako serieak: {n}      |
| Editing notice | Changes apply from your next workout | Los cambios se aplicarán en el próximo entrenamiento | Aldaketak hurrengo entrenamenduan aplikatuko dira |

Reuse existing keys where the text and meaning match.

## Checks

- `/check` passes before every push; pushing `main` deploys.
- Page tests with fake timers:
  - a call in the middle of a circuit: pause, wait 15 minutes, resume; same time left, nothing logged,
    duration without the pause;
  - leave during a rest: the block runs to its end and the next one waits, then Undo;
  - the same through a reload with the saved times in the past;
  - edit, then delete, the routine mid-workout; finish; save the loads after an edit;
  - restore or delete data on `/data` while a workout runs: the bar disappears;
  - Do later on a block with some sets done, then finish it.
- By hand at 320 px, 1920 px and in landscape: both bars, the editor's save bar, keyboard focus.
- On a real phone: lock the screen mid-round, switch apps, take a call.

## Not included

- Swapping a busy machine for an equivalent exercise.
- Pausing or finishing a forgotten workout automatically.
- Notifications while the app is closed: they would need a server.
- Moving a single station out of a circuit; Do later moves the whole block.

## Order of work

- **Release 1:** step 1, the engine and its tests.
- **Release 2:** steps 2 and 3, the workout page on the engine with the single Pause.
- **Release 3:** step 4, the training bar and the workout that keeps going.
- **Release 4:** step 5, Do later.

Each release updates `docs/workout-model.md`, and step 4 also updates `AGENTS.md`.

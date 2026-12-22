# Workout model

Design notes for a block-based workout model that covers strength training, running, Hyrox,
CrossFit and functional circuits.

**Status:** phases 1 to 4 are implemented - `Routine.blocks` with `SetsBlock`, `CircuitBlock`,
`IntervalBlock`, `AmrapBlock`, `EmomBlock`, `LadderBlock` and `ForTimeBlock`, `Target` metrics
(reps / time / distance / calories) and `PerformedItem` session logging. Phase 5 (default routines
and stats) remains.

## Principles

- Discriminated unions per block kind, not optional-field soup.
- Separate **targets** (prescribed) from **actuals** (performed).
- The prescription is declarative; the workout engine derives steps and timers from it.
- Sessions store a frozen prescription plus a flat list of performed items, so history and stats
  do not depend on the routine still existing.
- No backward compatibility while pre-release: replace formats outright.

## Blocks

```ts
export type Metric = 'reps' | 'time' | 'distance' | 'calories'

export type Target = {
  metric: Metric
  value: number // reps, seconds, meters or kcal
  weightKg: number | null
}

export type Exercise = {
  id: string
  name: string
  target: Target
}
```

Current union member (implemented):

```ts
export type SetsBlock = {
  id: string
  kind: 'sets'
  exercise: Exercise
  sets: number
  restSeconds: number
}
```

Planned members:

```ts
export type CircuitBlock = {
  kind: 'circuit'
  exercises: Exercise[]
  rounds: number
  restBetweenExercisesSeconds: number
  restBetweenRoundsSeconds: number
  roundDurationSeconds: number | null // optional per-round time cap
}

export type LadderBlock = { kind: 'ladder'; exercises: Exercise[]; scheme: number[] } // 21-15-9

export type IntervalBlock = {
  kind: 'interval'
  rounds: number
  workSeconds: number
  restSeconds: number
  target?: Target // e.g. 400 m per round
}

export type AmrapBlock = { kind: 'amrap'; durationSeconds: number; exercises: Exercise[] }

export type EmomBlock = {
  kind: 'emom'
  rounds: number
  everySeconds: number
  exercises: Exercise[]
}

export type ForTimeBlock = {
  kind: 'forTime'
  rounds: number
  exercises: Exercise[]
  timeCapSeconds?: number
}

export type RoutineBlock =
  SetsBlock | CircuitBlock | LadderBlock | IntervalBlock | AmrapBlock | EmomBlock | ForTimeBlock
```

`Routine` holds `blocks: RoutineBlock[]` and an optional free-form `sport?: string` tag (a string,
not an enum, so new sports never force a model change). `Tabata` is an interval preset (8 rounds,
20 s work / 10 s rest), not a separate block kind.

## Format coverage

| Format                                               | Block      |
| ---------------------------------------------------- | ---------- |
| 5×5 strength, steady run, plank holds                | `sets`     |
| Superset, functional circuit, Hyrox station practice | `circuit`  |
| 21-15-9 (Fran)                                       | `ladder`   |
| 8×400 m, Tabata, run/row repeats                     | `interval` |
| 12 min AMRAP                                         | `amrap`    |
| EMOM 10                                              | `emom`     |
| Murph, chippers                                      | `forTime`  |

Hyrox simulations are a sequence of blocks (1 km run, station, 1 km run, station, ...).

## Logging

```ts
export type Actual = { value: number | null; weightKg: number | null }

export type PerformedItem = {
  blockId: string
  exerciseName: string
  roundIndex: number
  setIndex: number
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
}
```

Totals (sets done, volume, distance, rounds) are derived from `items`, never stored separately.

## Active workout

```ts
export type ActiveWorkout = {
  routineId: string
  startedAt: number
  entries: Record<string, SetEntry[]> // keyed by exercise id for now
  restEndsAt: number | null
}
```

As circuits and open formats arrive, this becomes a cursor plus timer state:

```ts
type ActiveWorkoutV2 = {
  routineId: string
  startedAt: number
  cursor: { blockIndex: number; roundIndex: number; exerciseIndex: number; setIndex: number }
  items: PerformedItem[]
  timer: { mode: 'rest' | 'work' | 'block'; startedAt: number; endsAt: number | null } | null
}
```

## Runtime

- `sets` / `circuit` / `ladder` are step queues: set → rest → set → ... → next block.
- `interval` alternates work and rest with a countdown.
- `amrap` / `emom` / `forTime` are block timers with a round counter; the user logs rounds and
  partial reps instead of following a fixed queue.
- Timed sets get a start/stop timer in the workout UI; distance sets log meters and time.

## Phases

1. Foundation: `Target` metrics, `SetsBlock`, `PerformedItem` logging. **Done.**
2. Circuits: `CircuitBlock` in the editor and workout engine. **Done.**
3. Intervals and work timer: unlocks running repeats and Hyrox runs. **Done.**
4. Open formats: AMRAP, EMOM, for time, ladder, with block timers. **Done.**
5. Default routines and stats: starter routines per sport, pace/volume/PR summaries.

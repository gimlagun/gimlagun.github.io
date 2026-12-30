import {
  SIDE_CHANGE_SECONDS,
  createBlock,
  createExercise,
  createTarget,
  normalizeTargets,
} from '@/lib/blockHelpers'
import type { Block, Exercise, Target } from '@/lib/blockModel'
import { namedCatalogRef, resolveSides } from '@/lib/exerciseRef'
import { catalogExerciseRef, createId } from '@/lib/routines'
import { exerciseSeconds } from '@/lib/timeAmounts'
import { exerciseCatalogById, localizedText } from '../exercises'
import type { DefaultBlock, DefaultExercise } from './model'
import { paces } from './paces'

/**
 * The blocks of a library routine. The data files write sets and circuits with the work and rest
 * a coach would prescribe; here each becomes one block of the new model, with its work and its
 * rest on the clock: a set or a round gets a window of work plus rest, rounded to 15 s, and
 * whoever finishes early rests longer. Holds and stations keep their own countdowns.
 */

/** Windows end on a round number: 2:30, not 2:25. */
const WINDOW_STEP_SECONDS = 15

/** Moving between exercises of a round, even when no rest is prescribed. */
const MIN_BETWEEN_EXERCISES_SECONDS = 10

const atLeastOne = (value: number): number => Math.max(1, Math.round(value))

export const windowSeconds = (seconds: number): number =>
  Math.ceil(seconds / WINDOW_STEP_SECONDS) * WINDOW_STEP_SECONDS

const untimed = (target: Target): Target => ({ ...target, value: null })

function buildExercise(
  spec: DefaultExercise,
  language: string,
  overrides: Partial<Exercise> = {},
): Exercise {
  const catalog = exerciseCatalogById.get(spec.catalogId)

  if (!catalog) {
    throw new Error(`Unknown catalog exercise: ${spec.catalogId}`)
  }

  const ref = catalogExerciseRef(catalog.id)
  const pace = spec.pace ? paces[spec.pace] : null
  return createExercise({
    id: createId(),
    ref,
    note: pace ? localizedText(pace.note, language) : '',
    sides: resolveSides({ ref, sides: 'together' }),
    targets: [
      createTarget({
        metric: catalog.metric,
        value: catalog.defaultValue,
        weightKg: null,
        rpe: pace?.rpe ?? null,
        ...spec.target,
      }),
    ],
    ...overrides,
  })
}

/**
 * Time to change exercises in a circuit. Above 0 the workout calls out each exercise by the
 * clock, which holds need.
 */
export function stationChangeSeconds(exercises: Exercise[]): number {
  return exercises.length > 1 &&
    exercises.some((exercise) => exercise.targets.some((target) => target.metric === 'time'))
    ? 10
    : 0
}

/** Seconds a round of the exercises takes, with the time to move between them. */
export function roundSeconds(exercises: Exercise[], restBetweenExercises: number): number {
  return (
    exercises.reduce((sum, exercise) => sum + exerciseSeconds(exercise), 0) +
    Math.max(0, exercises.length - 1) *
      Math.max(MIN_BETWEEN_EXERCISES_SECONDS, restBetweenExercises)
  )
}

/**
 * Sets of one exercise as a block. Without a `window`, work and rest share one that is sized here
 * (or, for a hold, work keeps its own countdown); a single set of reps has no rest to share and
 * stays with Done. With a `window`, that is the length of a set and `restSeconds` goes on top.
 */
export function setsBlock(
  exercise: Exercise,
  sets: number,
  restSeconds: number,
  window: number | null = null,
): Block {
  const work = exerciseSeconds(exercise)
  const rest = Math.max(0, restSeconds)
  const rounds = atLeastOne(sets)

  if (exercise.targets[0]?.metric === 'time') {
    // A hold keeps its own countdown: the work for each side, and the spare time as rest.
    const inTurn = exercise.sides === 'inTurn'
    const per = inTurn ? 2 : 1
    const length = window ?? work
    const held = Math.min(atLeastOne(work / per), atLeastOne(length / per))
    return createBlock(
      {
        kind: 'timed',
        rounds,
        workSeconds: held,
        restSeconds: Math.max(0, length - held * per + rest - (inTurn ? SIDE_CHANGE_SECONDS : 0)),
        restBetweenRounds: null,
      },
      { exercises: [{ ...exercise, targets: exercise.targets.map(untimed) }] },
    )
  }

  if (window === null && sets < 2) {
    return createBlock(
      { kind: 'untilDone', rounds, restBetweenExercises: 0, restBetweenRounds: rest },
      { exercises: [exercise] },
    )
  }

  return createBlock(
    {
      kind: 'every',
      rounds,
      seconds: atLeastOne(window ?? windowSeconds(work + rest)),
      per: 'round',
      restBetweenRounds: window === null ? 0 : rest,
    },
    { exercises: [exercise] },
  )
}

function buildSets(spec: Extract<DefaultBlock, { kind: 'sets' }>, language: string): Block {
  const exercise = buildExercise(spec.exercise, language, {
    warmup: (spec.warmup ?? []).map((set) => ({ value: set.value, weightKg: set.weightKg })),
  })
  return setsBlock(exercise, spec.sets, spec.restSeconds)
}

type Phase = { endsAt: number }

/**
 * How a timed round is called out exercise by exercise, when the time to change stations is above
 * 0: where each stretch of work ends, from the start of the round. A hold goes in two stretches
 * when the sides go in turn. Null when the window is too short for the work.
 */
export function roundPhases(exercises: Exercise[], change: number, window: number): Phase[] | null {
  const phases: Phase[] = []
  let at = 0

  exercises.forEach((exercise, index) => {
    if (index > 0) {
      at += change
    }

    // Reps are counted by the user, so both sides share one stretch.
    const parts = exercise.sides !== 'together' && exercise.targets[0]?.metric === 'time' ? 2 : 1
    const seconds = exerciseSeconds(exercise) / parts
    for (let part = 0; part < parts; part += 1) {
      at += seconds
      phases.push({ endsAt: at })
    }
  })

  const last = phases.at(-1)
  return change > 0 && last && phases.length > 1 && last.endsAt <= window ? phases : null
}

function mostCommon(values: number[]): number {
  const counts = new Map<number, number>()
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }

  let best = values[0] ?? 0
  for (const [value, count] of counts) {
    if (count > (counts.get(best) ?? 0)) {
      best = value
    }
  }

  return best
}

/**
 * A circuit as a block: every window is a round, with the rest inside it. Without a `window`, it
 * is sized from the work and the rest between rounds; with one, the rest between rounds goes on
 * top. Where the time to change stations is above 0, the workout calls out every station.
 */
export function circuitBlock(
  exercises: Exercise[],
  rounds: number,
  restBetweenExercises: number,
  restBetweenRounds: number,
  window: number | null = null,
): Block {
  const length =
    window ?? windowSeconds(roundSeconds(exercises, restBetweenExercises) + restBetweenRounds)
  const extraRest = window === null ? 0 : Math.max(0, restBetweenRounds)
  const phases = roundPhases(exercises, restBetweenExercises, length)

  if (!phases) {
    return createBlock(
      {
        kind: 'every',
        rounds: atLeastOne(rounds),
        seconds: atLeastOne(length),
        per: 'round',
        restBetweenRounds: extraRest,
      },
      { exercises },
    )
  }

  // The workout calls out every station: the work of each, and the spare time as round rest.
  const works = exercises.map((exercise) =>
    atLeastOne(exerciseSeconds(exercise) / (exercise.sides === 'inTurn' ? 2 : 1)),
  )
  const common = mostCommon(works)
  const changes = exercises.filter((exercise) => exercise.sides === 'inTurn').length
  const spare = length - (phases[phases.length - 1]?.endsAt ?? 0)

  return createBlock(
    {
      kind: 'timed',
      rounds: atLeastOne(rounds),
      workSeconds: common,
      restSeconds: restBetweenExercises,
      restBetweenRounds: Math.max(0, Math.round(spare) - SIDE_CHANGE_SECONDS * changes) + extraRest,
    },
    {
      exercises: exercises.map((exercise, index) => ({
        ...exercise,
        workSeconds: works[index] === common ? null : (works[index] ?? null),
        targets: exercise.targets.map((target) =>
          target.metric === 'time' ? untimed(target) : target,
        ),
      })),
    },
  )
}

function buildCircuit(spec: Extract<DefaultBlock, { kind: 'circuit' }>, language: string): Block {
  return circuitBlock(
    spec.exercises.map((exercise) => buildExercise(exercise, language)),
    spec.rounds,
    spec.restBetweenExercisesSeconds,
    spec.restBetweenRoundsSeconds,
  )
}

export function buildBlock(block: DefaultBlock, language: string): Block {
  switch (block.kind) {
    case 'sets':
      return buildSets(block, language)
    case 'circuit':
      return buildCircuit(block, language)
    case 'interval': {
      const time = block.work.metric === 'time'
      const pace = block.pace ? paces[block.pace] : null
      const exercise = createExercise({
        id: createId(),
        ref: namedCatalogRef(block.catalogId, localizedText(block.name, language)),
        note: pace ? localizedText(pace.note, language) : '',
        targets: [
          createTarget({
            metric: block.work.metric,
            value: time ? null : block.work.value,
            rpe: pace?.rpe ?? null,
          }),
        ],
      })
      return createBlock(
        time
          ? {
              kind: 'timed',
              rounds: atLeastOne(block.rounds),
              workSeconds: atLeastOne(block.work.value),
              restSeconds: block.restSeconds,
              restBetweenRounds: null,
            }
          : {
              kind: 'untilDone',
              rounds: atLeastOne(block.rounds),
              restBetweenExercises: 0,
              restBetweenRounds: block.restSeconds,
            },
        { exercises: [exercise] },
      )
    }
    case 'amrap':
      return createBlock(
        { kind: 'amrap', seconds: atLeastOne(block.durationSeconds) },
        { exercises: block.exercises.map((exercise) => buildExercise(exercise, language)) },
      )
    case 'emom':
      return createBlock(
        {
          kind: 'every',
          rounds: atLeastOne(block.rounds),
          seconds: atLeastOne(block.everySeconds),
          per: 'round',
          restBetweenRounds: 0,
        },
        { exercises: block.exercises.map((exercise) => buildExercise(exercise, language)) },
      )
    case 'ladder': {
      const rounds = block.scheme.length
      return createBlock(
        { kind: 'forTime', rounds, capSeconds: null },
        {
          exercises: block.exercises.map((spec) => {
            const exercise = buildExercise(spec, language)
            const [base] = exercise.targets
            return normalizeTargets(
              {
                ...exercise,
                targets: block.scheme.map((value) => createTarget({ ...base, value })),
              },
              rounds,
            )
          }),
        },
      )
    }
    case 'forTime':
      return createBlock(
        {
          kind: 'forTime',
          rounds: atLeastOne(block.rounds),
          capSeconds: block.timeCapSeconds ? atLeastOne(block.timeCapSeconds) : null,
        },
        { exercises: block.exercises.map((exercise) => buildExercise(exercise, language)) },
      )
  }
}

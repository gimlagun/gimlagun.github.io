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

const windowSeconds = (seconds: number): number =>
  Math.ceil(seconds / WINDOW_STEP_SECONDS) * WINDOW_STEP_SECONDS

const untimed = (target: Target): Target => ({ ...target, value: null })

function buildExercise(spec: DefaultExercise, overrides: Partial<Exercise> = {}): Exercise {
  const catalog = exerciseCatalogById.get(spec.catalogId)

  if (!catalog) {
    throw new Error(`Unknown catalog exercise: ${spec.catalogId}`)
  }

  const ref = catalogExerciseRef(catalog.id)
  return createExercise({
    id: createId(),
    ref,
    sides: resolveSides({ ref, sides: 'together' }),
    targets: [
      createTarget({
        metric: catalog.metric,
        value: catalog.defaultValue,
        weightKg: null,
        ...spec.target,
      }),
    ],
    ...overrides,
  })
}

/** Seconds a round of the exercises takes, with the time to move between them. */
function roundSeconds(exercises: Exercise[], restBetweenExercises: number): number {
  return (
    exercises.reduce((sum, exercise) => sum + exerciseSeconds(exercise), 0) +
    Math.max(0, exercises.length - 1) *
      Math.max(MIN_BETWEEN_EXERCISES_SECONDS, restBetweenExercises)
  )
}

function buildSets(spec: Extract<DefaultBlock, { kind: 'sets' }>): Block {
  const exercise = buildExercise(spec.exercise, {
    warmup: (spec.warmup ?? []).map((set) => ({ value: set.value, weightKg: set.weightKg })),
  })
  const [target] = exercise.targets
  const work = exerciseSeconds(exercise)

  if (target?.metric === 'time') {
    // A hold keeps its own countdown: the work for each side, and the spare time as rest.
    const inTurn = exercise.sides === 'inTurn'
    const per = inTurn ? 2 : 1
    const held = atLeastOne(work / per)
    return createBlock(
      {
        kind: 'timed',
        rounds: atLeastOne(spec.sets),
        workSeconds: held,
        restSeconds: Math.max(
          0,
          work - held * per + spec.restSeconds - (inTurn ? SIDE_CHANGE_SECONDS : 0),
        ),
        restBetweenRounds: null,
      },
      { exercises: [{ ...exercise, targets: exercise.targets.map(untimed) }] },
    )
  }

  if (spec.sets < 2) {
    // A single set of reps has no rest to share.
    return createBlock(
      {
        kind: 'untilDone',
        rounds: atLeastOne(spec.sets),
        restBetweenExercises: 0,
        restBetweenRounds: spec.restSeconds,
      },
      { exercises: [exercise] },
    )
  }

  return createBlock(
    {
      kind: 'every',
      rounds: atLeastOne(spec.sets),
      seconds: atLeastOne(windowSeconds(work + spec.restSeconds)),
      per: 'round',
      restBetweenRounds: 0,
    },
    { exercises: [exercise] },
  )
}

type Phase = { endsAt: number }

/**
 * How a timed round is called out exercise by exercise, when the time to change stations is above
 * 0: where each stretch of work ends, from the start of the round. A hold goes in two stretches
 * when the sides go in turn. Null when the window is too short for the work.
 */
function roundPhases(exercises: Exercise[], change: number, window: number): Phase[] | null {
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

function buildCircuit(spec: Extract<DefaultBlock, { kind: 'circuit' }>): Block {
  const exercises = spec.exercises.map((exercise) => buildExercise(exercise))
  const window = windowSeconds(
    roundSeconds(exercises, spec.restBetweenExercisesSeconds) + spec.restBetweenRoundsSeconds,
  )
  const phases = roundPhases(exercises, spec.restBetweenExercisesSeconds, window)

  if (!phases) {
    return createBlock(
      {
        kind: 'every',
        rounds: atLeastOne(spec.rounds),
        seconds: atLeastOne(window),
        per: 'round',
        restBetweenRounds: 0,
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
  const spare = window - (phases[phases.length - 1]?.endsAt ?? 0)

  return createBlock(
    {
      kind: 'timed',
      rounds: atLeastOne(spec.rounds),
      workSeconds: common,
      restSeconds: spec.restBetweenExercisesSeconds,
      restBetweenRounds: Math.max(0, Math.round(spare) - SIDE_CHANGE_SECONDS * changes),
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

export function buildBlock(block: DefaultBlock, language: string): Block {
  switch (block.kind) {
    case 'sets':
      return buildSets(block)
    case 'circuit':
      return buildCircuit(block)
    case 'interval': {
      const time = block.work.metric === 'time'
      const exercise = createExercise({
        id: createId(),
        ref: namedCatalogRef(block.catalogId, localizedText(block.name, language)),
        targets: [
          createTarget({ metric: block.work.metric, value: time ? null : block.work.value }),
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
        { exercises: block.exercises.map((exercise) => buildExercise(exercise)) },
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
        { exercises: block.exercises.map((exercise) => buildExercise(exercise)) },
      )
    case 'ladder': {
      const rounds = block.scheme.length
      return createBlock(
        { kind: 'forTime', rounds, capSeconds: null },
        {
          exercises: block.exercises.map((spec) => {
            const exercise = buildExercise(spec)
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
        { exercises: block.exercises.map((exercise) => buildExercise(exercise)) },
      )
  }
}

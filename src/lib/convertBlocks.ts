import { exerciseCatalogById } from '@/data/exercises'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import {
  SIDE_CHANGE_SECONDS,
  createBlock,
  createExercise,
  createTarget,
  normalizeTargets,
} from './blockHelpers'
import { exerciseSeconds, exerciseSides as oldSides } from './blocks'
import { blockRoundPhases } from './roundPhases'
import {
  catalogExerciseRef,
  customExerciseRef,
  type CircuitBlock,
  type Exercise as OldExercise,
  type IntervalBlock,
  type LadderBlock,
  type RoutineBlock,
  type SetsBlock,
} from './routines'

/** Catalog exercises that change side at every repetition: one set, one Done. */
export const alternatingExerciseIds = ['jump-lunge', 'plank-shoulder-tap']

function sidesOf(old: OldExercise): Sides {
  if (!old.perSide) {
    return 'together'
  }

  return old.ref.source === 'catalog' && alternatingExerciseIds.includes(old.ref.catalogId)
    ? 'alternating'
    : 'inTurn'
}

function convertTarget(old: OldExercise['target']): Target {
  return createTarget({
    metric: old.metric,
    value: notNegative(old.value),
    weightKg: old.weightKg === null ? null : notNegative(old.weightKg),
  })
}

/** An old exercise, with its warmup left for the block to place. */
export function convertExercise(old: OldExercise, targets?: Target[]): Exercise {
  return createExercise({
    id: old.id,
    ref: old.ref,
    sides: sidesOf(old),
    note: '',
    warmup: [],
    targets: targets ?? [convertTarget(old.target)],
    workSeconds: null,
  })
}

/**
 * Old data was held to looser rules. A count or a length of 0 becomes the least the new model takes:
 * one block it refused would make a whole backup unreadable.
 */
const atLeastOne = (value: number): number => Math.max(1, Math.round(value))
const notNegative = (value: number): number => Math.max(0, value)

/** Work time as the new model reads it: for each side in turn, for the whole set otherwise. */
function workTime(old: OldExercise): number {
  const seconds = exerciseSeconds(old)
  return atLeastOne(sidesOf(old) === 'inTurn' ? seconds / oldSides(old) : seconds)
}

const untimed = (target: Target): Target => ({ ...target, value: null })

function convertSets(old: SetsBlock): Block {
  const base = convertExercise(old.exercise)
  const exercise: Exercise = {
    ...base,
    warmup: old.warmup.map((set) => ({
      value: notNegative(set.value),
      weightKg: set.weightKg === null ? null : notNegative(set.weightKg),
    })),
  }
  const window = old.setDurationSeconds
  const isTime = old.exercise.target.metric === 'time'

  if (window === null) {
    return createBlock(
      {
        kind: 'untilDone',
        rounds: atLeastOne(old.sets),
        restBetweenExercises: 0,
        restBetweenRounds: notNegative(old.restSeconds),
      },
      { id: old.id, exercises: [exercise] },
    )
  }

  if (isTime) {
    const inTurn = exercise.sides === 'inTurn'
    const per = inTurn ? 2 : 1
    const work = Math.min(workTime(old.exercise), atLeastOne(window / per))
    const rest = Math.max(
      0,
      window - work * per + old.restSeconds - (inTurn ? SIDE_CHANGE_SECONDS : 0),
    )
    return createBlock(
      {
        kind: 'timed',
        rounds: atLeastOne(old.sets),
        workSeconds: work,
        restSeconds: rest,
        restBetweenRounds: null,
      },
      { id: old.id, exercises: [{ ...exercise, targets: exercise.targets.map(untimed) }] },
    )
  }

  return createBlock(
    {
      kind: 'every',
      rounds: atLeastOne(old.sets),
      seconds: atLeastOne(window),
      per: 'round',
      restBetweenRounds: notNegative(old.restSeconds),
    },
    { id: old.id, exercises: [exercise] },
  )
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

function convertCircuit(old: CircuitBlock): Block {
  const exercises = old.exercises.map((exercise) => convertExercise(exercise))
  const window = old.roundDurationSeconds

  if (window === null) {
    return createBlock(
      {
        kind: 'untilDone',
        rounds: atLeastOne(old.rounds),
        restBetweenExercises: notNegative(old.restBetweenExercisesSeconds),
        restBetweenRounds: notNegative(old.restBetweenRoundsSeconds),
      },
      { id: old.id, exercises },
    )
  }

  const phases = blockRoundPhases(old)
  if (!phases) {
    return createBlock(
      {
        kind: 'every',
        rounds: atLeastOne(old.rounds),
        seconds: atLeastOne(window),
        per: 'round',
        restBetweenRounds: notNegative(old.restBetweenRoundsSeconds),
      },
      { id: old.id, exercises },
    )
  }

  const works = old.exercises.map(workTime)
  const common = mostCommon(works)
  const changes = exercises.filter((exercise) => exercise.sides === 'inTurn').length
  const spare = window - (phases[phases.length - 1]?.endsAt ?? 0)
  const timedExercises = exercises.map((exercise, index) => ({
    ...exercise,
    workSeconds: works[index] === common ? null : (works[index] ?? null),
    targets: exercise.targets.map((target) =>
      target.metric === 'time' ? untimed(target) : target,
    ),
  }))

  return createBlock(
    {
      kind: 'timed',
      rounds: atLeastOne(old.rounds),
      workSeconds: common,
      restSeconds: notNegative(old.restBetweenExercisesSeconds),
      restBetweenRounds:
        Math.max(0, Math.round(spare) - SIDE_CHANGE_SECONDS * changes) +
        notNegative(old.restBetweenRoundsSeconds),
    },
    { id: old.id, exercises: timedExercises },
  )
}

/** A catalog rename only when the stored name is not the catalog's own in any language. */
function intervalRef(old: IntervalBlock): Exercise['ref'] {
  if (!old.catalogId) {
    return customExerciseRef(old.name)
  }

  const catalog = exerciseCatalogById.get(old.catalogId)
  const name = old.name.trim()
  const sameAsCatalog =
    name === '' ||
    (catalog !== undefined &&
      Object.values(catalog.name).some((candidate) => candidate.trim() === name))
  return catalogExerciseRef(old.catalogId, sameAsCatalog ? null : old.name)
}

function convertInterval(old: IntervalBlock): Block {
  const time = old.work.metric === 'time'
  const exercise = createExercise({
    id: `${old.id}-exercise`,
    ref: intervalRef(old),
    targets: [
      createTarget({ metric: old.work.metric, value: time ? null : notNegative(old.work.value) }),
    ],
  })

  const format: Format = time
    ? {
        kind: 'timed',
        rounds: atLeastOne(old.rounds),
        workSeconds: atLeastOne(old.work.value),
        restSeconds: notNegative(old.restSeconds),
        restBetweenRounds: null,
      }
    : {
        kind: 'untilDone',
        rounds: atLeastOne(old.rounds),
        restBetweenExercises: 0,
        restBetweenRounds: notNegative(old.restSeconds),
      }

  return createBlock(format, { id: old.id, exercises: [exercise] })
}

function convertLadder(old: LadderBlock): Block {
  const rounds = old.scheme.length
  const exercises = old.exercises.map((oldExercise) =>
    normalizeTargets(
      convertExercise(
        oldExercise,
        old.scheme.map((value) => convertTarget({ ...oldExercise.target, value })),
      ),
      rounds,
    ),
  )

  return createBlock({ kind: 'forTime', rounds, capSeconds: null }, { id: old.id, exercises })
}

export function convertBlock(old: RoutineBlock): Block {
  switch (old.kind) {
    case 'sets':
      return convertSets(old)
    case 'circuit':
      return convertCircuit(old)
    case 'interval':
      return convertInterval(old)
    case 'amrap':
      return createBlock(
        { kind: 'amrap', seconds: atLeastOne(old.durationSeconds) },
        { id: old.id, exercises: old.exercises.map((exercise) => convertExercise(exercise)) },
      )
    case 'emom':
      return createBlock(
        {
          kind: 'every',
          rounds: atLeastOne(old.rounds),
          seconds: atLeastOne(old.everySeconds),
          per: 'round',
          restBetweenRounds: 0,
        },
        { id: old.id, exercises: old.exercises.map((exercise) => convertExercise(exercise)) },
      )
    case 'ladder':
      return convertLadder(old)
    case 'forTime':
      return createBlock(
        {
          kind: 'forTime',
          rounds: atLeastOne(old.rounds),
          capSeconds: old.timeCapSeconds ? atLeastOne(old.timeCapSeconds) : null,
        },
        { id: old.id, exercises: old.exercises.map((exercise) => convertExercise(exercise)) },
      )
  }
}

export function convertBlocks(blocks: RoutineBlock[]): Block[] {
  return blocks.map(convertBlock)
}

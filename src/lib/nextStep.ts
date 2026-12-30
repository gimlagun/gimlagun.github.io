import { jumpIds, powerIds } from '@/data/planTemplates'
import type { Block, Exercise, Target } from './blockModel'
import {
  amountBottom,
  amountTop,
  entryCount,
  entryPosition,
  formatRounds,
  targetForRound,
} from './blockHelpers'
import { catalogExercise, exerciseLoadKind } from './exerciseRef'
import { matchesExercise, type PerformanceSource } from './history'
import { daysBetween, localDateKey } from './planProgress'
import type { ExerciseRef, PerformedItem, Routine, WorkoutSession } from './routines'
import { editEntry, setLoad } from './runClock'
import type { Run } from './runState'
import { sessionBlocks } from './runTimeline'
import { BREAK_DAYS, trainingBreak } from './trainingBreak'
import { toDisplayWeight, toKilograms, type WeightUnit } from './units'

/**
 * What to try this time, from the last time this block was done, or the same sets of the exercise
 * elsewhere when it never was (`docs/workout-model.md`, "The next load"). It is only ever offered:
 * nothing changes until the user accepts it.
 */
export type NextStep = {
  /**
   * `load`: a small step more (less help when assisted). `reps`: the same weight and more reps.
   * `lighter`: about 10% less. `same`: stay, and why.
   */
  kind: 'load' | 'reps' | 'lighter' | 'same'
  reason: 'complete' | 'inRange' | 'missed' | 'missedAgain' | 'max' | 'break'
  /** Weight per round, as the last time; null entries have none. */
  from: (number | null)[]
  /** Weight per round to try. The same as `from` when only the reps change. */
  weights: (number | null)[]
  /** Reps to try per round, only for `reps`. */
  reps: number[] | null
  /** Sets of the last time, one for both sides, and their reps when they were all the same. */
  last: { sets: number; reps: number | null }
  /** The last time was in another routine. */
  elsewhere: boolean
}

/** A step over this share of the weight is too much at once: more reps come first. */
const LARGE_STEP = 0.15
/** Reps over the target that earn a large step. */
const EXTRA_REPS = 5
/** Without a weight, reps stop paying off for strength from here. */
const MAX_REPS_UNLOADED = 15
/** Times in a row with reps missed, at the same weight, before going lighter. */
const MISSES_TO_GO_LIGHTER = 3
const LIGHTER = 0.1
/** Rated effort that means nothing was left. */
const MAX_EFFORT = 10
/** Windows up to this long are an EMOM: the clock is the limit, not strength. */
const EMOM_SECONDS = 60

/** Fast work: more reps are not the aim. */
export const explosiveIds: ReadonlySet<string> = new Set([...powerIds, ...jumpIds])

/** The usual jump to the next weight in a gym, in the unit on display. */
export function weightStep(ref: ExerciseRef, unit: WeightUnit): number {
  const equipment = catalogExercise(ref)?.equipment ?? []
  if (equipment.includes('barbell') || exerciseLoadKind(ref) !== 'external') {
    return unit === 'kg' ? 2.5 : 5
  }
  if (equipment.includes('kettlebell')) {
    return unit === 'kg' ? 4 : 9
  }
  if (equipment.includes('dumbbell')) {
    return unit === 'kg' ? 2 : 5
  }
  return unit === 'kg' ? 2.5 : 5
}

/** Straight sets of one exercise counted in reps, where strength is the limit. */
function isStraightSets(block: Block): boolean {
  const { format, exercises } = block
  const exercise = exercises[0]
  if (!exercise || exercises.length !== 1) {
    return false
  }
  if (format.kind !== 'untilDone' && !(format.kind === 'every' && format.seconds > EMOM_SECONDS)) {
    return false
  }

  const catalog = catalogExercise(exercise.ref)
  return (
    exercise.targets.every(({ metric, value }) => metric === 'reps' && value !== null) &&
    // Fast reps stay few, and stretches are not trained with more of them.
    !(catalog && explosiveIds.has(catalog.id)) &&
    catalog?.pattern !== 'mobility' &&
    catalog?.pattern !== 'cardio'
  )
}

type Round = { target: Target; reps: number; weightKg: number | null }
type Last = { rounds: Round[]; weights: (number | null)[]; missed: boolean; max: boolean }

/**
 * One past time of the block, round by round, or null when it cannot be trusted: a set missing or
 * not confirmed, another target than today, or several weights where one was asked for.
 */
function readLast(block: Block, exercise: Exercise, items: readonly PerformedItem[]): Last | null {
  const count = entryCount(block, exercise)
  // Sets added during that workout come after the ones the routine asks for, and do not count here.
  const asked = items.filter((item) => item.setIndex < count)
  const byIndex = new Map(asked.map((item) => [item.setIndex, item]))
  if (asked.length !== count || byIndex.size !== count) {
    return null
  }

  const perRepeat = formatRounds(block.format) ?? 1
  const rounds: Round[] = []
  for (let index = 0; index < count; index += 1) {
    const item = byIndex.get(index)
    const { repeat, round } = entryPosition(block, exercise, index)
    const target = targetForRound(exercise, round)
    if (
      !item ||
      item.confirmed !== true ||
      item.actual.value === null ||
      item.target.metric !== target.metric ||
      JSON.stringify(item.target.value) !== JSON.stringify(target.value)
    ) {
      return null
    }

    // Both sides are one set: the weaker one decides.
    const at = repeat * perRepeat + round
    const { value: reps, weightKg } = item.actual
    const other = rounds[at]
    if (other && other.weightKg !== weightKg) {
      return null
    }
    rounds[at] = { target, weightKg, reps: other ? Math.min(other.reps, reps) : reps }
  }

  const weights: (number | null)[] = rounds.slice(0, perRepeat).map(({ weightKg }) => weightKg)
  const oneTarget = exercise.targets.length === 1
  if (
    rounds.some(
      ({ weightKg }, at) => weightKg !== (oneTarget ? weights[0] : weights[at % perRepeat]),
    )
  ) {
    return null
  }

  return {
    rounds,
    weights,
    missed: rounds.some(({ target, reps }) => reps < (amountBottom(target.value) ?? 0)),
    max: asked.some(({ actual }) => (actual.rpe ?? 0) >= MAX_EFFORT),
  }
}

const sameWeights = (a: readonly (number | null)[], b: readonly (number | null)[]) =>
  a.length === b.length && a.every((weight, round) => weight === b[round])

type Time = { finishedAt: string; items: PerformedItem[] }

/** The times an exercise was done in a block, the latest first. */
function timesInBlock(
  blockId: string,
  exercise: Exercise,
  latestFirst: readonly WorkoutSession[],
  language: string,
): Time[] {
  return latestFirst.flatMap(({ finishedAt, items }) => {
    const own = items.filter(
      (item) => item.blockId === blockId && matchesExercise(item, exercise, language),
    )
    return own.length > 0 ? [{ finishedAt, items: own }] : []
  })
}

/**
 * For a block that was never done: the times of the block where the exercise was done last, when it
 * asked for the same sets and reps. A weight for 3 x 5 says little about 3 x 12, so with anything
 * else, a result logged by hand included, there is nothing to go by. It does not look further back.
 */
function timesElsewhere(
  block: Block,
  exercise: Exercise,
  latestFirst: readonly WorkoutSession[],
  logged: readonly PerformanceSource[],
  language: string,
): { times: Time[]; routineId: string } | null {
  const isExercise = (item: PerformedItem) => matchesExercise(item, exercise, language)
  const session = latestFirst.find(({ items }) => items.some(isExercise))
  if (
    !session ||
    logged.some(
      ({ finishedAt, items }) => finishedAt > session.finishedAt && items.some(isExercise),
    )
  ) {
    return null
  }

  const items = session.items.filter(isExercise)
  const past = session.prescription.find(({ id }) => id === items[0]?.blockId)
  if (
    !past ||
    items.some(({ blockId }) => blockId !== past.id) ||
    items.length !== entryCount(block, exercise) ||
    !isStraightSets(past) ||
    past.exercises[0]?.sides !== exercise.sides
  ) {
    return null
  }
  return {
    times: timesInBlock(past.id, exercise, latestFirst, language),
    routineId: session.routineId,
  }
}

/** The step for one exercise, or null when there is nothing to say: the last weight, as always. */
function nextStep(
  block: Block,
  exercise: Exercise,
  times: readonly Time[],
  {
    writtenWins,
    elsewhere,
    unit,
    now,
    onBreak,
  }: {
    /** Whether a weight in the routine counts more than one lifted at this time. */
    writtenWins: (finishedAt: string) => boolean
    elsewhere: boolean
    unit: WeightUnit
    now: Date
    onBreak: boolean
  },
): NextStep | null {
  const latest = times[0]
  const last = latest && readLast(block, exercise, latest.items)
  if (!latest || !last) {
    return null
  }

  const { rounds, weights: from } = last
  // The user has asked for another weight: that is the one to try.
  if (
    writtenWins(latest.finishedAt) &&
    from.some((weight, round) => {
      const asked = targetForRound(exercise, round).weightKg
      return asked !== null && asked !== weight
    })
  ) {
    return null
  }

  const loaded = from.some((weight) => weight !== null && weight > 0)
  const repsDone = new Set(rounds.map(({ reps }) => reps))
  const base = {
    from,
    weights: from,
    reps: null,
    last: { sets: rounds.length, reps: repsDone.size === 1 ? (rounds[0]?.reps ?? null) : null },
    elsewhere,
  }
  const stay = (reason: NextStep['reason']): NextStep | null =>
    loaded ? { ...base, kind: 'same', reason } : null

  const kind = exerciseLoadKind(exercise.ref)
  const step = weightStep(exercise.ref, unit)
  const heavier = kind === 'assistance' ? -1 : 1
  /** Every weight moved by whole steps, or null when one would end up below nothing. */
  const move = (steps: (shown: number) => number): (number | null)[] | null => {
    const moved = from.map((weightKg) => {
      const shown = toDisplayWeight(weightKg, unit)
      return shown === null || shown === 0
        ? weightKg
        : toKilograms(Math.round((shown + steps(shown) * step) * 10) / 10, unit)
    })
    return moved.some((weight, round) => weight !== null && weight <= 0 && (from[round] ?? 0) > 0)
      ? null
      : moved
  }

  if (last.missed) {
    const streak = times.slice(0, MISSES_TO_GO_LIGHTER).filter(({ items }) => {
      const time = readLast(block, exercise, items)
      return time !== null && time.missed && sameWeights(time.weights, from)
    })
    const lighter =
      loaded && streak.length === MISSES_TO_GO_LIGHTER
        ? move((shown) => -heavier * Math.max(1, Math.round((shown * LIGHTER) / step)))
        : null
    return lighter
      ? { ...base, kind: 'lighter', reason: 'missedAgain', weights: lighter }
      : stay('missed')
  }

  if (last.max) {
    return stay('max')
  }

  if (
    onBreak ||
    daysBetween(localDateKey(new Date(latest.finishedAt)), localDateKey(now)) >= BREAK_DAYS
  ) {
    return stay('break')
  }

  /** One more rep in every set that is under its limit; null when none is. */
  const moreReps = (
    reason: NextStep['reason'],
    limit: (target: Target) => number,
  ): NextStep | null => {
    const reps = rounds.map(({ target, reps: done }) =>
      Math.max(done, Math.min(limit(target), done + 1)),
    )
    return reps.some((count, at) => count !== rounds[at]?.reps)
      ? { ...base, kind: 'reps', reason, reps }
      : null
  }

  const top = (target: Target) => amountTop(target.value) ?? 0
  if (rounds.some(({ target, reps }) => reps < top(target))) {
    return moreReps('inRange', top)
  }

  if (!loaded) {
    return moreReps('complete', (target) => Math.max(top(target), MAX_REPS_UNLOADED))
  }

  // Help and added weight are a small part of what moves, so their step is never large.
  const large =
    kind === 'external' &&
    from.some((weightKg) => {
      const shown = toDisplayWeight(weightKg, unit)
      return shown !== null && shown > 0 && step / shown > LARGE_STEP
    })
  // A range has already asked for more reps first.
  const isRange = exercise.targets.every(
    ({ value }) => typeof value === 'object' && value?.max !== null,
  )
  const more = move(() => heavier)
  if (more === null || (large && !isRange)) {
    const reps = moreReps('complete', (target) => top(target) + EXTRA_REPS)
    if (reps || more === null) {
      return reps
    }
  }

  return { ...base, kind: 'load', reason: 'complete', weights: more }
}

/** What to try in each exercise of the routine, by exercise id. Exercises with nothing to say are out. */
export function nextSteps(
  routine: Pick<Routine, 'id' | 'blocks' | 'updatedAt'>,
  sessions: readonly WorkoutSession[],
  {
    logged,
    language,
    unit,
    now,
  }: {
    /** Results logged by hand. Sessions among them do no harm. */
    logged: readonly PerformanceSource[]
    language: string
    unit: WeightUnit
    now: Date
  },
): Record<string, NextStep> {
  const latestFirst = [...sessions].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
  const context = { unit, now, onBreak: trainingBreak(sessions, now) !== null }

  const stepFor = (block: Block, exercise: Exercise): NextStep | null => {
    const own = timesInBlock(block.id, exercise, latestFirst, language)
    if (own.length > 0) {
      return nextStep(block, exercise, own, {
        ...context,
        writtenWins: (finishedAt) => routine.updatedAt > finishedAt,
        elsewhere: false,
      })
    }

    const other = timesElsewhere(block, exercise, latestFirst, logged, language)
    return (
      other &&
      nextStep(block, exercise, other.times, {
        ...context,
        // It was written for this block, and the other one knows nothing about it.
        writtenWins: () => true,
        elsewhere: other.routineId !== routine.id,
      })
    )
  }

  const steps: Record<string, NextStep> = {}
  for (const block of routine.blocks) {
    const exercise = block.exercises[0]
    const step = exercise && isStraightSets(block) ? stepFor(block, exercise) : null
    if (exercise && step) {
      steps[exercise.id] = step
    }
  }
  return steps
}

/** The set each entry of an exercise belongs to (one for both sides), with its round and target. */
function entrySets(run: Run, exerciseId: string) {
  const block = sessionBlocks(run).find(({ exercises }) =>
    exercises.some(({ id }) => id === exerciseId),
  )
  const exercise = block?.exercises.find(({ id }) => id === exerciseId)
  if (!block || !exercise) {
    return []
  }

  const perRepeat = formatRounds(block.format) ?? 1
  return (run.entries[exerciseId] ?? []).map((entry, index) => {
    const { repeat, round } = entryPosition(block, exercise, index)
    return {
      entry,
      index,
      round,
      set: repeat * perRepeat + round,
      target: targetForRound(exercise, round),
    }
  })
}

/** Whether the workout is set up as the suggestion says. */
export function followsStep(run: Run, exerciseId: string, step: NextStep): boolean {
  return entrySets(run, exerciseId).every(
    ({ entry, round, set }) =>
      entry.weightKg === (step.weights[round] ?? null) &&
      (step.reps === null || entry.value === step.reps[set]),
  )
}

/** No weights at all for an exercise done without them, so that its loads are left alone. */
const loadedOnly = (weights: NextStep['weights']) =>
  weights.some((weight) => weight !== null) ? weights : []

function withStep(run: Run, id: string, weights: NextStep['from'], reps: NextStep['reps']): Run {
  const loaded = weights.reduce<Run>((next, weight, round) => setLoad(next, id, round, weight), run)
  return entrySets(run, id).reduce(
    (next, { entry, index, set, target }) =>
      entry.done
        ? next
        : editEntry(next, id, index, { value: reps?.[set] ?? amountBottom(target.value) }),
    loaded,
  )
}

/** Sets the workout up as the suggestion says. */
export function acceptStep(run: Run, exerciseId: string, step: NextStep): Run {
  return withStep(run, exerciseId, loadedOnly(step.weights), step.reps)
}

/**
 * Back to the planned reps and the weights the workout opened with (`startingLoads`), one per target
 * of the exercise. They are not always those of the last time, when that was in another routine.
 */
export function declineStep(
  run: Run,
  exerciseId: string,
  step: NextStep,
  opening: readonly (number | null)[],
): Run {
  // One target stands for every round.
  const weights = step.weights.map((_, at) => opening[opening.length === 1 ? 0 : at] ?? null)
  return withStep(run, exerciseId, loadedOnly(step.weights).length > 0 ? weights : [], null)
}

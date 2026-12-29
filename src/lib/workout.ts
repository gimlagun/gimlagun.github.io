import i18n from '@/i18n'
import type { Block, Exercise, Target } from './blockModel'
import {
  amountBottom,
  amountTop,
  entryPosition,
  exerciseSides,
  formatRounds,
  isSetsBlock,
  targetForRound,
  totalEntries,
} from './blockHelpers'
import { withClockTime } from './exerciseAmount'
import { exerciseCatalogId, exerciseName } from './exerciseRef'
import {
  createId,
  type Metric,
  type PerformedItem,
  type Routine,
  type Side,
  type WorkoutSession,
} from './routines'
import type { Run, RunEntry, RunLoads } from './runState'
import {
  runTimes,
  segmentDone,
  sessionBlocks,
  sessionSeconds,
  timelineOf,
  withLoads,
} from './runTimeline'

export type Translate = (key: string, options?: Record<string, unknown>) => string

const defaultTranslate: Translate = (key, options) => String(i18n.t(key, { ...options }))

/**
 * The routine with the loads picked for this session applied over the prescribed weights, so a
 * saved routine can keep them. Exercises without a picked load keep theirs.
 */
export function applySessionLoads(routine: Routine, loads: RunLoads): Routine {
  if (Object.keys(loads).length === 0) {
    return routine
  }

  return {
    ...routine,
    blocks: routine.blocks.map((block) => ({
      ...block,
      exercises: block.exercises.map((exercise) => withLoads(exercise, loads[exercise.id])),
    })),
  }
}

/** One entry of the workout, in the order of the timeline: what the outline and the labels read. */
export type WorkoutStep = {
  /** The exercise id, which keys its entries. */
  key: string
  /** Index among the entries of the exercise (`run.entries[key]`). */
  index: number
  blockId: string
  /** 0-based. */
  repeat: number
  /** 0-based. */
  round: number
  /** Side this step covers, when the exercise goes in turn. */
  side: Side | null
  label: string
  metric: Metric
  /** What it asks for: its range or open amount, and its weight. */
  target: Target
  /** The number it asks for: the top of a range; null when open. */
  targetValue: number | null
  weightKg: number | null
}

/**
 * The steps of the run in the order of its timeline, one per entry. An AMRAP has none: it logs
 * rounds, not entries. With a repeat above 1 the label says which one it is.
 */
export function workoutSteps(
  run: Run,
  language: string,
  t: Translate = defaultTranslate,
): WorkoutStep[] {
  const blockById = new Map(sessionBlocks(run).map((block) => [block.id, block]))
  const steps: WorkoutStep[] = []
  const seen = new Set<string>()

  for (const segment of timelineOf(run)) {
    const block = blockById.get(segment.blockId)
    if (segment.role !== 'work' || !block) {
      continue
    }

    for (const log of segment.logs) {
      const key = `${log.exerciseId}:${log.index}`
      const exercise = block.exercises.find((item) => item.id === log.exerciseId)
      if (!exercise || seen.has(key)) {
        continue
      }

      seen.add(key)
      const { repeat, round, side } = entryPosition(block, exercise, log.index)
      const target = targetForRound(exercise, round)
      const sets = isSetsBlock(block)
      steps.push({
        key: exercise.id,
        index: log.index,
        blockId: block.id,
        repeat,
        round,
        side,
        label: [
          exerciseName(exercise.ref, language),
          side ? t(`workout.sides.${side}`) : null,
          `${t(sets ? 'workout.set' : 'workout.round')} ${round + 1}`,
          block.repeat.times > 1 ? `${t('workout.repeat')} ${repeat + 1}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        metric: target.metric,
        target,
        targetValue: amountTop(target.value),
        weightKg: target.weightKg,
      })
    }
  }

  return steps
}

export function isStepDone(step: WorkoutStep, run: Run): boolean {
  return run.entries[step.key]?.[step.index]?.done === true
}

function amrapSegments(run: Run) {
  const blocks = sessionBlocks(run)
  return timelineOf(run).filter(
    (segment) =>
      segment.role === 'work' &&
      blocks.find((block) => block.id === segment.blockId)?.format.kind === 'amrap',
  )
}

/** AMRAP work nobody has run: no round logged and time still on the clock. */
export function unrunAmraps(run: Run): number {
  return amrapSegments(run).filter(
    (segment) => !run.amrapsOver.includes(segment.id) && (run.amrapRounds[segment.id] ?? 0) === 0,
  ).length
}

/** Sets ticked off so far: entries done. An AMRAP logs rounds and counts none. */
export function countDoneSets(run: Run): number {
  return Object.values(run.entries).reduce(
    (sum, entries) => sum + entries.filter((entry) => entry.done).length,
    0,
  )
}

/** Sets the workout asks for: every entry of every block, repeats and sides included. */
export function totalSets(run: Run): number {
  return totalEntries(sessionBlocks(run))
}

/** Share of the workout done, in percent. Each AMRAP counts as one unit, over when its clock is. */
export function workoutProgress(run: Run): number {
  const amraps = amrapSegments(run)
  const total = totalSets(run) + amraps.length
  const done = countDoneSets(run) + amraps.filter((segment) => segmentDone(run, segment)).length

  // Never round up to 100 while something is still left.
  return total === 0 ? 0 : done >= total ? 100 : Math.min(99, Math.round((done / total) * 100))
}

/**
 * Weights used this session that differ from what the routine prescribes, target by target: per
 * round, the last set done counts, or the weight picked for the sets not done yet.
 */
export function changedLoads(run: Run): RunLoads {
  const changed: RunLoads = {}

  for (const block of run.routine.blocks) {
    for (const exercise of block.exercises) {
      const entries = run.entries[exercise.id] ?? []
      const rounds = Math.max(formatRounds(block.format) ?? 1, exercise.targets.length)
      const weights = Array.from({ length: rounds }, (_, round) => {
        const inRound = entries.filter(
          (entry, index) =>
            entry.weightKg !== null && entryPosition(block, exercise, index).round === round,
        )
        const done = inRound
          .filter((entry) => entry.done)
          .sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0))
        return (done.at(-1) ?? inRound[0])?.weightKg ?? targetForRound(exercise, round).weightKg
      })

      if (weights.some((weight, round) => weight !== targetForRound(exercise, round).weightKg)) {
        changed[exercise.id] = weights
      }
    }
  }

  return changed
}

const iso = (time: number): string => new Date(time).toISOString()

function item(
  block: Block,
  exercise: Exercise,
  language: string,
  numbering: { roundIndex: number; setIndex: number },
  side: Side | null,
  target: Target,
  actual: PerformedItem['actual'],
  completedAt: number,
  confirmed: boolean,
): PerformedItem {
  return {
    blockId: block.id,
    exerciseName: exerciseName(exercise.ref, language),
    catalogId: exerciseCatalogId(exercise.ref),
    ...numbering,
    side,
    target,
    actual,
    completedAt: iso(completedAt),
    confirmed,
  }
}

function entryItem(
  block: Block,
  exercise: Exercise,
  index: number,
  entry: RunEntry,
  language: string,
  now: number,
): PerformedItem {
  const { repeat, round, side } = entryPosition(block, exercise, index)
  const rounds = formatRounds(block.format) ?? 0
  return item(
    block,
    exercise,
    language,
    { roundIndex: repeat * rounds + round, setIndex: index },
    side,
    // What was asked of a hold is the time of its clock, which the routine may change later.
    targetForRound(withClockTime(block, exercise), round),
    {
      value: entry.value,
      weightKg: entry.weightKg,
      rpe: entry.rpe,
      durationSeconds: entry.durationSeconds,
    },
    entry.completedAt ?? now,
    entry.confirmed,
  )
}

/**
 * The items of an AMRAP: for each round of each work segment, one per exercise and side, at the
 * bottom of its amount. Rounds are counted on through the repeats of the block.
 */
function amrapItems(run: Run, block: Block, language: string, now: number): PerformedItem[] {
  const items: PerformedItem[] = []
  let roundIndex = 0
  for (const segment of timelineOf(run)) {
    if (segment.role !== 'work' || segment.blockId !== block.id) {
      continue
    }

    for (let round = 0; round < (run.amrapRounds[segment.id] ?? 0); round += 1) {
      for (const exercise of block.exercises) {
        const target = targetForRound(exercise, 0)
        const sides: (Side | null)[] = exerciseSides(exercise) === 2 ? ['left', 'right'] : [null]
        sides.forEach((side, setIndex) =>
          items.push(
            item(
              block,
              exercise,
              language,
              { roundIndex, setIndex },
              side,
              target,
              {
                value: amountBottom(target.value),
                weightKg: target.weightKg,
                rpe: null,
                durationSeconds: null,
              },
              now,
              true,
            ),
          ),
        )
      }

      roundIndex += 1
    }
  }

  return items
}

/**
 * Freezes a finished workout into a session. The prescription is the blocks as the session ran
 * them. Items are numbered as the old workouts were, so history shows them the same: `setIndex`
 * is the index of the entry among those of its exercise and `roundIndex` the round counted on
 * through the repeats; in an AMRAP `roundIndex` is the round done and `setIndex` the side.
 */
export function buildSession({
  run,
  now,
  language,
}: {
  run: Run
  now: number
  /** Language the exercise names are resolved in for the frozen snapshot. */
  language: string
}): WorkoutSession {
  const blocks = sessionBlocks(run)
  const items: PerformedItem[] = []

  for (const block of blocks) {
    if (block.format.kind === 'amrap') {
      items.push(...amrapItems(run, block, language, now))
      continue
    }

    for (const exercise of block.exercises) {
      ;(run.entries[exercise.id] ?? []).forEach((entry, index) => {
        if (entry.done) {
          items.push(entryItem(block, exercise, index, entry, language, now))
        }
      })
    }
  }

  const blockTimes = runTimes(run)
  return {
    id: createId(),
    routineId: run.routine.id,
    routineName: run.routine.name,
    startedAt: iso(run.startedAt ?? now),
    finishedAt: iso(now),
    durationSeconds: sessionSeconds(run, now),
    prescription: blocks,
    items,
    plan: run.plan,
    notes: '',
    ...(Object.keys(blockTimes).length > 0 ? { blockTimes } : {}),
  }
}

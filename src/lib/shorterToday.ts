import { adjustRoutine } from './adjustRoutine'
import type { Block, Exercise } from './blockModel'
import { entryPosition, formatRounds, isSetsBlock, targetForRound } from './blockHelpers'
import type { ExerciseRef } from './routines'
import { createRun, reopen, setLoad } from './runClock'
import type { Run, RunLoads } from './runState'
import { sessionBlocks } from './runTimeline'
import { blockSets } from './swapExercise'

/**
 * "Shorter today" (`docs/workout-model.md`): about 10 minutes off this workout before it starts,
 * with the rules of the "Shorter" button. Only the workout's own copy changes, and it keeps the
 * whole blocks to go back to.
 */

const exercisesOf = (blocks: readonly Block[]) =>
  new Map(
    blocks.flatMap((block) =>
      block.exercises.map((exercise) => [exercise.id, { block, exercise }] as const),
    ),
  )

/** The blocks of the routine, also when the workout has been made shorter. */
export const wholeBlocks = (run: Run): Block[] => run.shortened?.blocks ?? run.routine.blocks

/** Weights for the rounds that a shorter block still has. */
function fittingLoads(loads: RunLoads, blocks: readonly Block[]): RunLoads {
  const fitting: RunLoads = {}
  for (const [id, { block, exercise }] of exercisesOf(blocks)) {
    const weights = loads[id]
    if (weights) {
      const rounds = Math.max(formatRounds(block.format) ?? 1, exercise.targets.length)
      fitting[id] = weights.slice(0, rounds)
    }
  }
  return fitting
}

/** The order the user gave the blocks; one that comes back goes after the block it follows. */
function orderOf(run: Run, blocks: readonly Block[]): string[] {
  const ids = blocks.map(({ id }) => id)
  const order = run.blockOrder.filter((id) => ids.includes(id))
  ids.forEach((id, index) => {
    if (!order.includes(id)) {
      const previous = ids[index - 1]
      order.splice(previous === undefined ? 0 : order.indexOf(previous) + 1, 0, id)
    }
  })
  return order
}

/** The workout, not started, with other blocks: it keeps the order and the reps set by hand. */
function withBlocks(run: Run, now: number, blocks: Block[], loads: RunLoads): Run {
  const fresh = createRun({ ...run.routine, blocks }, { readySeconds: run.readySeconds, loads })
  const before = exercisesOf(run.routine.blocks)
  const asked = (block: Block, exercise: Exercise, index: number) => {
    const { metric, value } = targetForRound(exercise, entryPosition(block, exercise, index).round)
    return JSON.stringify([metric, value])
  }

  const entries: Run['entries'] = {}
  for (const [id, { block, exercise }] of exercisesOf(blocks)) {
    const was = before.get(id)
    entries[id] = (fresh.entries[id] ?? []).map((entry, index) => {
      const old = run.entries[id]?.[index]
      return was && old && asked(was.block, was.exercise, index) === asked(block, exercise, index)
        ? { ...entry, value: old.value }
        : entry
    })
  }

  const next: Run = { ...fresh, entries }
  const blockOrder = orderOf(run, blocks)
  return blockOrder.every((id, index) => id === next.blockOrder[index])
    ? next
    : reopen({ ...next, blockOrder }, now)
}

/** The workout about 10 minutes shorter, or null when it has started or cannot be much shorter. */
export function shortenToday(run: Run, now: number, today: string): Run | null {
  const result = run.startedAt === null ? adjustRoutine(run.routine.blocks, 'shorter', null) : null
  if (!result) {
    return null
  }

  const whole = wholeToday(run, now)
  return {
    ...withBlocks(run, now, result.blocks, fittingLoads(run.loads, result.blocks)),
    shortened: { day: today, blocks: whole.routine.blocks, loads: whole.loads },
  }
}

/** The whole workout again, however many times it was made shorter, with the weights set since. */
export function wholeToday(run: Run, now: number): Run {
  if (!run.shortened || run.startedAt !== null) {
    return run
  }

  const { blocks, loads } = run.shortened
  let whole = withBlocks(run, now, blocks, loads)
  for (const [id, { block, exercise }] of exercisesOf(sessionBlocks(run))) {
    const rounds = Math.max(formatRounds(block.format) ?? 1, exercise.targets.length)
    for (let round = 0; round < rounds; round += 1) {
      const { weightKg } = targetForRound(exercise, round)
      const current = exercisesOf(sessionBlocks(whole)).get(id)
      if (current && targetForRound(current.exercise, round).weightKg !== weightKg) {
        // The rounds that come back follow the last one that had their weight.
        whole = setLoad(whole, id, round, weightKg)
      }
    }
  }
  return whole
}

/** What a shorter workout leaves out, by what happened to it. */
export type LeftOut = Record<'exercises' | 'sets' | 'rounds' | 'time', ExerciseRef[]>

export function leftOut(run: Run): LeftOut {
  const result: LeftOut = { exercises: [], sets: [], rounds: [], time: [] }
  const left = new Map(run.routine.blocks.map((block) => [block.id, block]))

  for (const block of wholeBlocks(run)) {
    const now = left.get(block.id)
    const kept = new Set(now?.exercises.map(({ id }) => id))
    result.exercises.push(
      ...block.exercises.filter(({ id }) => !kept.has(id)).map(({ ref }) => ref),
    )
    if (!now) {
      continue
    }

    const refs = now.exercises.map(({ ref }) => ref)
    if (blockSets(now) !== blockSets(block)) {
      result[isSetsBlock(block) ? 'sets' : 'rounds'].push(...refs)
    } else if (workTime(now) !== workTime(block, kept)) {
      result.time.push(...refs)
    }
  }
  return result
}

/** The length of an AMRAP or of a bout of cardio; the window of a round only follows its work. */
function workTime(block: Block, kept?: ReadonlySet<string>): string {
  const { format } = block
  const clock =
    format.kind === 'amrap' ? format.seconds : format.kind === 'timed' ? format.workSeconds : null
  return JSON.stringify([
    clock,
    block.exercises
      .filter(({ id }) => !kept || kept.has(id))
      .map(({ targets }) => targets.map(({ value }) => value)),
  ])
}

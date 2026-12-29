import type { Block, Exercise } from './blockModel'
import type { WorkoutSession } from './routines'

export type BlockTime = {
  block: Block
  /** The best repeat: the shortest time. */
  seconds: number
  /** One time per repeat that was finished, in order. */
  times: number[]
}

/** Only a for-time block is timed: the time it took is the result. */
export function isTimedBlock(block: Block): boolean {
  return block.format.kind === 'forTime'
}

function best(times: number[] | undefined): number | null {
  return times && times.length > 0 ? Math.min(...times) : null
}

/** The finishing times saved with a session, in the order the routine prescribed them. */
export function sessionBlockTimes(session: WorkoutSession): BlockTime[] {
  const saved = session.blockTimes
  if (!saved) {
    return []
  }

  return session.prescription.flatMap((block) => {
    const times = saved[block.id]
    const seconds = best(times)
    return isTimedBlock(block) && times && seconds !== null ? [{ block, seconds, times }] : []
  })
}

function exerciseKey(exercise: Exercise): string {
  const ref =
    exercise.ref.source === 'catalog'
      ? `catalog:${exercise.ref.catalogId}`
      : `custom:${exercise.ref.name}`
  return JSON.stringify([
    ref,
    exercise.sides,
    exercise.targets.map((target) => [target.metric, target.value]),
  ])
}

/** What the block asks for, without weights, ids, the time cap or the user's own exercise names. */
function workKey(block: Block): string {
  return JSON.stringify([
    block.format.kind === 'forTime' ? block.format.rounds : null,
    block.exercises.map(exerciseKey),
  ])
}

/** Whether two blocks ask for the same work, so their times can be compared. */
export function sameWork(a: Block, b: Block): boolean {
  return isTimedBlock(a) && isTimedBlock(b) && workKey(a) === workKey(b)
}

/**
 * The time of the most recent session of this routine that timed the same block doing the same
 * work, or null. With repeats it is the best of them, which is also what it is compared with.
 */
export function lastBlockTime(
  sessions: WorkoutSession[],
  routineId: string,
  block: Block,
): number | null {
  let latest: { at: number; seconds: number } | null = null

  for (const session of sessions) {
    if (session.routineId !== routineId) {
      continue
    }

    const seconds = best(session.blockTimes?.[block.id])
    const past = session.prescription.find((item) => item.id === block.id)
    const at = new Date(session.finishedAt).getTime()
    if (seconds !== null && past && sameWork(past, block) && (latest === null || at > latest.at)) {
      latest = { at, seconds }
    }
  }

  return latest?.seconds ?? null
}

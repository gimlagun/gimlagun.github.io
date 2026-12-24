import type { Exercise, RoutineBlock, WorkoutSession } from './routines'

type TimedBlock = Extract<RoutineBlock, { kind: 'ladder' | 'forTime' }>

export type BlockTime = { block: TimedBlock; seconds: number }

export function isTimedBlock(block: RoutineBlock): block is TimedBlock {
  return block.kind === 'ladder' || block.kind === 'forTime'
}

/** The finishing times saved with a session, in the order the routine prescribed them. */
export function sessionBlockTimes(session: WorkoutSession): BlockTime[] {
  const times = session.blockTimes
  if (!times) {
    return []
  }

  return session.prescription.flatMap((block) => {
    const seconds = times[block.id]
    return isTimedBlock(block) && typeof seconds === 'number' ? [{ block, seconds }] : []
  })
}

function exerciseKey(exercise: Exercise): string {
  const ref =
    exercise.ref.source === 'catalog'
      ? `catalog:${exercise.ref.catalogId}`
      : `custom:${exercise.ref.name}`
  return JSON.stringify([ref, exercise.target.metric, exercise.target.value, exercise.perSide])
}

/** What the block asks for, without weights, ids, the time cap or the user's own exercise names. */
function workKey(block: TimedBlock): string {
  return JSON.stringify([
    block.kind,
    block.kind === 'ladder' ? block.scheme : block.rounds,
    block.exercises.map(exerciseKey),
  ])
}

/** Whether two blocks ask for the same work, so their times can be compared. */
export function sameWork(a: RoutineBlock, b: RoutineBlock): boolean {
  return isTimedBlock(a) && isTimedBlock(b) && a.kind === b.kind && workKey(a) === workKey(b)
}

/**
 * The time of the most recent session of this routine that timed the same block doing the same
 * work, or null.
 */
export function lastBlockTime(
  sessions: WorkoutSession[],
  routineId: string,
  block: RoutineBlock,
): number | null {
  let best: { at: number; seconds: number } | null = null

  for (const session of sessions) {
    if (session.routineId !== routineId) {
      continue
    }

    const seconds = session.blockTimes?.[block.id]
    const past = session.prescription.find((item) => item.id === block.id)
    const at = new Date(session.finishedAt).getTime()
    if (
      typeof seconds === 'number' &&
      past &&
      sameWork(past, block) &&
      (best === null || at > best.at)
    ) {
      best = { at, seconds }
    }
  }

  return best?.seconds ?? null
}

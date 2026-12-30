import type { Block, Exercise } from './blockModel'
import { targetForRound } from './blockHelpers'
import type { Run } from './runState'
import type { Segment } from './segment'
import { compileTimeline } from './timeline'

/**
 * Reading a workout in progress over the timeline (`docs/workout-model.md`, "Running a workout"): pure functions of
 * the state and the time, which is always an argument.
 */

export type CompiledRun = {
  /** Blocks in session order, with the session loads applied. */
  blocks: Block[]
  timeline: Segment[]
  indexOf: Map<string, number>
  blockById: Map<string, Block>
}

export function withLoads(exercise: Exercise, weights: (number | null)[] | undefined): Exercise {
  if (!weights) {
    return exercise
  }

  const count = Math.max(exercise.targets.length, weights.length)
  const targets = Array.from({ length: count }, (_, round) => {
    const target = targetForRound(exercise, round)
    return round < weights.length ? { ...target, weightKg: weights[round] ?? null } : target
  })
  return { ...exercise, targets }
}

type Cache = {
  blocks: Run['routine']['blocks']
  order: Run['blockOrder']
  loads: Run['loads']
  readySeconds: number
  value: CompiledRun
}

let cache: Cache | null = null

/** One entry cache: it is read on every tick, and only changes when the routine does. */
export function compiledRun(run: Run): CompiledRun {
  const { loads, readySeconds } = run
  if (
    cache &&
    cache.blocks === run.routine.blocks &&
    cache.order === run.blockOrder &&
    cache.loads === loads &&
    cache.readySeconds === readySeconds
  ) {
    return cache.value
  }

  const sessionOrder = run.blockOrder.flatMap((id) => {
    const block = run.routine.blocks.find((item) => item.id === id)
    return block ? [block] : []
  })
  const ordered = sessionOrder.map((block) => ({
    ...block,
    exercises: block.exercises.map((exercise) => withLoads(exercise, loads[exercise.id])),
  }))
  const timeline = compileTimeline(ordered, readySeconds)
  const value: CompiledRun = {
    blocks: ordered,
    timeline,
    indexOf: new Map(timeline.map((segment, index) => [segment.id, index])),
    blockById: new Map(ordered.map((block) => [block.id, block])),
  }
  cache = { blocks: run.routine.blocks, order: run.blockOrder, loads, readySeconds, value }
  return value
}

/** The blocks in session order with `loads` applied target by target. */
export function sessionBlocks(run: Run): Block[] {
  return compiledRun(run).blocks
}

export function timelineOf(run: Run): Segment[] {
  return compiledRun(run).timeline
}

export function blockOfSegment(run: Run, segment: Segment): Block | undefined {
  return compiledRun(run).blockById.get(segment.blockId)
}

/** Whether a clock or a stopwatch runs it, so a countdown into it makes sense. */
export function needsClock(segment: Segment): boolean {
  return segment.role === 'work' && (segment.ends.by === 'clock' || segment.stopwatch)
}

/** Length of the countdown into work: the block's own value, else the routine's. */
export function readySecondsOf(run: Run, segment: Segment): number {
  return blockOfSegment(run, segment)?.readySeconds ?? run.readySeconds
}

function isAmrap(run: Run, segment: Segment): boolean {
  return blockOfSegment(run, segment)?.format.kind === 'amrap'
}

/** A work segment whose entries are all logged; an AMRAP one once it is over. */
export function segmentDone(run: Run, segment: Segment): boolean {
  if (segment.role !== 'work') {
    return false
  }

  if (isAmrap(run, segment)) {
    return run.amrapsOver.includes(segment.id)
  }

  return segment.logs.every((log) => run.entries[log.exerciseId]?.[log.index]?.done === true)
}

export function currentSegment(run: Run): Segment | null {
  const position = run.position
  if (!position) {
    return null
  }

  const { timeline, indexOf } = compiledRun(run)
  const index = indexOf.get(position.segmentId)
  return index === undefined ? null : (timeline[index] ?? null)
}

/** Index in the timeline of the first work not done, from `from` on; -1 when none is left. */
export function firstWorkIndex(run: Run, from = 0): number {
  const { timeline } = compiledRun(run)
  for (let index = from; index < timeline.length; index += 1) {
    const segment = timeline[index]
    if (segment && segment.role === 'work' && !segmentDone(run, segment)) {
      return index
    }
  }

  return -1
}

/** The first work in session order that is not done. */
export function nextWork(run: Run): Segment | null {
  return compiledRun(run).timeline[firstWorkIndex(run)] ?? null
}

/** The work not done after the current segment, for "Next". */
export function followingWork(run: Run): Segment | null {
  const position = run.position
  if (!position) {
    return null
  }

  const { timeline, indexOf } = compiledRun(run)
  const current = indexOf.get(position.segmentId)
  return current === undefined ? null : (timeline[firstWorkIndex(run, current + 1)] ?? null)
}

/** The moment the clocks read: frozen at the pause while paused. */
export function clockNow(run: Run, now: number): number {
  return run.pausedAt ?? now
}

/** Seconds of training so far, without the pauses. */
export function sessionSeconds(run: Run, now: number): number {
  if (run.startedAt === null) {
    return 0
  }

  return Math.max(0, Math.floor((clockNow(run, now) - run.startedAt - run.pausedMs) / 1000))
}

/** Seconds of the current segment, held at what it had while a lead counts down. */
export function elapsedSeconds(run: Run, now: number): number {
  const position = run.position
  if (!position) {
    return 0
  }

  if (position.lead) {
    return position.lead.elapsed
  }

  if (position.startedAt === null) {
    return run.banked[position.segmentId] ?? 0
  }

  const elapsed = Math.max(0, (clockNow(run, now) - position.startedAt) / 1000)
  return position.seconds === null ? elapsed : Math.min(elapsed, position.seconds)
}

/** Seconds left of the current segment; null when the user ends it. */
export function remainingSeconds(run: Run, now: number): number | null {
  const position = run.position
  if (!position || position.seconds === null) {
    return null
  }

  return Math.max(0, position.seconds - elapsedSeconds(run, now))
}

/** Seconds left of the countdown that leads into, or back into, the segment; null without one. */
export function leadRemaining(run: Run, now: number): number | null {
  const lead = run.position?.lead
  if (!lead) {
    return null
  }

  return Math.max(0, lead.seconds - (clockNow(run, now) - lead.startedAt) / 1000)
}

/** What the screen says now. */
export type RunPhase = 'waiting' | 'ready' | 'work' | 'rest' | 'done'

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- time stays an argument like the rest
export function runPhase(run: Run, _now: number): RunPhase {
  const position = run.position
  if (!position) {
    return 'done'
  }

  if (run.startedAt === null) {
    return 'waiting'
  }

  if (position.lead) {
    return 'ready'
  }

  if (position.startedAt === null) {
    return 'waiting'
  }

  switch (currentSegment(run)?.role) {
    case 'ready':
      return 'ready'
    case 'rest':
      return 'rest'
    case 'work':
      return position.workDone ? 'rest' : 'work'
    default:
      return 'waiting'
  }
}

/** Seconds of each finished for-time work, one per repeat, for the saved session. */
export function runTimes(run: Run): Record<string, number[]> {
  const times: Record<string, number[]> = {}
  for (const segment of timelineOf(run)) {
    const block = blockOfSegment(run, segment)
    if (segment.role !== 'work' || block?.format.kind !== 'forTime' || !segmentDone(run, segment)) {
      continue
    }

    const seconds = Math.round(run.banked[segment.id] ?? 0)
    if (seconds > 0) {
      times[segment.blockId] = [...(times[segment.blockId] ?? []), seconds]
    }
  }

  return times
}

import type { Metric, Side } from '@/lib/routines'
import type { CharacterScene, Part } from './scene'

/**
 * Which pose of a scene belongs to a second of a set (`docs/exercise-figures.md`, "Performing the
 * set"). It is worked out from the time and never counted up, so a phone that slept, a reload and a
 * second figure on the screen all show the same pose.
 */

/** Every moment of the figure is on a frame of this clock, so that drawn frames can be reused. */
export const FRAMES_PER_SECOND = 24
/** How long the figure waits after the last repetition before it shows an unclocked set again. */
const AGAIN_SECONDS = 3
/** In the start position between two sides that share one clock. */
const SIDE_CHANGE = 1

/** What the figure is asked to do. Its seconds are counted from when it began. */
export type Task =
  /** Shows the exercise over and over, so that it can be learned. */
  | { kind: 'loop'; side: Side | null }
  /** A rest or a countdown that leads to the work. */
  | {
      kind: 'ready'
      side: Side | null
      seconds: number
      /** The figure loops until this many seconds are left, and then waits in the start position. */
      wait: number
      /** The same exercise was held just before: the figure has to get out of it first. */
      after: { side: Side | null } | null
    }
  | {
      kind: 'work'
      /** The side being worked; null for both or none. */
      side: Side | null
      metric: Metric
      /** Null when it is open. */
      value: number | null
      /** `inTurn`: one side after the other in this same work. `alternating`: the value is per side. */
      sides: 'one' | 'inTurn' | 'alternating'
      /** What ends it. In a window the time left after the set is rest. */
      ends: 'user' | 'clock' | 'window'
      /** A countdown or a rest came before, in which the figure got into position. */
      inPosition: boolean
    }

/** A task and its clock, in epoch milliseconds. */
export type Performance = {
  task: Task
  startedAt: number
  /** The clock stands at this moment, as in a pause. */
  frozenAt: number | null
}

export type PerformedPose = {
  /** Loop time in [0, 1]. */
  t: number
  /** The picture is mirrored, to show the side that the scene does not. */
  flipped: boolean
  /** False while it waits in the start position. */
  moving: boolean
}

/** Whether the scene says enough about itself to follow a set. Otherwise it only loops. */
export function canPerform({ parts, reps }: CharacterScene): boolean {
  return parts !== undefined || reps !== undefined
}

export function performanceAt(
  scene: CharacterScene,
  loopSeconds: number,
  task: Task,
  elapsed: number,
): PerformedPose {
  const { parts, shows } = scene
  const loopFrames = Math.round(loopSeconds * FRAMES_PER_SECOND)
  const framesOf = (seconds: number) => Math.floor(seconds * FRAMES_PER_SECOND + 1e-6)
  const lengthOf = (part: Part) => (part[1] - part[0]) * loopSeconds
  const enterSeconds = parts ? lengthOf(parts.enter) : 0
  const exitSeconds = parts ? lengthOf(parts.exit) : 0

  const pose = (t: number, side: Side | null, moving = true): PerformedPose => ({
    t,
    flipped: side !== null && (shows === 'left' || shows === 'right') && side !== shows,
    moving,
  })
  const waiting = (side: Side | null) => pose(parts?.enter[0] ?? 0, side, false)
  const looping = (seconds: number, side: Side | null) =>
    pose((framesOf(seconds) % loopFrames) / loopFrames, side)
  /** Along a part at the speed of the loop. */
  const along = (part: Part, seconds: number, side: Side | null) =>
    pose(Math.min(part[1], part[0] + framesOf(seconds) / loopFrames), side)
  const holding = (seconds: number, side: Side | null) => {
    const { work, workSeconds } = parts ?? { work: [0, 0], workSeconds: 1 }
    const frames = Math.max(1, Math.round(workSeconds * FRAMES_PER_SECOND))
    return pose(work[0] + ((framesOf(seconds) % frames) / frames) * (work[1] - work[0]), side)
  }

  const now = Math.max(0, elapsed)
  if (task.kind === 'loop' || !canPerform(scene)) {
    return looping(now, task.side)
  }

  if (task.kind === 'ready') {
    const { side, seconds, after } = task
    const left = Math.max(0, seconds - now)
    if (parts && left < enterSeconds) {
      return along(parts.enter, enterSeconds - left, side)
    }

    const leaving = parts && after ? exitSeconds : 0
    if (parts && after && now < leaving) {
      return along(parts.exit, now, after.side)
    }

    // Whole loops only, so that the last one ends in the start position.
    const until = seconds - Math.max(task.wait, enterSeconds)
    const loops = Math.max(0, Math.floor((until - leaving) / loopSeconds))
    const from = until - loops * loopSeconds
    return now >= from && now < until ? looping(now - from, side) : waiting(side)
  }

  const { metric, value, ends } = task
  const turns: (Side | null)[] = task.sides === 'inTurn' ? ['left', 'right'] : [task.side]
  const hold = parts !== undefined && metric === 'time'
  // Until the clock or the user ends it, unless there is something to do after it in the same work.
  const open = value === null || (ends !== 'window' && turns.length === 1)

  if (hold) {
    let at = now
    let inPosition = task.inPosition
    for (const side of turns) {
      if (!inPosition) {
        // Getting in is part of a hold that nobody counted down to.
        if (at < enterSeconds) {
          return along(parts.enter, at, side)
        }
        // One hold that fills the work loses this time; in a window every hold gets its own.
        at -= enterSeconds
      }
      if (open || at < value) {
        return holding(at, side)
      }
      at -= value
      if (at < exitSeconds) {
        return along(parts.exit, at, side)
      }
      at -= exitSeconds
      inPosition = false
    }
    return waiting(turns[turns.length - 1] ?? null)
  }

  if (value === null || (metric !== 'reps' && (metric !== 'time' || open))) {
    return looping(now, task.side)
  }

  // A hold asked for in repetitions goes in and out each time: the whole loop.
  const amount = task.sides === 'alternating' ? value * 2 : value
  const turnSeconds =
    metric === 'reps'
      ? (amount / (scene.reps ?? 1)) * loopSeconds
      : Math.ceil(value / loopSeconds) * loopSeconds
  const setSeconds = turnSeconds * turns.length + SIDE_CHANGE * (turns.length - 1)
  const inSet = ends === 'user' ? now % (setSeconds + AGAIN_SECONDS) : now
  const turn = Math.min(turns.length - 1, Math.floor(inSet / (turnSeconds + SIDE_CHANGE)))
  const inTurn = inSet - turn * (turnSeconds + SIDE_CHANGE)
  const side = turns[turn] ?? null
  return inTurn < turnSeconds ? looping(inTurn, side) : waiting(side)
}

/** The pose at a moment of the real clock. */
export function poseNow(
  scene: CharacterScene,
  loopSeconds: number,
  { task, startedAt, frozenAt }: Performance,
  now: number,
): PerformedPose {
  return performanceAt(scene, loopSeconds, task, ((frozenAt ?? now) - startedAt) / 1000)
}

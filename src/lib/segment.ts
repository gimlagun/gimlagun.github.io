import type { Side } from './routines'

/** One stretch of a workout, from one change to the next (`docs/workout-model.md`, "Segments"). */
export type SegmentRole =
  /** Waits for Start: there is a clock to start and something to prepare, or nobody to follow. */
  | 'setup'
  /** A countdown into work: getting into position, or changing sides. */
  | 'ready'
  | 'work'
  | 'rest'

export type SegmentEnd =
  | { by: 'clock'; seconds: number }
  /** The user ends it. A time cap is announced and ends nothing. */
  | { by: 'user'; capSeconds: number | null }

export type Segment = {
  /** Stable while the block keeps its shape: block, repeat, round, exercise, side and role. */
  id: string
  blockId: string
  /** 0-based. */
  repeat: number
  round: number
  role: SegmentRole
  ends: SegmentEnd
  /** An `every` window: the rest is inside, and nobody knows when the work ends. */
  restInside: boolean
  /** The time it takes is a result: for time, distance, a hold for as long as possible. */
  stopwatch: boolean
  /** Only on a `ready` between two blocks: with nobody looking it waits for Start instead. */
  betweenBlocks: boolean
  /** Work: what is done. Setup and ready: the work that follows. Rest: empty. */
  exerciseIds: string[]
  /** The side being worked, or about to be. Null for both, or for none. */
  side: Side | null
  /** Entries completed when it ends, by exercise id. */
  logs: { exerciseId: string; index: number }[]
}

import type { Block, Exercise } from './blockModel'
import {
  SIDE_CHANGE_SECONDS,
  entryIndex,
  restAfterRound,
  targetForRound,
  workSecondsOf,
} from './blockHelpers'
import { transitionSeconds } from './blockFlow'
import type { Segment, SegmentEnd, SegmentRole } from './segment'
import type { Side } from './routines'

type Parts = {
  repeat: number
  round: number
  role: SegmentRole
  /** The exercise of the id; null is '*'. */
  idExercise: string | null
  side: Side | null
  ends: SegmentEnd
  exerciseIds?: string[]
  logs?: Segment['logs']
  restInside?: boolean
  stopwatch?: boolean
  betweenBlocks?: boolean
}

function segment(block: Block, parts: Parts): Segment {
  const id = [
    block.id,
    parts.repeat,
    parts.round,
    parts.idExercise ?? '*',
    parts.side ?? '-',
    parts.role,
  ].join(':')
  return {
    id,
    blockId: block.id,
    repeat: parts.repeat,
    round: parts.round,
    role: parts.role,
    ends: parts.ends,
    restInside: parts.restInside ?? false,
    stopwatch: parts.stopwatch ?? false,
    betweenBlocks: parts.betweenBlocks ?? false,
    exerciseIds: parts.exerciseIds ?? [],
    side: parts.side,
    logs: parts.logs ?? [],
  }
}

const clock = (seconds: number): SegmentEnd => ({ by: 'clock', seconds })
const user = (capSeconds: number | null = null): SegmentEnd => ({ by: 'user', capSeconds })

const sidesOf = (exercise: Exercise): (Side | null)[] =>
  exercise.sides === 'inTurn' ? ['left', 'right'] : [null]

const onClockMetric = (metric: string): boolean => metric === 'time' || metric === 'distance'

type FirstWork = { exerciseIds: string[]; side: Side | null; onClock: boolean }

/** What the block starts with, to describe the setup and the countdown before it. */
function firstWork(block: Block): FirstWork {
  const [first] = block.exercises
  const all = block.exercises.map((exercise) => exercise.id)
  if (!first) {
    return { exerciseIds: [], side: null, onClock: false }
  }

  switch (block.format.kind) {
    case 'untilDone':
      return {
        exerciseIds: [first.id],
        side: sidesOf(first)[0] ?? null,
        onClock: onClockMetric(targetForRound(first, 0).metric),
      }
    case 'timed':
      return { exerciseIds: [first.id], side: sidesOf(first)[0] ?? null, onClock: true }
    case 'every':
      return {
        exerciseIds: block.format.per === 'exercise' ? [first.id] : all,
        side: null,
        onClock: true,
      }
    default:
      return { exerciseIds: all, side: null, onClock: true }
  }
}

function opening(block: Block, previous: Block | null, routineReadySeconds: number): Segment[] {
  const first = firstWork(block)
  const ready = block.readySeconds ?? routineReadySeconds
  const parts = {
    repeat: 0,
    round: 0,
    idExercise: first.exerciseIds.length === 1 ? (first.exerciseIds[0] ?? null) : null,
    side: first.side,
    exerciseIds: first.exerciseIds,
  }

  const between = previous ? transitionSeconds(previous, block) : null
  if (between !== null) {
    return [segment(block, { ...parts, role: 'ready', ends: clock(between), betweenBlocks: true })]
  }

  if (!first.onClock) {
    return []
  }

  const segments = [segment(block, { ...parts, role: 'setup', ends: user() })]
  if (ready > 0) {
    segments.push(segment(block, { ...parts, role: 'ready', ends: clock(ready) }))
  }
  return segments
}

/** Rest after an exercise, the round or the repeat, by who owns the gap. */
function restAfter(
  block: Block,
  position: { repeat: number; round: number; exercise: number },
  between: number,
  afterRound: number,
): number {
  const rounds = block.format.kind === 'amrap' ? 1 : block.format.rounds
  if (position.exercise < block.exercises.length - 1) {
    return between
  }

  if (position.round < rounds - 1) {
    return afterRound
  }

  return position.repeat < block.repeat.times - 1 ? block.repeat.restSeconds : 0
}

function restSegment(
  block: Block,
  repeat: number,
  round: number,
  idExercise: string | null,
  seconds: number,
): Segment[] {
  return seconds > 0
    ? [
        segment(block, {
          repeat,
          round,
          role: 'rest',
          idExercise,
          side: null,
          ends: clock(seconds),
        }),
      ]
    : []
}

/** Work of untilDone and timed blocks: one segment per exercise and side. */
function sequential(block: Block, ready: number): Segment[] {
  const { format } = block
  if (format.kind !== 'untilDone' && format.kind !== 'timed') {
    return []
  }

  const out: Segment[] = []
  const rounds = format.rounds
  const between = format.kind === 'untilDone' ? format.restBetweenExercises : format.restSeconds
  const afterRound = format.kind === 'untilDone' ? format.restBetweenRounds : restAfterRound(format)

  for (let repeat = 0; repeat < block.repeat.times; repeat++) {
    for (let round = 0; round < rounds; round++) {
      block.exercises.forEach((exercise, index) => {
        const target = targetForRound(exercise, round)
        sidesOf(exercise).forEach((side, sideIndex) => {
          const parts = {
            repeat,
            round,
            idExercise: exercise.id,
            side,
            exerciseIds: [exercise.id],
          }
          const onClock = format.kind === 'timed' ? true : onClockMetric(target.metric)
          const last = out[out.length - 1]
          if (sideIndex === 1 && onClock) {
            out.push(segment(block, { ...parts, role: 'ready', ends: clock(SIDE_CHANGE_SECONDS) }))
          } else if (
            format.kind === 'untilDone' &&
            onClock &&
            ready > 0 &&
            last?.role === 'work' &&
            last.ends.by === 'user'
          ) {
            out.push(segment(block, { ...parts, role: 'ready', ends: clock(ready) }))
          }

          const logs = [
            {
              exerciseId: exercise.id,
              index: entryIndex(block, exercise, { repeat, round, side }),
            },
          ]
          if (format.kind === 'timed') {
            out.push(
              segment(block, {
                ...parts,
                role: 'work',
                ends: clock(workSecondsOf(format, exercise)),
                logs,
              }),
            )
            return
          }

          const timeValue = target.metric === 'time' && target.value !== null
          const top =
            typeof target.value === 'number'
              ? target.value
              : (target.value?.max ?? target.value?.min ?? 0)
          out.push(
            segment(block, {
              ...parts,
              role: 'work',
              ends: timeValue ? clock(top) : user(),
              stopwatch:
                target.metric === 'distance' || (target.metric === 'time' && target.value === null),
              logs,
            }),
          )
        })

        out.push(
          ...restSegment(
            block,
            repeat,
            round,
            exercise.id,
            restAfter(block, { repeat, round, exercise: index }, between, afterRound),
          ),
        )
      })
    }
  }

  return out
}

function logsOf(block: Block, exercise: Exercise, repeat: number, round: number) {
  return sidesOf(exercise).map((side) => ({
    exerciseId: exercise.id,
    index: entryIndex(block, exercise, { repeat, round, side }),
  }))
}

function every(block: Block): Segment[] {
  const { format } = block
  if (format.kind !== 'every') {
    return []
  }

  const out: Segment[] = []
  for (let repeat = 0; repeat < block.repeat.times; repeat++) {
    for (let round = 0; round < format.rounds; round++) {
      const windows =
        format.per === 'round' ? [block.exercises] : block.exercises.map((exercise) => [exercise])
      for (const exercises of windows) {
        out.push(
          segment(block, {
            repeat,
            round,
            role: 'work',
            idExercise: format.per === 'round' ? null : (exercises[0]?.id ?? null),
            side: null,
            ends: clock(format.seconds),
            restInside: true,
            exerciseIds: exercises.map((exercise) => exercise.id),
            logs: exercises.flatMap((exercise) => logsOf(block, exercise, repeat, round)),
          }),
        )
      }

      const lastRound = round === format.rounds - 1
      const rest = lastRound
        ? repeat < block.repeat.times - 1
          ? block.repeat.restSeconds
          : 0
        : format.restBetweenRounds
      out.push(
        ...restSegment(
          block,
          repeat,
          round,
          format.per === 'round' ? null : (block.exercises[block.exercises.length - 1]?.id ?? null),
          rest,
        ),
      )
    }
  }

  return out
}

/** Amrap and forTime: one work for the whole repeat. */
function whole(block: Block): Segment[] {
  const { format } = block
  if (format.kind !== 'amrap' && format.kind !== 'forTime') {
    return []
  }

  const out: Segment[] = []
  for (let repeat = 0; repeat < block.repeat.times; repeat++) {
    const logs: Segment['logs'] = []
    if (format.kind === 'forTime') {
      for (let round = 0; round < format.rounds; round++) {
        for (const exercise of block.exercises) {
          logs.push(...logsOf(block, exercise, repeat, round))
        }
      }
    }

    out.push(
      segment(block, {
        repeat,
        round: 0,
        role: 'work',
        idExercise: null,
        side: null,
        ends: format.kind === 'amrap' ? clock(format.seconds) : user(format.capSeconds),
        stopwatch: format.kind === 'forTime',
        exerciseIds: block.exercises.map((exercise) => exercise.id),
        logs,
      }),
    )
    if (repeat < block.repeat.times - 1) {
      out.push(...restSegment(block, repeat, 0, null, block.repeat.restSeconds))
    }
  }

  return out
}

function compileBlock(
  block: Block,
  previous: Block | null,
  routineReadySeconds: number,
): Segment[] {
  const ready = block.readySeconds ?? routineReadySeconds
  const head = opening(block, previous, routineReadySeconds)
  switch (block.format.kind) {
    case 'untilDone':
    case 'timed':
      return [...head, ...sequential(block, ready)]
    case 'every':
      return [...head, ...every(block)]
    default:
      return [...head, ...whole(block)]
  }
}

/**
 * The rest after the last set of a block that the user ends with Done: they asked for one after
 * each set. On the clock, the change to the next block has its own time.
 */
function restBeforeNext(block: Block): Segment[] {
  const { format, repeat, exercises } = block
  return format.kind === 'untilDone'
    ? restSegment(
        block,
        repeat.times - 1,
        format.rounds - 1,
        exercises[exercises.length - 1]?.id ?? null,
        format.restBetweenRounds,
      )
    : []
}

/** The flat list of segments a routine's blocks play (`docs/workout-model.md`, "Segments"). */
export function compileTimeline(blocks: Block[], routineReadySeconds: number): Segment[] {
  const out: Segment[] = []
  let previous: Block | null = null
  for (const block of blocks) {
    if (block.exercises.length === 0) {
      continue
    }

    if (previous) {
      out.push(...restBeforeNext(previous))
    }
    out.push(...compileBlock(block, previous, routineReadySeconds))
    previous = block
  }

  return out
}

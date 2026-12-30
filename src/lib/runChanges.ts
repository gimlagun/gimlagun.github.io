import { exerciseCatalogById } from '@/data/exercises'
import type { Block, Exercise } from './blockModel'
import { entryCount, exerciseSides, normalizeTargets, targetForRound } from './blockHelpers'
import { MAX_SETS } from './limits'
import { createId } from './routines'
import { blockHasWork, plannedEntry, reopen, reopenAt, settle } from './runClock'
import type { Run, RunEntry, RunLoads } from './runState'
import {
  clockNow,
  compiledRun,
  currentSegment,
  firstWorkIndex,
  needsClock,
  segmentDone,
  sessionBlocks,
  withLoads,
} from './runTimeline'
import { blockSets, editBlocks, swapExercise } from './swapExercise'

/**
 * Changes to the prescription of a workout under way (`docs/workout-model.md`, "Changes during a
 * workout"): more or fewer sets, and another exercise. They change `run.routine`, the copy that
 * belongs to the workout, and never the saved routine. What is done stays as it was done.
 */

const onList = (block: Block) => block.format.kind === 'amrap' || block.format.kind === 'forTime'

/** Rounds of one repeat; 0 for an AMRAP, which has no entries. */
const roundsOf = (block: Block) => (block.format.kind === 'amrap' ? 0 : block.format.rounds)

/** The run with other blocks: what pointed at segments that are gone is dropped. */
function withBlocks(
  run: Run,
  change: Pick<Run, 'blockOrder' | 'entries' | 'loads'>,
  blocks: Block[],
) {
  const next: Run = {
    ...run,
    ...change,
    routine: { ...run.routine, blocks },
    loggedAway: null,
  }
  const { indexOf } = compiledRun(next)
  return {
    ...next,
    banked: Object.fromEntries(Object.entries(run.banked).filter(([id]) => indexOf.has(id))),
  }
}

/** Whether the place where the workout was still exists. */
function hasPlace(run: Run): boolean {
  return run.position !== null && compiledRun(run).indexOf.has(run.position.segmentId)
}

// --- Sets ----------------------------------------------------------------------------------

export type SetsChange = {
  /** Repeats when the block has them, else its rounds. */
  sets: number
  unit: 'set' | 'round' | 'repeat'
  canAdd: boolean
  canRemove: boolean
}

/** Entries that one more set, round or repeat adds to an exercise. */
function entriesPerStep(block: Block, exercise: Exercise): number {
  return (block.repeat.times > 1 ? roundsOf(block) : 1) * exerciseSides(exercise)
}

/**
 * How many sets a block has and which way they can go, or null when they cannot change: before
 * Start, where the routine is what to change, and in a block that is one list against the clock.
 * Only a last set that nobody has done or is doing can go.
 */
export function setsChange(run: Run, blockId: string): SetsChange | null {
  const block = compiledRun(run).blockById.get(blockId)
  const sets = block ? blockSets(block) : null
  if (!block || sets === null || run.startedAt === null || onList(block)) {
    return null
  }

  const repeats = block.repeat.times > 1
  const last = new Set(
    block.exercises.flatMap((exercise) => {
      const count = entryCount(block, exercise)
      const step = entriesPerStep(block, exercise)
      return Array.from({ length: step }, (_, at) => `${exercise.id}:${count - 1 - at}`)
    }),
  )
  const doing = currentSegment(run)
  const busy =
    !!doing &&
    needsClock(doing) &&
    (run.position?.startedAt != null || run.position?.lead != null) &&
    doing.logs.some((log) => last.has(`${log.exerciseId}:${log.index}`))
  const untouched = block.exercises.every((exercise) =>
    (run.entries[exercise.id] ?? [])
      .slice(-entriesPerStep(block, exercise))
      .every((entry) => !entry.done),
  )
  return {
    sets,
    unit: repeats ? 'repeat' : block.exercises.length === 1 ? 'set' : 'round',
    canAdd: sets < MAX_SETS,
    // A block of one repeat would be counted by its rounds from then on.
    canRemove: sets > (repeats ? 2 : 1) && untouched && !busy,
  }
}

/** The weights picked for an exercise, with as many rounds as the block has now. */
function resizedLoads(run: Run, before: Block, after: Block): RunLoads {
  const loads = { ...run.loads }
  if (before.repeat.times > 1) {
    return loads
  }

  for (const exercise of before.exercises) {
    if (loads[exercise.id]) {
      loads[exercise.id] = Array.from(
        { length: roundsOf(after) },
        // The last round has its own target or shares the only one, so a new one is like it.
        (_, round) => targetForRound(exercise, Math.min(round, roundsOf(before) - 1)).weightKg,
      )
    }
  }
  return loads
}

/** One more entry like the one before it: its weight, and its amount unless that was a result. */
function addedEntry(planned: RunEntry, previous: RunEntry | undefined): RunEntry {
  return previous
    ? {
        ...planned,
        weightKg: previous.weightKg,
        value: previous.done ? planned.value : previous.value,
      }
    : planned
}

/**
 * Adds a set, a round or a repeat at the end of a block, or takes the last one away. A block that
 * was over comes again: now, or after the block under way when that one has begun.
 */
export function changeSets(run: Run, now: number, blockId: string, change: 1 | -1): Run {
  const allowed = setsChange(run, blockId)
  const session = compiledRun(run).blockById.get(blockId)
  const index = run.routine.blocks.findIndex((block) => block.id === blockId)
  if (!allowed || !session || !(change === 1 ? allowed.canAdd : allowed.canRemove)) {
    return run
  }

  const blocks = editBlocks(run.routine.blocks, { blockIndex: index, sets: allowed.sets + change })
  const changed = blocks[index]
  if (!changed) {
    return run
  }

  const wasOver = !blockHasWork(run, blockId)
  const resized = withBlocks(
    run,
    {
      blockOrder: run.blockOrder,
      entries: run.entries,
      loads: resizedLoads(run, session, changed),
    },
    blocks,
  )
  const block = compiledRun(resized).blockById.get(blockId) ?? changed
  const entries = { ...run.entries }
  block.exercises.forEach((exercise, exerciseIndex) => {
    const old = entries[exercise.id] ?? []
    const step = entriesPerStep(session, exercise)
    entries[exercise.id] = Array.from(
      { length: entryCount(block, exercise) },
      (_, at) => old[at] ?? addedEntry(plannedEntry(block, exerciseIndex, at), old[at - step]),
    )
  })
  const next: Run = { ...resized, entries }
  const at = clockNow(run, now)

  if (change === -1) {
    return hasPlace(next) ? settle(next, at) : reopen(next, at)
  }

  if (!run.position) {
    // The workout was over: there is something to do again.
    return reopenAt(next, firstWorkIndex(next), at)
  }

  const current = currentSegment(run)
  const order = run.blockOrder
  const after = current ? order.indexOf(current.blockId) : -1
  if (!current || !wasOver || order.indexOf(blockId) >= after) {
    return hasPlace(next) ? next : reopen(next, at)
  }

  // The user has moved on. What has begun is finished first, and what has not waits.
  const begun =
    (current.role === 'work' && (run.position.startedAt !== null || run.position.lead !== null)) ||
    (compiledRun(run).blockById.get(current.blockId)?.exercises ?? []).some((exercise) =>
      run.entries[exercise.id]?.some((entry) => entry.done),
    )
  if (!begun) {
    return reopen(next, at)
  }

  const others = order.filter((id) => id !== blockId)
  others.splice(others.indexOf(current.blockId) + 1, 0, blockId)
  const moved: Run = { ...next, blockOrder: others }
  return hasPlace(moved) ? moved : reopen(moved, at)
}

// --- Another exercise ----------------------------------------------------------------------

function findExercise(run: Run, exerciseId: string) {
  for (const block of sessionBlocks(run)) {
    const index = block.exercises.findIndex((exercise) => exercise.id === exerciseId)
    const exercise = block.exercises[index]
    if (exercise) {
      return { block, exercise, index }
    }
  }
  return null
}

/** Rounds, counted through the repeats, up to the last one with a set of the exercise done. */
function roundsBegun(run: Run, exercise: Exercise): number {
  const last = (run.entries[exercise.id] ?? []).findLastIndex((entry) => entry.done)
  return Math.floor(last / exerciseSides(exercise)) + 1
}

/** Whether a block done as one list has begun, so its exercises are what was done. */
function listBegun(run: Run, block: Block): boolean {
  return compiledRun(run).timeline.some(
    (segment) =>
      segment.blockId === block.id &&
      segment.role === 'work' &&
      (run.amrapsOver.includes(segment.id) ||
        (run.amrapRounds[segment.id] ?? 0) > 0 ||
        (run.banked[segment.id] ?? 0) > 0 ||
        (run.position?.segmentId === segment.id &&
          (run.position.startedAt !== null || run.position.lead !== null)) ||
        segment.logs.some((log) => run.entries[log.exerciseId]?.[log.index]?.done)),
  )
}

/** Whether another exercise can take the place of this one in what is left of the workout. */
export function canSwap(run: Run, exerciseId: string): boolean {
  const found = findExercise(run, exerciseId)
  if (!found || run.startedAt === null) {
    return false
  }

  const { block, exercise } = found
  return onList(block)
    ? !listBegun(run, block)
    : roundsBegun(run, exercise) < roundsOf(block) * block.repeat.times
}

const entryTotal = (block: Block, exerciseIndex: number): number => {
  const exercise = block.exercises[exerciseIndex]
  return exercise ? entryCount(block, exercise) : 0
}

/** Part of a block: some rounds of one repeat, or several whole repeats. */
type Part = { times: number; from: number; rounds: number; firstRound: number }

/** The parts of a block before and after a round counted through the repeats. */
function splitParts(block: Block, cut: number): { done: Part[]; left: Part[] } {
  const rounds = roundsOf(block)
  const { times } = block.repeat
  const repeats = Math.floor(cut / rounds)
  const inRepeat = cut % rounds
  const whole = (count: number, repeat: number): Part[] =>
    count > 0 ? [{ times: count, from: repeat * rounds, rounds, firstRound: 0 }] : []
  if (inRepeat === 0) {
    return { done: whole(repeats, 0), left: whole(times - repeats, repeats) }
  }

  return {
    done: [
      ...whole(repeats, 0),
      { times: 1, from: repeats * rounds, rounds: inRepeat, firstRound: 0 },
    ],
    left: [
      { times: 1, from: cut, rounds: rounds - inRepeat, firstRound: inRepeat },
      ...whole(times - repeats - 1, repeats + 1),
    ],
  }
}

/** A part as a block of its own. The first one keeps the ids, so history knows it. */
function partBlock(block: Block, part: Part, keepIds: boolean): Block {
  return {
    ...block,
    id: keepIds ? block.id : createId(),
    repeat: { ...block.repeat, times: part.times },
    format: 'rounds' in block.format ? { ...block.format, rounds: part.rounds } : block.format,
    exercises: block.exercises.map((exercise) => ({
      ...normalizeTargets(
        {
          ...exercise,
          targets:
            exercise.targets.length === 1
              ? exercise.targets
              : exercise.targets.slice(part.firstRound, part.firstRound + part.rounds),
        },
        part.rounds,
      ),
      id: keepIds ? exercise.id : createId(),
      warmup: keepIds ? exercise.warmup : [],
    })),
  }
}

/**
 * Puts another exercise in the place of one, from the first round where it has nothing done. The
 * rounds before stay with the old exercise, as a block of their own. `openingLoads` gives the
 * weights the new exercise starts with. Work of the old exercise under way stops, and the new one
 * comes up, waiting for Start when it is on a clock.
 */
export function swapInWorkout(
  run: Run,
  now: number,
  exerciseId: string,
  catalogId: string,
  openingLoads: (blocks: Block[]) => RunLoads = () => ({}),
): Run {
  const found = findExercise(run, exerciseId)
  const saved = run.routine.blocks.find((block) => block.id === found?.block.id)
  if (!found || !saved || !canSwap(run, exerciseId) || !exerciseCatalogById.has(catalogId)) {
    return run
  }

  const { block, exercise, index } = found
  const cut = onList(block) ? 0 : roundsBegun(run, exercise)
  const entries = { ...run.entries }
  const loads = { ...run.loads }
  const parts: Block[] = []

  /** The sets of a part move with it, done or not. */
  const moveEntries = (part: Part, to: Block) =>
    block.exercises.forEach((from, at) => {
      const id = to.exercises[at]?.id
      const sides = exerciseSides(from)
      if (id) {
        entries[id] = (run.entries[from.id] ?? []).slice(
          part.from * sides,
          (part.from + part.times * part.rounds) * sides,
        )
      }
    })

  /** The new exercise in a block: with an id of its own, and nothing done. */
  const swapIn = (part: Block) => {
    const swap = { blockIndex: 0, exerciseIndex: index, exerciseId: catalogId }
    const swapped = swapExercise([part], swap)[0] ?? part
    const own = createId()
    const next: Block = {
      ...swapped,
      exercises: swapped.exercises.map((item, at) => (at === index ? { ...item, id: own } : item)),
    }
    parts.push(next)

    const picked = openingLoads([next])[own]
    if (picked) {
      loads[own] = picked
    }
    const loaded: Block = {
      ...next,
      exercises: next.exercises.map((item) => withLoads(item, loads[item.id])),
    }
    entries[own] = Array.from({ length: entryTotal(loaded, index) }, (_, at) =>
      plannedEntry(loaded, index, at),
    )
  }

  if (cut === 0) {
    delete entries[exerciseId]
    delete loads[exerciseId]
    swapIn(saved)
  } else {
    const { done, left } = splitParts(block, cut)
    done.forEach((part, at) => {
      const own = partBlock(at === 0 ? saved : block, part, at === 0)
      moveEntries(part, own)
      parts.push(own)
      if (at === 0) {
        for (const { id } of own.exercises) {
          const picked = loads[id]
          if (picked) {
            loads[id] = picked.slice(0, part.rounds)
          }
        }
      }
    })
    for (const part of left) {
      const own = partBlock(block, part, false)
      moveEntries(part, own)
      const replaced = own.exercises[index]?.id
      if (replaced) {
        delete entries[replaced]
      }
      swapIn(own)
    }
  }

  const ids = parts.map(({ id }) => id)
  const next = withBlocks(
    run,
    {
      blockOrder: run.blockOrder.flatMap((id) => (id === block.id ? ids : [id])),
      entries,
      loads,
    },
    run.routine.blocks.flatMap((item) => (item.id === block.id ? parts : [item])),
  )

  // Leading to the old exercise or doing it: the new one opens instead. Anything else goes on.
  const current = currentSegment(run)
  const replaced =
    current?.blockId === block.id &&
    current.exerciseIds.includes(exerciseId) &&
    !segmentDone(run, current)
  return replaced || !hasPlace(next) ? reopen(next, clockNow(run, now)) : next
}

/**
 * Takes a swap back. `before` is the workout as it was: its blocks return, and the sets of the
 * exercises that the swap did not touch stay as they are now.
 */
export function undoSwap(run: Run, now: number, before: Run): Run {
  const entries = { ...before.entries }
  const loads = { ...before.loads }
  for (const [id, list] of Object.entries(run.entries)) {
    if (entries[id]?.length === list.length) {
      entries[id] = list
      const picked = run.loads[id]
      if (picked) {
        loads[id] = picked
      }
    }
  }

  const next = withBlocks(
    run,
    { blockOrder: before.blockOrder, entries, loads },
    before.routine.blocks,
  )
  const current = currentSegment(run)
  const untouched =
    current !== null &&
    (current.role === 'rest' ||
      segmentDone(run, current) ||
      before.routine.blocks.find(({ id }) => id === current.blockId) ===
        run.routine.blocks.find(({ id }) => id === current.blockId))
  return untouched && hasPlace(next) ? next : reopen(next, clockNow(run, now))
}

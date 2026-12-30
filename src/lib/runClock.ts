import type { Block, Target } from './blockModel'
import {
  amountBottom,
  entryCount,
  entryPosition,
  formatRounds,
  targetForRound,
} from './blockHelpers'
import type { Position, Run, RunEntry, RunEvent, RunResult, RunRoutine } from './runState'
import {
  blockOfSegment,
  clockNow,
  compiledRun,
  currentSegment,
  elapsedSeconds,
  firstWorkIndex,
  needsClock,
  readySecondsOf,
  segmentDone,
  type CompiledRun,
} from './runTimeline'
import type { SessionPlanContext } from './routines'
import type { Segment } from './segment'

export { runTimes } from './runTimeline'

/**
 * The workout clock over the timeline: every transition of a workout in progress as pure
 * functions over its state (`docs/workout-model.md`, "Running a workout"). Time is always an argument, so a phone
 * that slept through three rounds gets the same result as one that kept ticking. The module knows
 * nothing of React, storage or copy. Actions of the user return the new state and leave the
 * catching up to `advance`.
 */

/** Bounds the catch-up loop, so a corrupt state cannot hang the tab. */
const MAX_TRANSITIONS = 10_000

// --- Creating ------------------------------------------------------------------------------

export function plannedEntry(block: Block, exerciseIndex: number, index: number): RunEntry {
  const exercise = block.exercises[exerciseIndex]
  const position = exercise ? entryPosition(block, exercise, index) : null
  const target: Target | null =
    exercise && position ? targetForRound(exercise, position.round) : null
  return {
    value: target ? amountBottom(target.value) : null,
    weightKg: target?.weightKg ?? null,
    done: false,
    completedAt: null,
    side: position?.side ?? null,
    rpe: null,
    durationSeconds: null,
    confirmed: false,
  }
}

export function createRun(
  routine: RunRoutine,
  {
    readySeconds,
    plan = null,
    loads = {},
  }: { readySeconds: number; plan?: SessionPlanContext | null; loads?: Run['loads'] },
): Run {
  const draft: Run = {
    routine,
    blockOrder: routine.blocks.map((block) => block.id),
    readySeconds,
    startedAt: null,
    pausedAt: null,
    pausedMs: 0,
    position: null,
    entries: {},
    amrapRounds: {},
    amrapsOver: [],
    banked: {},
    loggedAway: null,
    loads,
    plan,
  }

  const { blocks, timeline } = compiledRun(draft)
  const entries: Run['entries'] = {}
  for (const block of blocks) {
    block.exercises.forEach((exercise, exerciseIndex) => {
      entries[exercise.id] = Array.from({ length: entryCount(block, exercise) }, (_, index) =>
        plannedEntry(block, exerciseIndex, index),
      )
    })
  }

  const first = timeline[0]
  return { ...draft, entries, position: first ? waitingAt(first) : null }
}

// --- Positions -----------------------------------------------------------------------------

function waitingAt(segment: Segment): Position {
  return {
    segmentId: segment.id,
    startedAt: null,
    seconds: null,
    lead: null,
    workDone: false,
    capCued: false,
  }
}

function without(record: Record<string, number>, key: string): Record<string, number> {
  return Object.fromEntries(Object.entries(record).filter(([id]) => id !== key))
}

/** The segment begins at `at`: a clock work picks up from the seconds it had banked. */
function begin(run: Run, compiled: CompiledRun, index: number, at: number): Run {
  const segment = compiled.timeline[index]
  if (!segment) {
    return { ...run, position: null }
  }

  const base = waitingAt(segment)
  const banked = run.banked[segment.id] ?? 0
  const clock = segment.ends.by === 'clock' ? segment.ends.seconds : null
  const cap = segment.ends.by === 'user' ? segment.ends.capSeconds : null
  const position: Position =
    segment.role === 'setup'
      ? base
      : segment.role === 'work'
        ? {
            ...base,
            startedAt: at - banked * 1000,
            seconds: clock,
            capCued: cap !== null && banked >= cap,
          }
        : { ...base, startedAt: at, seconds: clock }
  return { ...run, position, banked: without(run.banked, segment.id) }
}

/** The segment begins with a countdown first, which holds the clock of the work where it was. */
function beginWithLead(
  run: Run,
  compiled: CompiledRun,
  index: number,
  at: number,
  seconds: number,
): Run {
  const segment = compiled.timeline[index]
  if (!segment || seconds <= 0) {
    return begin(run, compiled, index, at)
  }

  const banked = run.banked[segment.id] ?? 0
  const cap = segment.ends.by === 'user' ? segment.ends.capSeconds : null
  const position: Position = {
    ...waitingAt(segment),
    seconds: segment.ends.by === 'clock' ? segment.ends.seconds : null,
    lead: { startedAt: at, seconds, elapsed: banked },
    capCued: cap !== null && banked >= cap,
  }
  return { ...run, position, banked: without(run.banked, segment.id) }
}

/** The block of `target` opens: it waits for Start when it has a setup, else it begins. */
function openBlock(run: Run, compiled: CompiledRun, target: number, at: number): Run {
  const there = compiled.timeline[target]
  const first = compiled.timeline.find((segment) => segment.blockId === there?.blockId)
  if (first && (first.role === 'setup' || (first.role === 'ready' && first.betweenBlocks))) {
    return { ...run, position: waitingAt(first) }
  }

  return begin(run, compiled, target, at)
}

/**
 * What follows the segment at `index` once it is over, or when Start leaves its setup: the work
 * not done that comes first, with whatever lies between.
 */
function moveOn(run: Run, index: number, at: number, fromSetup = false): Run {
  const compiled = compiledRun(run)
  const target = firstWorkIndex(run)
  if (target < 0) {
    return { ...run, position: null }
  }

  const { timeline } = compiled
  const next = timeline.findIndex(
    (segment, position) => position > index && segment.role === 'work',
  )
  if (target === next) {
    return begin(run, compiled, index + 1, at)
  }

  const here = timeline[index]
  const there = timeline[target]
  if (here && there && here.blockId === there.blockId) {
    if (timeline[index + 1]?.role === 'rest') {
      return begin(run, compiled, index + 1, at)
    }

    return fromSetup && needsClock(there)
      ? beginWithLead(run, compiled, target, at, readySecondsOf(run, there))
      : begin(run, compiled, target, at)
  }

  return openBlock(run, compiled, target, at)
}

/** The position after the blocks changed order: the one that comes now opens. */
export function reopen(run: Run, at: number): Run {
  const compiled = compiledRun(run)
  const target = firstWorkIndex(run)
  return target < 0 ? { ...run, position: null } : openBlock(run, compiled, target, at)
}

/** Goes back to work that is to be done again: it waits when it is on a clock. */
export function reopenAt(run: Run, index: number, at: number): Run {
  const compiled = compiledRun(run)
  const segment = compiled.timeline[index]
  if (!segment) {
    return run
  }

  const cleared: Run = { ...run, banked: without(run.banked, segment.id) }
  return needsClock(segment)
    ? { ...cleared, position: waitingAt(segment) }
    : begin(cleared, compiled, index, at)
}

// --- Logging -------------------------------------------------------------------------------

function patchEntry(
  entries: Run['entries'],
  exerciseId: string,
  index: number,
  patch: (entry: RunEntry) => RunEntry,
): Run['entries'] {
  return {
    ...entries,
    [exerciseId]: (entries[exerciseId] ?? []).map((entry, at) =>
      at === index ? patch(entry) : entry,
    ),
  }
}

/** Logs the entries of a segment nobody has done. Those logged unattended are collected. */
function logSegment(
  run: Run,
  segment: Segment,
  at: number,
  patch: (entry: RunEntry, target: Target) => Partial<RunEntry>,
  away: boolean,
): Run {
  const block = blockOfSegment(run, segment)
  if (!block) {
    return run
  }

  let entries = run.entries
  const logged: { exerciseId: string; index: number }[] = []
  for (const log of segment.logs) {
    const exercise = block.exercises.find((item) => item.id === log.exerciseId)
    if (!exercise || entries[log.exerciseId]?.[log.index]?.done !== false) {
      continue
    }

    const target = targetForRound(exercise, entryPosition(block, exercise, log.index).round)
    entries = patchEntry(entries, log.exerciseId, log.index, (entry) => ({
      ...entry,
      ...patch(entry, target),
      done: true,
      completedAt: at,
    }))
    logged.push(log)
  }

  if (logged.length === 0) {
    return run
  }

  const previous = run.loggedAway
  const loggedAway = away
    ? {
        blockId: segment.blockId,
        sets: previous?.blockId === segment.blockId ? [...previous.sets, ...logged] : logged,
      }
    : run.loggedAway
  return { ...run, entries, loggedAway }
}

function segmentSeconds(segment: Segment): number {
  return segment.ends.by === 'clock' ? segment.ends.seconds : 0
}

/** A set the clock logged: a time is what the clock measured, the rest stays as planned. */
function clockPatch(segment: Segment, attended: boolean) {
  return (_entry: RunEntry, target: Target): Partial<RunEntry> => {
    const seconds = segmentSeconds(segment)
    return target.metric === 'time' && !segment.restInside && seconds > 0
      ? { value: seconds, durationSeconds: seconds, confirmed: attended }
      : { confirmed: false }
  }
}

/**
 * A set the user ended: confirmed, with the seconds a stopwatch or a hold ran. The time of a
 * window or a round is not that of any of its sets, so those keep what was planned.
 */
function userPatch(segment: Segment, kind: Block['format']['kind'], seconds: number) {
  return (_entry: RunEntry, target: Target): Partial<RunEntry> => {
    const timed =
      kind !== 'forTime' &&
      !segment.restInside &&
      segment.logs.length === 1 &&
      seconds > 0 &&
      (segment.stopwatch || target.metric === 'time')
    return timed
      ? {
          confirmed: true,
          durationSeconds: seconds,
          ...(target.metric === 'time' ? { value: seconds } : {}),
        }
      : { confirmed: true }
  }
}

/** The value of an entry once unticked: seconds the clock wrote go back to the target. */
function untickedValue(target: Target, entry: RunEntry): number | null {
  return target.metric === 'time' &&
    entry.durationSeconds !== null &&
    entry.value === entry.durationSeconds
    ? amountBottom(target.value)
    : entry.value
}

// --- Catching up ---------------------------------------------------------------------------

type Due = { at: number; step: 'lead' } | { at: number; step: 'cap' } | { at: number; step: 'end' }

function nextDue(run: Run): Due | null {
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment) {
    return null
  }

  const { lead } = position
  if (lead) {
    return { at: lead.startedAt + lead.seconds * 1000, step: 'lead' }
  }

  if (position.startedAt === null) {
    return null
  }

  if (segment.ends.by === 'user') {
    const cap = segment.ends.capSeconds
    return cap !== null && !position.capCued
      ? { at: position.startedAt + cap * 1000, step: 'cap' }
      : null
  }

  return position.seconds === null
    ? null
    : { at: position.startedAt + position.seconds * 1000, step: 'end' }
}

function applyDue(run: Run, due: Due, attended: boolean, events: RunEvent[]): Run {
  const position = run.position
  const segment = currentSegment(run)
  const compiled = compiledRun(run)
  if (!position || !segment) {
    return { ...run, position: null }
  }

  const at = due.at
  if (due.step === 'lead' && position.lead) {
    events.push({ type: 'lead-over', segmentId: segment.id, at })
    const { lead } = position
    return {
      ...run,
      position: {
        ...position,
        lead: null,
        startedAt: lead.startedAt + (lead.seconds - lead.elapsed) * 1000,
      },
    }
  }

  if (due.step === 'cap') {
    events.push({ type: 'cap', segmentId: segment.id, at })
    return { ...run, position: { ...position, capCued: true } }
  }

  events.push({ type: 'segment-over', segmentId: segment.id, at })
  const index = compiled.indexOf.get(segment.id) ?? 0
  let over = run
  if (segment.role === 'work') {
    if (blockOfSegment(run, segment)?.format.kind === 'amrap') {
      over = {
        ...run,
        amrapsOver: [...run.amrapsOver, segment.id],
        amrapRounds: { ...run.amrapRounds, [segment.id]: run.amrapRounds[segment.id] ?? 0 },
      }
    } else {
      over = logSegment(run, segment, at, clockPatch(segment, attended), !attended)
    }
  }

  // Between two blocks nobody is watching: the next one waits instead of starting by itself.
  if (segment.role === 'ready' && segment.betweenBlocks && !attended) {
    const next = compiled.timeline[index + 1]
    if (next && firstWorkIndex(over) === index + 1) {
      return { ...over, position: waitingAt(next) }
    }
  }

  return moveOn(over, index, at)
}

/**
 * Applies everything due up to `now`, each transition at the time it was due. `attended` means
 * the workout page is open and visible: a ready between blocks then starts the next one, and
 * otherwise it waits for the user. Calling it twice with the same time changes nothing.
 */
export function advance(run: Run, now: number, attended: boolean): RunResult {
  const events: RunEvent[] = []
  let current = run
  if (run.pausedAt === null && run.startedAt !== null) {
    for (let count = 0; count < MAX_TRANSITIONS; count += 1) {
      const due = nextDue(current)
      if (!due || due.at > now) {
        break
      }

      current = applyDue(current, due, attended, events)
    }
  }

  return { run: current, events }
}

// --- Pause and Start -----------------------------------------------------------------------

export function pause(run: Run, now: number): Run {
  return run.startedAt === null || run.pausedAt !== null ? run : { ...run, pausedAt: now }
}

/**
 * Ends the pause and takes it out of both clocks. Work that ran on a clock gets a countdown with
 * the time it had; a rest or a ready goes on.
 */
export function resume(run: Run, now: number): Run {
  const pausedAt = run.pausedAt
  if (pausedAt === null) {
    return run
  }

  const paused = Math.max(0, now - pausedAt)
  const resumed: Run = { ...run, pausedAt: null, pausedMs: run.pausedMs + paused }
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment) {
    return resumed
  }

  if (position.lead) {
    return {
      ...resumed,
      position: {
        ...position,
        lead: { ...position.lead, startedAt: position.lead.startedAt + paused },
      },
    }
  }

  // Sets ticked by hand during the pause may have left nothing to do here.
  if (position.startedAt === null) {
    return settle(resumed, now)
  }

  const seconds = readySecondsOf(run, segment)
  // After Done in a window what is left of it is rest, which just goes on.
  if (needsClock(segment) && !position.workDone && seconds > 0) {
    const elapsed = Math.max(0, (pausedAt - position.startedAt) / 1000)
    return {
      ...resumed,
      position: {
        ...position,
        startedAt: null,
        lead: {
          startedAt: now,
          seconds,
          elapsed: position.seconds === null ? elapsed : Math.min(elapsed, position.seconds),
        },
      },
    }
  }

  return { ...resumed, position: { ...position, startedAt: position.startedAt + paused } }
}

function isWaiting(position: Position): boolean {
  return position.startedAt === null && position.lead === null
}

/**
 * Starts the session clock, ends a pause and begins what waits: the segment after a setup, a
 * countdown into work on a clock, or work with no clock at once.
 */
export function start(run: Run, now: number): Run {
  const started: Run = resume({ ...run, startedAt: run.startedAt ?? now, loggedAway: null }, now)
  const position = started.position
  const segment = currentSegment(started)
  if (!position || !segment || !isWaiting(position)) {
    return started
  }

  const compiled = compiledRun(started)
  const index = compiled.indexOf.get(segment.id) ?? 0
  if (segment.role === 'setup') {
    return moveOn(started, index, now, true)
  }

  if (!needsClock(segment)) {
    return begin(started, compiled, index, now)
  }

  return beginWithLead(started, compiled, index, now, readySecondsOf(run, segment))
}

// --- Rests and countdowns ------------------------------------------------------------------

/** Moves the end of a rest, a ready or a lead. Past now it ends now: then `advance` plays it. */
export function adjustRest(run: Run, now: number, deltaSeconds: number): Run {
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment) {
    return run
  }

  const at = clockNow(run, now)
  const lead = position.lead
  if (lead) {
    const end = Math.max(at, lead.startedAt + (lead.seconds + deltaSeconds) * 1000)
    return {
      ...run,
      position: { ...position, lead: { ...lead, seconds: (end - lead.startedAt) / 1000 } },
    }
  }

  if (
    (segment.role !== 'rest' && segment.role !== 'ready') ||
    position.startedAt === null ||
    position.seconds === null
  ) {
    return run
  }

  const end = Math.max(at, position.startedAt + (position.seconds + deltaSeconds) * 1000)
  return { ...run, position: { ...position, seconds: (end - position.startedAt) / 1000 } }
}

/**
 * Skips a rest into the work it leads to, with a countdown first when that work is on a clock
 * (the ready seconds, or what is left of the rest when that is shorter). In a ready or a
 * countdown it begins the work at once.
 */
export function skip(run: Run, now: number): Run {
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment) {
    return run
  }

  const at = clockNow(run, now)
  const cleared: Run = { ...run, loggedAway: null }
  if (position.lead) {
    return {
      ...cleared,
      position: {
        ...position,
        lead: null,
        startedAt: at - position.lead.elapsed * 1000,
      },
    }
  }

  const compiled = compiledRun(run)
  const index = compiled.indexOf.get(segment.id) ?? 0
  if (position.startedAt === null) {
    return run
  }

  if (segment.role === 'ready') {
    return moveOn(cleared, index, at)
  }

  if (segment.role !== 'rest') {
    return run
  }

  const left =
    position.seconds === null ? 0 : Math.max(0, position.seconds - elapsedSeconds(run, now))
  const moved = moveOn(cleared, index, at)
  const arrived = currentSegment(moved)
  if (arrived && needsClock(arrived) && moved.position?.startedAt === at) {
    return beginWithLead(
      moved,
      compiledRun(moved),
      compiledRun(moved).indexOf.get(arrived.id) ?? 0,
      at,
      Math.min(readySecondsOf(run, arrived), left),
    )
  }

  return moved
}

// --- Work ----------------------------------------------------------------------------------

function formatOf(run: Run, segment: Segment): Block['format']['kind'] | null {
  return blockOfSegment(run, segment)?.format.kind ?? null
}

/** Whether the first entry of a segment is measured in time. */
function timeMetric(run: Run, segment: Segment): boolean {
  const block = blockOfSegment(run, segment)
  const log = segment.logs[0]
  const exercise = block?.exercises.find((item) => item.id === log?.exerciseId)
  return (
    !!block &&
    !!exercise &&
    !!log &&
    targetForRound(exercise, entryPosition(block, exercise, log.index).round).metric === 'time'
  )
}

/** Work the clock goes on timing after Done: an `every` window, or `timed` reps. */
function keepsRunning(run: Run, segment: Segment): boolean {
  return segment.restInside || (formatOf(run, segment) === 'timed' && !timeMetric(run, segment))
}

function indexOfSegment(run: Run, segment: Segment): number {
  return compiledRun(run).indexOf.get(segment.id) ?? 0
}

function setWorkDone(run: Run): Run {
  return run.position ? { ...run, position: { ...run.position, workDone: true } } : run
}

/**
 * Leaves a place that has nothing left to do, once its sets are ticked by hand: what waited goes
 * to the next work, and a rest or a countdown after the last set ends. A running clock goes on.
 */
export function settle(run: Run, at: number): Run {
  const position = run.position
  const current = currentSegment(run)
  if (!position || !current) {
    return run
  }

  const compiled = compiledRun(run)
  const target = firstWorkIndex(run)
  const there = compiled.timeline[target]
  if (!there) {
    // A window whose work is done has only rest left, and nothing comes after it.
    return current.role === 'work' && !isWaiting(position) && !position.workDone
      ? run
      : { ...run, position: null }
  }

  const over =
    current.role === 'work'
      ? segmentDone(run, current)
      : (current.role === 'setup' || current.role === 'ready') &&
        !blockHasWork(run, current.blockId)
  if (!isWaiting(position) || !over) {
    return run
  }

  if (there.blockId !== current.blockId) {
    return openBlock(run, compiled, target, at)
  }

  return needsClock(there)
    ? { ...run, position: waitingAt(there) }
    : begin(run, compiled, target, at)
}

/**
 * Done. Work the user ends logs its entries confirmed and moves on; an `every` window or `timed`
 * reps log them and go on with the clock, the rest of the window is rest. A hold on a clock logs
 * the seconds held. For time logs all that is left and banks the time.
 */
export function finishWork(run: Run, now: number): Run {
  const segment = currentSegment(run)
  const kind = segment ? formatOf(run, segment) : null
  if (!segment || segment.role !== 'work' || kind === null || kind === 'amrap') {
    return run
  }

  const at = clockNow(run, now)
  const seconds = Math.round(elapsedSeconds(run, now))
  const started: Run = { ...run, startedAt: run.startedAt ?? at, loggedAway: null }
  const confirmed = logSegment(started, segment, at, userPatch(segment, kind, seconds), false)
  if (keepsRunning(run, segment)) {
    return settle(setWorkDone(confirmed), at)
  }

  const banked =
    kind === 'forTime' ? { ...confirmed.banked, [segment.id]: seconds } : confirmed.banked
  return moveOn({ ...confirmed, banked }, indexOfSegment(run, segment), at)
}

/** Stops a hold or a clock and waits at it; a stopwatch, an AMRAP or a for-time banks its time. */
export function cancelWork(run: Run, now: number): Run {
  const segment = currentSegment(run)
  const position = run.position
  if (!segment || !position || !needsClock(segment) || isWaiting(position)) {
    return run
  }

  const seconds = elapsedSeconds(run, now)
  const banks = seconds > 0 && (segment.stopwatch || formatOf(run, segment) === 'amrap')
  const stopped: Run = {
    ...run,
    loggedAway: null,
    position: { ...position, startedAt: null, lead: null, workDone: false },
    banked: banks ? { ...run.banked, [segment.id]: seconds } : run.banked,
  }
  return settle(stopped, clockNow(run, now))
}

/** Starts the work over from zero, with a countdown first when it is on a clock. */
export function restartWork(run: Run, now: number): Run {
  const segment = currentSegment(run)
  if (!segment || segment.role !== 'work') {
    return run
  }

  const resumed = resume({ ...run, startedAt: run.startedAt ?? now, loggedAway: null }, now)
  const cleared: Run = { ...resumed, banked: without(resumed.banked, segment.id) }
  const compiled = compiledRun(cleared)
  const index = compiled.indexOf.get(segment.id) ?? 0
  return needsClock(segment)
    ? beginWithLead(cleared, compiled, index, now, readySecondsOf(run, segment))
    : begin(cleared, compiled, index, now)
}

/** What `undoFinish` needs to take back finishing the work in one tap. */
export type WorkSnapshot = {
  segmentId: string
  entries: Run['entries']
  banked: number | null
  elapsed: number
  running: boolean
  position: Position
}

export function snapshotWork(run: Run, now: number): WorkSnapshot | null {
  const segment = currentSegment(run)
  const position = run.position
  if (!segment || !position) {
    return null
  }

  return {
    segmentId: segment.id,
    entries: Object.fromEntries(
      segment.logs.map((log) => [log.exerciseId, run.entries[log.exerciseId] ?? []]),
    ),
    banked: run.banked[segment.id] ?? null,
    elapsed: elapsedSeconds(run, now),
    running: !isWaiting(position),
    position,
  }
}

/** Takes finishing a for-time in one tap back: the clock goes on from where it was. */
export function undoFinish(run: Run, now: number, snapshot: WorkSnapshot): Run {
  const at = clockNow(run, now)
  const banked =
    snapshot.banked === null
      ? without(run.banked, snapshot.segmentId)
      : { ...run.banked, [snapshot.segmentId]: snapshot.banked }
  return {
    ...run,
    entries: { ...run.entries, ...snapshot.entries },
    banked,
    position: {
      ...snapshot.position,
      lead: null,
      startedAt: snapshot.running ? at - snapshot.elapsed * 1000 : null,
    },
  }
}

// --- Entries -------------------------------------------------------------------------------

/**
 * Ticks a set by hand in the full routine, or takes the tick back. Work the user ends moves on
 * when its last set is ticked; a window or timed work, or anything else, keeps its clock. While
 * paused nothing moves on.
 */
export function toggleEntry(run: Run, now: number, exerciseId: string, index: number): Run {
  const entry = run.entries[exerciseId]?.[index]
  const compiled = compiledRun(run)
  const owner = compiled.timeline.findIndex(
    (segment) =>
      segment.role === 'work' &&
      segment.logs.some((log) => log.exerciseId === exerciseId && log.index === index),
  )
  const segment = compiled.timeline[owner]
  const block = segment ? blockOfSegment(run, segment) : undefined
  const exercise = block?.exercises.find((item) => item.id === exerciseId)
  if (!entry || !segment || !block || !exercise) {
    return run
  }

  const target = targetForRound(exercise, entryPosition(block, exercise, index).round)
  const paused = run.pausedAt !== null
  const at = clockNow(run, now)

  if (entry.done) {
    const latest = Math.max(
      0,
      ...Object.values(run.entries).flatMap((list) => list.map((item) => item.completedAt ?? 0)),
    )
    const unticked: Run = {
      ...run,
      position:
        run.position?.segmentId === segment.id
          ? { ...run.position, workDone: false }
          : run.position,
      entries: patchEntry(run.entries, exerciseId, index, (item) => ({
        ...item,
        done: false,
        completedAt: null,
        durationSeconds: null,
        confirmed: false,
        value: untickedValue(target, item),
      })),
    }
    // The workout was over: there is something to do again.
    if (!unticked.position) {
      return reopenAt(unticked, owner, at)
    }

    if (paused || entry.completedAt !== latest) {
      return unticked
    }

    // The rest the set started is over; the set comes again, on a clock when it needs one.
    const current = currentSegment(unticked)
    const position = unticked.position
    const back =
      !position ||
      !current ||
      (current.role !== 'work' && (compiled.indexOf.get(current.id) ?? 0) > owner) ||
      (current.role === 'work' &&
        isWaiting(position) &&
        (compiled.indexOf.get(current.id) ?? 0) > owner)
    if (!back) {
      return unticked
    }

    return reopenAt(unticked, owner, at)
  }

  const current = currentSegment(run)
  const kind = block.format.kind
  const inCurrent = current?.id === segment.id
  const seconds = inCurrent ? Math.round(elapsedSeconds(run, now)) : 0
  const ticked: Run = {
    ...run,
    startedAt: run.startedAt ?? now,
    loggedAway: null,
    entries: patchEntry(run.entries, exerciseId, index, (item) => ({
      ...item,
      done: true,
      completedAt: now,
      confirmed: true,
      ...(inCurrent &&
      segment.stopwatch &&
      segment.logs.length === 1 &&
      seconds > 0 &&
      kind !== 'forTime'
        ? { durationSeconds: seconds, ...(target.metric === 'time' ? { value: seconds } : {}) }
        : {}),
    })),
  }

  if (paused) {
    return ticked
  }

  if (!inCurrent || !segmentDone(ticked, segment)) {
    return settle(ticked, at)
  }

  if (kind === 'untilDone' || kind === 'forTime') {
    const banked = kind === 'forTime' ? { ...ticked.banked, [segment.id]: seconds } : ticked.banked
    return moveOn({ ...ticked, banked }, owner, at)
  }

  return settle(keepsRunning(run, segment) ? setWorkDone(ticked) : ticked, at)
}

/**
 * Corrects what a set says: reps, time, distance or weight. A set that is done counts as
 * confirmed; one still to do does not, so the clock logging it later says it was as planned.
 */
export function editEntry(
  run: Run,
  exerciseId: string,
  index: number,
  patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>,
): Run {
  return {
    ...run,
    entries: patchEntry(run.entries, exerciseId, index, (entry) => ({
      ...entry,
      ...patch,
      confirmed: entry.done ? true : entry.confirmed,
    })),
  }
}

/** Effort chips: rating a set with the value it already has clears it. */
export function rateEntry(run: Run, exerciseId: string, index: number, rpe: number): Run {
  return {
    ...run,
    entries: patchEntry(run.entries, exerciseId, index, (entry) => ({
      ...entry,
      rpe: entry.rpe === rpe ? null : rpe,
      confirmed: entry.done ? true : entry.confirmed,
    })),
  }
}

/**
 * Applies one load to an exercise from a round on: that round's target and the later ones that
 * had the same weight, plus their sets not done yet.
 */
export function setLoad(run: Run, exerciseId: string, round: number, weightKg: number | null): Run {
  const compiled = compiledRun(run)
  const block = compiled.blocks.find((item) =>
    item.exercises.some((exercise) => exercise.id === exerciseId),
  )
  const exercise = block?.exercises.find((item) => item.id === exerciseId)
  if (!block || !exercise) {
    return run
  }

  const rounds = Math.max(formatRounds(block.format) ?? 1, exercise.targets.length)
  const weights = Array.from({ length: rounds }, (_, at) => targetForRound(exercise, at).weightKg)
  const old = weights[round]
  const changed = weights.map((weight, at) => at >= round && weight === old)
  const list = run.entries[exerciseId] ?? []
  return {
    ...run,
    loads: {
      ...run.loads,
      [exerciseId]: weights.map((weight, at) => (changed[at] ? weightKg : weight)),
    },
    entries: {
      ...run.entries,
      [exerciseId]: list.map((entry, index) =>
        !entry.done && changed[entryPosition(block, exercise, index).round]
          ? { ...entry, weightKg }
          : entry,
      ),
    },
  }
}

// --- AMRAP ---------------------------------------------------------------------------------

/** One more round in an AMRAP work segment. */
export function addRound(run: Run, now: number, segmentId: string): Run {
  return {
    ...run,
    startedAt: run.startedAt ?? now,
    loggedAway: null,
    amrapRounds: { ...run.amrapRounds, [segmentId]: (run.amrapRounds[segmentId] ?? 0) + 1 },
  }
}

export function removeRound(run: Run, segmentId: string): Run {
  return {
    ...run,
    amrapRounds: {
      ...run.amrapRounds,
      [segmentId]: Math.max(0, (run.amrapRounds[segmentId] ?? 0) - 1),
    },
  }
}

/** Ends an AMRAP before its time is up. */
export function endAmrap(run: Run, now: number, segmentId: string): Run {
  const compiled = compiledRun(run)
  const index = compiled.indexOf.get(segmentId)
  const segment = index === undefined ? undefined : compiled.timeline[index]
  if (
    index === undefined ||
    !segment ||
    formatOf(run, segment) !== 'amrap' ||
    run.amrapsOver.includes(segmentId)
  ) {
    return run
  }

  const over: Run = {
    ...run,
    amrapsOver: [...run.amrapsOver, segmentId],
    amrapRounds: { ...run.amrapRounds, [segmentId]: run.amrapRounds[segmentId] ?? 0 },
  }
  return run.position?.segmentId === segmentId ? moveOn(over, index, clockNow(run, now)) : over
}

// --- Sets logged away ----------------------------------------------------------------------

/** The user has seen the sets logged unattended, and they stay as they are. */
export function keepLoggedAway(run: Run): Run {
  return run.loggedAway ? { ...run, loggedAway: null } : run
}

/** Takes back the sets the clock logged while nobody was looking, and waits at the first. */
export function undoLoggedAway(run: Run): Run {
  const away = run.loggedAway
  if (!away) {
    return run
  }

  const compiled = compiledRun(run)
  const block = compiled.blockById.get(away.blockId)
  let entries = run.entries
  for (const { exerciseId, index } of away.sets) {
    const exercise = block?.exercises.find((item) => item.id === exerciseId)
    const target =
      block && exercise
        ? targetForRound(exercise, entryPosition(block, exercise, index).round)
        : null
    entries = patchEntry(entries, exerciseId, index, (entry) => ({
      ...entry,
      done: false,
      completedAt: null,
      confirmed: false,
      value: target ? untickedValue(target, entry) : entry.value,
      durationSeconds: null,
    }))
  }

  const first = compiled.timeline.find(
    (segment) =>
      segment.role === 'work' &&
      segment.logs.some((log) =>
        away.sets.some((set) => set.exerciseId === log.exerciseId && set.index === log.index),
      ),
  )
  return {
    ...run,
    entries,
    loggedAway: null,
    position: first ? waitingAt(first) : run.position,
  }
}

// --- Do later, do now ----------------------------------------------------------------------

/** Where a block was before Do later or Do now, so the move can be taken back. */
export type LaterMove = { blockId: string; index: number }

export function blockHasWork(run: Run, blockId: string): boolean {
  return compiledRun(run).timeline.some(
    (segment) =>
      segment.blockId === blockId && segment.role === 'work' && !segmentDone(run, segment),
  )
}

/** Banks what a stopwatch or an AMRAP had run, and stops the clock of the work. */
function stopRunning(run: Run, now: number): Run {
  return cancelWork(run, now)
}

export function runningClock(run: Run): boolean {
  const segment = currentSegment(run)
  const position = run.position
  return !!segment && !!position && needsClock(segment) && position.startedAt !== null
}

/**
 * The move Do later would make now, or null when it is not offered: another block has work
 * left, and no hold or clock of this one runs.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- time stays an argument like the rest
export function laterMove(run: Run, _now: number): LaterMove | null {
  const target = compiledRun(run).timeline[firstWorkIndex(run)]
  if (!target || runningClock(run)) {
    return null
  }

  const others = run.blockOrder.some((id) => id !== target.blockId && blockHasWork(run, id))
  return others ? { blockId: target.blockId, index: run.blockOrder.indexOf(target.blockId) } : null
}

/**
 * Moves the current block to the end of the session and cancels the rest or countdown that was
 * leading to it. Sets done stay done; the block that comes up waits when it is on a clock.
 */
export function doLater(run: Run, now: number): Run {
  const move = laterMove(run, now)
  if (!move) {
    return run
  }

  const moved: Run = {
    ...stopRunning(run, now),
    blockOrder: [...run.blockOrder.filter((id) => id !== move.blockId), move.blockId],
  }
  return reopen(moved, clockNow(run, now))
}

/** The move Do now would make with a block, or null when it is done or already the current one. */
export function nowMove(run: Run, _now: number, blockId: string): LaterMove | null {
  const target = compiledRun(run).timeline[firstWorkIndex(run)]
  return run.blockOrder.includes(blockId) &&
    blockHasWork(run, blockId) &&
    target?.blockId !== blockId
    ? { blockId, index: run.blockOrder.indexOf(blockId) }
    : null
}

/**
 * Brings a block to the front of what is left, because its machine is free now. It was picked
 * on purpose, so it also stops a hold or a clock. The block that was current follows it.
 */
export function doNow(run: Run, now: number, blockId: string): Run {
  const target = compiledRun(run).timeline[firstWorkIndex(run)]
  if (!target || !nowMove(run, now, blockId)) {
    return run
  }

  const stopped = stopRunning(run, now)
  const order = stopped.blockOrder.filter((id) => id !== blockId)
  order.splice(order.indexOf(target.blockId), 0, blockId)
  return reopen({ ...stopped, blockOrder: order }, clockNow(run, now))
}

/** Takes Do later or Do now back: the block returns to where it was, and what was done stays. */
export function undoDoLater(run: Run, now: number, move: LaterMove): Run {
  if (!run.blockOrder.includes(move.blockId)) {
    return run
  }

  const order = run.blockOrder.filter((id) => id !== move.blockId)
  order.splice(Math.min(move.index, order.length), 0, move.blockId)
  // Work that was started since goes on: the block comes back after it.
  return runningClock(run)
    ? { ...run, blockOrder: order }
    : reopen({ ...stopRunning(run, now), blockOrder: order }, clockNow(run, now))
}

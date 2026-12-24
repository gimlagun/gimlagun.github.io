import {
  blockEntryKeys,
  blockExercises,
  blockTransitionSeconds,
  entryOccurrence,
  entryRestSeconds,
  routineTotalSets,
} from './blocks'
import { blockRoundPhases } from './roundPhases'
import type { Routine, RoutineBlock, SessionLoads, SessionPlanContext, SetEntry } from './routines'
import { applySessionLoads, countDoneSets, initialEntries } from './workout'

/**
 * The workout clock: every transition of a workout in progress as pure functions over its
 * state. Time is always an argument, so a phone that slept through three rounds gets the same
 * result as one that kept ticking. The module knows nothing of React, storage or copy.
 *
 * Two clocks: the session clock (training time, frozen by pause) and the activity clock (the
 * one thing happening now: a rest, a countdown, a hold, a round or a block's own clock).
 */

/** Time to put the device down and get into position before work timed to the second. */
export const LEAD_IN_SECONDS = 10

/** Work shorter than this loses too much of itself to the way back from the screen. */
const SHORT_WORK_SECONDS = 120

/** Bounds the catch-up loop, so a corrupt state cannot hang the tab. */
const MAX_TRANSITIONS = 10_000

export type ActivitySpec =
  | { kind: 'rest'; seconds: number }
  // Countdown into work. `asked`: the user pressed Start; otherwise one block follows another.
  | { kind: 'ready'; seconds: number; asked: boolean }
  | { kind: 'hold'; key: string; index: number; seconds: number }
  // `cued` counts the phase cues already given, so each is announced once.
  | { kind: 'round'; blockId: string; roundIndex: number; seconds: number; cued?: number }
  // AMRAP and EMOM have a length; distance intervals, ladder and for time count up (null).
  // `capCued` marks the for-time cap as announced. `reported` counts the EMOM rounds already
  // called, so the clock drives them and never goes back to one that was unticked.
  | {
      kind: 'block'
      blockId: string
      seconds: number | null
      capCued?: boolean
      reported?: number
    }

export type Activity = { startedAt: number } & ActivitySpec

/** What step 2 will make `ActiveWorkout`. Times are epoch milliseconds, durations seconds. */
export type ClockWorkout = {
  /** Copy taken when the workout starts. */
  routine: Routine
  /** Block ids in session order. */
  blockOrder: string[]
  startedAt: number | null
  pausedAt: number | null
  /** Total of the pauses already over. */
  pausedMs: number
  activity: Activity | null
  /** The current block was started, so its next round needs no tap. */
  autoContinue: boolean
  /** Seconds run by block clocks that are not running; an ended AMRAP holds its duration. */
  blockElapsed: Record<string, number>
  /** Sets the clock logged while nobody was looking, until the next action by the user. */
  loggedAway: { blockId: string; sets: { key: string; index: number }[] } | null
  entries: Record<string, SetEntry[]>
  loads: SessionLoads
  plan: SessionPlanContext | null
}

/** Something that happened at `at` (epoch ms, the time it was due, not the time of the tick). */
export type ClockEvent = { at: number } & (
  | { type: 'rest-over' }
  | { type: 'ready-over'; started: boolean }
  | { type: 'hold-over'; key: string; index: number }
  | { type: 'round-over'; blockId: string; roundIndex: number }
  | { type: 'emom-round'; blockId: string; roundIndex: number }
  | { type: 'block-over'; blockId: string }
  | { type: 'cap'; blockId: string }
  // A new exercise or side begins in a called-out round ('start'), or a hold is over ('done').
  | { type: 'phase'; blockId: string; cue: 'start' | 'done' }
)

export type AdvanceResult = { workout: ClockWorkout; events: ClockEvent[] }

export function createClockWorkout(
  routine: Routine,
  { plan = null, loads = {} }: { plan?: SessionPlanContext | null; loads?: SessionLoads } = {},
): ClockWorkout {
  return {
    routine,
    blockOrder: routine.blocks.map((block) => block.id),
    startedAt: null,
    pausedAt: null,
    pausedMs: 0,
    activity: null,
    autoContinue: false,
    blockElapsed: {},
    loggedAway: null,
    entries: initialEntries(applySessionLoads(routine, loads)),
    loads,
    plan,
  }
}

// --- Reading time ---------------------------------------------------------------------------

/** The moment the clocks read: frozen at the pause while paused. */
function clockNow(workout: ClockWorkout, now: number): number {
  return workout.pausedAt ?? now
}

/** Seconds of training so far, without the pauses. */
export function sessionSeconds(workout: ClockWorkout, now: number): number {
  if (workout.startedAt === null) {
    return 0
  }

  return Math.max(
    0,
    Math.floor((clockNow(workout, now) - workout.startedAt - workout.pausedMs) / 1000),
  )
}

/** Seconds the current activity has run (0 without one). */
export function activitySeconds(workout: ClockWorkout, now: number): number {
  const activity = workout.activity
  return activity ? Math.max(0, (clockNow(workout, now) - activity.startedAt) / 1000) : 0
}

/** Seconds left of a counting-down activity; null when there is none or it counts up. */
export function activityRemaining(workout: ClockWorkout, now: number): number | null {
  const activity = workout.activity
  if (!activity || activity.seconds === null) {
    return null
  }

  return Math.max(0, activity.seconds - activitySeconds(workout, now))
}

/** Seconds a block's own clock has run, whether it is running or stopped. */
export function blockSeconds(workout: ClockWorkout, blockId: string, now: number): number {
  const activity = workout.activity
  if (activity?.kind === 'block' && activity.blockId === blockId) {
    const elapsed = activitySeconds(workout, now)
    return activity.seconds === null ? elapsed : Math.min(elapsed, activity.seconds)
  }

  return workout.blockElapsed[blockId] ?? 0
}

// --- Reading the routine --------------------------------------------------------------------

function orderedBlocks(workout: ClockWorkout): RoutineBlock[] {
  return workout.blockOrder.flatMap((id) => {
    const block = workout.routine.blocks.find((item) => item.id === id)
    return block ? [block] : []
  })
}

function findBlock(workout: ClockWorkout, blockId: string): RoutineBlock | undefined {
  return workout.routine.blocks.find((block) => block.id === blockId)
}

function blockOfKey(workout: ClockWorkout, key: string): RoutineBlock | undefined {
  return workout.routine.blocks.find((block) => blockEntryKeys(block).includes(key))
}

function blockIsDone(workout: ClockWorkout, block: RoutineBlock, now: number): boolean {
  if (block.kind === 'amrap') {
    return blockSeconds(workout, block.id, now) >= block.durationSeconds
  }

  return blockEntryKeys(block).every((key) =>
    (workout.entries[key] ?? []).every((entry) => entry.done),
  )
}

/** The first block in session order with work left: what the user is on now. */
export function currentBlock(workout: ClockWorkout, now: number): RoutineBlock | undefined {
  return orderedBlocks(workout).find((block) => !blockIsDone(workout, block, now))
}

type RoundSpec = { seconds: number; restSeconds: number; rounds: number }

/** Blocks whose rounds run on a countdown of their own. */
function roundSpec(block: RoutineBlock): RoundSpec | null {
  if (block.kind === 'sets' && block.setDurationSeconds !== null) {
    return {
      seconds: block.setDurationSeconds,
      restSeconds: block.restSeconds,
      rounds: block.sets,
    }
  }

  if (block.kind === 'circuit' && block.roundDurationSeconds !== null) {
    return {
      seconds: block.roundDurationSeconds,
      restSeconds: block.restBetweenRoundsSeconds,
      rounds: block.rounds,
    }
  }

  if (block.kind === 'interval' && block.work.metric === 'time') {
    return { seconds: block.work.value, restSeconds: block.restSeconds, rounds: block.rounds }
  }

  return null
}

/** The first round with something left to log, or null when the block is done. */
function nextRoundIndex(workout: ClockWorkout, block: RoutineBlock): number | null {
  if (block.kind === 'interval') {
    const index = (workout.entries[block.id] ?? []).findIndex((entry) => !entry.done)
    return index === -1 ? null : index
  }

  let first: number | null = null
  for (const exercise of blockExercises(block)) {
    ;(workout.entries[exercise.id] ?? []).forEach((entry, index) => {
      const round = entryOccurrence(exercise, index)
      if (!entry.done && (first === null || round < first)) {
        first = round
      }
    })
  }

  return first
}

/** Entries a round covers: every side of every exercise, or the interval's own entry. */
function roundEntries(
  workout: ClockWorkout,
  block: RoutineBlock,
  roundIndex: number,
): { key: string; index: number }[] {
  if (block.kind === 'interval') {
    return [{ key: block.id, index: roundIndex }]
  }

  return blockExercises(block).flatMap((exercise) =>
    (workout.entries[exercise.id] ?? []).flatMap((_, index) =>
      entryOccurrence(exercise, index) === roundIndex ? [{ key: exercise.id, index }] : [],
    ),
  )
}

/** AMRAP blocks nobody has run: no round logged and time still on the clock. */
function unrunAmraps(workout: ClockWorkout, now: number): number {
  return workout.routine.blocks.filter(
    (block) =>
      block.kind === 'amrap' &&
      (workout.entries[block.id]?.length ?? 0) === 0 &&
      blockSeconds(workout, block.id, now) < block.durationSeconds,
  ).length
}

/** Whether anything is left to do, so a rest is worth taking. */
function hasWorkLeft(workout: ClockWorkout, now: number): boolean {
  return (
    countDoneSets(workout.routine, workout.entries) < routineTotalSets(workout.routine) ||
    unrunAmraps(workout, now) > 0
  )
}

/** Whether a short round deserves a countdown first: the first exercise, or the interval. */
function needsLeadIn(block: RoutineBlock, spec: RoundSpec): boolean {
  const first = blockExercises(block)[0]
  const seconds = first
    ? first.target.metric === 'time'
      ? first.target.value
      : null
    : spec.seconds
  return seconds !== null && seconds < SHORT_WORK_SECONDS
}

/**
 * Seconds of lead-in into the block after `block`, or null when it waits for the user. A set
 * left undone further up comes first, so then nothing leads anywhere.
 */
function flowSeconds(workout: ClockWorkout, block: RoutineBlock, now: number): number | null {
  const order = orderedBlocks(workout)
  const next = order[order.indexOf(block) + 1]
  if (!next) {
    return null
  }

  // Work left in the block that just ended (an unticked EMOM round) comes first.
  if (!blockIsDone(workout, block, now)) {
    return null
  }

  const first = order.find((item) => item !== block && !blockIsDone(workout, item, now))
  return first === next ? blockTransitionSeconds(block, next) : null
}

// --- Changing the state ---------------------------------------------------------------------

/** Stops the running activity, keeping what a block clock has run. */
function stopActivity(workout: ClockWorkout, now: number): ClockWorkout {
  const activity = workout.activity
  if (!activity) {
    return workout
  }

  if (activity.kind !== 'block') {
    return { ...workout, activity: null }
  }

  return {
    ...workout,
    activity: null,
    blockElapsed: {
      ...workout.blockElapsed,
      [activity.blockId]: blockSeconds(workout, activity.blockId, now),
    },
  }
}

function withoutElapsed(elapsed: Record<string, number>, blockId: string): Record<string, number> {
  return Object.fromEntries(Object.entries(elapsed).filter(([id]) => id !== blockId))
}

function patchEntries(
  entries: Record<string, SetEntry[]>,
  key: string,
  patch: (entry: SetEntry, index: number) => SetEntry,
): Record<string, SetEntry[]> {
  return { ...entries, [key]: (entries[key] ?? []).map(patch) }
}

/**
 * Logs entries nobody has ticked. Done at `at`; sets logged while unattended are collected so
 * the user can take them back.
 */
function logEntries(
  workout: ClockWorkout,
  blockId: string,
  targets: { key: string; index: number }[],
  at: number,
  attended: boolean,
): ClockWorkout {
  let entries = workout.entries
  const logged: { key: string; index: number }[] = []

  for (const { key, index } of targets) {
    if (entries[key]?.[index]?.done === false) {
      entries = patchEntries(entries, key, (entry, entryIndex) =>
        entryIndex === index
          ? { ...entry, done: true, completedAt: entry.completedAt ?? at }
          : entry,
      )
      logged.push({ key, index })
    }
  }

  if (logged.length === 0) {
    return workout
  }

  const previous = workout.loggedAway
  const loggedAway = attended
    ? workout.loggedAway
    : {
        blockId,
        sets: previous?.blockId === blockId ? [...previous.sets, ...logged] : logged,
      }

  return { ...workout, entries, loggedAway }
}

function rest(workout: ClockWorkout, at: number, seconds: number): ClockWorkout {
  return { ...workout, activity: { kind: 'rest', seconds, startedAt: at } }
}

/** The work that follows on its own in the current block: a round, or a stopwatch or EMOM clock. */
function startWork(workout: ClockWorkout, at: number): ClockWorkout {
  const block = currentBlock(workout, at)
  const stopped: ClockWorkout = { ...workout, activity: null, autoContinue: false }
  if (!block) {
    return stopped
  }

  const banked = workout.blockElapsed[block.id] ?? 0
  const spec = roundSpec(block)
  const roundIndex = nextRoundIndex(workout, block)

  if (spec && roundIndex !== null) {
    const activity: Activity = {
      kind: 'round',
      blockId: block.id,
      roundIndex,
      seconds: spec.seconds,
      startedAt: at,
    }
    return { ...workout, activity, autoContinue: true }
  }

  if (block.kind === 'interval' || block.kind === 'emom') {
    const activity: Activity = {
      kind: 'block',
      blockId: block.id,
      seconds: block.kind === 'emom' ? block.rounds * block.everySeconds : null,
      startedAt: at - banked * 1000,
      ...(block.kind === 'emom'
        ? { reported: Math.min(block.rounds, Math.floor(banked / block.everySeconds)) }
        : {}),
    }
    return {
      ...workout,
      activity,
      blockElapsed: withoutElapsed(workout.blockElapsed, block.id),
      autoContinue: true,
    }
  }

  return stopped
}

/** What follows a block that just ended: a countdown into the next one, or waiting for the user. */
function flowIntoNext(workout: ClockWorkout, block: RoutineBlock, at: number): ClockWorkout {
  const seconds = flowSeconds(workout, block, at)
  if (seconds === null) {
    return { ...workout, activity: null, autoContinue: false }
  }

  return {
    ...workout,
    activity: { kind: 'ready', seconds, asked: false, startedAt: at },
  }
}

/** What follows the round that ended at `at`: the next round, a rest or the next block. */
function afterRound(
  workout: ClockWorkout,
  block: RoutineBlock,
  spec: RoundSpec,
  roundIndex: number,
  at: number,
): ClockWorkout {
  if (roundIndex + 1 >= spec.rounds) {
    return flowIntoNext(workout, block, at)
  }
  if (spec.restSeconds > 0) {
    return rest(workout, at, spec.restSeconds)
  }

  return workout.autoContinue ? startWork(workout, at) : { ...workout, activity: null }
}

// --- Catching up ----------------------------------------------------------------------------

type Boundary = { at: number; cue: 'start' | 'done' }

/**
 * Cues inside a called-out round, in seconds from its start. The end of the last phase and
 * the end of the round itself are left to the round's own event.
 */
function phaseBoundaries(block: RoutineBlock, roundSeconds: number): Boundary[] {
  const phases = blockRoundPhases(block) ?? []
  const boundaries: Boundary[] = []

  phases.forEach((phase, index) => {
    if (index > 0) {
      boundaries.push({ at: phase.startsAt, cue: 'start' })
    }

    const next = phases[index + 1]
    const holds = phase.exercise.target.metric === 'time'
    if (holds && phase.endsAt < roundSeconds && (!next || next.startsAt > phase.endsAt)) {
      boundaries.push({ at: phase.endsAt, cue: 'done' })
    }
  })

  return boundaries
}

type Due =
  | { at: number; step: 'end' }
  | { at: number; step: 'phase'; cue: 'start' | 'done' }
  | { at: number; step: 'cap' }
  | { at: number; step: 'emom'; roundIndex: number }

/** The next thing due in the running activity, whatever the time. */
function nextDue(workout: ClockWorkout): Due | null {
  const activity = workout.activity
  if (!activity) {
    return null
  }

  if (activity.seconds === null) {
    // A count-up clock only has the for-time cap to announce, once.
    const block = activity.kind === 'block' ? findBlock(workout, activity.blockId) : undefined
    return activity.kind === 'block' &&
      !activity.capCued &&
      block?.kind === 'forTime' &&
      block.timeCapSeconds
      ? { at: activity.startedAt + block.timeCapSeconds * 1000, step: 'cap' }
      : null
  }

  const end = { at: activity.startedAt + activity.seconds * 1000, step: 'end' } as const

  if (activity.kind === 'round') {
    const block = findBlock(workout, activity.blockId)
    const boundary = block && phaseBoundaries(block, activity.seconds)[activity.cued ?? 0]
    return boundary
      ? { at: activity.startedAt + boundary.at * 1000, step: 'phase', cue: boundary.cue }
      : end
  }

  if (activity.kind === 'block') {
    const block = findBlock(workout, activity.blockId)
    if (block?.kind === 'emom') {
      const roundIndex = activity.reported ?? 0
      if (roundIndex < block.rounds) {
        return {
          at: activity.startedAt + (roundIndex + 1) * block.everySeconds * 1000,
          step: 'emom',
          roundIndex,
        }
      }
    }
  }

  return end
}

/** Applies the transition due at `due.at`. Every call changes the state, so catching up ends. */
function applyDue(
  workout: ClockWorkout,
  due: Due,
  attended: boolean,
  events: ClockEvent[],
): ClockWorkout {
  const activity = workout.activity
  const at = due.at
  if (!activity) {
    return workout
  }

  if (due.step === 'phase' && activity.kind === 'round') {
    events.push({ type: 'phase', blockId: activity.blockId, cue: due.cue, at })
    return { ...workout, activity: { ...activity, cued: (activity.cued ?? 0) + 1 } }
  }

  if (due.step === 'cap' && activity.kind === 'block') {
    events.push({ type: 'cap', blockId: activity.blockId, at })
    return { ...workout, activity: { ...activity, capCued: true } }
  }

  if (due.step === 'emom' && activity.kind === 'block') {
    events.push({ type: 'emom-round', blockId: activity.blockId, roundIndex: due.roundIndex, at })
    // The round is reported either way; only one nobody ticked is logged.
    return logEntries(
      { ...workout, activity: { ...activity, reported: due.roundIndex + 1 } },
      activity.blockId,
      [{ key: activity.blockId, index: due.roundIndex }],
      at,
      attended,
    )
  }

  switch (activity.kind) {
    case 'rest':
      events.push({ type: 'rest-over', at })
      return workout.autoContinue
        ? startWork({ ...workout, activity: null }, at)
        : { ...workout, activity: null }

    case 'ready': {
      const started = activity.asked || attended
      events.push({ type: 'ready-over', started, at })
      return started
        ? startWork({ ...workout, activity: null }, at)
        : { ...workout, activity: null, autoContinue: false }
    }

    case 'hold': {
      events.push({ type: 'hold-over', key: activity.key, index: activity.index, at })
      const block = blockOfKey(workout, activity.key)
      if (!block) {
        return { ...workout, activity: null }
      }

      const logged = logEntries(
        { ...workout, activity: null, autoContinue: false },
        block.id,
        [{ key: activity.key, index: activity.index }],
        at,
        attended,
      )
      return restAfterSet(logged, block, activity.key, activity.index, at)
    }

    case 'round': {
      events.push({
        type: 'round-over',
        blockId: activity.blockId,
        roundIndex: activity.roundIndex,
        at,
      })
      const block = findBlock(workout, activity.blockId)
      const spec = block && roundSpec(block)
      if (!block || !spec) {
        return { ...workout, activity: null }
      }

      const logged = logEntries(
        { ...workout, activity: null },
        block.id,
        roundEntries(workout, block, activity.roundIndex),
        at,
        attended,
      )
      return afterRound(logged, block, spec, activity.roundIndex, at)
    }

    case 'block': {
      events.push({ type: 'block-over', blockId: activity.blockId, at })
      const block = findBlock(workout, activity.blockId)
      const ended: ClockWorkout = {
        ...workout,
        activity: null,
        blockElapsed: { ...workout.blockElapsed, [activity.blockId]: activity.seconds ?? 0 },
      }
      return block?.kind === 'emom' ? flowIntoNext(ended, block, at) : ended
    }
  }
}

/** Rest after a set was logged at `at`, when anything is left to do. */
function restAfterSet(
  workout: ClockWorkout,
  block: RoutineBlock,
  key: string,
  index: number,
  at: number,
): ClockWorkout {
  const seconds = entryRestSeconds(block, key, index)
  return seconds > 0 && hasWorkLeft(workout, at)
    ? rest(workout, at, seconds)
    : { ...workout, activity: null }
}

/**
 * Applies everything due up to `now`, each transition at the time it was due. `attended` means
 * the workout page is open and visible: a block that ends then leads into the next one, and
 * otherwise waits for the user. Calling it twice with the same time changes nothing.
 */
export function advance(workout: ClockWorkout, now: number, attended: boolean): AdvanceResult {
  const events: ClockEvent[] = []
  let current = workout

  if (workout.pausedAt === null && workout.startedAt !== null) {
    for (let count = 0; count < MAX_TRANSITIONS; count += 1) {
      const due = nextDue(current)
      if (!due || due.at > now) {
        break
      }

      current = applyDue(current, due, attended, events)
    }
  }

  return { workout: current, events }
}

// --- Actions of the user --------------------------------------------------------------------

/** Starts the session clock; pressing Start or logging the first work does it. */
export function startWorkout(workout: ClockWorkout, now: number): ClockWorkout {
  return workout.startedAt === null ? { ...workout, startedAt: now } : workout
}

export function pause(workout: ClockWorkout, now: number): ClockWorkout {
  return workout.startedAt === null || workout.pausedAt !== null
    ? workout
    : { ...workout, pausedAt: now }
}

/** Ends the pause: the length of it is taken out of both clocks. */
export function resume(workout: ClockWorkout, now: number): ClockWorkout {
  if (workout.pausedAt === null) {
    return workout
  }

  const paused = Math.max(0, now - workout.pausedAt)
  return {
    ...workout,
    pausedAt: null,
    pausedMs: workout.pausedMs + paused,
    activity: workout.activity
      ? { ...workout.activity, startedAt: workout.activity.startedAt + paused }
      : null,
  }
}

/**
 * Starts an activity in place of the running one, resuming a pause. A block clock picks up
 * where it stopped. The offer to undo sets logged away is over.
 */
export function startActivity(
  workout: ClockWorkout,
  now: number,
  spec: ActivitySpec,
): ClockWorkout {
  const started = stopActivity(startWorkout(resume(workout, now), now), now)
  const common = { loggedAway: null }

  if (spec.kind === 'block') {
    const banked = started.blockElapsed[spec.blockId] ?? 0
    const block = findBlock(started, spec.blockId)
    const cap = block?.kind === 'forTime' ? block.timeCapSeconds : null
    const reported =
      block?.kind === 'emom'
        ? { reported: Math.min(block.rounds, Math.floor(banked / block.everySeconds)) }
        : {}
    return {
      ...started,
      ...common,
      activity: {
        ...spec,
        startedAt: now - banked * 1000,
        ...(cap ? { capCued: spec.capCued ?? banked >= cap } : {}),
        ...reported,
      },
      blockElapsed: withoutElapsed(started.blockElapsed, spec.blockId),
      autoContinue: true,
    }
  }

  return {
    ...started,
    ...common,
    activity: { ...spec, startedAt: now },
    autoContinue:
      spec.kind === 'round' ? true : spec.kind === 'hold' ? false : started.autoContinue,
  }
}

/** Stops the running activity. A block clock keeps what it has run. */
export function cancelActivity(workout: ClockWorkout, now: number): ClockWorkout {
  return stopActivity(workout, now)
}

/** Moves the end of a rest or countdown. Past now it ends at once: then `advance` plays it. */
export function adjustRest(workout: ClockWorkout, now: number, deltaSeconds: number): ClockWorkout {
  const activity = workout.activity
  if (!activity || (activity.kind !== 'rest' && activity.kind !== 'ready')) {
    return workout
  }

  const end = Math.max(
    clockNow(workout, now),
    activity.startedAt + (activity.seconds + deltaSeconds) * 1000,
  )
  const seconds = (end - activity.startedAt) / 1000

  return seconds === activity.seconds ? workout : { ...workout, activity: { ...activity, seconds } }
}

/** Ends a rest or countdown now; follow with `advance` to carry on from it. */
export function skipRest(workout: ClockWorkout, now: number): ClockWorkout {
  return adjustRest(workout, now, -Infinity)
}

/**
 * Start on a timed round of the current block: a short one leads in with a countdown first,
 * after which the work starts even if nobody is looking.
 */
export function startTimedRound(workout: ClockWorkout, now: number): ClockWorkout {
  const block = currentBlock(workout, now)
  const spec = block ? roundSpec(block) : null
  const roundIndex = block ? nextRoundIndex(workout, block) : null
  if (!block || !spec || roundIndex === null) {
    return workout
  }

  return startActivity(
    workout,
    now,
    needsLeadIn(block, spec)
      ? { kind: 'ready', seconds: LEAD_IN_SECONDS, asked: true }
      : { kind: 'round', blockId: block.id, roundIndex, seconds: spec.seconds },
  )
}

/** Starts the clock of a block: AMRAP and EMOM count down, the others count up. */
export function startBlock(workout: ClockWorkout, now: number, blockId: string): ClockWorkout {
  const block = findBlock(workout, blockId)
  if (!block) {
    return workout
  }

  const seconds =
    block.kind === 'emom'
      ? block.rounds * block.everySeconds
      : block.kind === 'amrap'
        ? block.durationSeconds
        : null
  return startActivity(workout, now, { kind: 'block', blockId, seconds })
}

/** Forgets what a block's clock has run (Reset). */
export function resetBlock(workout: ClockWorkout, blockId: string): ClockWorkout {
  const running = workout.activity?.kind === 'block' && workout.activity.blockId === blockId
  return {
    ...workout,
    activity: running ? null : workout.activity,
    blockElapsed: withoutElapsed(workout.blockElapsed, blockId),
  }
}

/** Starts the hold of a timed set. It logs the set when it ends, wherever it was started. */
export function startHold(
  workout: ClockWorkout,
  now: number,
  key: string,
  index: number,
): ClockWorkout {
  const entry = workout.entries[key]?.[index]
  const block = blockOfKey(workout, key)
  const target = block && blockExercises(block).find((exercise) => exercise.id === key)?.target
  const seconds = entry?.value ?? target?.value ?? null
  if (!entry || entry.done || seconds === null) {
    return workout
  }

  return startActivity(workout, now, { kind: 'hold', key, index, seconds })
}

/**
 * Ticks a set, or takes the tick back. Done, it rests as the block prescribes, unless a round
 * or a block clock is running (it must not stop) or the workout is paused (that starts nothing).
 * An interval round is logged with the time its countdown or stopwatch ran, and leads on the
 * way the clock would have.
 */
export function toggleSet(
  workout: ClockWorkout,
  now: number,
  key: string,
  index: number,
  durationSeconds: number | null = null,
): ClockWorkout {
  const entry = workout.entries[key]?.[index]
  const block = blockOfKey(workout, key)
  if (!entry || !block) {
    return workout
  }

  if (entry.done) {
    const latest = Math.max(
      0,
      ...Object.values(workout.entries).flatMap((list) =>
        list.map((item) => item.completedAt ?? 0),
      ),
    )
    const clearsRest =
      (workout.activity?.kind === 'rest' || workout.activity?.kind === 'ready') &&
      entry.completedAt === latest

    return {
      ...workout,
      entries: patchEntries(workout.entries, key, (item, itemIndex) =>
        itemIndex === index
          ? { ...item, done: false, completedAt: null, durationSeconds: null }
          : item,
      ),
      activity: clearsRest ? null : workout.activity,
      autoContinue: false,
    }
  }

  const activity = workout.activity
  const paused = workout.pausedAt !== null
  const interval = block.kind === 'interval' ? block : null
  const ownClock =
    interval !== null &&
    ((activity?.kind === 'round' &&
      activity.blockId === interval.id &&
      activity.roundIndex === index) ||
      (activity?.kind === 'block' && activity.blockId === interval.id))

  let duration = durationSeconds
  if (interval) {
    const elapsed =
      activity?.kind === 'round' && ownClock
        ? Math.round(interval.work.value - (activityRemaining(workout, now) ?? 0))
        : Math.floor(blockSeconds(workout, interval.id, now))
    duration = elapsed > 0 ? elapsed : null
  }

  const logged: ClockWorkout = {
    ...workout,
    startedAt: workout.startedAt ?? now,
    loggedAway: null,
    entries: patchEntries(workout.entries, key, (item, itemIndex) =>
      itemIndex === index
        ? { ...item, done: true, completedAt: now, durationSeconds: duration }
        : item,
    ),
    // A stopwatch starts from zero for the next round.
    blockElapsed: interval
      ? withoutElapsed(workout.blockElapsed, interval.id)
      : workout.blockElapsed,
  }

  if (paused) {
    return logged
  }

  if (interval && ownClock) {
    return afterEarlyInterval({ ...logged, activity: null }, interval, index, now)
  }

  if (activity?.kind === 'round' || activity?.kind === 'block') {
    return logged
  }

  const seconds = entryRestSeconds(block, key, index)
  return seconds > 0 && hasWorkLeft(logged, now)
    ? { ...rest(logged, now, seconds), autoContinue: false }
    : { ...logged, activity: null, autoContinue: false }
}

/** An interval round ended by hand while its own clock ran: on to the rest or next block. */
function afterEarlyInterval(
  workout: ClockWorkout,
  block: Extract<RoutineBlock, { kind: 'interval' }>,
  roundIndex: number,
  now: number,
): ClockWorkout {
  const last = roundIndex + 1 >= block.rounds
  const lead = last ? flowSeconds(workout, block, now) : null
  if (lead !== null) {
    return {
      ...workout,
      activity: { kind: 'ready', seconds: lead, asked: false, startedAt: now },
    }
  }

  if (block.restSeconds > 0 && hasWorkLeft(workout, now)) {
    return rest(workout, now, block.restSeconds)
  }

  return !last && workout.autoContinue
    ? startWork(workout, now)
    : { ...workout, autoContinue: false }
}

/** Logs everything left in a ladder or for-time block, as prescribed, and stops its clock. */
export function finishListBlock(workout: ClockWorkout, now: number, blockId: string): ClockWorkout {
  const block = findBlock(workout, blockId)
  if (!block) {
    return workout
  }

  const stopped =
    workout.activity?.kind === 'block' && workout.activity.blockId === blockId
      ? stopActivity(workout, now)
      : workout
  const targets = blockEntryKeys(block).flatMap((key) =>
    (stopped.entries[key] ?? []).map((_, index) => ({ key, index })),
  )

  return logEntries(
    { ...startWorkout(stopped, now), loggedAway: null },
    blockId,
    targets,
    now,
    true,
  )
}

/** What `restoreBlock` needs to take back finishing a block in one tap. */
export type BlockSnapshot = {
  blockId: string
  entries: Record<string, SetEntry[]>
  seconds: number
  running: boolean
}

export function snapshotBlock(
  workout: ClockWorkout,
  now: number,
  blockId: string,
): BlockSnapshot | null {
  const block = findBlock(workout, blockId)
  if (!block) {
    return null
  }

  return {
    blockId,
    entries: Object.fromEntries(
      blockEntryKeys(block).map((key) => [key, workout.entries[key] ?? []]),
    ),
    seconds: blockSeconds(workout, blockId, now),
    running: workout.activity?.kind === 'block' && workout.activity.blockId === blockId,
  }
}

/** Takes finishing a block back; a clock that was running goes on from where it was. */
export function restoreBlock(
  workout: ClockWorkout,
  now: number,
  snapshot: BlockSnapshot,
): ClockWorkout {
  const restored: ClockWorkout = {
    ...workout,
    entries: { ...workout.entries, ...snapshot.entries },
  }

  if (snapshot.running) {
    return startActivity(restored, now, {
      kind: 'block',
      blockId: snapshot.blockId,
      seconds: null,
    })
  }

  return {
    ...restored,
    blockElapsed: { ...restored.blockElapsed, [snapshot.blockId]: snapshot.seconds },
  }
}

/** One more round in an AMRAP. */
export function addRound(workout: ClockWorkout, now: number, blockId: string): ClockWorkout {
  return {
    ...startWorkout(workout, now),
    loggedAway: null,
    entries: {
      ...workout.entries,
      [blockId]: [
        ...(workout.entries[blockId] ?? []),
        {
          value: null,
          weightKg: null,
          done: true,
          completedAt: now,
          side: null,
          rpe: null,
          durationSeconds: null,
        },
      ],
    },
  }
}

export function removeRound(workout: ClockWorkout, blockId: string): ClockWorkout {
  return {
    ...workout,
    entries: { ...workout.entries, [blockId]: (workout.entries[blockId] ?? []).slice(0, -1) },
  }
}

/** Ends an AMRAP before its time is up. */
export function endAmrap(workout: ClockWorkout, blockId: string): ClockWorkout {
  const block = findBlock(workout, blockId)
  if (block?.kind !== 'amrap') {
    return workout
  }

  const running = workout.activity?.kind === 'block' && workout.activity.blockId === blockId
  return {
    ...workout,
    activity: running ? null : workout.activity,
    blockElapsed: { ...workout.blockElapsed, [blockId]: block.durationSeconds },
  }
}

/**
 * Takes back the sets the clock logged while nobody was looking. The block waits for Start;
 * an EMOM clock resumes at its first undone round.
 */
export function undoLoggedAway(workout: ClockWorkout): ClockWorkout {
  const away = workout.loggedAway
  if (!away) {
    return workout
  }

  let entries = workout.entries
  for (const { key, index } of away.sets) {
    entries = patchEntries(entries, key, (entry, entryIndex) =>
      entryIndex === index
        ? { ...entry, done: false, completedAt: null, durationSeconds: null }
        : entry,
    )
  }

  const block = findBlock(workout, away.blockId)
  let blockElapsed = workout.blockElapsed
  if (block?.kind === 'emom') {
    const first = (entries[block.id] ?? []).findIndex((entry) => !entry.done)
    blockElapsed =
      first > 0
        ? { ...blockElapsed, [block.id]: first * block.everySeconds }
        : withoutElapsed(blockElapsed, block.id)
  }

  return {
    ...workout,
    entries,
    activity: null,
    autoContinue: false,
    loggedAway: null,
    blockElapsed,
  }
}

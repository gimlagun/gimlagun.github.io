import {
  blockEntryKeys,
  blockExercises,
  blockTransitionSeconds,
  entryOccurrence,
  entryRestSeconds,
  routineTotalSets,
} from './blocks'
import { blockRoundPhases } from './roundPhases'
import { DEFAULT_READY_SECONDS } from './readySeconds'
import type {
  Activity,
  ActiveWorkout,
  ActivitySpec,
  Routine,
  RoutineBlock,
  SessionLoads,
  SessionPlanContext,
  SetEntry,
} from './routines'
import { applySessionLoads, countDoneSets, initialEntries, unrunAmraps } from './workout'

/**
 * The workout clock: every transition of a workout in progress as pure functions over its
 * state. Time is always an argument, so a phone that slept through three rounds gets the same
 * result as one that kept ticking. The module knows nothing of React, storage or copy.
 *
 * Two clocks: the session clock (training time, frozen by pause) and the activity clock (the
 * one thing happening now: a rest, a countdown, a hold, a round or a block's own clock).
 */

/** Bounds the catch-up loop, so a corrupt state cannot hang the tab. */
const MAX_TRANSITIONS = 10_000

/** Something that happened at `at` (epoch ms, the time it was due, not the time of the tick). */
/**
 * `switch` is the other side of the same exercise, with no time in between. `change` is the
 * estimated end of a set of reps: time to name the next station, but nothing to beep about.
 */
export type PhaseCue = 'start' | 'done' | 'switch' | 'change'

export type ClockEvent = { at: number } & (
  | { type: 'rest-over' }
  | { type: 'ready-over'; started: boolean }
  | { type: 'hold-over'; key: string; index: number }
  | { type: 'round-over'; blockId: string; roundIndex: number }
  | { type: 'emom-round'; blockId: string; roundIndex: number }
  | { type: 'block-over'; blockId: string }
  | { type: 'cap'; blockId: string }
  // A new exercise or side begins in a called-out round ('start'), or a hold is over ('done').
  | { type: 'phase'; blockId: string; cue: PhaseCue }
)

export type AdvanceResult = { workout: ActiveWorkout; events: ClockEvent[] }

export function createActiveWorkout(
  routine: Routine,
  { plan = null, loads = {} }: { plan?: SessionPlanContext | null; loads?: SessionLoads } = {},
): ActiveWorkout {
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
function clockNow(workout: ActiveWorkout, now: number): number {
  return workout.pausedAt ?? now
}

/** Seconds of training so far, without the pauses. */
export function sessionSeconds(workout: ActiveWorkout, now: number): number {
  if (workout.startedAt === null) {
    return 0
  }

  return Math.max(
    0,
    Math.floor((clockNow(workout, now) - workout.startedAt - workout.pausedMs) / 1000),
  )
}

/** Seconds the current activity has run (0 without one). */
export function activitySeconds(workout: ActiveWorkout, now: number): number {
  const activity = workout.activity
  return activity ? Math.max(0, (clockNow(workout, now) - activity.startedAt) / 1000) : 0
}

/** Seconds left of a counting-down activity; null when there is none or it counts up. */
export function activityRemaining(workout: ActiveWorkout, now: number): number | null {
  const activity = workout.activity
  if (!activity || activity.seconds === null) {
    return null
  }

  return Math.max(0, activity.seconds - activitySeconds(workout, now))
}

/** Seconds a block's own clock has run, whether it is running or stopped. */
export function blockSeconds(workout: ActiveWorkout, blockId: string, now: number): number {
  const activity = workout.activity
  if (activity?.kind === 'block' && activity.blockId === blockId) {
    const elapsed = activitySeconds(workout, now)
    return activity.seconds === null ? elapsed : Math.min(elapsed, activity.seconds)
  }

  return workout.blockElapsed[blockId] ?? 0
}

// --- Reading the routine --------------------------------------------------------------------

function orderedBlocks(workout: ActiveWorkout): RoutineBlock[] {
  return workout.blockOrder.flatMap((id) => {
    const block = workout.routine.blocks.find((item) => item.id === id)
    return block ? [block] : []
  })
}

/**
 * The routine as this session runs it: the session loads applied and the blocks in session
 * order, which Do later may have changed. Steps, the full routine, the training bar and the
 * saved session all read this, never `workout.routine` directly.
 */
export function sessionRoutine(workout: ActiveWorkout): Routine {
  return applySessionLoads({ ...workout.routine, blocks: orderedBlocks(workout) }, workout.loads)
}

function findBlock(workout: ActiveWorkout, blockId: string): RoutineBlock | undefined {
  return workout.routine.blocks.find((block) => block.id === blockId)
}

function blockOfKey(workout: ActiveWorkout, key: string): RoutineBlock | undefined {
  return workout.routine.blocks.find((block) => blockEntryKeys(block).includes(key))
}

export function blockIsDone(workout: ActiveWorkout, block: RoutineBlock, now: number): boolean {
  if (block.kind === 'amrap') {
    return blockSeconds(workout, block.id, now) >= block.durationSeconds
  }

  return blockEntryKeys(block).every((key) =>
    (workout.entries[key] ?? []).every((entry) => entry.done),
  )
}

/** The first block in session order with work left: what the user is on now. */
export function currentBlock(workout: ActiveWorkout, now: number): RoutineBlock | undefined {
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
function nextRoundIndex(workout: ActiveWorkout, block: RoutineBlock): number | null {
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
  workout: ActiveWorkout,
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

/** Whether anything is left to do, so a rest is worth taking. */
export function hasWorkLeft(workout: ActiveWorkout, now: number): boolean {
  return (
    countDoneSets(workout.routine, workout.entries) < routineTotalSets(workout.routine) ||
    unrunAmraps(workout.routine, workout.entries, (id) => blockSeconds(workout, id, now)) > 0
  )
}

/**
 * Seconds of lead-in into the block after `block`, or null when it waits for the user. A set
 * left undone further up comes first, so then nothing leads anywhere.
 */
function flowSeconds(workout: ActiveWorkout, block: RoutineBlock, now: number): number | null {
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
function stopActivity(workout: ActiveWorkout, now: number): ActiveWorkout {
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

/** Whether an entry of the block is work for time: a hold or a time interval. */
function isTimeWork(block: RoutineBlock, key: string): boolean {
  if (block.kind === 'interval') {
    return block.work.metric === 'time'
  }
  if (block.kind === 'emom' || block.kind === 'amrap') {
    return false
  }

  return blockExercises(block).find((exercise) => exercise.id === key)?.target.metric === 'time'
}

/**
 * Logs entries nobody has ticked. Done at `at`; sets logged while unattended are collected so
 * the user can take them back.
 */
function logEntries(
  workout: ActiveWorkout,
  blockId: string,
  targets: { key: string; index: number }[],
  at: number,
  attended: boolean,
  confirmed?: boolean,
): ActiveWorkout {
  let entries = workout.entries
  const logged: { key: string; index: number }[] = []
  const block = findBlock(workout, blockId)

  for (const { key, index } of targets) {
    if (entries[key]?.[index]?.done === false) {
      // The clock measures work for time when somebody is looking; it only plans the rest.
      const sure = confirmed ?? (attended && block !== undefined && isTimeWork(block, key))
      entries = patchEntries(entries, key, (entry, entryIndex) =>
        entryIndex === index
          ? { ...entry, done: true, completedAt: entry.completedAt ?? at, confirmed: sure }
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

function rest(workout: ActiveWorkout, at: number, seconds: number): ActiveWorkout {
  return { ...workout, activity: { kind: 'rest', seconds, startedAt: at } }
}

/** Seconds to get into position before work on a clock; 0 starts it at once. */
function readyLength(workout: ActiveWorkout): number {
  return workout.readySeconds ?? DEFAULT_READY_SECONDS
}

/** The activity without its start: what it takes to begin it again. */
function specOf(activity: Activity): ActivitySpec {
  const { startedAt, ...spec } = activity
  void startedAt
  return spec
}

/** Starts the work `then` describes at `at`, as if it had already run for `then.elapsed`. */
function launch(
  workout: ActiveWorkout,
  at: number,
  then: { spec: ActivitySpec; elapsed: number },
): ActiveWorkout {
  const started = startActivity({ ...workout, activity: null }, at, then.spec)
  const { activity } = started
  // A block clock goes on from what it banked; the others from what they had run.
  return activity && activity.kind !== 'block' && then.elapsed > 0
    ? { ...started, activity: { ...activity, startedAt: activity.startedAt - then.elapsed * 1000 } }
    : started
}

/** The work that follows on its own in the current block: a round, or a stopwatch or EMOM clock. */
function startWork(workout: ActiveWorkout, at: number): ActiveWorkout {
  const block = currentBlock(workout, at)
  const stopped: ActiveWorkout = { ...workout, activity: null, autoContinue: false }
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
function flowIntoNext(workout: ActiveWorkout, block: RoutineBlock, at: number): ActiveWorkout {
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
  workout: ActiveWorkout,
  block: RoutineBlock,
  spec: RoundSpec,
  roundIndex: number,
  at: number,
): ActiveWorkout {
  if (roundIndex + 1 >= spec.rounds) {
    return flowIntoNext(workout, block, at)
  }
  if (spec.restSeconds > 0) {
    return rest(workout, at, spec.restSeconds)
  }

  return workout.autoContinue ? startWork(workout, at) : { ...workout, activity: null }
}

// --- Catching up ----------------------------------------------------------------------------

type Boundary = { at: number; cue: PhaseCue }

/**
 * Cues inside a called-out round, in seconds from its start. The end of the last phase and
 * the end of the round itself are left to the round's own event.
 */
function phaseBoundaries(block: RoutineBlock, roundSeconds: number): Boundary[] {
  const phases = blockRoundPhases(block) ?? []
  const boundaries: Boundary[] = []

  phases.forEach((phase, index) => {
    if (index > 0) {
      const sameExercise = phases[index - 1]?.exercise.id === phase.exercise.id
      boundaries.push({ at: phase.startsAt, cue: sameExercise ? 'switch' : 'start' })
    }

    const next = phases[index + 1]
    const holds = phase.exercise.target.metric === 'time'
    if (holds && phase.endsAt < roundSeconds && (!next || next.startsAt > phase.endsAt)) {
      boundaries.push({ at: phase.endsAt, cue: 'done' })
    } else if (next && next.startsAt > phase.endsAt) {
      boundaries.push({ at: phase.endsAt, cue: 'change' })
    }
  })

  return boundaries
}

type Due =
  | { at: number; step: 'end' }
  | { at: number; step: 'phase'; cue: PhaseCue }
  | { at: number; step: 'cap' }
  | { at: number; step: 'emom'; roundIndex: number }

/** The next thing due in the running activity, whatever the time. */
function nextDue(workout: ActiveWorkout): Due | null {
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
  workout: ActiveWorkout,
  due: Due,
  attended: boolean,
  events: ClockEvent[],
): ActiveWorkout {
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
      if (!started) {
        return { ...workout, activity: null, autoContinue: false }
      }

      return activity.then
        ? launch(workout, at, activity.then)
        : startWork({ ...workout, activity: null }, at)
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
      const ended: ActiveWorkout = {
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
  workout: ActiveWorkout,
  block: RoutineBlock,
  key: string,
  index: number,
  at: number,
): ActiveWorkout {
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
export function advance(workout: ActiveWorkout, now: number, attended: boolean): AdvanceResult {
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
export function startWorkout(workout: ActiveWorkout, now: number): ActiveWorkout {
  return workout.startedAt === null ? { ...workout, startedAt: now } : workout
}

export function pause(workout: ActiveWorkout, now: number): ActiveWorkout {
  return workout.startedAt === null || workout.pausedAt !== null
    ? workout
    : { ...workout, pausedAt: now }
}

/** Ends the pause: the length of it is taken out of both clocks. */
function unpause(workout: ActiveWorkout, now: number): ActiveWorkout {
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
 * Ends the pause. Work on the clock that was interrupted (a round, a hold or a block clock)
 * first gives time to get back into position, then goes on exactly where it stopped. A rest, also
 * the one after Done in a timed round, or a countdown just goes on.
 */
export function resume(workout: ActiveWorkout, now: number): ActiveWorkout {
  const { activity, pausedAt } = workout
  const seconds = readyLength(workout)
  if (
    pausedAt === null ||
    seconds <= 0 ||
    !activity ||
    loggedRound(workout) !== null ||
    (activity.kind !== 'round' && activity.kind !== 'hold' && activity.kind !== 'block')
  ) {
    return unpause(workout, now)
  }

  // A block clock keeps what it ran in `blockElapsed`; the others carry it in the countdown.
  const elapsed = activity.kind === 'block' ? 0 : activitySeconds(workout, now)
  const stopped = stopActivity(workout, now)
  return {
    ...unpause(stopped, now),
    activity: {
      kind: 'ready',
      seconds,
      asked: true,
      startedAt: now,
      then: { spec: specOf(activity), elapsed },
    },
  }
}

/**
 * Starts an activity in place of the running one, resuming a pause. A block clock picks up
 * where it stopped. The offer to undo sets logged away is over.
 */
export function startActivity(
  workout: ActiveWorkout,
  now: number,
  spec: ActivitySpec,
): ActiveWorkout {
  const started = stopActivity(startWorkout(unpause(workout, now), now), now)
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

/** A tap that starts a clock: after the time to get into position, unless that is off. */
function startClocked(workout: ActiveWorkout, now: number, spec: ActivitySpec): ActiveWorkout {
  const seconds = readyLength(workout)
  return startActivity(
    workout,
    now,
    seconds > 0 ? { kind: 'ready', seconds, asked: true, then: { spec, elapsed: 0 } } : spec,
  )
}

/** Stops the running activity. A block clock keeps what it has run. */
export function cancelActivity(workout: ActiveWorkout, now: number): ActiveWorkout {
  return stopActivity(workout, now)
}

/** Moves the end of a rest or countdown. Past now it ends at once: then `advance` plays it. */
export function adjustRest(
  workout: ActiveWorkout,
  now: number,
  deltaSeconds: number,
): ActiveWorkout {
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

/**
 * Ends a rest or countdown now; follow with `advance` to carry on from it. A rest that leads
 * into work on the clock becomes the time to get into position instead, no longer than the rest
 * had left; pressing it again starts the work at once.
 */
export function skipRest(workout: ActiveWorkout, now: number): ActiveWorkout {
  const { activity } = workout
  const left = activityRemaining(workout, now) ?? 0
  const seconds = Math.min(readyLength(workout), left)
  if (activity?.kind === 'rest' && workout.autoContinue && seconds > 0) {
    const at = clockNow(workout, now)
    const next = startWork({ ...workout, activity: null }, at).activity
    if (next && (next.kind === 'round' || next.kind === 'block')) {
      return {
        ...workout,
        activity: {
          kind: 'ready',
          seconds,
          asked: true,
          startedAt: at,
          then: { spec: specOf(next), elapsed: 0 },
        },
      }
    }
  }

  return adjustRest(workout, now, -Infinity)
}

/**
 * Start on a timed round of the current block, after the time to get into position, when the
 * work starts even if nobody is looking.
 */
export function startTimedRound(workout: ActiveWorkout, now: number): ActiveWorkout {
  const block = currentBlock(workout, now)
  const spec = block ? roundSpec(block) : null
  const roundIndex = block ? nextRoundIndex(workout, block) : null
  if (!block || !spec || roundIndex === null) {
    return workout
  }

  return startClocked(workout, now, {
    kind: 'round',
    blockId: block.id,
    roundIndex,
    seconds: spec.seconds,
  })
}

/** Starts the clock of a block: AMRAP and EMOM count down, the others count up. */
export function startBlock(workout: ActiveWorkout, now: number, blockId: string): ActiveWorkout {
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
  return startClocked(workout, now, { kind: 'block', blockId, seconds })
}

/** Forgets what a block's clock has run (Reset). */
export function resetBlock(workout: ActiveWorkout, blockId: string): ActiveWorkout {
  const running = workout.activity?.kind === 'block' && workout.activity.blockId === blockId
  return {
    ...workout,
    activity: running ? null : workout.activity,
    blockElapsed: withoutElapsed(workout.blockElapsed, blockId),
  }
}

/** Starts the hold of a timed set. It logs the set when it ends, wherever it was started. */
export function startHold(
  workout: ActiveWorkout,
  now: number,
  key: string,
  index: number,
): ActiveWorkout {
  const entry = workout.entries[key]?.[index]
  const block = blockOfKey(workout, key)
  const target = block && blockExercises(block).find((exercise) => exercise.id === key)?.target
  const seconds = entry?.value ?? target?.value ?? null
  if (!entry || entry.done || seconds === null) {
    return workout
  }

  return startClocked(workout, now, { kind: 'hold', key, index, seconds })
}

/**
 * Ticks a set, or takes the tick back. Done, it rests as the block prescribes, unless a round
 * or a block clock is running (it must not stop) or the workout is paused (that starts nothing).
 * An interval round is logged with the time its countdown or stopwatch ran, and leads on the
 * way the clock would have.
 */
export function toggleSet(
  workout: ActiveWorkout,
  now: number,
  key: string,
  index: number,
  durationSeconds: number | null = null,
): ActiveWorkout {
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
          ? {
              ...item,
              done: false,
              completedAt: null,
              durationSeconds: null,
              confirmed: false,
              value: untickedValue(block, key, item),
            }
          : item,
      ),
      activity: clearsRest ? null : workout.activity,
      // A running round or block clock goes on as it was.
      autoContinue:
        workout.activity?.kind === 'round' || workout.activity?.kind === 'block'
          ? workout.autoContinue
          : false,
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

  // A hold, or a timed round of a hold, stopped early counts the seconds held.
  const held = heldSeconds(workout, block, key, index, now)
  if (held !== null) {
    duration = held
  }

  const logged: ActiveWorkout = {
    ...workout,
    startedAt: workout.startedAt ?? now,
    loggedAway: null,
    entries: patchEntries(workout.entries, key, (item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            done: true,
            completedAt: now,
            durationSeconds: duration,
            confirmed: true,
            // A time round cut short by its own countdown counts the seconds it ran.
            value:
              held !== null
                ? held
                : interval?.work.metric === 'time' &&
                    activity?.kind === 'round' &&
                    ownClock &&
                    duration
                  ? duration
                  : item.value,
          }
        : item,
    ),
    // A stopwatch starts from zero for the next round.
    blockElapsed: interval
      ? withoutElapsed(workout.blockElapsed, interval.id)
      : workout.blockElapsed,
  }

  // The last tick of a ladder or for-time block ends its own running clock: that is its time.
  if (
    (block.kind === 'ladder' || block.kind === 'forTime') &&
    activity?.kind === 'block' &&
    activity.blockId === block.id &&
    blockIsDone(logged, block, now)
  ) {
    return { ...stopActivity(logged, now), autoContinue: false }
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

/**
 * Seconds a time target was held when it is stopped by hand: during its hold, or in its timed
 * round (a set of one exercise, not per side). At least 1, and no more than planned. Null when
 * nothing of the kind is running for this set.
 */
function heldSeconds(
  workout: ActiveWorkout,
  block: RoutineBlock,
  key: string,
  index: number,
  now: number,
): number | null {
  const { activity } = workout
  const entry = workout.entries[key]?.[index]
  if (!activity || !entry) {
    return null
  }

  const exercise = blockExercises(block).find((item) => item.id === key)
  const own =
    activity.kind === 'hold'
      ? activity.key === key && activity.index === index
      : activity.kind === 'round' &&
        block.kind === 'sets' &&
        exercise !== undefined &&
        !exercise.perSide &&
        activity.blockId === block.id &&
        activity.roundIndex === entryOccurrence(exercise, index)
  if (!own || exercise?.target.metric !== 'time') {
    return null
  }

  const seconds = Math.max(1, Math.round(activitySeconds(workout, now)))
  return entry.value === null ? seconds : Math.min(seconds, entry.value)
}

/** An interval round ended by hand while its own clock ran: on to the rest or next block. */
function afterEarlyInterval(
  workout: ActiveWorkout,
  block: Extract<RoutineBlock, { kind: 'interval' }>,
  roundIndex: number,
  now: number,
): ActiveWorkout {
  const last = roundIndex + 1 >= block.rounds
  if (last) {
    return flowIntoNext(workout, block, now)
  }

  if (block.restSeconds > 0 && hasWorkLeft(workout, now)) {
    return rest(workout, now, block.restSeconds)
  }

  return workout.autoContinue ? startWork(workout, now) : { ...workout, autoContinue: false }
}

/** The value of an entry once unticked: seconds its countdown logged go back to the target. */
function untickedValue(block: RoutineBlock, key: string, entry: SetEntry): number | null {
  if (entry.durationSeconds === null || entry.value !== entry.durationSeconds) {
    return entry.value
  }
  if (block.kind === 'interval') {
    return block.work.metric === 'time' ? block.work.value : entry.value
  }

  // A hold stopped early: the planned seconds come back.
  const exercise = blockExercises(block).find((item) => item.id === key)
  return exercise?.target.metric === 'time' ? exercise.target.value : entry.value
}

/** Logs everything left in a ladder or for-time block, as prescribed, and stops its clock. */
export function finishListBlock(
  workout: ActiveWorkout,
  now: number,
  blockId: string,
): ActiveWorkout {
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
  workout: ActiveWorkout,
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
  workout: ActiveWorkout,
  now: number,
  snapshot: BlockSnapshot,
): ActiveWorkout {
  const restored: ActiveWorkout = {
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
export function addRound(workout: ActiveWorkout, now: number, blockId: string): ActiveWorkout {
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
          confirmed: true,
        },
      ],
    },
  }
}

export function removeRound(workout: ActiveWorkout, blockId: string): ActiveWorkout {
  return {
    ...workout,
    entries: { ...workout.entries, [blockId]: (workout.entries[blockId] ?? []).slice(0, -1) },
  }
}

/** Ends an AMRAP before its time is up. */
export function endAmrap(workout: ActiveWorkout, blockId: string): ActiveWorkout {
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

/** The user has seen the sets logged unattended, and they stay as they are. */
export function keepLoggedAway(workout: ActiveWorkout): ActiveWorkout {
  return workout.loggedAway ? { ...workout, loggedAway: null } : workout
}

/**
 * Takes back the sets the clock logged while nobody was looking. The block waits for Start;
 * an EMOM clock resumes at its first undone round.
 */
export function undoLoggedAway(workout: ActiveWorkout): ActiveWorkout {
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

// --- Do later, do now -----------------------------------------------------------------------

/** Where a block was before Do later or Do now, so the move can be taken back. */
export type LaterMove = { blockId: string; index: number }

/**
 * Whether the current block may be left for the end of the session: another block still has
 * work, and nothing of this one is running. A round, a hold or a block clock goes on until it
 * ends or is stopped, so the block cannot be taken from under it.
 */
export function canDoLater(workout: ActiveWorkout, now: number): boolean {
  const block = currentBlock(workout, now)
  const kind = workout.activity?.kind
  if (!block || kind === 'round' || kind === 'hold' || kind === 'block') {
    return false
  }

  return orderedBlocks(workout).some((item) => item !== block && !blockIsDone(workout, item, now))
}

/** The move Do later would make now, or null when it is not offered. */
export function laterMove(workout: ActiveWorkout, now: number): LaterMove | null {
  const block = canDoLater(workout, now) ? currentBlock(workout, now) : undefined
  return block ? { blockId: block.id, index: workout.blockOrder.indexOf(block.id) } : null
}

/**
 * Moves the current block to the end of the session and cancels the rest or countdown that was
 * leading to it. Sets already done stay done, a stopped block clock keeps what it ran, and the
 * block that comes now waits for the user. The saved routine is not touched.
 */
export function doLater(workout: ActiveWorkout, now: number): ActiveWorkout {
  const move = laterMove(workout, now)
  if (!move) {
    return workout
  }

  const stopped = stopActivity(workout, now)
  return {
    ...stopped,
    blockOrder: [...stopped.blockOrder.filter((id) => id !== move.blockId), move.blockId],
    autoContinue: false,
  }
}

/** The move Do now would make with a block, or null when it is done or already the current one. */
export function nowMove(workout: ActiveWorkout, now: number, blockId: string): LaterMove | null {
  const block = findBlock(workout, blockId)
  return block && !blockIsDone(workout, block, now) && currentBlock(workout, now) !== block
    ? { blockId, index: workout.blockOrder.indexOf(blockId) }
    : null
}

/**
 * Brings a block to the front of what is left, because its machine is free now. Unlike Do later
 * it was picked from the list on purpose, so it also stops a round, a hold or a block clock. The
 * block that was current follows it, with the sets it has done.
 */
export function doNow(workout: ActiveWorkout, now: number, blockId: string): ActiveWorkout {
  const current = currentBlock(workout, now)
  if (!current || !nowMove(workout, now, blockId)) {
    return workout
  }

  const stopped = stopActivity(workout, now)
  const order = stopped.blockOrder.filter((id) => id !== blockId)
  order.splice(order.indexOf(current.id), 0, blockId)
  return { ...stopped, blockOrder: order, autoContinue: false }
}

/**
 * Takes Do later or Do now back: the block returns to where it was, and whatever was done since stays
 * done. The cancelled rest does not come back.
 */
export function undoDoLater(workout: ActiveWorkout, move: LaterMove): ActiveWorkout {
  if (!workout.blockOrder.includes(move.blockId)) {
    return workout
  }

  const order = workout.blockOrder.filter((id) => id !== move.blockId)
  order.splice(Math.min(move.index, order.length), 0, move.blockId)
  return { ...workout, blockOrder: order, autoContinue: false }
}

/** Starts a timed round over, from its full length. */
export function restartRound(
  workout: ActiveWorkout,
  now: number,
  blockId: string,
  roundIndex: number,
): ActiveWorkout {
  const block = findBlock(workout, blockId)
  const spec = block ? roundSpec(block) : null
  return block && spec
    ? startClocked(workout, now, { kind: 'round', blockId, roundIndex, seconds: spec.seconds })
    : workout
}

/** Whether a block's timed round can be ended with Done: not called out, not a per-side hold. */
function roundTakesDone(block: RoutineBlock): boolean {
  if (block.kind === 'sets') {
    const { target, perSide } = block.exercise
    return block.setDurationSeconds !== null && !(target.metric === 'time' && perSide)
      ? blockRoundPhases(block) === null
      : false
  }

  return (
    block.kind === 'circuit' &&
    block.roundDurationSeconds !== null &&
    blockRoundPhases(block) === null
  )
}

type RunningRound = { block: RoutineBlock; roundIndex: number }

function runningRound(workout: ActiveWorkout): RunningRound | null {
  const { activity } = workout
  const block = activity?.kind === 'round' ? findBlock(workout, activity.blockId) : undefined
  return activity?.kind === 'round' && block && roundTakesDone(block)
    ? { block, roundIndex: activity.roundIndex }
    : null
}

/** The timed round that Done can log now: running, with something in it not logged yet. */
export function roundToConfirm(workout: ActiveWorkout): RunningRound | null {
  const round = runningRound(workout)
  return round &&
    roundEntries(workout, round.block, round.roundIndex).some(
      ({ key, index }) => workout.entries[key]?.[index]?.done === false,
    )
    ? round
    : null
}

/**
 * The timed round whose entries are all logged while its clock still runs: from Done until the
 * window ends the screen rests. Derived, nothing is stored for it.
 */
export function loggedRound(workout: ActiveWorkout): (RunningRound & { keys: EntryRef[] }) | null {
  const round = runningRound(workout)
  const keys = round ? roundEntries(workout, round.block, round.roundIndex) : []
  return round &&
    keys.length > 0 &&
    keys.every(({ key, index }) => workout.entries[key]?.[index]?.done)
    ? { ...round, keys }
    : null
}

type EntryRef = { key: string; index: number }

/**
 * Seconds of rest to show between Done and the end of the window: what is left of it, and for a
 * hold stopped early the planned rest that follows, as the next round starts when it was due.
 */
export function roundRestSeconds(workout: ActiveWorkout, now: number): number | null {
  const round = loggedRound(workout)
  if (!round) {
    return null
  }

  const left = activityRemaining(workout, now) ?? 0
  const { block } = round
  const rest =
    block.kind === 'sets' &&
    block.exercise.target.metric === 'time' &&
    round.roundIndex + 1 < block.sets
      ? block.restSeconds
      : 0
  return left + rest
}

/**
 * Done in a timed round: logs everything the round covers as confirmed, as planned, and the
 * seconds held for a hold. The clock goes on, and the next round starts when it was due.
 */
export function completeRound(workout: ActiveWorkout, now: number): ActiveWorkout {
  const round = roundToConfirm(workout)
  if (!round) {
    return workout
  }

  const { block, roundIndex } = round
  let entries = workout.entries
  for (const { key, index } of roundEntries(workout, block, roundIndex)) {
    const seconds = heldSeconds(workout, block, key, index, now)
    entries = patchEntries(entries, key, (entry, entryIndex) =>
      entryIndex === index && !entry.done
        ? {
            ...entry,
            done: true,
            completedAt: now,
            confirmed: true,
            ...(seconds === null ? {} : { value: seconds, durationSeconds: seconds }),
          }
        : entry,
    )
  }

  return { ...workout, entries, loggedAway: null }
}

/** Corrects what a set says: reps, time, distance or weight. */
export function editSet(
  workout: ActiveWorkout,
  key: string,
  index: number,
  patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>,
): ActiveWorkout {
  return {
    ...workout,
    entries: patchEntries(workout.entries, key, (entry, entryIndex) =>
      entryIndex === index
        ? { ...entry, ...patch, ...(entry.done ? { confirmed: true } : {}) }
        : entry,
    ),
  }
}

/** Effort chips: rating a set with the value it already has clears it. */
export function rateSet(
  workout: ActiveWorkout,
  key: string,
  index: number,
  rpe: number,
): ActiveWorkout {
  return {
    ...workout,
    entries: patchEntries(workout.entries, key, (entry, entryIndex) =>
      entryIndex === index
        ? {
            ...entry,
            rpe: entry.rpe === rpe ? null : rpe,
            ...(entry.done ? { confirmed: true } : {}),
          }
        : entry,
    ),
  }
}

/** Applies one load to an exercise for the session: the target plus every set not done yet. */
export function setLoad(
  workout: ActiveWorkout,
  exerciseId: string,
  weightKg: number | null,
): ActiveWorkout {
  const list = workout.entries[exerciseId]
  return {
    ...workout,
    loads: { ...workout.loads, [exerciseId]: weightKg },
    entries: list
      ? patchEntries(workout.entries, exerciseId, (entry) =>
          entry.done ? entry : { ...entry, weightKg },
        )
      : workout.entries,
  }
}

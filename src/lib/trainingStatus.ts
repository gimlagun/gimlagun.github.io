import { routineTotalSets } from './blocks'
import { formatDuration } from './format'
import { blockRoundPhases, phaseCall, phaseLabel } from './roundPhases'
import type { ActiveWorkout, RoutineBlock } from './routines'
import { buildSteps, countDoneSets, isStepDone, type WorkoutStep } from './workout'
import {
  activityRemaining,
  activitySeconds,
  blockSeconds,
  currentBlock,
  roundRestSeconds,
  sessionRoutine,
} from './workoutClock'

export type Translate = (key: string, options?: Record<string, unknown>) => string

/**
 * What the training bar says: a main line (the state and its time, or the exercise), a detail
 * line under it (what comes next, which set), the progress and the sets logged away.
 */
export type TrainingStatus = {
  main: string
  detail: string | null
  paused: boolean
  doneSets: number
  totalSets: number
  awaySets: number
}

/** The steps of the workout as it stands, which the status reads; build them once per change. */
export function trainingSteps(workout: ActiveWorkout, t: Translate, language: string) {
  const routine = sessionRoutine(workout)
  return { routine, steps: buildSteps(routine, t, language) }
}

/** "Squat · Set 3 / 5": the step with how many there are of it. */
function labelWithTotal(step: WorkoutStep, steps: WorkoutStep[]): string {
  const total = steps.filter((item) => item.key === step.key && item.side === step.side).length
  return total > 1 ? `${step.label} / ${total}` : step.label
}

function blockStatus(
  workout: ActiveWorkout,
  block: RoutineBlock,
  now: number,
  t: Translate,
  steps: WorkoutStep[],
): string {
  const elapsed = activitySeconds(workout, now)
  const left = activityRemaining(workout, now)
  const time = (seconds: number) => formatDuration(Math.ceil(seconds))

  if (block.kind === 'emom') {
    const round = Math.min(block.rounds, Math.floor(elapsed / block.everySeconds) + 1)
    return `${t('workout.emom')} ${round} / ${block.rounds} · ${time(block.everySeconds - (elapsed % block.everySeconds))}`
  }
  if (block.kind === 'amrap') {
    return `${t('workout.amrap')} ${time(left ?? 0)}`
  }
  if (block.kind === 'forTime') {
    return `${t('workout.forTime')} ${formatDuration(elapsed)}`
  }
  if (block.kind === 'ladder') {
    return `${t('workout.ladder')} ${formatDuration(elapsed)}`
  }

  // Distance intervals count up; their pace is the user's business.
  const step = steps.find((item) => item.key === block.id && !item.autoComplete)
  const name = block.kind === 'interval' && block.name ? block.name : (step?.label ?? '')
  return `${name} · ${formatDuration(elapsed)}`
}

/** Blocks that wait for the user to press Start before their clock or timer runs. */
function needsStart(block: RoutineBlock): boolean {
  switch (block.kind) {
    case 'emom':
    case 'amrap':
    case 'ladder':
    case 'forTime':
    case 'interval':
      return true
    case 'circuit':
      return block.roundDurationSeconds !== null
    case 'sets':
      return block.setDurationSeconds !== null
  }
}

/** Whether `step` waits for a tap on Start: its block has a clock, or it is a hold. */
export function stepNeedsStart(block: RoutineBlock | undefined, step: WorkoutStep): boolean {
  return block !== undefined && (needsStart(block) || step.timerCapable)
}

/** A line for the bar, per the state of the clock. */
export function trainingStatus(
  workout: ActiveWorkout,
  routine: ActiveWorkout['routine'],
  steps: WorkoutStep[],
  now: number,
  t: Translate,
  language: string,
): TrainingStatus {
  const { entries, activity } = workout
  const clock = (blockId: string) => blockSeconds(workout, blockId, now)
  const step = steps.find((item) => !isStepDone(item, entries, clock))
  const stepLabel = step?.label ?? t('workout.allDone')
  const left = activityRemaining(workout, now)
  const time = formatDuration(Math.ceil(left ?? 0))
  const paused = workout.pausedAt !== null

  const base = {
    paused,
    doneSets: countDoneSets(routine, entries),
    totalSets: routineTotalSets(routine),
    awaySets: workout.loggedAway?.sets.length ?? 0,
  }

  let main: string
  let detail: string | null = null
  if (paused) {
    main = t('workout.paused')
    detail = stepLabel
  } else if (activity?.kind === 'rest') {
    main = `${t('workout.rest')} ${time}`
    detail = `${t('workout.next')}: ${stepLabel}`
  } else if (activity?.kind === 'ready') {
    const leadsTo = activity.then?.spec
    const coming =
      leadsTo?.kind === 'hold'
        ? steps.find((item) => item.key === leadsTo.key && item.index === leadsTo.index)
        : undefined
    main = `${t('workout.getReady')} ${time}`
    detail = coming?.label ?? stepLabel
  } else if (activity?.kind === 'hold') {
    const held = steps.find((item) => item.key === activity.key && item.index === activity.index)
    main = `${time} · ${held?.label ?? stepLabel}`
  } else if (activity?.kind === 'round' && roundRestSeconds(workout, now) !== null) {
    // Done logged the round: the rest of its window, then the next set.
    main = `${t('workout.rest')} ${formatDuration(Math.ceil(roundRestSeconds(workout, now) ?? 0))}`
    detail = `${t('workout.next')}: ${stepLabel}`
  } else if (activity?.kind === 'round') {
    const block = routine.blocks.find((item) => item.id === activity.blockId)
    const phases = block ? blockRoundPhases(block) : null
    const call = phases ? phaseCall(phases, activitySeconds(workout, now)) : null
    if (call?.kind === 'phase' && call.working) {
      main = `${formatDuration(Math.ceil(call.secondsLeft))} · ${phaseLabel(call.phase, t, language)}`
      detail = call.next ? `${t('workout.next')}: ${phaseLabel(call.next, t, language)}` : null
    } else if (call?.kind === 'phase') {
      // Changing over: the time to the next station, which keeps its own line to be read whole.
      main = `${t('workout.getReady')} ${formatDuration(Math.ceil(call.secondsLeft))}`
      detail = `${t('workout.next')}: ${phaseLabel(call.phase, t, language)}`
    } else if (call?.kind === 'rest') {
      main = `${t('workout.rest')} ${time}`
    } else {
      main = `${time} · ${stepLabel}`
    }
  } else if (activity?.kind === 'block') {
    const block = routine.blocks.find((item) => item.id === activity.blockId)
    main = block ? blockStatus(workout, block, now, t, steps) : stepLabel
  } else if (!step) {
    main = stepLabel
  } else {
    const block = currentBlock(workout, now)
    // A block with its own clock waits for Start; a set of reps waits for the user's reps.
    main = stepNeedsStart(block, step)
      ? t('workout.readyFor', { name: step.label })
      : labelWithTotal(step, steps)
  }

  return { main, detail, ...base }
}

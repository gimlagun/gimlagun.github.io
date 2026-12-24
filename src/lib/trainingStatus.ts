import { routineTotalSets } from './blocks'
import { exerciseName } from './exerciseRef'
import { formatDuration } from './format'
import { blockRoundPhases, phaseAt } from './roundPhases'
import type { ActiveWorkout, RoutineBlock } from './routines'
import {
  applySessionLoads,
  buildSteps,
  countDoneSets,
  isStepDone,
  type WorkoutStep,
} from './workout'
import { activityRemaining, activitySeconds, blockSeconds, currentBlock } from './workoutClock'

export type Translate = (key: string, options?: Record<string, unknown>) => string

/** What the training bar says: the line, the progress and the sets the clock logged away. */
export type TrainingStatus = {
  text: string
  paused: boolean
  doneSets: number
  totalSets: number
  awaySets: number
}

/** The steps of the workout as it stands, which the status reads; build them once per change. */
export function trainingSteps(workout: ActiveWorkout, t: Translate, language: string) {
  const routine = applySessionLoads(workout.routine, workout.loads)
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

  let text: string
  if (paused) {
    text = `${t('workout.paused')} · ${stepLabel}`
  } else if (activity?.kind === 'rest') {
    text = `${t('workout.rest')} ${time} · ${t('workout.next')}: ${stepLabel}`
  } else if (activity?.kind === 'ready') {
    text = `${t('workout.getReady')} ${time} · ${stepLabel}`
  } else if (activity?.kind === 'hold') {
    const held = steps.find((item) => item.key === activity.key && item.index === activity.index)
    text = `${held?.label ?? stepLabel} · ${time}`
  } else if (activity?.kind === 'round') {
    const block = routine.blocks.find((item) => item.id === activity.blockId)
    const phases = block ? blockRoundPhases(block) : null
    const position = phases ? phaseAt(phases, activitySeconds(workout, now)) : null
    const phase = position ? phases?.[position.index] : null
    const station = phase
      ? [
          exerciseName(phase.exercise.ref, language),
          phase.side ? t(`workout.sides.${phase.side}`) : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : stepLabel
    text = `${station} · ${time}`
  } else if (activity?.kind === 'block') {
    const block = routine.blocks.find((item) => item.id === activity.blockId)
    text = block ? blockStatus(workout, block, now, t, steps) : stepLabel
  } else if (!step) {
    text = stepLabel
  } else {
    const block = currentBlock(workout, now)
    // A block with its own clock waits for Start; a set of reps waits for the user's reps.
    text =
      block && (needsStart(block) || step.timerCapable)
        ? t('workout.readyFor', { name: step.label })
        : labelWithTotal(step, steps)
  }

  return { text, ...base }
}

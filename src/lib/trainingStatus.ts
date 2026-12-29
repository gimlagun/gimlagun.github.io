import { exerciseName } from './exerciseRef'
import { formatDuration } from './format'
import type { Run } from './runState'
import {
  blockOfSegment,
  currentSegment,
  elapsedSeconds,
  followingWork,
  leadRemaining,
  needsClock,
  remainingSeconds,
  runPhase,
} from './runTimeline'
import type { Segment } from './segment'
import { countDoneSets, totalSets, workoutSteps, type Translate, type WorkoutStep } from './workout'
import { blockKind } from './workoutStage'

export type { Translate } from './workout'

/** More names than this are noise: the kind of the block says enough. */
const MAX_NAMES = 3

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
export function trainingSteps(run: Run, t: Translate, language: string) {
  return { steps: workoutSteps(run, language, t) }
}

/** "Squat · Set 3 / 5": the step with how many there are of it. */
function labelWithTotal(step: WorkoutStep, steps: WorkoutStep[]): string {
  const total = steps.filter((item) => item.key === step.key && item.side === step.side).length
  return total > 1 ? `${step.label} / ${total}` : step.label
}

/** What a stretch of work is called: its set, the exercises of a window, or the kind of block. */
function workLabel(
  run: Run,
  segment: Segment,
  steps: WorkoutStep[],
  t: Translate,
  language: string,
): string {
  const block = blockOfSegment(run, segment)
  if (block?.format.kind === 'amrap') {
    return t('workout.amrap')
  }
  if (block?.format.kind === 'forTime') {
    return blockKind(block, t) ?? t('workout.forTime')
  }

  const [only, ...rest] = segment.logs
  if (only && rest.length === 0) {
    const step = steps.find((item) => item.key === only.exerciseId && item.index === only.index)
    if (step) {
      return step.label
    }
  }

  const names = segment.exerciseIds.flatMap((id) => {
    const exercise = block?.exercises.find((item) => item.id === id)
    return exercise ? [exerciseName(exercise.ref, language)] : []
  })
  return names.length > 0 && names.length <= MAX_NAMES
    ? names.join(' + ')
    : ((block ? blockKind(block, t) : null) ?? names.join(' + '))
}

/** The first step not done, for the bar to name when nothing says what is on. */
function firstOpenStep(run: Run, steps: WorkoutStep[]): WorkoutStep | undefined {
  return steps.find((step) => run.entries[step.key]?.[step.index]?.done !== true)
}

/** A line for the bar, per the state of the clock. */
export function trainingStatus(
  run: Run,
  steps: WorkoutStep[],
  now: number,
  t: Translate,
  language: string,
): TrainingStatus {
  const phase = runPhase(run, now)
  const current = currentSegment(run)
  const time = (seconds: number | null) => formatDuration(Math.ceil(seconds ?? 0))
  const paused = run.pausedAt !== null
  const step = firstOpenStep(run, steps)
  const stepLabel = step?.label ?? t('workout.allDone')

  // Work is about itself; a rest, a countdown or a setup leads to the work that follows.
  const about =
    current && current.role === 'work' && phase !== 'rest' ? current : followingWork(run)
  const aboutLabel = about ? workLabel(run, about, steps, t, language) : stepLabel
  const following = about && current ? followingWork(run) : null

  const base = {
    paused,
    doneSets: countDoneSets(run),
    totalSets: totalSets(run),
    awaySets: run.loggedAway?.sets.length ?? 0,
  }

  let main: string
  let detail: string | null = null
  if (!current || phase === 'done') {
    main = stepLabel
  } else if (paused) {
    main = t('workout.paused')
    detail = aboutLabel
  } else if (phase === 'rest') {
    main = `${t('workout.rest')} ${time(remainingSeconds(run, now))}`
    detail = about ? `${t('workout.next')}: ${aboutLabel}` : null
  } else if (phase === 'ready') {
    main = `${t('workout.getReady')} ${time(leadRemaining(run, now) ?? remainingSeconds(run, now))}`
    detail = aboutLabel
  } else if (phase === 'waiting') {
    // A clock or a setup waits for Start; a set of reps waits for the user's reps.
    const needsStart = current.role !== 'work' || needsClock(current)
    const open = about?.logs.find((log) => run.entries[log.exerciseId]?.[log.index]?.done !== true)
    const openStep = open
      ? steps.find((item) => item.key === open.exerciseId && item.index === open.index)
      : undefined
    main = needsStart
      ? t('workout.readyFor', { name: aboutLabel })
      : openStep
        ? labelWithTotal(openStep, steps)
        : aboutLabel
  } else if (current.ends.by === 'clock') {
    const block = blockOfSegment(run, current)
    if (block?.format.kind === 'amrap') {
      main = `${t('workout.amrap')} ${time(remainingSeconds(run, now))}`
    } else {
      main = `${time(remainingSeconds(run, now))} · ${aboutLabel}`
      detail = following
        ? `${t('workout.next')}: ${workLabel(run, following, steps, t, language)}`
        : null
    }
  } else if (blockOfSegment(run, current)?.format.kind === 'forTime') {
    main = `${aboutLabel} ${formatDuration(elapsedSeconds(run, now))}`
  } else if (current.stopwatch) {
    main = `${aboutLabel} · ${formatDuration(elapsedSeconds(run, now))}`
  } else {
    const open = current.logs.find((log) => run.entries[log.exerciseId]?.[log.index]?.done !== true)
    const openStep = open
      ? steps.find((item) => item.key === open.exerciseId && item.index === open.index)
      : undefined
    main = openStep ? labelWithTotal(openStep, steps) : aboutLabel
  }

  return { main, detail, ...base }
}

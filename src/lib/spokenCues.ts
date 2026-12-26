import type { TFunction } from 'i18next'
import { blockEntryKeys } from './blocks'
import type { ActiveWorkout } from './routines'
import type { Cue } from './sounds'
import { stepNeedsStart, trainingSteps } from './trainingStatus'
import { isStepDone } from './workout'
import type { WorkoutChange } from './workoutCues'
import { activityRemaining, activitySeconds, blockSeconds, currentBlock } from './workoutClock'
import { stepAfter, workoutStage, type Stage, type StageItem } from './workoutStage'

/** More names than this are noise: the kind of the block says enough. */
const MAX_SPOKEN_NAMES = 3

function stageAt(workout: ActiveWorkout, now: number, t: TFunction, language: string): Stage {
  const { routine, steps } = trainingSteps(workout, (key) => t(key), language)
  const clock = (id: string) => blockSeconds(workout, id, now)
  const currentStep = steps.find((step) => !isStepDone(step, workout.entries, clock))
  const nextStep = stepAfter(routine, steps, currentStep, (step) =>
    isStepDone(step, workout.entries, clock),
  )
  return workoutStage({ workout, routine, steps, currentStep, nextStep, language, now })
}

function roundText({ block, round }: Stage, t: TFunction): string | null {
  if (!round || round.total < 2) {
    return null
  }

  const kind = block?.kind === 'sets' ? 'set' : 'round'
  return round.number === round.total ? t(`voice.last.${kind}`) : t(`voice.${kind}`, round)
}

/** "Lunge, 10 reps per side". Only reps are counted by the user: the clock keeps a hold. */
function itemText({ name, exercise }: StageItem, { block, side }: Stage, t: TFunction): string {
  const amount = [
    // In a ladder the scheme sets the reps, not the target of the exercise.
    exercise?.target.metric === 'reps' && block?.kind !== 'ladder'
      ? t('workout.repCount', { count: exercise.target.value })
      : null,
    // The side being worked is said on its own, which makes "per side" redundant.
    exercise?.perSide && side === null ? t('voice.perSide') : null,
  ]
    .filter(Boolean)
    .join(' ')

  return [name, amount].filter(Boolean).join(', ')
}

/**
 * "Squat, 5 reps, set 3 of 4": what to do, without the loads nobody keeps in mind. A list too
 * long to read out is called by its kind, and `leadItem` adds the exercise it opens with.
 */
function whatText(stage: Stage, t: TFunction, leadItem = false): string {
  const { block, side } = stage
  const items = stage.items.filter((item) => item.name)
  const name =
    items.length > 0 && items.length <= MAX_SPOKEN_NAMES
      ? items.map((item) => itemText(item, stage, t)).join('; ')
      : block && block.kind !== 'sets' && block.kind !== 'interval'
        ? t(`workout.${block.kind}`)
        : null

  const [first] = items
  const lead =
    leadItem && first && items.length > MAX_SPOKEN_NAMES ? itemText(first, stage, t) : null
  const scheme =
    block?.kind === 'ladder' ? t('voice.scheme', { reps: block.scheme.join(', ') }) : null

  return [name, lead, scheme, side ? t(`voice.sides.${side}`) : null, roundText(stage, t)]
    .filter(Boolean)
    .join(', ')
}

const sentences = (...parts: string[]) => parts.filter(Boolean).join('. ')

/** Whether a rest or a countdown began with this change; the end of a pause is not one. */
function breakBegan(before: ActiveWorkout, after: ActiveWorkout): boolean {
  const kind = after.activity?.kind
  return (
    (kind === 'rest' || kind === 'ready') &&
    before.pausedAt === null &&
    (before.activity?.kind !== kind || before.activity.startedAt !== after.activity?.startedAt)
  )
}

/** Whether the user just started the workout, with nothing logged by the same tap. */
function workoutBegan(before: ActiveWorkout, after: ActiveWorkout): boolean {
  return (
    before.startedAt === null &&
    after.startedAt !== null &&
    !Object.values(after.entries).some((entries) => entries.some((entry) => entry.done))
  )
}

/** Whether the user moved a block and another one is up now. Before the start it is only setup. */
function blockMoved(before: ActiveWorkout, after: ActiveWorkout, now: number): boolean {
  return (
    after.startedAt !== null &&
    after.pausedAt === null &&
    before.blockOrder.join() !== after.blockOrder.join() &&
    currentBlock(before, now)?.id !== currentBlock(after, now)?.id
  )
}

const resumed = (before: ActiveWorkout, after: ActiveWorkout) =>
  before.pausedAt !== null && after.pausedAt === null

/**
 * Where the workout stands, and what to do about it: get ready, press Start, or just go on.
 * `opening` is how to introduce work that is new to the user; null for work they return to.
 */
function whereText(
  workout: ActiveWorkout,
  opening: 'first' | 'next' | null,
  now: number,
  t: TFunction,
  language: string,
): string | null {
  const stage = stageAt(workout, now, t, language)
  const { block, step } = stage
  if (!block || !step) {
    return null
  }

  const resting = stage.clock?.kind === 'rest'
  if (resting && stage.state !== 'next') {
    // The rest at the end of the last round has nothing after it.
    return t('workout.rest')
  }

  // A list under way is no longer at the exercise it opens with.
  const begun = blockEntryKeys(block).some((key) => workout.entries[key]?.some(({ done }) => done))
  const what = whatText(stage, t, opening !== null && !begun)
  if (!what) {
    return null
  }

  const intro = opening ?? (stage.state === 'next' ? 'next' : null)
  const text = intro ? t(`voice.${intro}`, { what }) : what
  if (resting) {
    return sentences(t('workout.rest'), text)
  }
  if (workout.activity?.kind === 'ready') {
    return sentences(text, t('workout.getReady'))
  }
  return workout.activity === null && stepNeedsStart(block, step)
    ? sentences(text, t('voice.pressStart'))
    : text
}

/**
 * What the voice adds to the cue of a change, or null: only what a beep cannot say. What comes
 * next is said when the break begins, while there is time to get there.
 */
export function speechForChange(
  { before, after, events, now, byUser }: WorkoutChange,
  cue: Cue | null,
  t: TFunction,
  language: string,
): string | null {
  // Starting makes no beep, and nothing before it could say what the workout opens with.
  if (byUser && workoutBegan(before, after)) {
    return whereText(after, 'first', now, t, language)
  }
  // Neither do a move or the end of a pause, unless they made something due.
  if (byUser && cue === null) {
    if (blockMoved(before, after, now)) {
      return whereText(after, 'next', now, t, language)
    }
    if (resumed(before, after)) {
      return whereText(after, null, now, t, language)
    }
  }

  // Without a cue there may still be news: a rest the user began, or a station about to end.
  const changing = events.some((event) => event.type === 'phase' && event.cue === 'change')
  const began = breakBegan(before, after)
  if (cue === null && !(byUser && began) && !changing) {
    return null
  }

  if (cue === 'finish') {
    return t('voice.finish')
  }
  if (cue === 'switch') {
    return t('voice.switch')
  }
  if (events.at(-1)?.type === 'cap') {
    return t('workout.timeCap')
  }

  const stage = stageAt(after, now, t, language)
  if (stage.state === 'done') {
    return null
  }
  const next = t('voice.next', { what: whatText(stage, t) })

  if (began) {
    return after.activity?.kind === 'rest'
      ? sentences(t('workout.rest'), next)
      : sentences(next, t('workout.getReady'))
  }
  if (cue === 'turn') {
    return sentences(next, t('voice.pressStart'))
  }
  if (cue === 'start') {
    // After a break it was said when the break began: now the beep is enough.
    const announced =
      before.activity?.kind === 'rest' ||
      before.activity?.kind === 'ready' ||
      events.at(-1)?.type === 'phase'
    if (announced) {
      return null
    }

    // The same work again only needs its number; a station has its own name.
    const sameWork = before.activity !== null && stage.block?.kind !== 'circuit'
    return (sameWork ? roundText(stage, t) : null) ?? whatText(stage, t)
  }

  if (stage.clock?.kind !== 'rest') {
    return next
  }
  // The rest at the end of the last round has nothing after it.
  return stage.state === 'next' ? sentences(t('workout.rest'), next) : t('workout.rest')
}

/** Long work is told where it is at half its time, and one minute before its end. */
const MIN_HALFWAY_SECONDS = 240
const MIN_LAST_MINUTE_SECONDS = 120

/** Seconds of the one long stretch of work on the clock, or null for anything else. */
function longWorkSeconds(workout: ActiveWorkout): number | null {
  const { activity, routine } = workout
  if (activity?.kind === 'hold') {
    return activity.seconds
  }
  if (activity?.kind !== 'round' && activity?.kind !== 'block') {
    return null
  }

  const block = routine.blocks.find((item) => item.id === activity.blockId)
  switch (block?.kind) {
    case 'amrap':
      return activity.seconds
    case 'forTime':
      return block.timeCapSeconds
    case 'interval':
      return activity.kind === 'round' ? activity.seconds : null
    case 'sets':
      return block.exercise.target.metric === 'time' && !block.exercise.perSide
        ? activity.seconds
        : null
    default:
      return null
  }
}

/** What the voice says at a second of a countdown, or null. */
export function speechForSecond(
  workout: ActiveWorkout,
  cue: Cue | null,
  now: number,
  t: TFunction,
): string | null {
  if (cue === 'soon') {
    return t('voice.tenSeconds')
  }

  const total = longWorkSeconds(workout)
  if (total === null || workout.pausedAt !== null) {
    return null
  }

  const left = Math.ceil(activityRemaining(workout, now) ?? total - activitySeconds(workout, now))
  if (total >= MIN_HALFWAY_SECONDS && left === Math.floor(total / 2)) {
    return t('voice.halfway')
  }
  return total >= MIN_LAST_MINUTE_SECONDS && left === 60 ? t('voice.oneMinute') : null
}

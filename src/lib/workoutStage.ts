import type { TFunction } from 'i18next'
import {
  blockEntryKeys,
  blockEntryLengths,
  blockExercises,
  entryOccurrence,
  entrySide,
} from './blocks'
import { catalogIdForName, exerciseCatalogId, exerciseName } from './exerciseRef'
import { findExerciseAnimation } from './exerciseAnimation'
import { formatMetricValue } from './metrics'
import { blockRoundPhases, phaseCall, type RoundPhase } from './roundPhases'
import type { ActiveWorkout, Exercise, Routine, RoutineBlock, Side } from './routines'
import { formatWeight, type WeightUnit } from './units'
import type { WorkoutStep } from './workout'
import { activityRemaining, activitySeconds, blockSeconds, roundRestSeconds } from './workoutClock'

/** One moving figure on the workout screen, with what it stands for. */
export type StageItem = {
  id: string
  name: string
  /** Catalog entry with the figure; null for free text. */
  catalogId: string | null
  /** The prescription behind it; null for an interval, which only has a name. */
  exercise: Exercise | null
}

export type StageClock = {
  kind: 'rest' | 'getReady' | 'remaining' | 'elapsed'
  seconds: number
  /** False while it shows the length of something that waits for Start. */
  running: boolean
}

/** What the workout screen shows at a moment, readable from across the room. */
export type Stage = {
  /** `next` while resting or getting ready: the figure is already the one to prepare for. */
  state: 'now' | 'next' | 'done'
  block: RoutineBlock | null
  /** The step the screen is about, which a hold started elsewhere may move from the current one. */
  step: WorkoutStep | null
  /** One when the set or the clock says which; the whole list when the user picks the pace. */
  items: StageItem[]
  side: Side | null
  /** 1-based set or round, and how many there are. Null for a list or an AMRAP. */
  round: { number: number; total: number } | null
  clock: StageClock | null
  /** What a called-out round asks for after this. */
  nextPhase: RoundPhase | null
}

/** A round that runs on its own countdown: a timed circuit round, set or interval. */
export type TimedRound = {
  blockId: string
  /** Empty for an interval, whose rounds belong to the block. */
  exercises: Exercise[]
  roundIndex: number
  durationSeconds: number
  restAfterSeconds: number
  /** Exercises called out by the clock; null when the round runs at the user's pace. */
  phases: RoundPhase[] | null
}

/** Blocks done as one list against the clock: one Start, and one tap when it is finished. */
export function isListBlock(
  block: RoutineBlock | null | undefined,
): block is Extract<RoutineBlock, { kind: 'ladder' | 'forTime' }> {
  return block?.kind === 'ladder' || block?.kind === 'forTime'
}

export function blockOfStep(routine: Routine, step: WorkoutStep): RoutineBlock | null {
  return (
    routine.blocks.find(
      (block) =>
        block.id === step.key || blockExercises(block).some((exercise) => exercise.id === step.key),
    ) ?? null
  )
}

/** The timed round a step belongs to, or null when the user sets the pace. */
export function timedRoundOf(block: RoutineBlock | null, step: WorkoutStep): TimedRound | null {
  if (block?.kind === 'interval' && block.work.metric === 'time') {
    return {
      blockId: block.id,
      exercises: [],
      roundIndex: step.index,
      durationSeconds: block.work.value,
      restAfterSeconds: block.restSeconds,
      phases: null,
    }
  }

  const exercise = block ? blockExercises(block).find((item) => item.id === step.key) : undefined
  const durationSeconds =
    block?.kind === 'circuit'
      ? block.roundDurationSeconds
      : block?.kind === 'sets'
        ? block.setDurationSeconds
        : null
  if (!block || !exercise || durationSeconds === null) {
    return null
  }

  return {
    blockId: block.id,
    exercises: blockExercises(block),
    roundIndex: entryOccurrence(exercise, step.index),
    durationSeconds,
    restAfterSeconds:
      block.kind === 'circuit'
        ? block.restBetweenRoundsSeconds
        : block.kind === 'sets'
          ? block.restSeconds
          : 0,
    phases: blockRoundPhases(block),
  }
}

/** What comes after the work of `current`: a timed round or a list block covers many steps. */
export function stepAfter(
  routine: Routine,
  steps: WorkoutStep[],
  current: WorkoutStep | undefined,
  isDone: (step: WorkoutStep) => boolean,
): WorkoutStep | undefined {
  if (!current) {
    return undefined
  }

  const block = blockOfStep(routine, current)
  const round = timedRoundOf(block, current)
  return steps.slice(steps.indexOf(current) + 1).find((step) => {
    if (isDone(step)) {
      return false
    }
    if (block && isListBlock(block)) {
      return !blockEntryKeys(block).includes(step.key)
    }

    const inRound = round?.exercises.find((exercise) => exercise.id === step.key)
    return !inRound || entryOccurrence(inRound, step.index) !== round?.roundIndex
  })
}

function exerciseItem(exercise: Exercise, language: string): StageItem {
  return {
    id: exercise.id,
    name: exerciseName(exercise.ref, language),
    catalogId: exerciseCatalogId(exercise.ref),
    exercise,
  }
}

/** Everything a block asks for, with what is needed to show it. */
export function blockItems(block: RoutineBlock, language: string): StageItem[] {
  return block.kind === 'interval'
    ? [
        {
          id: block.id,
          name: block.name,
          catalogId: block.catalogId ?? catalogIdForName(block.name),
          exercise: null,
        },
      ]
    : blockExercises(block).map((exercise) => exerciseItem(exercise, language))
}

/** The exercises a step is about, before its clock says anything more precise. */
function itemsOf(block: RoutineBlock, step: WorkoutStep, language: string): StageItem[] {
  if (block.kind === 'interval') {
    return blockItems(block, language)
  }

  const exercises = blockExercises(block)
  const own = exercises.filter((exercise) => exercise.id === step.key)
  const round = timedRoundOf(block, step)
  const first = round?.phases?.[0]
  const shown = first
    ? [first.exercise]
    : round || own.length === 0 || isListBlock(block)
      ? exercises
      : own

  return shown.map((exercise) => exerciseItem(exercise, language))
}

function roundOf(block: RoutineBlock, step: WorkoutStep): Stage['round'] {
  switch (block.kind) {
    case 'sets':
      return { number: entryOccurrence(block.exercise, step.index) + 1, total: block.sets }
    case 'circuit': {
      const exercise = block.exercises.find((item) => item.id === step.key)
      return exercise
        ? { number: entryOccurrence(exercise, step.index) + 1, total: block.rounds }
        : null
    }
    case 'interval':
    case 'emom':
      return { number: step.index + 1, total: block.rounds }
    default:
      return null
  }
}

/** The clock of a block nobody has started, or that runs on its own. */
function blockClock(workout: ActiveWorkout, block: RoutineBlock, now: number): StageClock | null {
  const running = workout.activity?.kind === 'block' && workout.activity.blockId === block.id
  const elapsed = blockSeconds(workout, block.id, now)

  switch (block.kind) {
    case 'amrap':
      return {
        kind: 'remaining',
        seconds: Math.ceil(Math.max(0, block.durationSeconds - elapsed)),
        running,
      }
    case 'emom': {
      const total = block.rounds * block.everySeconds
      const left = elapsed >= total ? 0 : block.everySeconds - (elapsed % block.everySeconds)
      return { kind: 'remaining', seconds: Math.ceil(left), running }
    }
    case 'ladder':
    case 'forTime':
      return { kind: 'elapsed', seconds: Math.floor(elapsed), running }
    case 'interval':
      return block.work.metric === 'distance'
        ? { kind: 'elapsed', seconds: Math.floor(elapsed), running }
        : null
    default:
      return null
  }
}

/**
 * Works out what the workout screen shows: which figures move, what they are called and the one
 * clock that matters. While resting it is about what comes next, so there is time to set it up.
 */
export function workoutStage({
  workout,
  routine,
  steps,
  currentStep,
  nextStep,
  language,
  now,
}: {
  workout: ActiveWorkout
  /** The routine as the session runs it (`sessionRoutine`). */
  routine: Routine
  steps: WorkoutStep[]
  currentStep: WorkoutStep | undefined
  /** What follows the round or the block under way. */
  nextStep: WorkoutStep | undefined
  language: string
  now: number
}): Stage {
  const { activity } = workout

  const about = (step: WorkoutStep, block: RoutineBlock, state: 'now' | 'next'): Stage => {
    const round = timedRoundOf(block, step)
    // A round on one clock and a list cover both sides, unless the clock calls out each one.
    const wholeTarget = round !== null || isListBlock(block)
    return {
      state,
      block,
      step,
      items: itemsOf(block, step, language),
      side: wholeTarget ? (round?.phases?.[0]?.side ?? null) : step.side,
      round: roundOf(block, step),
      clock: null,
      nextPhase: null,
    }
  }

  const held =
    activity?.kind === 'hold'
      ? steps.find((step) => step.key === activity.key && step.index === activity.index)
      : undefined
  // A countdown into a hold is about that hold, which may not be the next set in order.
  const leadsTo = activity?.kind === 'ready' ? activity.then?.spec : undefined
  const coming =
    leadsTo?.kind === 'hold'
      ? steps.find((step) => step.key === leadsTo.key && step.index === leadsTo.index)
      : undefined
  const step = held ?? coming ?? currentStep
  const block = step ? blockOfStep(routine, step) : null
  if (!step || !block) {
    return {
      state: 'done',
      block: null,
      step: null,
      items: [],
      side: null,
      round: null,
      clock: null,
      nextPhase: null,
    }
  }

  const left = Math.ceil(activityRemaining(workout, now) ?? 0)
  // Done logged the round: its window is a rest now, and what comes is the next set.
  const roundRest = roundRestSeconds(workout, now)
  if (roundRest !== null) {
    return {
      ...about(step, block, 'next'),
      clock: { kind: 'rest', seconds: Math.ceil(roundRest), running: true },
    }
  }

  if (activity?.kind === 'rest' || activity?.kind === 'ready') {
    return {
      ...about(step, block, 'next'),
      clock: {
        kind: activity.kind === 'rest' ? 'rest' : 'getReady',
        seconds: left,
        running: true,
      },
    }
  }

  const stage = about(step, block, 'now')
  if (held) {
    return {
      ...stage,
      side: held.side,
      clock: { kind: 'remaining', seconds: left, running: true },
    }
  }

  const round = timedRoundOf(block, step)
  if (!round) {
    return { ...stage, clock: blockClock(workout, block, now) }
  }

  const running =
    activity?.kind === 'round' &&
    activity.blockId === round.blockId &&
    activity.roundIndex === round.roundIndex
  if (!running || !round.phases) {
    return {
      ...stage,
      clock: {
        kind: 'remaining',
        seconds: running ? left : round.durationSeconds,
        running,
      },
    }
  }

  const call = phaseCall(round.phases, activitySeconds(workout, now))
  if (call.kind === 'rest') {
    const nextBlock = nextStep ? blockOfStep(routine, nextStep) : null
    const after = nextStep && nextBlock ? about(nextStep, nextBlock, 'next') : stage
    return { ...after, clock: { kind: 'rest', seconds: left, running: true } }
  }

  return {
    ...stage,
    state: call.working ? 'now' : 'next',
    items: [exerciseItem(call.phase.exercise, language)],
    side: call.phase.side,
    clock: {
      kind: call.working ? 'remaining' : 'getReady',
      seconds: Math.ceil(call.secondsLeft),
      running: true,
    },
    nextPhase: call.next ?? null,
  }
}

/**
 * Entries of the one exercise on screen that its set or round covers: both sides when they share
 * the target. Empty for lists and for blocks that do not log each exercise.
 */
export function stageEntryIndexes({ block, items, round, side }: Stage): number[] {
  const exercise = items.length === 1 ? items[0]?.exercise : null
  if (!exercise || !round || (block?.kind !== 'sets' && block?.kind !== 'circuit')) {
    return []
  }

  return Array.from({ length: blockEntryLengths(block)[exercise.id] ?? 0 }, (_, index) => index)
    .filter((index) => entryOccurrence(exercise, index) === round.number - 1)
    .filter((index) => side === null || entrySide(exercise, index) === side)
}

/** What is on screen in words: the name, and the side, set or round and kind that go with it. */
export function stageWords(stage: Stage, t: TFunction): { title: string; detail: string } {
  const { block, items, round, side } = stage
  const single = items.length === 1 ? items[0] : undefined
  // A list is called by its kind; one exercise by its name, with the kind next to the round.
  const kind =
    block && block.kind !== 'sets' && block.kind !== 'interval' ? t(`workout.${block.kind}`) : null

  return {
    title: single?.name ?? kind ?? t('workout.allDone'),
    detail: [
      side ? t(`workout.sides.${side}`) : null,
      round
        ? `${t(block?.kind === 'sets' ? 'workout.set' : 'workout.round')} ${round.number} / ${round.total}`
        : null,
      single && block?.kind !== 'circuit' ? kind : null,
    ]
      .filter((text) => text !== null)
      .join(' · '),
  }
}

/** Whether there is anything to look at: a list always has its names. */
export function hasFigures({ items }: Stage): boolean {
  const [first] = items
  return (
    items.length > 1 ||
    Boolean(first?.catalogId && findExerciseAnimation(first.catalogId) !== undefined)
  )
}

/** "12 reps · 16 kg": what an exercise asks for, in one line. */
export function targetText(
  exercise: Exercise,
  t: TFunction,
  unit: WeightUnit,
  {
    side = null,
    hideValue = false,
    short = false,
  }: {
    /** The side being worked, which makes "per side" redundant. */
    side?: Side | null
    /** In a ladder the scheme sets the reps, not the target of the exercise. */
    hideValue?: boolean
    /** "×12" for "12 reps": under a small figure the words would take its place. */
    short?: boolean
  } = {},
): string {
  const { metric, value, weightKg } = exercise.target

  return [
    hideValue
      ? null
      : metric === 'reps'
        ? short
          ? `×${value}`
          : t('workout.repCount', { count: value })
        : formatMetricValue(metric, value),
    exercise.perSide && side === null ? t('routines.perSide') : null,
    weightKg === null ? null : `${formatWeight(weightKg, unit)} ${unit}`,
  ]
    .filter(Boolean)
    .join(' · ')
}

import type { TFunction } from 'i18next'
import type { Block, Exercise, Target } from './blockModel'
import { formatRounds, isSetsBlock, targetForRound } from './blockHelpers'
import { blockPreset } from './blockPreset'
import { exerciseCatalogId, exerciseName } from './exerciseRef'
import { findExerciseAnimation } from './exerciseAnimation'
import { withHoldTime } from './exerciseAmount'
import type { Performance } from './character/performance'
import { formatAmount } from './metrics'
import type { Side } from './routines'
import type { Run } from './runState'
import {
  blockOfSegment,
  compiledRun,
  currentSegment,
  elapsedSeconds,
  followingWork,
  leadRemaining,
  remainingSeconds,
  runPhase,
  segmentDone,
} from './runTimeline'
import type { Segment } from './segment'
import { stagePerformance } from './stagePerformance'
import { formatWeight, type WeightUnit } from './units'
import type { WorkoutStep } from './workout'

/** One moving figure on the workout screen, with what it stands for. */
export type StageItem = {
  id: string
  name: string
  /** Catalog entry with the figure; null for free text. */
  catalogId: string | null
  /** The prescription behind it. */
  exercise: Exercise
  /** What it asks for in the round on screen. */
  target: Target
  /** Its targets change from round to round, so one of them says little of the whole. */
  varies: boolean
}

export type StageClock = {
  kind: 'rest' | 'getReady' | 'remaining' | 'elapsed'
  seconds: number
  /** False while it shows the length of something that waits for Start. */
  running: boolean
}

/** The work after the one on screen: what a rest or a station change leads to. */
export type StageNext = {
  segment: Segment
  items: StageItem[]
  side: Side | null
}

/** What the workout screen shows at a moment, readable from across the room. */
export type Stage = {
  /** `next` while resting or getting ready: the figure is already the one to prepare for. */
  state: 'now' | 'next' | 'done'
  block: Block | null
  /** The work the screen is about: the current one, or the one that a rest or countdown leads to. */
  segment: Segment | null
  /** The first entry of that work not done; null for work without entries (an AMRAP). */
  step: WorkoutStep | null
  /** One when the work says which; the whole list when the user picks the pace. */
  items: StageItem[]
  side: Side | null
  /** 1-based set or round counted through the repeats, and how many there are. Null for a list or an AMRAP. */
  round: { number: number; total: number } | null
  clock: StageClock | null
  /** What the figure does now. Null for a list, whose figures only loop. */
  performance: Performance | null
  /** What follows that work, when there is something. */
  next: StageNext | null
}

const DONE: Stage = {
  state: 'done',
  block: null,
  segment: null,
  step: null,
  items: [],
  side: null,
  round: null,
  clock: null,
  performance: null,
  next: null,
}

/** A block done as one list against the clock: one Start, and one tap when it is finished. */
export function isListBlock(block: Block | null | undefined): boolean {
  return block?.format.kind === 'forTime'
}

function varies(exercise: Exercise): boolean {
  return exercise.targets.some(
    (target) => JSON.stringify(target.value) !== JSON.stringify(exercise.targets[0]?.value),
  )
}

function exerciseItem(
  block: Block,
  prescribed: Exercise,
  round: number,
  language: string,
): StageItem {
  const exercise = withHoldTime(block, prescribed)
  return {
    id: exercise.id,
    name: exerciseName(exercise.ref, language),
    catalogId: exerciseCatalogId(exercise.ref),
    exercise,
    target: targetForRound(exercise, round),
    varies: varies(exercise),
  }
}

/** Everything a block asks for, with what is needed to show it. */
export function blockItems(block: Block, language: string): StageItem[] {
  return block.exercises.map((exercise) => exerciseItem(block, exercise, 0, language))
}

function itemsOf(block: Block, segment: Segment, language: string): StageItem[] {
  return segment.exerciseIds.flatMap((id) => {
    const exercise = block.exercises.find((item) => item.id === id)
    return exercise ? [exerciseItem(block, exercise, segment.round, language)] : []
  })
}

function roundOf(block: Block, segment: Segment): Stage['round'] {
  const rounds = formatRounds(block.format)
  if (rounds === null || block.format.kind === 'forTime') {
    return null
  }

  return {
    number: segment.repeat * rounds + segment.round + 1,
    total: rounds * block.repeat.times,
  }
}

function stepOf(run: Run, segment: Segment, steps: WorkoutStep[]): WorkoutStep | null {
  const logs = segment.logs
  const open = logs.find((log) => run.entries[log.exerciseId]?.[log.index]?.done !== true)
  const log = open ?? logs[0]
  return log
    ? (steps.find((step) => step.key === log.exerciseId && step.index === log.index) ?? null)
    : null
}

/** The work not done that comes after `segment` in the timeline. */
function workAfter(run: Run, segment: Segment): Segment | null {
  const { timeline, indexOf } = compiledRun(run)
  const from = (indexOf.get(segment.id) ?? -1) + 1
  return (
    timeline.slice(from).find((item) => item.role === 'work' && !segmentDone(run, item)) ?? null
  )
}

function nextOf(run: Run, about: Segment | null, language: string): StageNext | null {
  const segment = about ? workAfter(run, about) : null
  const block = segment ? blockOfSegment(run, segment) : undefined
  return segment && block
    ? { segment, items: itemsOf(block, segment, language), side: segment.side }
    : null
}

/** The clock of work: what is left of a clock, or what has run of a stopwatch. */
function workClock(run: Run, segment: Segment, now: number, running: boolean): StageClock | null {
  if (segment.ends.by === 'clock') {
    return {
      kind: 'remaining',
      seconds: Math.ceil(running ? (remainingSeconds(run, now) ?? 0) : segment.ends.seconds),
      running,
    }
  }

  return segment.stopwatch
    ? { kind: 'elapsed', seconds: Math.floor(running ? elapsedSeconds(run, now) : 0), running }
    : null
}

/**
 * Works out what the workout screen shows from the run: which figures move, what they are
 * called and the one clock that matters. While resting or getting ready it is about what comes
 * next, so there is time to set it up.
 */
export function workoutStage({
  run,
  steps,
  language,
  now,
}: {
  run: Run
  /** The steps of the run (`workoutSteps`). */
  steps: WorkoutStep[]
  language: string
  now: number
}): Stage {
  const phase = runPhase(run, now)
  const current = currentSegment(run)
  if (phase === 'done' || !current) {
    return DONE
  }

  // Work is about itself, unless its rest began (Done in a window). Anything else leads to work.
  const resting = phase === 'rest' || phase === 'ready'
  const about = current.role === 'work' && phase !== 'rest' ? current : followingWork(run)
  const block = about ? blockOfSegment(run, about) : undefined
  const next = nextOf(run, about, language)
  if (!about || !block) {
    return {
      ...DONE,
      state: 'next',
      clock: phase === 'rest' ? clockOf(run, current, phase, now) : null,
    }
  }

  const items = itemsOf(block, about, language)
  const [single] = items
  return {
    state: resting ? 'next' : 'now',
    block,
    segment: about,
    step: stepOf(run, about, steps),
    items,
    side: about.side,
    round: roundOf(block, about),
    clock: clockOf(run, about, phase, now),
    performance:
      single && items.length === 1
        ? stagePerformance(run, about, single.exercise, single.target, now)
        : null,
    next,
  }
}

function clockOf(
  run: Run,
  about: Segment,
  phase: ReturnType<typeof runPhase>,
  now: number,
): StageClock | null {
  switch (phase) {
    case 'ready':
      return {
        kind: 'getReady',
        seconds: Math.ceil(leadRemaining(run, now) ?? remainingSeconds(run, now) ?? 0),
        running: true,
      }
    case 'rest':
      return { kind: 'rest', seconds: Math.ceil(remainingSeconds(run, now) ?? 0), running: true }
    case 'work':
      return workClock(run, about, now, true)
    default:
      // Waiting for Start: the length of what is to come, not running.
      return about.role === 'work' ? workClock(run, about, now, false) : null
  }
}

/**
 * Entries of the one exercise on screen that its work covers: both sides when they share the
 * target. Empty for lists and for work that has no exercise of its own.
 */
export function stageEntryIndexes({ segment, items }: Stage): number[] {
  const exercise = items.length === 1 ? items[0] : undefined
  if (!segment || !exercise) {
    return []
  }

  return segment.logs.filter((log) => log.exerciseId === exercise.id).map((log) => log.index)
}

/** What a block is called when it is more than the sets of one exercise: null otherwise. */
export function blockKind(block: Block, t: (key: string) => string): string | null {
  switch (blockPreset(block)) {
    case 'amrap':
      return t('workout.amrap')
    case 'forTime':
      return t('workout.forTime')
    case 'ladder':
      return t('workout.ladder')
    case 'emom':
      return t('workout.emom')
    case 'circuit':
      return t('workout.circuit')
    case 'sets':
    case 'interval':
      return null
  }
}

/** What is on screen in words: the name, and the side, set or round and kind that go with it. */
export function stageWords(stage: Stage, t: TFunction): { title: string; detail: string } {
  const { block, items, round, side } = stage
  const single = items.length === 1 ? items[0] : undefined
  // A list is called by its kind; one exercise by its name, with the kind next to the round.
  const kind = block ? blockKind(block, t) : null
  const sets = block !== null && isSetsBlock(block)

  return {
    title: single?.name ?? kind ?? t('workout.allDone'),
    detail: [
      side ? t(`workout.sides.${side}`) : null,
      round
        ? `${t(sets ? 'workout.set' : 'workout.round')} ${round.number} / ${round.total}`
        : null,
      single && block?.exercises.length === 1 ? kind : null,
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

/** "12 reps · 16 kg · RPE 8": what an exercise asks for in a round, in one line. */
export function targetText(
  exercise: Exercise,
  t: TFunction,
  unit: WeightUnit,
  {
    round = 0,
    side = null,
    hideValue = false,
    short = false,
  }: {
    /** The round (0-based) whose target is meant. */
    round?: number
    /** The side being worked, which makes "per side" redundant. */
    side?: Side | null
    /** When the amount changes from round to round, one of them says little. */
    hideValue?: boolean
    /** "×12" for "12 reps": under a small figure the words would take its place. */
    short?: boolean
  } = {},
): string {
  const { metric, value, weightKg, rpe } = targetForRound(exercise, round)
  const amount = formatAmount(metric, value)
  const text =
    value === null
      ? null
      : metric !== 'reps'
        ? amount
        : short
          ? `×${amount}`
          : typeof value === 'number'
            ? t('workout.repCount', { count: value })
            : t('workout.repsAmount', { amount })

  return [
    hideValue ? null : text,
    exercise.sides !== 'together' && side === null ? t('routines.perSide') : null,
    weightKg === null ? null : `${formatWeight(weightKg, unit)} ${unit}`,
    rpe === null || short ? null : t('workout.targetEffort', { value: rpe }),
  ]
    .filter(Boolean)
    .join(' · ')
}

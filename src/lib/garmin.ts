import type { Block, Exercise, Target } from './blockModel'
import {
  SIDE_CHANGE_SECONDS,
  amountTop,
  assertNever,
  blockIsEmpty,
  restAfterRound,
  targetForRound,
  workSecondsOf,
} from './blockHelpers'
import { blockPreset } from './blockPreset'
import { isClockHold } from './editorBlock'
import { exerciseAmount } from './exerciseAmount'
import { exerciseDescription, exerciseName, resolveSides } from './exerciseRef'
import {
  FitEncoder,
  fitBaseType,
  fitInvalid,
  fitTimestamp,
  type FitField,
  type FitValue,
} from './fit'
import { formatAmount } from './metrics'
import type { Routine, Side } from './routines'

/** One step of a Garmin workout, in user units: seconds, meters, reps or kcal. */
export type GarminDuration =
  | {
      type: 'time' | 'distance' | 'reps' | 'calories'
      value: number
    }
  /** Goes on until the lap button is pressed: an amount that is as much as possible. */
  | { type: 'open'; value: 0 }

export type GarminStep =
  | {
      kind: 'step'
      name: string
      notes?: string
      duration: GarminDuration
      intensity: 'active' | 'rest'
      weightKg?: number | null
    }
  | { kind: 'repeat'; from: number; repetitions: number }

/** What a target asks for as a step: the top of a range, and the lap button when it is open. */
function durationFromTarget(target: Target): GarminDuration {
  const value = amountTop(target.value)
  if (value === null) {
    return { type: 'open', value: 0 }
  }

  switch (target.metric) {
    case 'reps':
      return { type: 'reps', value }
    case 'time':
      return { type: 'time', value }
    case 'distance':
      return { type: 'distance', value }
    case 'calories':
      return { type: 'calories', value }
    default:
      return assertNever(target.metric)
  }
}

function exerciseStep(
  exercise: Exercise,
  target: Target,
  side: Side | null,
  language: string,
): Extract<GarminStep, { kind: 'step' }> {
  const name = exerciseName(exercise.ref, language)
  return {
    kind: 'step',
    name: side ? `${name} · ${side === 'left' ? 'L' : 'R'}` : name,
    notes: exerciseDescription(exercise.ref, language) || undefined,
    duration: durationFromTarget(target),
    intensity: 'active',
    weightKg: target.weightKg,
  }
}

/** One step per exercise, or one per side for unilateral work. */
function exerciseSteps(exercise: Exercise, round: number, language: string): GarminStep[] {
  const target = targetForRound(exercise, round)
  if (resolveSides(exercise) === 'together') {
    return [exerciseStep(exercise, target, null, language)]
  }

  return [
    exerciseStep(exercise, target, 'left', language),
    exerciseStep(exercise, target, 'right', language),
  ]
}

function restStep(seconds: number): GarminStep {
  return {
    kind: 'step',
    name: '',
    duration: { type: 'time', value: seconds },
    intensity: 'rest',
  }
}

function repeatStep(from: number, repetitions: number): GarminStep {
  return { kind: 'repeat', from, repetitions }
}

/** What to do in a step that runs on time, which would not show the targets otherwise. */
function exerciseNotes(
  block: Block,
  exercises: Exercise[],
  round: number,
  language: string,
): string {
  return exercises
    .map((exercise) => {
      const { metric, value } = targetForRound(exercise, round)
      const name = exerciseName(exercise.ref, language)
      // A hold on a clock is as long as the clock says.
      const amount = isClockHold(block.format, exercise)
        ? formatAmount('time', exerciseAmount(block, exercise))
        : value === null
          ? ''
          : formatAmount(metric, value)
      return `${amount ? `${amount} ` : ''}${name}${resolveSides(exercise) === 'together' ? '' : ' (L/R)'}`
    })
    .join(' · ')
}

/** A step of the clock, which ends by itself after `seconds`. */
function clockStep(
  name: string,
  seconds: number,
  rest: Pick<Extract<GarminStep, { kind: 'step' }>, 'notes' | 'weightKg'> = {},
): Extract<GarminStep, { kind: 'step' }> {
  return {
    kind: 'step',
    name,
    duration: { type: 'time', value: seconds },
    intensity: 'active',
    ...rest,
  }
}

/** A clock step for one exercise alone, which says what it is and what it is done with. */
function singleClockStep(
  block: Block,
  exercise: Exercise,
  round: number,
  seconds: number,
  language: string,
): GarminStep {
  return clockStep(exerciseNotes(block, [exercise], round, language), seconds, {
    notes: exerciseDescription(exercise.ref, language) || undefined,
    weightKg: targetForRound(exercise, round).weightKg,
  })
}

/**
 * The rounds of a block: its steps once and a repeat step, or each round on its own when the
 * targets change by round, as a repeat step would do the same one every time.
 */
function roundSteps(
  block: Block,
  start: number,
  rounds: number,
  steps: (round: number) => GarminStep[],
): GarminStep[] {
  if (rounds <= 1) {
    return steps(0)
  }

  return block.exercises.some((exercise) => exercise.targets.length > 1)
    ? Array.from({ length: rounds }, (_, round) => steps(round)).flat()
    : [...steps(0), repeatStep(start, rounds)]
}

/** The steps of the format, once. */
function formatSteps(block: Block, start: number, language: string): GarminStep[] {
  const { format, exercises } = block

  switch (format.kind) {
    case 'untilDone':
      return roundSteps(block, start, format.rounds, (round) => {
        const steps = exercises.flatMap((exercise, index) => [
          ...exerciseSteps(exercise, round, language),
          ...(index < exercises.length - 1 && format.restBetweenExercises > 0
            ? [restStep(format.restBetweenExercises)]
            : []),
        ])
        return format.restBetweenRounds > 0 ? [...steps, restStep(format.restBetweenRounds)] : steps
      })
    case 'timed':
      return roundSteps(block, start, format.rounds, (round) => {
        const steps = exercises.flatMap((exercise, index) => {
          // Both sides in one step, as the clock changes between them.
          const inTurn = resolveSides(exercise) === 'inTurn'
          const seconds =
            workSecondsOf(format, exercise) * (inTurn ? 2 : 1) + (inTurn ? SIDE_CHANGE_SECONDS : 0)
          const work =
            exercises.length === 1
              ? singleClockStep(block, exercise, round, seconds, language)
              : clockStep(exerciseNotes(block, [exercise], round, language), seconds)
          return [
            work,
            ...(index < exercises.length - 1 && format.restSeconds > 0
              ? [restStep(format.restSeconds)]
              : []),
          ]
        })
        const rest = restAfterRound(format)
        return rest > 0 ? [...steps, restStep(rest)] : steps
      })
    case 'every':
      return roundSteps(block, start, format.rounds, (round) => {
        const emom = blockPreset(block) === 'emom'
        const groups = format.per === 'round' ? [exercises] : exercises.map((item) => [item])
        const windows = groups.map((group) => {
          const [only] = group
          if (emom) {
            return clockStep('EMOM', format.seconds, {
              notes: exerciseNotes(block, group, round, language),
            })
          }
          return group.length === 1 && only
            ? singleClockStep(block, only, round, format.seconds, language)
            : clockStep(exerciseNotes(block, group, round, language), format.seconds)
        })
        return format.restBetweenRounds > 0
          ? [...windows, restStep(format.restBetweenRounds)]
          : windows
      })
    case 'amrap':
      return [
        clockStep('AMRAP', format.seconds, { notes: exerciseNotes(block, exercises, 0, language) }),
      ]
    case 'forTime':
      return roundSteps(block, start, format.rounds, (round) =>
        exercises.flatMap((exercise) => exerciseSteps(exercise, round, language)),
      )
    default:
      return assertNever(format)
  }
}

/**
 * Steps for one block. `start` is the block's first step index in the workout,
 * which repeat steps refer back to.
 */
function blockSteps(block: Block, start: number, language: string): GarminStep[] {
  const { times, restSeconds } = block.repeat
  const once = formatSteps(block, start, language)
  if (times <= 1) {
    return once
  }

  // Two repeat steps from the same step would not nest: every repeat is written out.
  if (once.some((step) => step.kind === 'repeat')) {
    const steps: GarminStep[] = []
    for (let repeat = 0; repeat < times; repeat += 1) {
      steps.push(...formatSteps(block, start + steps.length, language))
      if (repeat < times - 1 && restSeconds > 0) {
        steps.push(restStep(restSeconds))
      }
    }
    return steps
  }

  return [...once, ...(restSeconds > 0 ? [restStep(restSeconds)] : []), repeatStep(start, times)]
}

/** Flattens a routine into Garmin workout steps, in order. */
export function garminWorkoutSteps(routine: Routine, language: string): GarminStep[] {
  const steps: GarminStep[] = []
  for (const block of routine.blocks) {
    if (blockIsEmpty(block)) {
      continue
    }
    steps.push(...blockSteps(block, steps.length, language))
  }
  return steps
}

export function garminWorkoutFilename(routine: Routine): string {
  const name = routine.name.trim().replace(/[\\/:*?"<>|]+/g, '-')
  return `${name || 'gimlagun-workout'}.fit`
}

/* Encoding */

const FILE_ID_FIELDS: FitField[] = [
  { num: 0, size: 1, baseType: fitBaseType.enum },
  { num: 1, size: 2, baseType: fitBaseType.uint16 },
  { num: 4, size: 4, baseType: fitBaseType.uint32 },
]

const WORKOUT_FIELDS: FitField[] = [
  { num: 4, size: 1, baseType: fitBaseType.enum },
  { num: 6, size: 2, baseType: fitBaseType.uint16 },
  { num: 8, size: 48, baseType: fitBaseType.string },
]

const WORKOUT_STEP_FIELDS: FitField[] = [
  { num: 254, size: 2, baseType: fitBaseType.uint16 },
  { num: 0, size: 48, baseType: fitBaseType.string },
  { num: 1, size: 1, baseType: fitBaseType.enum },
  { num: 2, size: 4, baseType: fitBaseType.uint32 },
  { num: 3, size: 1, baseType: fitBaseType.enum },
  { num: 4, size: 4, baseType: fitBaseType.uint32 },
  { num: 7, size: 1, baseType: fitBaseType.enum },
  { num: 8, size: 96, baseType: fitBaseType.string },
  { num: 10, size: 2, baseType: fitBaseType.uint16 },
  { num: 11, size: 2, baseType: fitBaseType.uint16 },
  { num: 12, size: 2, baseType: fitBaseType.uint16 },
  { num: 13, size: 2, baseType: fitBaseType.uint16 },
]

// FIT profile values (see the `file`, `sport`, `intensity`, `wkt_step_duration`,
// `wkt_step_target` and `fit_base_unit` enums).
const FILE_WORKOUT = 5
const MANUFACTURER_DEVELOPMENT = 255
const SPORT_TRAINING = 10
const TARGET_OPEN = 2
const WEIGHT_DISPLAY_UNIT_KG = 1

const DURATION_TYPE = {
  time: 0,
  distance: 1,
  calories: 4,
  open: 5,
  reps: 29,
} as const

const REPEAT_UNTIL_STEPS_COMPLETE = 6

const INTENSITY = { active: 0, rest: 1 } as const

function durationValue(duration: GarminDuration): number {
  switch (duration.type) {
    case 'time':
      return Math.round(duration.value * 1000) // FIT stores milliseconds
    case 'distance':
      return Math.round(duration.value * 100) // FIT stores centimeters
    case 'reps':
    case 'calories':
      return duration.value
    case 'open':
      return 0
  }
}

function stepValues(step: GarminStep, index: number): FitValue[] {
  if (step.kind === 'repeat') {
    return [
      index,
      '',
      REPEAT_UNTIL_STEPS_COMPLETE,
      step.from,
      TARGET_OPEN,
      step.repetitions,
      fitInvalid.enum, // intensity is undefined for repeat steps
      '',
      fitInvalid.uint16,
      fitInvalid.uint16,
      fitInvalid.uint16,
      fitInvalid.uint16,
    ]
  }

  const weightKg = step.weightKg ?? null

  return [
    index,
    step.name,
    DURATION_TYPE[step.duration.type],
    durationValue(step.duration),
    TARGET_OPEN,
    fitInvalid.uint32,
    INTENSITY[step.intensity],
    step.notes ?? '',
    fitInvalid.uint16,
    fitInvalid.uint16,
    weightKg === null ? fitInvalid.uint16 : Math.round(weightKg * 100),
    weightKg === null ? fitInvalid.uint16 : WEIGHT_DISPLAY_UNIT_KG,
  ]
}

/** Encodes a routine as a FIT workout file Garmin Connect can import. */
export function encodeGarminWorkout(
  routine: Routine,
  language: string,
  createdAt = new Date(),
): Uint8Array {
  const steps = garminWorkoutSteps(routine, language)
  if (steps.length === 0) {
    throw new Error('Routine has no steps to export')
  }

  const encoder = new FitEncoder()

  const fileId = encoder.define(0, FILE_ID_FIELDS)
  encoder.write(fileId, [FILE_WORKOUT, MANUFACTURER_DEVELOPMENT, fitTimestamp(createdAt)])

  const workout = encoder.define(26, WORKOUT_FIELDS)
  encoder.write(workout, [SPORT_TRAINING, steps.length, routine.name])

  const workoutStep = encoder.define(27, WORKOUT_STEP_FIELDS)
  steps.forEach((step, index) => encoder.write(workoutStep, stepValues(step, index)))

  return encoder.finish()
}

/** Downloads the routine as a .fit file. Returns false when there is nothing to export. */
export function downloadGarminWorkout(
  routine: Routine,
  language: string,
  createdAt = new Date(),
): boolean {
  if (garminWorkoutSteps(routine, language).length === 0) {
    return false
  }

  const blob = new Blob([encodeGarminWorkout(routine, language, createdAt)], {
    type: 'application/octet-stream',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = garminWorkoutFilename(routine)
  document.body.append(anchor)
  anchor.click()
  anchor.remove()

  URL.revokeObjectURL(url)
  return true
}

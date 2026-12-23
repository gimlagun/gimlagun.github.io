import { assertNever, blockIsEmpty } from './blocks'
import { exerciseDescription, exerciseName } from './exerciseRef'
import {
  FitEncoder,
  fitBaseType,
  fitInvalid,
  fitTimestamp,
  type FitField,
  type FitValue,
} from './fit'
import { formatMetricValue } from './metrics'
import type { Exercise, Routine, RoutineBlock, Side, Target } from './routines'

/** One step of a Garmin workout, in user units: seconds, meters, reps or kcal. */
export type GarminDuration = {
  type: 'time' | 'distance' | 'reps' | 'calories'
  value: number
}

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

function durationFromTarget(target: Target): GarminDuration {
  switch (target.metric) {
    case 'reps':
      return { type: 'reps', value: target.value }
    case 'time':
      return { type: 'time', value: target.value }
    case 'distance':
      return { type: 'distance', value: target.value }
    case 'calories':
      return { type: 'calories', value: target.value }
    default:
      return assertNever(target.metric)
  }
}

function exerciseStep(
  exercise: Exercise,
  side: Side | null,
  language: string,
): Extract<GarminStep, { kind: 'step' }> {
  const name = exerciseName(exercise.ref, language)
  return {
    kind: 'step',
    name: side ? `${name} · ${side === 'left' ? 'L' : 'R'}` : name,
    notes: exerciseDescription(exercise.ref, language) || undefined,
    duration: durationFromTarget(exercise.target),
    intensity: 'active',
    weightKg: exercise.target.weightKg,
  }
}

/** One step per exercise, or one per side for unilateral work. */
function exerciseSteps(exercise: Exercise, language: string): GarminStep[] {
  if (!exercise.perSide) {
    return [exerciseStep(exercise, null, language)]
  }

  return [exerciseStep(exercise, 'left', language), exerciseStep(exercise, 'right', language)]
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
function exerciseNotes(exercises: Exercise[], language: string): string {
  return exercises
    .map(({ ref, target, perSide }) => {
      const amount = formatMetricValue(target.metric, target.value)
      return `${amount} ${exerciseName(ref, language)}${perSide ? ' (L/R)' : ''}`
    })
    .join(' · ')
}

/**
 * Steps for one block. `start` is the block's first step index in the workout,
 * which repeat steps refer back to.
 */
function blockSteps(block: RoutineBlock, start: number, language: string): GarminStep[] {
  switch (block.kind) {
    case 'sets': {
      // The clock of a timed set covers both sides, so it is one step.
      const steps: GarminStep[] =
        block.setDurationSeconds !== null
          ? [
              {
                ...exerciseStep(block.exercise, null, language),
                name: exerciseNotes([block.exercise], language),
                duration: { type: 'time', value: block.setDurationSeconds },
              },
            ]
          : exerciseSteps(block.exercise, language)
      if (block.restSeconds > 0) {
        steps.push(restStep(block.restSeconds))
      }
      if (block.sets > 1) {
        steps.push(repeatStep(start, block.sets))
      }
      return steps
    }
    case 'circuit': {
      if (block.roundDurationSeconds !== null) {
        const steps: GarminStep[] = [
          {
            kind: 'step',
            name: exerciseNotes(block.exercises, language),
            duration: { type: 'time', value: block.roundDurationSeconds },
            intensity: 'active',
          },
        ]
        if (block.restBetweenRoundsSeconds > 0) {
          steps.push(restStep(block.restBetweenRoundsSeconds))
        }
        if (block.rounds > 1) {
          steps.push(repeatStep(start, block.rounds))
        }
        return steps
      }

      const steps: GarminStep[] = []
      block.exercises.forEach((exercise, index) => {
        steps.push(...exerciseSteps(exercise, language))
        const isLast = index === block.exercises.length - 1
        if (!isLast && block.restBetweenExercisesSeconds > 0) {
          steps.push(restStep(block.restBetweenExercisesSeconds))
        }
      })
      if (block.restBetweenRoundsSeconds > 0) {
        steps.push(restStep(block.restBetweenRoundsSeconds))
      }
      if (block.rounds > 1) {
        steps.push(repeatStep(start, block.rounds))
      }
      return steps
    }
    case 'interval': {
      const steps: GarminStep[] = [
        {
          kind: 'step',
          name: block.name,
          duration:
            block.work.metric === 'time'
              ? { type: 'time', value: block.work.value }
              : { type: 'distance', value: block.work.value },
          intensity: 'active',
        },
      ]
      if (block.restSeconds > 0) {
        steps.push(restStep(block.restSeconds))
      }
      if (block.rounds > 1) {
        steps.push(repeatStep(start, block.rounds))
      }
      return steps
    }
    case 'amrap':
      return [
        {
          kind: 'step',
          name: 'AMRAP',
          notes: exerciseNotes(block.exercises, language),
          duration: { type: 'time', value: block.durationSeconds },
          intensity: 'active',
        },
      ]
    case 'emom': {
      const steps: GarminStep[] = [
        {
          kind: 'step',
          name: 'EMOM',
          notes: exerciseNotes(block.exercises, language),
          duration: { type: 'time', value: block.everySeconds },
          intensity: 'active',
        },
      ]
      if (block.rounds > 1) {
        steps.push(repeatStep(start, block.rounds))
      }
      return steps
    }
    case 'ladder': {
      const steps: GarminStep[] = []
      for (const value of block.scheme) {
        for (const exercise of block.exercises) {
          steps.push(
            ...exerciseSteps({ ...exercise, target: { ...exercise.target, value } }, language),
          )
        }
      }
      return steps
    }
    case 'forTime': {
      const steps: GarminStep[] = block.exercises.flatMap((exercise) =>
        exerciseSteps(exercise, language),
      )
      if (block.rounds > 1) {
        steps.push(repeatStep(start, block.rounds))
      }
      return steps
    }
    default:
      return assertNever(block)
  }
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

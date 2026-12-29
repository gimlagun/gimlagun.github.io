// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format } from '@/lib/blockModel'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { fitCrc16, fitTimestamp } from '@/lib/fit'
import { encodeGarminWorkout, garminWorkoutFilename, garminWorkoutSteps } from '@/lib/garmin'
import { customExerciseRef, type Routine } from '@/lib/routines'

function routineWith(blocks: Routine['blocks']): Routine {
  return {
    id: 'routine-1',
    name: 'Push day',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const benchPress = createExercise({
  ref: customExerciseRef('Bench press', 'Pause at the chest.'),
  targets: [createTarget({ metric: 'reps', value: 8, weightKg: 60 })],
})

const untilDone = (rounds: number, restBetweenRounds: number): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds,
})

const blockOf = (format: Format, ...exercises: Exercise[]): Block =>
  createBlock(format, { exercises })

const setsRoutine = routineWith([blockOf(untilDone(3, 90), benchPress)])

describe('garminWorkoutSteps', () => {
  it('turns a sets block into a set, a rest and a repeat step', () => {
    expect(garminWorkoutSteps(setsRoutine, 'en')).toEqual([
      {
        kind: 'step',
        name: 'Bench press',
        notes: 'Pause at the chest.',
        duration: { type: 'reps', value: 8 },
        intensity: 'active',
        weightKg: 60,
      },
      {
        kind: 'step',
        name: '',
        duration: { type: 'time', value: 90 },
        intensity: 'rest',
      },
      { kind: 'repeat', from: 0, repetitions: 3 },
    ])
  })

  it('points repeat steps at the start of their own block', () => {
    const routine = routineWith([
      blockOf(untilDone(2, 60), benchPress),
      blockOf(
        untilDone(4, 60),
        createExercise({
          ref: customExerciseRef('Row'),
          targets: [createTarget({ metric: 'distance', value: 400 })],
        }),
      ),
    ])

    const steps = garminWorkoutSteps(routine, 'en')

    expect(steps).toHaveLength(6)
    expect(steps[2]).toEqual({ kind: 'repeat', from: 0, repetitions: 2 })
    expect(steps[3]).toMatchObject({ kind: 'step', duration: { type: 'distance', value: 400 } })
    expect(steps[5]).toEqual({ kind: 'repeat', from: 3, repetitions: 4 })
  })

  it('exports one step per side for unilateral exercises', () => {
    const routine = routineWith([
      blockOf(
        untilDone(2, 0),
        createExercise({
          ref: customExerciseRef('Split squat'),
          sides: 'inTurn',
          targets: [createTarget({ metric: 'reps', value: 8 })],
        }),
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toEqual([
      {
        kind: 'step',
        name: 'Split squat · L',
        notes: undefined,
        duration: { type: 'reps', value: 8 },
        intensity: 'active',
        weightKg: null,
      },
      {
        kind: 'step',
        name: 'Split squat · R',
        notes: undefined,
        duration: { type: 'reps', value: 8 },
        intensity: 'active',
        weightKg: null,
      },
      { kind: 'repeat', from: 0, repetitions: 2 },
    ])
  })

  it('exports a timed set as one step that names the target and covers both sides', () => {
    const routine = routineWith([
      blockOf(
        { kind: 'every', rounds: 2, seconds: 135, per: 'round', restBetweenRounds: 0 },
        createExercise({
          ref: customExerciseRef('Split squat'),
          sides: 'inTurn',
          targets: [createTarget({ metric: 'reps', value: 8, weightKg: 10 })],
        }),
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toEqual([
      {
        kind: 'step',
        name: '8 Split squat (L/R)',
        notes: undefined,
        duration: { type: 'time', value: 135 },
        intensity: 'active',
        weightKg: 10,
      },
      { kind: 'repeat', from: 0, repetitions: 2 },
    ])
  })

  it('gives each ladder rung its own reps', () => {
    const routine = routineWith([
      blockOf(
        { kind: 'forTime', rounds: 2, capSeconds: null },
        {
          ...benchPress,
          targets: [5, 3].map((value) => createTarget({ metric: 'reps', value })),
        },
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { duration: { type: 'reps', value: 5 } },
      { duration: { type: 'reps', value: 3 } },
    ])
  })

  it('skips blocks with no exercises', () => {
    const routine = routineWith([
      blockOf(untilDone(1, 0), createExercise()),
      blockOf(untilDone(2, 0)),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toHaveLength(1)
  })

  it('exports the top of a range and the lap button for an open amount', () => {
    const routine = routineWith([
      blockOf(
        untilDone(1, 0),
        createExercise({
          ref: customExerciseRef('Chin-up'),
          targets: [createTarget({ value: { min: 5, max: 8 } })],
        }),
        createExercise({
          ref: customExerciseRef('Plank'),
          targets: [createTarget({ metric: 'time', value: null })],
        }),
        createExercise({
          ref: customExerciseRef('Dip'),
          targets: [createTarget({ value: { min: 5, max: null } })],
        }),
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { duration: { type: 'reps', value: 8 } },
      { duration: { type: 'open', value: 0 } },
      { duration: { type: 'reps', value: 5 } },
    ])
  })

  it('writes a step for every round when the targets change by round', () => {
    const routine = routineWith([
      blockOf(untilDone(3, 120), {
        ...benchPress,
        targets: [
          createTarget({ value: 5, weightKg: 80 }),
          createTarget({ value: 3, weightKg: 90 }),
          createTarget({ value: 1, weightKg: 100 }),
        ],
      }),
    ])

    const steps = garminWorkoutSteps(routine, 'en')
    expect(steps.filter((step) => step.kind === 'repeat')).toEqual([])
    expect(
      steps.filter((step) => step.kind === 'step' && step.intensity === 'active'),
    ).toMatchObject([
      { duration: { type: 'reps', value: 5 }, weightKg: 80 },
      { duration: { type: 'reps', value: 3 }, weightKg: 90 },
      { duration: { type: 'reps', value: 1 }, weightKg: 100 },
    ])
  })

  it('repeats a whole block with a repeat step after the rest between repeats', () => {
    const routine = routineWith([
      createBlock(untilDone(1, 0), {
        exercises: [benchPress],
        repeat: { times: 3, restSeconds: 45 },
      }),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { kind: 'step', duration: { type: 'reps' } },
      { kind: 'step', intensity: 'rest', duration: { type: 'time', value: 45 } },
      { kind: 'repeat', from: 0, repetitions: 3 },
    ])
  })

  it('writes a block with rounds inside a repeat once for each repeat', () => {
    const routine = routineWith([
      createBlock(untilDone(2, 30), {
        exercises: [benchPress],
        repeat: { times: 2, restSeconds: 0 },
      }),
    ])

    const steps = garminWorkoutSteps(routine, 'en')
    expect(steps.filter((step) => step.kind === 'repeat')).toEqual([
      { kind: 'repeat', from: 0, repetitions: 2 },
      { kind: 'repeat', from: 3, repetitions: 2 },
    ])
  })

  it('gives each station of a timed circuit its own step on the clock', () => {
    const routine = routineWith([
      blockOf(
        { kind: 'timed', rounds: 2, workSeconds: 30, restSeconds: 10, restBetweenRounds: 60 },
        createExercise({
          ref: customExerciseRef('Plank'),
          targets: [createTarget({ metric: 'time', value: null })],
        }),
        createExercise({ ref: customExerciseRef('Burpee'), workSeconds: 20 }),
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { name: '30 s Plank', duration: { type: 'time', value: 30 } },
      { intensity: 'rest', duration: { type: 'time', value: 10 } },
      { name: '10 Burpee', duration: { type: 'time', value: 20 } },
      { intensity: 'rest', duration: { type: 'time', value: 60 } },
      { kind: 'repeat', from: 0, repetitions: 2 },
    ])
  })

  it('names an EMOM, and the exercises it asks for in its notes', () => {
    const routine = routineWith([
      blockOf(
        { kind: 'every', rounds: 5, seconds: 60, per: 'round', restBetweenRounds: 0 },
        benchPress,
        createExercise({ ref: customExerciseRef('Burpee') }),
      ),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { name: 'EMOM', notes: '8 Bench press · 10 Burpee', duration: { type: 'time', value: 60 } },
      { kind: 'repeat', from: 0, repetitions: 5 },
    ])
  })
})

describe('garminWorkoutFilename', () => {
  it('keeps the routine name and strips unsafe characters', () => {
    expect(garminWorkoutFilename(setsRoutine)).toBe('Push day.fit')
    expect(garminWorkoutFilename({ ...setsRoutine, name: 'A/B: push?' })).toBe('A-B- push-.fit')
  })
})

describe('fit encoding', () => {
  it('counts FIT timestamps from 1989-12-31', () => {
    expect(fitTimestamp(new Date('2000-01-01T00:00:00Z'))).toBe(315619200)
  })

  it('writes a valid header, CRCs and every workout message', () => {
    const bytes = encodeGarminWorkout(setsRoutine, 'en', new Date('2026-01-02T03:04:05Z'))

    expect(bytes[0]).toBe(14)
    expect(String.fromCharCode(...bytes.subarray(8, 12))).toBe('.FIT')

    const dataSize = readUint(bytes.subarray(4, 8))
    expect(bytes).toHaveLength(14 + dataSize + 2)

    const headerCrc = readUint(bytes.subarray(12, 14))
    expect(fitCrc16(bytes.subarray(0, 12))).toBe(headerCrc)

    const fileCrc = readUint(bytes.subarray(bytes.length - 2))
    expect(fitCrc16(bytes.subarray(0, bytes.length - 2))).toBe(fileCrc)

    const messages = decodeFit(bytes)

    const fileId = messages.find((message) => message.globalNum === 0)
    expect(fileId?.values.get(0)).toBe(5) // workout
    expect(fileId?.values.get(1)).toBe(255) // development

    const workout = messages.find((message) => message.globalNum === 26)
    expect(workout?.values.get(4)).toBe(10) // training
    expect(workout?.values.get(6)).toBe(3) // num_valid_steps
    expect(workout?.values.get(8)).toBe('Push day')

    const steps = messages.filter((message) => message.globalNum === 27)
    expect(steps).toHaveLength(3)

    expect(steps[0]?.values.get(1)).toBe(29) // reps
    expect(steps[0]?.values.get(2)).toBe(8)
    expect(steps[0]?.values.get(12)).toBe(6000) // 60 kg in hundredths
    expect(steps[0]?.values.get(13)).toBe(1) // kilograms

    expect(steps[1]?.values.get(2)).toBe(90000) // 90 s in milliseconds

    expect(steps[2]?.values.get(1)).toBe(6) // repeat until steps complete
    expect(steps[2]?.values.get(2)).toBe(0) // back to step 0
    expect(steps[2]?.values.get(4)).toBe(3) // three repetitions
  })

  it('stores distance in centimeters', () => {
    const routine = routineWith([
      blockOf(
        untilDone(1, 0),
        createExercise({
          ref: customExerciseRef('Row'),
          targets: [createTarget({ metric: 'distance', value: 400 })],
        }),
      ),
    ])

    const steps = decodeFit(
      encodeGarminWorkout(routine, 'en', new Date('2026-01-02T03:04:05Z')),
    ).filter((message) => message.globalNum === 27)

    expect(steps[0]?.values.get(1)).toBe(1) // distance
    expect(steps[0]?.values.get(2)).toBe(40000) // 400 m in centimeters
  })
})

type FieldDef = { num: number; size: number; baseType: number }
type DecodedMessage = { globalNum: number; values: Map<number, number | string> }

function readUint(bytes: Uint8Array): number {
  let value = 0
  for (let index = bytes.length - 1; index >= 0; index -= 1) {
    value = value * 256 + (bytes[index] ?? 0)
  }
  return value
}

function decodeString(bytes: Uint8Array): string {
  const end = bytes.indexOf(0)
  return new TextDecoder().decode(end === -1 ? bytes : bytes.subarray(0, end))
}

/** Tiny FIT reader: enough to walk the definitions and messages this app writes. */
function decodeFit(bytes: Uint8Array): DecodedMessage[] {
  const dataSize = readUint(bytes.subarray(4, 8))
  const end = 14 + dataSize
  const definitions = new Map<number, { globalNum: number; fields: FieldDef[] }>()
  const messages: DecodedMessage[] = []
  let offset = 14

  while (offset < end) {
    const header = bytes[offset] ?? 0
    offset += 1
    const local = header & 0x0f

    if (header & 0x40) {
      offset += 2 // reserved + architecture (little endian)
      const globalNum = (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8)
      offset += 2
      const fieldCount = bytes[offset] ?? 0
      offset += 1
      const fields: FieldDef[] = []
      for (let index = 0; index < fieldCount; index += 1) {
        fields.push({
          num: bytes[offset] ?? 0,
          size: bytes[offset + 1] ?? 0,
          baseType: bytes[offset + 2] ?? 0,
        })
        offset += 3
      }
      definitions.set(local, { globalNum, fields })
      continue
    }

    const definition = definitions.get(local)
    if (!definition) {
      throw new Error(`No definition for local message ${local}`)
    }

    const values = new Map<number, number | string>()
    for (const field of definition.fields) {
      const raw = bytes.subarray(offset, offset + field.size)
      offset += field.size
      values.set(field.num, field.baseType === 0x07 ? decodeString(raw) : readUint(raw))
    }
    messages.push({ globalNum: definition.globalNum, values })
  }

  return messages
}

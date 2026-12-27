// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createCircuitBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from '@/lib/blocks'
import { fitCrc16, fitTimestamp } from '@/lib/fit'
import { encodeGarminWorkout, garminWorkoutFilename, garminWorkoutSteps } from '@/lib/garmin'
import { createExercise, customExerciseRef, type Routine } from '@/lib/routines'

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
  target: { metric: 'reps', value: 8, weightKg: 60 },
})

const setsRoutine = routineWith([
  createSetsBlock({ exercise: benchPress, sets: 3, restSeconds: 90 }),
])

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
      createSetsBlock({ exercise: benchPress, sets: 2, restSeconds: 60 }),
      createIntervalBlock({ rounds: 4, work: { metric: 'distance', value: 400 }, restSeconds: 60 }),
    ])

    const steps = garminWorkoutSteps(routine, 'en')

    expect(steps).toHaveLength(6)
    expect(steps[2]).toEqual({ kind: 'repeat', from: 0, repetitions: 2 })
    expect(steps[3]).toMatchObject({ kind: 'step', duration: { type: 'distance', value: 400 } })
    expect(steps[5]).toEqual({ kind: 'repeat', from: 3, repetitions: 4 })
  })

  it('exports one step per side for unilateral exercises', () => {
    const routine = routineWith([
      createSetsBlock({
        exercise: createExercise({
          ref: customExerciseRef('Split squat'),
          perSide: true,
          target: { metric: 'reps', value: 8, weightKg: null },
        }),
        sets: 2,
        restSeconds: 0,
      }),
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
      createSetsBlock({
        exercise: createExercise({
          ref: customExerciseRef('Split squat'),
          perSide: true,
          target: { metric: 'reps', value: 8, weightKg: 10 },
        }),
        sets: 2,
        restSeconds: 0,
        setDurationSeconds: 135,
      }),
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
    const routine = routineWith([createLadderBlock({ exercises: [benchPress], scheme: [5, 3] })])

    expect(garminWorkoutSteps(routine, 'en')).toMatchObject([
      { duration: { type: 'reps', value: 5 } },
      { duration: { type: 'reps', value: 3 } },
    ])
  })

  it('skips blocks with no exercises', () => {
    const routine = routineWith([
      createSetsBlock({ exercise: createExercise(), sets: 1, restSeconds: 0 }),
      createCircuitBlock({ exercises: [], rounds: 2 }),
    ])

    expect(garminWorkoutSteps(routine, 'en')).toHaveLength(1)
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
      createIntervalBlock({ rounds: 1, work: { metric: 'distance', value: 400 }, restSeconds: 0 }),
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

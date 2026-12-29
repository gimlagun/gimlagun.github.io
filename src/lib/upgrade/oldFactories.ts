import { createId } from '../routines'
import { customExerciseRef } from '../routines'
import type {
  AmrapBlock,
  CircuitBlock,
  EmomBlock,
  Exercise,
  ForTimeBlock,
  IntervalBlock,
  LadderBlock,
  SetsBlock,
} from './oldModel'

/** Builders of old blocks, for the tests of the conversion. */

export function createExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: createId(),
    ref: customExerciseRef(),
    target: { metric: 'reps', value: 10, weightKg: null },
    perSide: false,
    ...overrides,
  }
}

export function createSetsBlock(overrides: Partial<Omit<SetsBlock, 'kind'>> = {}): SetsBlock {
  return {
    id: createId(),
    kind: 'sets',
    exercise: createExercise(),
    warmup: [],
    sets: 3,
    restSeconds: 90,
    setDurationSeconds: null,
    ...overrides,
  }
}

export function createCircuitBlock(
  overrides: Partial<Omit<CircuitBlock, 'kind'>> = {},
): CircuitBlock {
  return {
    id: createId(),
    kind: 'circuit',
    exercises: [createExercise()],
    rounds: 3,
    restBetweenExercisesSeconds: 0,
    restBetweenRoundsSeconds: 90,
    roundDurationSeconds: null,
    ...overrides,
  }
}

export function createIntervalBlock(
  overrides: Partial<Omit<IntervalBlock, 'kind'>> = {},
): IntervalBlock {
  return {
    id: createId(),
    kind: 'interval',
    name: '',
    rounds: 8,
    work: { metric: 'time', value: 60 },
    restSeconds: 60,
    ...overrides,
  }
}

export function createAmrapBlock(overrides: Partial<Omit<AmrapBlock, 'kind'>> = {}): AmrapBlock {
  return {
    id: createId(),
    kind: 'amrap',
    exercises: [createExercise()],
    durationSeconds: 720,
    ...overrides,
  }
}

export function createEmomBlock(overrides: Partial<Omit<EmomBlock, 'kind'>> = {}): EmomBlock {
  return {
    id: createId(),
    kind: 'emom',
    exercises: [createExercise()],
    rounds: 10,
    everySeconds: 60,
    ...overrides,
  }
}

export function createLadderBlock(overrides: Partial<Omit<LadderBlock, 'kind'>> = {}): LadderBlock {
  return {
    id: createId(),
    kind: 'ladder',
    exercises: [createExercise()],
    scheme: [21, 15, 9],
    ...overrides,
  }
}

export function createForTimeBlock(
  overrides: Partial<Omit<ForTimeBlock, 'kind'>> = {},
): ForTimeBlock {
  return {
    id: createId(),
    kind: 'forTime',
    exercises: [createExercise()],
    rounds: 1,
    timeCapSeconds: null,
    ...overrides,
  }
}

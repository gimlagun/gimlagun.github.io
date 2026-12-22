import {
  createExercise,
  createId,
  type AmrapBlock,
  type CircuitBlock,
  type EmomBlock,
  type Exercise,
  type ForTimeBlock,
  type IntervalBlock,
  type LadderBlock,
  type Routine,
  type RoutineBlock,
  type SetsBlock,
  type WorkoutSession,
} from './routines'

export type BlockKind = RoutineBlock['kind']

type BlockOf<K extends BlockKind> = Extract<RoutineBlock, { kind: K }>

/**
 * Per-kind behavior. Adding a member to `RoutineBlock` fails the type check
 * below until it has a spec, and every helper here goes through the map.
 */
type BlockSpec<K extends BlockKind> = {
  create: () => BlockOf<K>
  exercises: (block: BlockOf<K>) => Exercise[]
  /** How many times each entry of `entryKeys` is performed. */
  occurrences: (block: BlockOf<K>) => number
  /** Storage keys for live entries: exercise ids, or the block id for open formats. */
  entryKeys: (block: BlockOf<K>) => string[]
  totalEntries: (block: BlockOf<K>) => number
}

type BlockSpecMap = { [K in BlockKind]: BlockSpec<K> }

export function createSetsBlock(overrides: Partial<Omit<SetsBlock, 'kind'>> = {}): SetsBlock {
  return {
    id: createId(),
    kind: 'sets',
    exercise: createExercise(),
    sets: 3,
    restSeconds: 90,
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

export const blockSpecs: BlockSpecMap = {
  sets: {
    create: createSetsBlock,
    exercises: (block) => [block.exercise],
    occurrences: (block) => block.sets,
    entryKeys: (block) => [block.exercise.id],
    totalEntries: (block) => block.sets,
  },
  circuit: {
    create: createCircuitBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.rounds * block.exercises.length,
  },
  interval: {
    create: createIntervalBlock,
    exercises: () => [],
    occurrences: (block) => block.rounds,
    entryKeys: (block) => [block.id],
    totalEntries: (block) => block.rounds,
  },
  amrap: {
    create: createAmrapBlock,
    exercises: (block) => block.exercises,
    occurrences: () => 0,
    entryKeys: (block) => [block.id],
    totalEntries: () => 0,
  },
  emom: {
    create: createEmomBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => [block.id],
    totalEntries: (block) => block.rounds * block.exercises.length,
  },
  ladder: {
    create: createLadderBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.scheme.length,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.scheme.length * block.exercises.length,
  },
  forTime: {
    create: createForTimeBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.rounds * block.exercises.length,
  },
}

export const blockKindIds = Object.keys(blockSpecs) as BlockKind[]

export function isBlockKind(value: unknown): value is BlockKind {
  return typeof value === 'string' && value in blockSpecs
}

/** Widened spec so callers can dispatch on a block without narrowing its kind first. */
type AnyBlockSpec = {
  create: () => RoutineBlock
  exercises: (block: RoutineBlock) => Exercise[]
  occurrences: (block: RoutineBlock) => number
  entryKeys: (block: RoutineBlock) => string[]
  totalEntries: (block: RoutineBlock) => number
}

function blockSpec(block: RoutineBlock): AnyBlockSpec {
  return blockSpecs[block.kind] as AnyBlockSpec
}

export function blockExercises(block: RoutineBlock): Exercise[] {
  return blockSpec(block).exercises(block)
}

export function blockOccurrences(block: RoutineBlock): number {
  return blockSpec(block).occurrences(block)
}

export function blockEntryKeys(block: RoutineBlock): string[] {
  return blockSpec(block).entryKeys(block)
}

export function blockTotalEntries(block: RoutineBlock): number {
  return blockSpec(block).totalEntries(block)
}

export function blockIsEmpty(block: RoutineBlock): boolean {
  return block.kind !== 'interval' && blockExercises(block).length === 0
}

export function routineExerciseCount(routine: Pick<Routine, 'blocks'>): number {
  return routine.blocks.reduce(
    (sum, block) => sum + (block.kind === 'interval' ? 1 : blockExercises(block).length),
    0,
  )
}

function totalSetsOf(blocks: RoutineBlock[]): number {
  return blocks.reduce((sum, block) => sum + blockTotalEntries(block), 0)
}

export function routineTotalSets(routine: Pick<Routine, 'blocks'>): number {
  return totalSetsOf(routine.blocks)
}

export function sessionTotalSets(session: WorkoutSession): number {
  return totalSetsOf(session.prescription)
}

/** Exhaustiveness guard: a new union member turns the call site into a type error. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`)
}

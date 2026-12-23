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
  type Metric,
  type Routine,
  type RoutineBlock,
  type SetsBlock,
  type Side,
  type Target,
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
  /** Rough seconds the block takes, for the routine time estimate. */
  estimatedSeconds: (block: BlockOf<K>) => number
}

/**
 * Assumed seconds of work per unit for targets without a clock. A rep or a
 * calorie takes about three seconds; distance is counted at a 5:00 min/km pace.
 */
const secondsPerUnit: Record<Exclude<Metric, 'time'>, number> = {
  reps: 3,
  distance: 0.3,
  calories: 3,
}

/** Seconds of work a target asks for, assuming a pace when it is not timed. */
export function targetSeconds(target: Pick<Target, 'metric' | 'value'>): number {
  return target.metric === 'time' ? target.value : target.value * secondsPerUnit[target.metric]
}

function exercisesSeconds(exercises: Exercise[]): number {
  return exercises.reduce(
    (sum, exercise) => sum + targetSeconds(exercise.target) * exerciseSides(exercise),
    0,
  )
}

/** Entries one exercise produces per occurrence: two when the target is per side. */
export function exerciseSides(exercise: Pick<Exercise, 'perSide'>): number {
  return exercise.perSide ? 2 : 1
}

/** Side of the entry at `index`, alternating left/right for per-side work. */
export function entrySide(exercise: Pick<Exercise, 'perSide'>, index: number): Side | null {
  if (!exercise.perSide) {
    return null
  }

  return index % 2 === 0 ? 'left' : 'right'
}

/** The set or round the entry at `index` belongs to. */
export function entryOccurrence(exercise: Pick<Exercise, 'perSide'>, index: number): number {
  return Math.floor(index / exerciseSides(exercise))
}

/** Work units one occurrence of a block covers: one per exercise and side. */
export function blockSideUnits(block: RoutineBlock): number {
  return blockExercises(block).reduce((sum, exercise) => sum + exerciseSides(exercise), 0)
}

type BlockSpecMap = { [K in BlockKind]: BlockSpec<K> }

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

export const blockSpecs: BlockSpecMap = {
  sets: {
    create: createSetsBlock,
    exercises: (block) => [block.exercise],
    occurrences: (block) => block.sets,
    entryKeys: (block) => [block.exercise.id],
    totalEntries: (block) => block.sets * exerciseSides(block.exercise),
    estimatedSeconds: (block) =>
      block.warmup.reduce(
        (sum, set) =>
          sum + targetSeconds({ metric: block.exercise.target.metric, value: set.value }),
        0,
      ) +
      block.sets *
        exerciseSides(block.exercise) *
        (block.setDurationSeconds ?? targetSeconds(block.exercise.target)) +
      Math.max(0, block.sets - 1) * block.restSeconds,
  },
  circuit: {
    create: createCircuitBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.rounds * blockSideUnits(block),
    estimatedSeconds: (block) => {
      if (block.roundDurationSeconds !== null) {
        return (
          block.rounds * block.roundDurationSeconds +
          Math.max(0, block.rounds - 1) * block.restBetweenRoundsSeconds
        )
      }

      const perRound =
        exercisesSeconds(block.exercises) +
        Math.max(0, block.exercises.length - 1) * block.restBetweenExercisesSeconds

      return (
        perRound * block.rounds + Math.max(0, block.rounds - 1) * block.restBetweenRoundsSeconds
      )
    },
  },
  interval: {
    create: createIntervalBlock,
    exercises: () => [],
    occurrences: (block) => block.rounds,
    entryKeys: (block) => [block.id],
    totalEntries: (block) => block.rounds,
    estimatedSeconds: (block) =>
      block.rounds * targetSeconds(block.work) + Math.max(0, block.rounds - 1) * block.restSeconds,
  },
  amrap: {
    create: createAmrapBlock,
    exercises: (block) => block.exercises,
    occurrences: () => 0,
    entryKeys: (block) => [block.id],
    totalEntries: () => 0,
    estimatedSeconds: (block) => block.durationSeconds,
  },
  emom: {
    create: createEmomBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => [block.id],
    totalEntries: (block) => block.rounds * blockSideUnits(block),
    estimatedSeconds: (block) => block.rounds * block.everySeconds,
  },
  ladder: {
    create: createLadderBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.scheme.length,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.scheme.length * blockSideUnits(block),
    estimatedSeconds: (block) =>
      block.scheme.reduce(
        (sum, value) =>
          sum +
          block.exercises.reduce(
            (roundSum, exercise) =>
              roundSum +
              targetSeconds({ metric: exercise.target.metric, value }) * exerciseSides(exercise),
            0,
          ),
        0,
      ),
  },
  forTime: {
    create: createForTimeBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.rounds * blockSideUnits(block),
    estimatedSeconds: (block) => {
      const seconds = block.rounds * exercisesSeconds(block.exercises)
      return block.timeCapSeconds !== null ? Math.min(seconds, block.timeCapSeconds) : seconds
    },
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
  estimatedSeconds: (block: RoutineBlock) => number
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

/**
 * Fixed entry count per storage key. Empty for AMRAP, whose rounds are open.
 * Per-side exercises get one entry per side.
 */
export function blockEntryLengths(block: RoutineBlock): Record<string, number> {
  if (block.kind === 'interval' || block.kind === 'emom') {
    return { [block.id]: block.rounds }
  }

  if (block.kind === 'amrap') {
    return {}
  }

  return Object.fromEntries(
    blockExercises(block).map((exercise) => [
      exercise.id,
      blockOccurrences(block) * exerciseSides(exercise),
    ]),
  )
}

export function blockTotalEntries(block: RoutineBlock): number {
  return blockSpec(block).totalEntries(block)
}

export function blockEstimatedSeconds(block: RoutineBlock): number {
  return blockSpec(block).estimatedSeconds(block)
}

/** Rough time a routine takes, including prescribed rest between work. */
export function routineEstimatedSeconds(routine: Pick<Routine, 'blocks'>): number {
  return routine.blocks.reduce((sum, block) => sum + blockEstimatedSeconds(block), 0)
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

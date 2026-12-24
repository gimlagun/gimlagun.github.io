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
import { catalogExercise } from './exerciseRef'
import type { EquipmentId } from '@/data/exercises'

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
 * The time estimate is deliberately conservative, so a routine fits the time a
 * user picks it for. A rep or a calorie takes about four seconds; distance uses
 * the catalog pace of the exercise, or a 6:00 min/km run when there is none.
 */
const secondsPerUnit: Record<Exclude<Metric, 'time' | 'distance'>, number> = {
  reps: 4,
  calories: 4,
}

/** Pace for distance work without a catalog pace, such as distance intervals. */
export const defaultSecondsPerMeter = 0.36

/** Unracking, setting up and logging each set. */
const setSetupSeconds = 15

/** Rest and setup after each warm-up set. */
const warmupSetOverheadSeconds = 75

/** Moving between exercises of a round, even when no rest is prescribed. */
const minTransitionSeconds = 10

/** Catching breath between the rungs of a ladder. */
const ladderRungRestSeconds = 30

/** Setting up each block: loading a bar, moving to a station, starting a timer. */
export const blockChangeoverSeconds = 60

/** Shortest pause before a block that starts on its own, enough to see what comes next. */
const minBlockLeadInSeconds = 10

/** Seconds of work a target asks for, assuming a pace when it is not timed. */
export function targetSeconds(
  target: Pick<Target, 'metric' | 'value'>,
  secondsPerMeter = defaultSecondsPerMeter,
): number {
  switch (target.metric) {
    case 'time':
      return target.value
    case 'distance':
      return target.value * secondsPerMeter
    default:
      return target.value * secondsPerUnit[target.metric]
  }
}

function exercisePace(exercise: Pick<Exercise, 'ref'>): number {
  return catalogExercise(exercise.ref)?.paceSecondsPerMeter ?? defaultSecondsPerMeter
}

/** Seconds of work one occurrence of an exercise takes, both sides included. */
export function exerciseSeconds(
  exercise: Exercise,
  target: Pick<Target, 'metric' | 'value'> = exercise.target,
): number {
  return targetSeconds(target, exercisePace(exercise)) * exerciseSides(exercise)
}

function exercisesSeconds(exercises: Exercise[]): number {
  return exercises.reduce((sum, exercise) => sum + exerciseSeconds(exercise), 0)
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

/**
 * Rest after logging the entry at `index` of `key`: an exercise id, or the block id for an
 * interval. Zero where the next entry follows at once (the first side, a timed round).
 */
export function entryRestSeconds(block: RoutineBlock, key: string, index: number): number {
  switch (block.kind) {
    case 'sets':
      return block.setDurationSeconds !== null || entrySide(block.exercise, index) === 'left'
        ? 0
        : block.restSeconds
    case 'circuit': {
      const exerciseIndex = block.exercises.findIndex((exercise) => exercise.id === key)
      const exercise = block.exercises[exerciseIndex]
      if (!exercise || block.roundDurationSeconds !== null) {
        return 0
      }
      if (exerciseSides(exercise) === 2 && index % 2 === 0) {
        return 0
      }

      return exerciseIndex === block.exercises.length - 1
        ? block.restBetweenRoundsSeconds
        : block.restBetweenExercisesSeconds
    }
    case 'interval':
      return block.restSeconds
    default:
      return 0
  }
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
    estimatedSeconds: (block) => {
      const { exercise } = block
      const warmup = block.warmup.reduce(
        (sum, set) =>
          sum +
          targetSeconds(
            { metric: exercise.target.metric, value: set.value },
            exercisePace(exercise),
          ) +
          warmupSetOverheadSeconds,
        0,
      )
      // The clock of a timed set covers both sides, and the next set follows it directly.
      const perSet = block.setDurationSeconds ?? exerciseSeconds(exercise) + setSetupSeconds

      return warmup + block.sets * perSet + Math.max(0, block.sets - 1) * block.restSeconds
    },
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
        Math.max(0, block.exercises.length - 1) *
          Math.max(minTransitionSeconds, block.restBetweenExercisesSeconds)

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
              roundSum + exerciseSeconds(exercise, { metric: exercise.target.metric, value }),
            0,
          ),
        0,
      ) +
      Math.max(0, block.scheme.length - 1) * ladderRungRestSeconds,
  },
  forTime: {
    create: createForTimeBlock,
    exercises: (block) => block.exercises,
    occurrences: (block) => block.rounds,
    entryKeys: (block) => block.exercises.map((exercise) => exercise.id),
    totalEntries: (block) => block.rounds * blockSideUnits(block),
    // The cap is the conservative bound: plan for the time the block may take.
    estimatedSeconds: (block) =>
      block.timeCapSeconds ?? block.rounds * exercisesSeconds(block.exercises),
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

/** Time left on the clock of the last timed set or round once its work is done. */
function lastWindowSlack(block: RoutineBlock): number {
  if (block.kind === 'sets' && block.setDurationSeconds !== null) {
    return Math.max(0, block.setDurationSeconds - exerciseSeconds(block.exercise))
  }

  if (block.kind === 'circuit' && block.roundDurationSeconds !== null) {
    const work = blockEstimatedSeconds({ ...block, rounds: 1, roundDurationSeconds: null })
    return Math.max(0, block.roundDurationSeconds - work)
  }

  if (block.kind === 'emom') {
    return Math.max(0, block.everySeconds - exercisesSeconds(block.exercises))
  }

  return 0
}

/** Time to change to the next block, starting in the time left on this one's clock. */
function changeoverSeconds(block: RoutineBlock): number {
  return Math.max(0, blockChangeoverSeconds - lastWindowSlack(block))
}

/** Equipment that has to be loaded, or that is a different station for every exercise. */
const setUpEquipment: readonly EquipmentId[] = ['barbell', 'cable', 'machine']

/** Catalog equipment of a block, without bodyweight. Custom exercises and intervals have none. */
export function blockEquipment(block: RoutineBlock): EquipmentId[] {
  const equipment = blockExercises(block).flatMap(
    (exercise) => catalogExercise(exercise.ref)?.equipment ?? [],
  )
  return [...new Set(equipment)].filter((id) => id !== 'bodyweight')
}

/** Whether every round of the block starts and ends by the clock, with nothing to tap. */
function runsOnTheClock(block: RoutineBlock): boolean {
  switch (block.kind) {
    case 'sets':
      return block.setDurationSeconds !== null
    case 'circuit':
      return block.roundDurationSeconds !== null
    case 'interval':
      return block.work.metric === 'time'
    case 'emom':
      return true
    default:
      return false
  }
}

/**
 * Seconds until `next` starts on its own after `previous`, or null when it waits for a
 * tap: there is equipment to fetch or load, a warm-up to do, or a block without a clock.
 */
export function blockTransitionSeconds(previous: RoutineBlock, next: RoutineBlock): number | null {
  if (!runsOnTheClock(previous) || !runsOnTheClock(next)) {
    return null
  }

  const leadIn = Math.max(minBlockLeadInSeconds, changeoverSeconds(previous))

  if (next.kind === 'interval' || previous.kind === 'interval') {
    // An interval does not say what it needs, so only another interval follows it unasked.
    return next.kind === previous.kind ? leadIn : null
  }

  if (next.kind === 'sets' && next.warmup.length > 0) {
    return null
  }

  if (blockExercises(next).some((exercise) => !catalogExercise(exercise.ref))) {
    return null
  }

  const atHand = blockEquipment(previous)
  const ready = blockEquipment(next).every(
    (id) => atHand.includes(id) && !setUpEquipment.includes(id),
  )
  return ready ? leadIn : null
}

/**
 * Conservative time a routine takes: work, prescribed rest, set setup and a
 * changeover per block, which starts in the time left on a timed block's clock.
 */
export function routineEstimatedSeconds(routine: Pick<Routine, 'blocks'>): number {
  return routine.blocks.reduce((sum, block, index) => {
    const next = routine.blocks[index + 1]
    const leadIn = next ? blockTransitionSeconds(block, next) : null

    return sum + blockEstimatedSeconds(block) + (leadIn ?? changeoverSeconds(block))
  }, 0)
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

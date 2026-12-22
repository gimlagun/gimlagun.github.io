import { readJson, removeStored, writeJson } from './storage'

export type Metric = 'reps' | 'time' | 'distance' | 'calories'

/** What a set asks for: value is reps, seconds, meters or kcal depending on metric. */
export type Target = {
  metric: Metric
  value: number
  weightKg: number | null
}

export type Exercise = {
  id: string
  name: string
  description: string
  /** Stable link to the catalog entry this exercise came from, if any. */
  catalogId: string | null
  target: Target
}

export type SetsBlock = {
  id: string
  kind: 'sets'
  exercise: Exercise
  sets: number
  restSeconds: number
}

export type CircuitBlock = {
  id: string
  kind: 'circuit'
  exercises: Exercise[]
  rounds: number
  restBetweenExercisesSeconds: number
  restBetweenRoundsSeconds: number
  roundDurationSeconds: number | null
}

export type IntervalWork = {
  metric: 'time' | 'distance'
  value: number
}

export type IntervalBlock = {
  id: string
  kind: 'interval'
  name: string
  rounds: number
  work: IntervalWork
  restSeconds: number
}

export type AmrapBlock = {
  id: string
  kind: 'amrap'
  exercises: Exercise[]
  durationSeconds: number
}

export type EmomBlock = {
  id: string
  kind: 'emom'
  exercises: Exercise[]
  rounds: number
  everySeconds: number
}

export type LadderBlock = {
  id: string
  kind: 'ladder'
  exercises: Exercise[]
  scheme: number[]
}

export type ForTimeBlock = {
  id: string
  kind: 'forTime'
  exercises: Exercise[]
  rounds: number
  timeCapSeconds: number | null
}

export type RoutineBlock =
  SetsBlock | CircuitBlock | IntervalBlock | AmrapBlock | EmomBlock | LadderBlock | ForTimeBlock

export type Routine = {
  id: string
  name: string
  description: string
  sport?: string
  blocks: RoutineBlock[]
  createdAt: string
  updatedAt: string
}

export type RoutineInput = Pick<Routine, 'name' | 'description' | 'blocks'>

/** Live, editable state for one set while a workout is in progress. */
export type SetEntry = {
  value: number | null
  weightKg: number | null
  done: boolean
  completedAt: number | null
}

export type Actual = {
  value: number | null
  weightKg: number | null
}

/** One completed unit of work, whatever block produced it. */
export type PerformedItem = {
  blockId: string
  exerciseName: string
  roundIndex: number
  setIndex: number
  target: Target
  actual: Actual
  completedAt: string
}

export type WorkoutSession = {
  id: string
  routineId: string
  routineName: string
  startedAt: string
  finishedAt: string
  durationSeconds: number
  prescription: RoutineBlock[]
  items: PerformedItem[]
}

export type StoredTimer = {
  startedAt: number | null
  elapsed: number
}

export type RoundTimer = {
  blockId: string
  roundIndex: number
  endsAt: number
}

export type ActiveWorkout = {
  routineId: string
  startedAt: number
  entries: Record<string, SetEntry[]>
  restEndsAt: number | null
  workEndsAt: number | null
  roundTimer: RoundTimer | null
  blockTimers: Record<string, StoredTimer>
}

const ROUTINES_KEY = 'routines'
const SESSIONS_KEY = 'sessions'
const ACTIVE_WORKOUT_KEY = 'active-workout'

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: createId(),
    name: '',
    description: '',
    catalogId: null,
    target: { metric: 'reps', value: 10, weightKg: null },
    ...overrides,
  }
}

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

export function blockExercises(block: RoutineBlock): Exercise[] {
  switch (block.kind) {
    case 'sets':
      return [block.exercise]
    case 'interval':
      return []
    default:
      return block.exercises
  }
}

/** How many times each exercise (or interval round) in the block is performed. */
export function blockOccurrences(block: RoutineBlock): number {
  switch (block.kind) {
    case 'sets':
      return block.sets
    case 'amrap':
      return 0
    case 'ladder':
      return block.scheme.length
    default:
      return block.rounds
  }
}

/** Storage keys for a block's live entries: exercise ids, or the block id for open formats. */
export function blockEntryKeys(block: RoutineBlock): string[] {
  switch (block.kind) {
    case 'sets':
      return [block.exercise.id]
    case 'circuit':
    case 'ladder':
    case 'forTime':
      return block.exercises.map((exercise) => exercise.id)
    default:
      return [block.id]
  }
}

export function blockTotalEntries(block: RoutineBlock): number {
  switch (block.kind) {
    case 'sets':
      return block.sets
    case 'circuit':
      return block.rounds * block.exercises.length
    case 'interval':
      return block.rounds
    case 'emom':
      return block.rounds * block.exercises.length
    case 'ladder':
      return block.scheme.length * block.exercises.length
    case 'forTime':
      return block.rounds * block.exercises.length
    case 'amrap':
      return 0
  }
}

export function blockIsEmpty(block: RoutineBlock): boolean {
  return block.kind !== 'interval' && blockExercises(block).length === 0
}

export function routineExerciseCount(routine: Routine): number {
  return routine.blocks.reduce(
    (sum, block) => sum + (block.kind === 'interval' ? 1 : blockExercises(block).length),
    0,
  )
}

function totalSetsOf(blocks: RoutineBlock[]): number {
  return blocks.reduce((sum, block) => sum + blockTotalEntries(block), 0)
}

export function routineTotalSets(routine: Routine): number {
  return totalSetsOf(routine.blocks)
}

export function sessionTotalSets(session: WorkoutSession): number {
  return totalSetsOf(session.prescription)
}

export function loadRoutines(): Routine[] {
  return readJson<Routine[]>(ROUTINES_KEY, [])
}

export function saveRoutines(routines: Routine[]): void {
  writeJson(ROUTINES_KEY, routines)
}

export function loadSessions(): WorkoutSession[] {
  return readJson<WorkoutSession[]>(SESSIONS_KEY, [])
}

export function saveSessions(sessions: WorkoutSession[]): void {
  writeJson(SESSIONS_KEY, sessions)
}

export function clearRoutines(): void {
  removeStored(ROUTINES_KEY)
}

export function clearSessions(): void {
  removeStored(SESSIONS_KEY)
}

export function appendSession(session: WorkoutSession): void {
  saveSessions([session, ...loadSessions()])
}

export function loadActiveWorkout(routine: Routine): ActiveWorkout | null {
  const stored = loadActiveWorkoutDraft()
  if (!stored || stored.routineId !== routine.id) {
    return null
  }

  const matchesRoutine = routine.blocks.every((block) => {
    if (block.kind === 'amrap') {
      return Array.isArray(stored.entries?.[block.id])
    }

    return blockEntryKeys(block).every((key) => {
      const entries = stored.entries?.[key]
      return Array.isArray(entries) && entries.length === blockOccurrences(block)
    })
  })

  return matchesRoutine ? stored : null
}

/** Raw in-progress workout, without validating it against a routine. */
export function loadActiveWorkoutDraft(): ActiveWorkout | null {
  return readJson<ActiveWorkout | null>(ACTIVE_WORKOUT_KEY, null)
}

export function saveActiveWorkout(workout: ActiveWorkout): void {
  writeJson(ACTIVE_WORKOUT_KEY, workout)
}

export function clearActiveWorkout(): void {
  removeStored(ACTIVE_WORKOUT_KEY)
}

import { routineEstimatedSeconds } from '@/lib/blocks'
import { blockOnTheClock } from '@/lib/blockClock'
import { estimatedMinutes } from '@/lib/format'
import {
  catalogExerciseRef,
  createId,
  type Exercise,
  type Routine,
  type RoutineBlock,
  type RoutineInput,
} from '@/lib/routines'
import { exerciseCatalogById, localizedText } from './exercises'
import { conditioningRoutines } from './defaultRoutines/conditioning'
import { routineCues } from './defaultRoutines/cues'
import { functionalRoutines } from './defaultRoutines/functional'
import { hypertrophyRoutines } from './defaultRoutines/hypertrophy'
import type { DefaultBlock, DefaultExercise, DefaultRoutine } from './defaultRoutines/model'
import { strengthRoutines } from './defaultRoutines/strength'

export {
  defaultRoutineCategoryIds,
  routineLevelIds,
  type DefaultBlock,
  type DefaultExercise,
  type DefaultRoutine,
  type DefaultRoutineCategoryId,
  type RoutineLevelId,
} from './defaultRoutines/model'

/** The library: ready-made routines, one data file per category. */
export const defaultRoutines: DefaultRoutine[] = [
  ...strengthRoutines,
  ...hypertrophyRoutines,
  ...conditioningRoutines,
  ...functionalRoutines,
]

export const routineDurationIds = ['quick', 'medium', 'long'] as const

export type RoutineDurationId = (typeof routineDurationIds)[number]

/** Upper bound in minutes of each duration band; long has none. */
const durationBandMaxMinutes: Record<Exclude<RoutineDurationId, 'long'>, number> = {
  quick: 20,
  medium: 40,
}

/** Duration band of an estimate in minutes. */
export function routineDurationId(minutes: number): RoutineDurationId {
  if (minutes <= durationBandMaxMinutes.quick) {
    return 'quick'
  }

  return minutes <= durationBandMaxMinutes.medium ? 'medium' : 'long'
}

const estimatedMinutesById = new Map<string, number>()

/** Conservative estimate of a library routine, in five-minute steps. */
export function defaultRoutineEstimatedMinutes(routine: DefaultRoutine): number {
  const cached = estimatedMinutesById.get(routine.id)
  if (cached !== undefined) {
    return cached
  }

  const minutes = estimatedMinutes(routineEstimatedSeconds(createRoutineFromDefault(routine, 'en')))
  estimatedMinutesById.set(routine.id, minutes)
  return minutes
}

function buildExercise(spec: DefaultExercise): Exercise {
  const catalog = exerciseCatalogById.get(spec.catalogId)

  if (!catalog) {
    throw new Error(`Unknown catalog exercise: ${spec.catalogId}`)
  }

  return {
    id: createId(),
    ref: catalogExerciseRef(catalog.id),
    perSide: catalog.perSide ?? false,
    target: {
      metric: catalog.metric,
      value: catalog.defaultValue,
      weightKg: null,
      ...spec.target,
    },
  }
}

function buildBlock(block: DefaultBlock, language: string): RoutineBlock {
  switch (block.kind) {
    case 'sets':
      return blockOnTheClock({
        id: createId(),
        kind: 'sets',
        exercise: buildExercise(block.exercise),
        warmup: block.warmup ?? [],
        sets: block.sets,
        restSeconds: block.restSeconds,
        setDurationSeconds: null,
      })
    case 'circuit':
      return blockOnTheClock({
        id: createId(),
        kind: 'circuit',
        exercises: block.exercises.map((exercise) => buildExercise(exercise)),
        rounds: block.rounds,
        restBetweenExercisesSeconds: block.restBetweenExercisesSeconds,
        restBetweenRoundsSeconds: block.restBetweenRoundsSeconds,
        roundDurationSeconds: null,
      })
    case 'interval':
      return {
        id: createId(),
        kind: 'interval',
        name: localizedText(block.name, language),
        catalogId: block.catalogId,
        rounds: block.rounds,
        work: block.work,
        restSeconds: block.restSeconds,
      }
    case 'amrap':
      return {
        id: createId(),
        kind: 'amrap',
        exercises: block.exercises.map((exercise) => buildExercise(exercise)),
        durationSeconds: block.durationSeconds,
      }
    case 'emom':
      return {
        id: createId(),
        kind: 'emom',
        exercises: block.exercises.map((exercise) => buildExercise(exercise)),
        rounds: block.rounds,
        everySeconds: block.everySeconds,
      }
    case 'ladder':
      return {
        id: createId(),
        kind: 'ladder',
        exercises: block.exercises.map((exercise) => buildExercise(exercise)),
        scheme: block.scheme,
      }
    case 'forTime':
      return {
        id: createId(),
        kind: 'forTime',
        exercises: block.exercises.map((exercise) => buildExercise(exercise)),
        rounds: block.rounds,
        timeCapSeconds: block.timeCapSeconds,
      }
  }
}

export function createRoutineFromDefault(routine: DefaultRoutine, language: string): RoutineInput {
  return {
    name: localizedText(routine.name, language),
    description: `${localizedText(routine.description, language)} ${localizedText(routineCues[routine.cue], language)}`,
    blocks: routine.blocks.map((block) => buildBlock(block, language)),
    libraryRoutineId: routine.id,
  }
}

/** Library routine by id, for routes and plan references. */
export function libraryRoutine(id: string): DefaultRoutine | undefined {
  return defaultRoutines.find((routine) => routine.id === id)
}

/**
 * The user's copy of a library routine, or a fresh one to create. Reuse is by
 * `libraryId`, never by name, so it survives language changes and renames.
 */
export type LibraryRoutineRef = Pick<Routine, 'id' | 'name'> & { libraryRoutineId?: string | null }

export type LibraryRoutineMaterialization =
  { kind: 'existing'; routine: LibraryRoutineRef } | { kind: 'new'; routine: RoutineInput }

export function materializeLibraryRoutine(
  id: string,
  routines: readonly LibraryRoutineRef[],
  language: string,
): LibraryRoutineMaterialization | null {
  const library = libraryRoutine(id)
  if (!library) {
    return null
  }

  const existing = routines.find((routine) => routine.libraryRoutineId === id)
  if (existing) {
    return { kind: 'existing', routine: existing }
  }

  return { kind: 'new', routine: createRoutineFromDefault(library, language) }
}

import { estimatedMinutes } from '@/lib/format'
import type { Routine, RoutineInput } from '@/lib/routines'
import { routineEstimate } from '@/lib/timeEstimate'
import { describeWithPoints } from './descriptionPoints'
import { localizedText } from './exercises'
import { buildBlock } from './defaultRoutines/build'
import { conditioningRoutines } from './defaultRoutines/conditioning'
import { routineCues } from './defaultRoutines/cues'
import { functionalRoutines } from './defaultRoutines/functional'
import { hypertrophyRoutines } from './defaultRoutines/hypertrophy'
import type { DefaultRoutine } from './defaultRoutines/model'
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

  const minutes = estimatedMinutes(routineEstimate(createRoutineFromDefault(routine, 'en').blocks))
  estimatedMinutesById.set(routine.id, minutes)
  return minutes
}

/** The whole text about a library routine: its description, and its points with those of its cue. */
function routineText(routine: DefaultRoutine, language: string): string {
  const points = Object.entries({ ...routineCues[routine.cue], ...routine.points })
  return describeWithPoints(
    localizedText(routine.description, language),
    Object.fromEntries(points.map(([id, text]) => [id, localizedText(text, language)])),
    language,
  )
}

export function createRoutineFromDefault(routine: DefaultRoutine, language: string): RoutineInput {
  return {
    name: localizedText(routine.name, language),
    description: routineText(routine, language),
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

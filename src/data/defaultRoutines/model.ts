import type { Metric, WarmupSet } from '@/lib/routines'
import type { EquipmentId, LocalizedText, SportId } from '../exercises'
import type { DescriptionPointId } from '../descriptionPoints'
import type { RoutineCueId } from './cues'
import type { PaceId } from './paces'

export const defaultRoutineCategoryIds = [
  'strength',
  'hypertrophy',
  'conditioning',
  'functional',
] as const

export type DefaultRoutineCategoryId = (typeof defaultRoutineCategoryIds)[number]

export const routineLevelIds = ['beginner', 'intermediate', 'advanced'] as const

export type RoutineLevelId = (typeof routineLevelIds)[number]

/** What a library exercise asks for, over the catalog's own metric and value. */
export type DefaultTarget = {
  metric?: Metric
  value?: number
  weightKg?: number | null
}

export type IntervalWork = {
  metric: 'time' | 'distance'
  value: number
}

export type DefaultExercise = {
  catalogId: string
  target?: DefaultTarget
  /** How hard it goes: its note and its target effort. */
  pace?: PaceId
}

/**
 * Sets and circuits are written with the work and rest a coach would prescribe.
 * `createRoutineFromDefault` folds both into one timed window per set or round.
 */
export type DefaultBlock =
  | {
      kind: 'sets'
      exercise: DefaultExercise
      sets: number
      restSeconds: number
      /** Ramp-up sets shown before the working sets; they only add to the estimate. */
      warmup?: WarmupSet[]
    }
  | {
      kind: 'circuit'
      exercises: DefaultExercise[]
      rounds: number
      /**
       * Time to change exercises. Above 0 the workout calls out every exercise by the
       * clock, which holds need; at 0 (supersets, complexes) they flow at the user's pace.
       */
      restBetweenExercisesSeconds: number
      restBetweenRoundsSeconds: number
    }
  | {
      kind: 'interval'
      name: LocalizedText
      /** Catalog exercise shown while it is done. */
      catalogId: string
      rounds: number
      work: IntervalWork
      restSeconds: number
      pace?: PaceId
    }
  | { kind: 'amrap'; exercises: DefaultExercise[]; durationSeconds: number }
  | { kind: 'emom'; exercises: DefaultExercise[]; rounds: number; everySeconds: number }
  | { kind: 'ladder'; exercises: DefaultExercise[]; scheme: number[] }
  | {
      kind: 'forTime'
      exercises: DefaultExercise[]
      rounds: number
      timeCapSeconds: number | null
    }

export type DefaultRoutine = {
  id: string
  category: DefaultRoutineCategoryId
  /** Fitness levels the routine suits. */
  levels: RoutineLevelId[]
  /** Sports the routine clearly helps; empty for general training. */
  sports: SportId[]
  /** Equipment needed to run it, including the catalog equipment of every exercise. */
  equipment: EquipmentId[]
  name: LocalizedText
  /** Who or what it is for, in one sentence. A routine that cannot say it does not belong here. */
  purpose: LocalizedText
  /** What the purpose does not say, in a line or two. The exercises are listed just above it. */
  description: LocalizedText
  /** What to know, each under its label. Its own `hard` or `progress` replaces the one of the cue. */
  points?: Partial<Record<DescriptionPointId, LocalizedText>>
  /** Effort and progression advice, shared by the routines of a kind. */
  cue: RoutineCueId
  blocks: DefaultBlock[]
}

/** A catalog exercise with an optional target override. */
export function ex(catalogId: string, target?: DefaultTarget, pace?: PaceId): DefaultExercise {
  return { catalogId, target, ...(pace ? { pace } : {}) }
}

/** Ramp-up sets for a main lift: `[reps, kg]` pairs. */
export function warmup(...sets: [number, number | null][]): WarmupSet[] {
  return sets.map(([value, weightKg]) => ({ value, weightKg }))
}

/**
 * An easy warm-up for routines that start with hard work and no easy minutes:
 * trunk, legs and shoulders, with no rest between exercises.
 */
export const generalWarmup: DefaultBlock = {
  kind: 'circuit',
  exercises: [
    ex('inchworm', { value: 5 }),
    ex('air-squat', { value: 10 }),
    ex('leg-swings', { value: 10 }),
    ex('arm-circles', { value: 10 }),
  ],
  rounds: 2,
  restBetweenExercisesSeconds: 0,
  restBetweenRoundsSeconds: 20,
}

/** A warm-up for bar skills: shoulders and wrists. */
export const barWarmup: DefaultBlock = {
  kind: 'circuit',
  exercises: [
    ex('arm-circles', { value: 10 }),
    ex('wrist-stretch', { value: 20 }),
    ex('scapular-pull-up', { value: 8 }),
    ex('scapular-push-up', { value: 10 }),
  ],
  rounds: 2,
  restBetweenExercisesSeconds: 10,
  restBetweenRoundsSeconds: 20,
}

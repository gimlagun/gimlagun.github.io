import {
  exerciseCatalogById,
  localizedText,
  type CatalogExercise,
  type EquipmentId,
  type MovementPatternId,
} from '@/data/exercises'
import type { Exercise, Sides } from './blockModel'
import { catalogExerciseRef, type ExerciseRef } from './routines'

const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

let catalogIdsByName: Map<string, string | null> | null = null

/**
 * Catalog id of the exercise with exactly this name in any app language,
 * ignoring case. Null when no exercise, or more than one, carries it.
 */
export function catalogIdForName(name: string): string | null {
  if (!catalogIdsByName) {
    catalogIdsByName = new Map()
    for (const exercise of exerciseCatalogById.values()) {
      for (const entry of new Set(Object.values(exercise.name).map(normalizeName))) {
        const taken = catalogIdsByName.has(entry) && catalogIdsByName.get(entry) !== exercise.id
        catalogIdsByName.set(entry, taken ? null : exercise.id)
      }
    }
  }

  return catalogIdsByName.get(normalizeName(name)) ?? null
}

/** Catalog entry behind a ref, or null for free text. */
export function exerciseCatalogId(ref: ExerciseRef): string | null {
  return ref.source === 'catalog' ? ref.catalogId : null
}

/** Catalog entry behind a ref, when it still exists. */
export function catalogExercise(ref: ExerciseRef): CatalogExercise | undefined {
  const catalogId = exerciseCatalogId(ref)
  return catalogId ? exerciseCatalogById.get(catalogId) : undefined
}

/**
 * Name to show: the user's rename, the localized catalog name, or the free
 * text. A catalog id with no entry left falls back to the id itself.
 */
export function exerciseName(ref: ExerciseRef, language: string): string {
  if (ref.source === 'custom') {
    return ref.name
  }

  if (ref.name !== null) {
    return ref.name
  }

  const catalog = catalogExercise(ref)
  return catalog ? localizedText(catalog.name, language) : ref.catalogId
}

/** Description: catalog prose for linked exercises, free text otherwise. */
export function exerciseDescription(ref: ExerciseRef, language: string): string {
  if (ref.source === 'custom') {
    return ref.description
  }

  const catalog = catalogExercise(ref)
  return catalog ? localizedText(catalog.description, language) : ''
}

/** Whether the ref resolves to a non-empty name, for editor validation. */
export function exerciseHasName(ref: ExerciseRef, language: string): boolean {
  return exerciseName(ref, language).trim() !== ''
}

/** Catalog exercises that change side at every repetition: one set, one Done. */
export const alternatingExerciseIds = [
  'jump-lunge',
  'plank-shoulder-tap',
  'renegade-row',
  'cossack-squat',
  'hip-90-90-switch',
  'lunge-to-press',
  'saxon-side-bend',
]

/**
 * How the sides go. The catalog decides for its exercises, the user for free text. A stored
 * exercise done on each side keeps its own way: its times were written for it.
 */
export function resolveSides({ ref, sides }: Pick<Exercise, 'ref' | 'sides'>): Sides {
  const catalog = catalogExercise(ref)
  if (!catalog) {
    return sides
  }
  if (!catalog.perSide) {
    return 'together'
  }

  if (sides !== 'together') {
    return sides
  }

  return alternatingExerciseIds.includes(catalog.id) ? 'alternating' : 'inTurn'
}

/** What this exercise takes: what it needs, plus the optional gear when a target has a weight. */
export function exerciseEquipment({
  ref,
  targets,
}: Pick<Exercise, 'ref' | 'targets'>): EquipmentId[] {
  const catalog = catalogExercise(ref)
  const loaded = targets.some((target) => target.weightKg !== null)
  return catalog ? [...catalog.equipment, ...(loaded ? (catalog.optionalEquipment ?? []) : [])] : []
}

/**
 * The ref of a catalog exercise that carries a name of its own, such as a library interval. The
 * name is a rename only when it is not the catalog's own in any language.
 */
export function namedCatalogRef(catalogId: string, name: string): ExerciseRef {
  const catalog = exerciseCatalogById.get(catalogId)
  const trimmed = name.trim()
  const sameAsCatalog =
    trimmed === '' ||
    (catalog !== undefined &&
      Object.values(catalog.name).some((candidate) => candidate.trim() === trimmed))
  return catalogExerciseRef(catalogId, sameAsCatalog ? null : name)
}

/** Name of a saved result in the current language. A name the user gave stays as it is. */
export function resultName(key: string, savedName: string, language: string): string {
  return exerciseName(namedCatalogRef(key, savedName), language)
}

/** How the load of an exercise reads, so the weight field can label itself. */
export type LoadKind = 'external' | 'bodyweight' | 'assistance'

/** Equipment whose resistance is not a number of kilos. */
const unweightedEquipment = new Set<EquipmentId>([
  'resistance-band',
  'ab-wheel',
  'jump-rope',
  'bike',
  'rower',
  'elliptical',
  'pool',
])

/** Work done without a load, unless the exercise itself uses one (devil press). */
const unweightedPatterns = new Set<MovementPatternId>(['cardio', 'mobility'])

/**
 * Whether to ask for a weight. Bands, rowers, stretches, running and the like have none, but one
 * that is already there, such as in an imported plan, stays editable.
 */
export function exerciseTakesWeight(ref: ExerciseRef, weightKg: number | null = null): boolean {
  const catalog = catalogExercise(ref)
  if (weightKg !== null || !catalog) {
    return true
  }

  return (
    catalog.takesWeight !== false &&
    !catalog.equipment.some((equipment) => unweightedEquipment.has(equipment)) &&
    !(unweightedPatterns.has(catalog.pattern) && exerciseLoadKind(ref) === 'bodyweight')
  )
}

/** Equipment whose load goes up in steps, so lighter sets can lead to the working weight. */
const rampableEquipment = new Set<EquipmentId>([
  'barbell',
  'dumbbell',
  'kettlebell',
  'cable',
  'machine',
])

/** Work that is not limited by the load, even when it uses one. */
const patternsWithoutWarmup = new Set<MovementPatternId>(['core', 'cardio', 'mobility'])

/**
 * Whether warm-up sets make sense: the exercise is loaded enough to ramp up to its working weight.
 * Free text may be anything, so it always allows them.
 */
export function exerciseTakesWarmup(ref: ExerciseRef): boolean {
  const catalog = catalogExercise(ref)
  if (!catalog) {
    return true
  }

  return (
    catalog.warmupSets ??
    (!patternsWithoutWarmup.has(catalog.pattern) &&
      catalog.equipment.some((equipment) => rampableEquipment.has(equipment)))
  )
}

/** Equipment that means the exercise moves your own body, so kg is added load. */
const bodyweightEquipment = new Set<EquipmentId>([
  'bodyweight',
  'bench',
  'pull-up-bar',
  'parallel-bars',
  'box',
  'wall',
  'stairs',
  'door',
])

/** Label of the weight field in a workout, per load kind. */
export const loadLabelKeys = {
  external: 'workout.weightLabel',
  bodyweight: 'workout.addedWeightLabel',
  assistance: 'workout.assistanceLabel',
} as const satisfies Record<LoadKind, string>

export function exerciseLoadKind(ref: ExerciseRef): LoadKind {
  const catalog = catalogExercise(ref)
  if (!catalog || catalog.equipment.length === 0) {
    return 'external'
  }

  if (catalog.assisted) {
    return 'assistance'
  }

  return catalog.equipment.every((equipment) => bodyweightEquipment.has(equipment))
    ? 'bodyweight'
    : 'external'
}

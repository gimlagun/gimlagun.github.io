import {
  exerciseCatalogById,
  localizedText,
  type CatalogExercise,
  type EquipmentId,
} from '@/data/exercises'
import type { ExerciseRef } from './routines'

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

/** How the load of an exercise reads, so the weight field can label itself. */
export type LoadKind = 'external' | 'bodyweight'

/** Equipment that means the exercise moves your own body, so kg is added load. */
const bodyweightEquipment = new Set<EquipmentId>([
  'bodyweight',
  'bench',
  'pull-up-bar',
  'parallel-bars',
  'box',
  'wall',
  'stairs',
])

export function exerciseLoadKind(ref: ExerciseRef): LoadKind {
  const catalog = catalogExercise(ref)
  if (!catalog || catalog.equipment.length === 0) {
    return 'external'
  }

  return catalog.equipment.every((equipment) => bodyweightEquipment.has(equipment))
    ? 'bodyweight'
    : 'external'
}

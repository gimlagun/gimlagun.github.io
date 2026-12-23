import { exerciseCatalogById, localizedText } from '@/data/exercises'
import type { ExerciseRef } from './routines'

/** Catalog entry behind a ref, or null for free text. */
export function exerciseCatalogId(ref: ExerciseRef): string | null {
  return ref.source === 'catalog' ? ref.catalogId : null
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

  const catalog = exerciseCatalogById.get(ref.catalogId)
  return catalog ? localizedText(catalog.name, language) : ref.catalogId
}

/** Description: catalog prose for linked exercises, free text otherwise. */
export function exerciseDescription(ref: ExerciseRef, language: string): string {
  if (ref.source === 'custom') {
    return ref.description
  }

  const catalog = exerciseCatalogById.get(ref.catalogId)
  return catalog ? localizedText(catalog.description, language) : ''
}

/** Whether the ref resolves to a non-empty name, for editor validation. */
export function exerciseHasName(ref: ExerciseRef, language: string): boolean {
  return exerciseName(ref, language).trim() !== ''
}

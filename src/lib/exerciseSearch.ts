import {
  exerciseCatalog,
  muscleWork,
  type CatalogExercise,
  type ExerciseCategoryId,
} from '@/data/exercises'
import { createSearchText, matchesFacet, searchItems, type SearchText } from './filter'

export type ExerciseSearchEntry = {
  exercise: CatalogExercise
  /** Everything searchable about the exercise, prepared once. */
  search: SearchText
}

const indexes = new Map<string, readonly ExerciseSearchEntry[]>()

/**
 * The catalog with its searchable text prepared once per language, so typing
 * only scans prepared text instead of rebuilding it for every exercise.
 * Translations are static for a language, so the result is cached.
 */
export function exerciseSearchIndex(
  language: string,
  translate: (key: string) => string,
): readonly ExerciseSearchEntry[] {
  const cached = indexes.get(language)
  if (cached) {
    return cached
  }

  const index = exerciseCatalog.map((exercise) => ({
    exercise,
    search: createSearchText([
      ...Object.values(exercise.name),
      ...Object.values(exercise.description),
      ...muscleWork(exercise).map(({ muscle }) => translate(`catalog.muscles.${muscle}`)),
      ...exercise.sports.map((sport) => translate(`catalog.sports.${sport}`)),
      ...[...exercise.equipment, ...(exercise.optionalEquipment ?? [])].map((equipment) =>
        translate(`catalog.equipment.${equipment}`),
      ),
    ]),
  }))

  indexes.set(language, index)
  return index
}

/** Filters the prepared index by every query word and the category facet. */
export function searchExercises(
  index: readonly ExerciseSearchEntry[],
  query: string,
  categories: readonly ExerciseCategoryId[],
): CatalogExercise[] {
  return searchItems(index, query, (entry) => entry.search)
    .map((entry) => entry.exercise)
    .filter((exercise) => matchesFacet(categories, [exercise.category]))
}

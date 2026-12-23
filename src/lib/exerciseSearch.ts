import { exerciseCatalog, type CatalogExercise, type ExerciseCategoryId } from '@/data/exercises'
import { matchesFacet, normalizeQuery } from './filter'

export type ExerciseSearchEntry = {
  exercise: CatalogExercise
  /** Everything searchable about the exercise, lowercased and joined once. */
  haystack: string
}

const indexes = new Map<string, readonly ExerciseSearchEntry[]>()

/**
 * The catalog with its searchable text prepared once per language, so typing
 * only scans a string per exercise instead of rebuilding every haystack.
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
    haystack: [
      ...Object.values(exercise.name),
      ...Object.values(exercise.description),
      ...exercise.muscles.map((muscle) => translate(`catalog.muscles.${muscle}`)),
      ...exercise.sports.map((sport) => translate(`catalog.sports.${sport}`)),
      ...exercise.equipment.map((equipment) => translate(`catalog.equipment.${equipment}`)),
    ]
      .join('\n')
      .toLowerCase(),
  }))

  indexes.set(language, index)
  return index
}

/** Filters the prepared index: category facet first, then every query word. */
export function searchExercises(
  index: readonly ExerciseSearchEntry[],
  query: string,
  categories: readonly ExerciseCategoryId[],
): CatalogExercise[] {
  const tokens = normalizeQuery(query).split(/\s+/).filter(Boolean)
  const matches: CatalogExercise[] = []

  for (const { exercise, haystack } of index) {
    if (!matchesFacet(categories, [exercise.category])) {
      continue
    }

    if (tokens.every((token) => haystack.includes(token))) {
      matches.push(exercise)
    }
  }

  return matches
}

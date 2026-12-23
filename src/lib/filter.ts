/** Lowercases and trims a free-text query. */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase()
}

/**
 * True when every word of the query appears in at least one of the texts, so
 * word order does not matter ("press banca" matches "Press de banca").
 */
export function matchesQuery(query: string, texts: readonly string[]): boolean {
  const tokens = normalizeQuery(query).split(/\s+/).filter(Boolean)

  if (tokens.length === 0) {
    return true
  }

  const haystack = texts.map((text) => text.toLowerCase())
  return tokens.every((token) => haystack.some((text) => text.includes(token)))
}

/**
 * Facet matching: an empty selection does not restrict, and within one facet
 * any selected value matches (OR). Chain facets with `&&` to require all of
 * them (AND), e.g. beginner OR intermediate, AND requiring a barbell.
 */
export function matchesFacet(selected: readonly string[], values: readonly string[]): boolean {
  return selected.length === 0 || values.some((value) => selected.includes(value))
}

/** Adds a value to a selection, or removes it when it is already there. */
export function toggleSelection<T extends string>(selected: readonly T[], value: T): T[] {
  return selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]
}

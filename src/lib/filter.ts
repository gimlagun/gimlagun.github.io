/** Lowercases, trims and strips accents, so "Búlgara" and "bulgara" compare equal. */
export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

/** Searchable text prepared once, so matching a query only scans strings. */
export type SearchText = {
  text: string
  words: readonly string[]
  /** Neighbouring words written as one: "push-up" also gives "pushup". */
  joined: readonly string[]
}

const MIN_JOINED_LENGTH = 5
const MIN_TYPO_LENGTH = 5
const SEPARATORS = /[^\p{L}\p{N}]+/u

export function createSearchText(texts: readonly string[]): SearchText {
  const lines = texts.map(normalizeQuery)
  const words = new Set<string>()
  const joined = new Set<string>()

  for (const line of lines) {
    const lineWords = line.split(SEPARATORS).filter(Boolean)
    lineWords.forEach((word, index) => {
      words.add(word)
      const next = lineWords[index + 1]
      if (next) {
        joined.add(word + next)
      }
    })
  }

  return { text: lines.join('\n'), words: [...words], joined: [...joined] }
}

/**
 * True when the token begins the word, give or take one missing, extra, wrong
 * or swapped letter. The first letter must be right, which keeps lookalikes out.
 */
function startsWithOneTypo(word: string, token: string): boolean {
  let index = 0
  while (index < token.length && word[index] === token[index]) {
    index += 1
  }

  if (index === 0) {
    return false
  }

  return (
    index === token.length ||
    word.startsWith(token.slice(index + 1), index + 1) ||
    word.startsWith(token.slice(index), index + 1) ||
    word.startsWith(token.slice(index + 1), index) ||
    (word[index] === token[index + 1] &&
      word[index + 1] === token[index] &&
      word.startsWith(token.slice(index + 2), index + 2))
  )
}

function matchesToken(search: SearchText, token: string, allowTypos: boolean): boolean {
  if (search.text.includes(token)) {
    return true
  }

  // Hyphens and spaces are optional: "pushup" finds "Push-up", "push-up" finds "Push up".
  const plain = token.split(SEPARATORS).join('')
  if (plain === '') {
    return false
  }

  if (plain !== token || plain.length >= MIN_JOINED_LENGTH) {
    const startsWithPlain = (word: string) => word.startsWith(plain)
    if (search.joined.some(startsWithPlain) || search.words.some(startsWithPlain)) {
      return true
    }
  }

  if (!allowTypos || plain.length < MIN_TYPO_LENGTH) {
    return false
  }

  const isClose = (word: string) => startsWithOneTypo(word, plain)
  return search.words.some(isClose) || search.joined.some(isClose)
}

/**
 * Items where every word of the query appears, in any order ("press banca"
 * finds "Press de banca"). Spelling mistakes are tolerated only when nothing
 * matches as typed, so a correct query never brings lookalikes.
 */
export function searchItems<T>(
  items: readonly T[],
  query: string,
  searchText: (item: T) => SearchText,
): T[] {
  const tokens = normalizeQuery(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) {
    return [...items]
  }

  const find = (allowTypos: boolean) =>
    items.filter((item) => {
      const search = searchText(item)
      return tokens.every((token) => matchesToken(search, token, allowTypos))
    })

  const exact = find(false)
  return exact.length > 0 ? exact : find(true)
}

/** An item and how well it matches a query: 0 is the best rank, 4 the weakest. */
export type RankedItem<T> = { item: T; rank: 0 | 1 | 2 | 3 | 4 }

function withoutSeparators(text: string): string {
  return text.split(SEPARATORS).join('')
}

/**
 * Orders items that already matched a query, best first. `fields` gives the searchable text of an
 * item, most important first: name, purpose, description (others are ignored). Ranks:
 * 0 the whole query is one of the names (separators ignored: "push up" is "Push-up"),
 * 1 every word matches the name, 2 the name and purpose together, 3 the name, purpose and
 * description together, 4 the rest (matched through a tag, or through a typo).
 * Typos are tolerated only when no item ranks 0 to 3 without them. Order inside a rank is kept.
 */
export function rankItems<T>(
  items: readonly T[],
  query: string,
  fields: (item: T) => readonly SearchText[],
): RankedItem<T>[] {
  const normalized = normalizeQuery(query)
  const tokens = normalized.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) {
    return items.map((item) => ({ item, rank: 4 }))
  }

  const wanted = withoutSeparators(normalized)
  const rankOf = (item: T, allowTypos: boolean): RankedItem<T>['rank'] => {
    const [name, purpose, description] = fields(item)
    if (
      !allowTypos &&
      name &&
      name.text.split('\n').some((line) => withoutSeparators(line) === wanted)
    ) {
      return 0
    }

    const levels = [[name], [name, purpose], [name, purpose, description]]
    for (const [index, group] of levels.entries()) {
      const searches = group.filter((search): search is SearchText => search !== undefined)
      if (
        searches.length > 0 &&
        tokens.every((token) => searches.some((search) => matchesToken(search, token, allowTypos)))
      ) {
        return (index + 1) as 1 | 2 | 3
      }
    }

    return 4
  }

  const exact = items.map((item) => ({ item, rank: rankOf(item, false) }))
  const ranked = exact.some(({ rank }) => rank < 4)
    ? exact
    : items.map((item) => ({ item, rank: rankOf(item, true) }))

  return ranked
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => a.entry.rank - b.entry.rank || a.index - b.index)
    .map(({ entry }) => entry)
}

/**
 * Facet matching: an empty selection does not restrict, and within one facet
 * any selected value matches (OR). Chain facets with `&&` to require all of
 * them (AND), e.g. beginner OR intermediate, AND lasting up to 20 minutes.
 */
export function matchesFacet(selected: readonly string[], values: readonly string[]): boolean {
  return selected.length === 0 || values.some((value) => selected.includes(value))
}

/**
 * Equipment is what the user has, so everything required must be available.
 * Bodyweight always is, and an empty selection does not restrict.
 */
export function matchesEquipment(
  available: readonly string[],
  required: readonly string[],
): boolean {
  return (
    available.length === 0 ||
    required.every((item) => item === 'bodyweight' || available.includes(item))
  )
}

/** Adds a value to a selection, or removes it when it is already there. */
export function toggleSelection<T extends string>(selected: readonly T[], value: T): T[] {
  return selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]
}

/**
 * Spread-out default weekdays per number of training days: the pattern a
 * ready-made plan pre-fills. Index 0 is unused; ISO weekdays are 1..7.
 */
const defaultWeekdayPatterns: readonly (readonly number[])[] = [
  [],
  [3],
  [1, 4],
  [1, 3, 5],
  [1, 2, 4, 5],
  [1, 2, 4, 5, 6],
  [1, 2, 3, 4, 5, 6],
  [1, 2, 3, 4, 5, 6, 7],
]

/** Default weekdays for a day count, clamped to 1..7. */
export function defaultWeekdays(dayCount: number): number[] {
  const clamped = Math.min(7, Math.max(1, Math.round(dayCount)))
  return [...(defaultWeekdayPatterns[clamped] ?? [])]
}

/**
 * Maps a rotation onto the picked weekdays in order, repeating it as needed.
 * When two picked weekdays are consecutive, the same entry is not put back to
 * back (A, B, A, B ...), so a split alternates instead of doubling a day.
 */
export function mapRotation<T>(
  rotation: readonly T[],
  weekdays: readonly number[],
): { weekday: number; item: T }[] {
  const sorted = [...new Set(weekdays)].sort((a, b) => a - b)
  if (rotation.length === 0) {
    return []
  }

  const result: { weekday: number; item: T }[] = []
  let cursor = 0

  for (const weekday of sorted) {
    let item = rotation[cursor % rotation.length] as T
    const previous = result[result.length - 1]

    if (previous && weekday === previous.weekday + 1 && rotation.length > 1) {
      let attempts = 0
      while (item === previous.item && attempts < rotation.length) {
        cursor += 1
        item = rotation[cursor % rotation.length] as T
        attempts += 1
      }
    }

    result.push({ weekday, item })
    cursor += 1
  }

  return result
}

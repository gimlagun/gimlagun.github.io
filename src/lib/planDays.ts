import type { PlanDay } from './plans'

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

type Mapped<T> = { weekday: number; item: T }[]

/** Whether `next` is the day after `previous`, Sunday (7) being followed by Monday (1). */
function isNextDay(previous: number, next: number): boolean {
  return next === previous + 1 || (previous === 7 && next === 1)
}

/** Assigns the rotation to the days in the given order, skipping a repeat of the day before. */
function assign<T>(rotation: readonly T[], order: readonly number[], avoidFirstOnLast = false) {
  const result: Mapped<T> = []
  let cursor = 0

  order.forEach((weekday, index) => {
    let item = rotation[cursor % rotation.length] as T
    const previous = result[result.length - 1]
    const closesTheWeek = avoidFirstOnLast && index === order.length - 1

    if (previous && isNextDay(previous.weekday, weekday) && rotation.length > 1) {
      let attempts = 0
      while (
        (item === previous.item || (closesTheWeek && item === result[0]?.item)) &&
        attempts < rotation.length
      ) {
        cursor += 1
        item = rotation[cursor % rotation.length] as T
        attempts += 1
      }
    }

    result.push({ weekday, item })
    cursor += 1
  })

  return result
}

/** Whether Sunday and the next Monday, both picked, got the same entry. */
function repeatsOverTheWeekend<T>(mapped: Mapped<T>): boolean {
  const sunday = mapped.find((entry) => entry.weekday === 7)
  const monday = mapped.find((entry) => entry.weekday === 1)
  return sunday !== undefined && monday !== undefined && sunday.item === monday.item
}

function repeatsOnConsecutiveDays<T>(mapped: Mapped<T>): boolean {
  return mapped.some((entry) =>
    mapped.some((other) => isNextDay(entry.weekday, other.weekday) && other.item === entry.item),
  )
}

/**
 * Maps a rotation onto the picked weekdays in order, repeating it as needed.
 * When two picked weekdays are consecutive, the same entry is not put back to
 * back (A, B, A, B ...), so a split alternates instead of doubling a day. The
 * week is a loop: if Sunday and the next Monday would repeat, the rotation
 * starts after a gap in the week instead, or Sunday takes another entry.
 */
export function mapRotation<T>(rotation: readonly T[], weekdays: readonly number[]): Mapped<T> {
  const sorted = [...new Set(weekdays)].sort((a, b) => a - b)
  if (rotation.length === 0) {
    return []
  }

  const base = assign(rotation, sorted)
  if (!repeatsOverTheWeekend(base)) {
    return base
  }

  const bySortedWeekday = (mapped: Mapped<T>) => mapped.sort((a, b) => a.weekday - b.weekday)

  for (let start = 1; start < sorted.length; start += 1) {
    const afterGap = (sorted[start] as number) !== (sorted[start - 1] as number) + 1
    if (!afterGap) {
      continue
    }

    const order = [...sorted.slice(start), ...sorted.slice(0, start)]
    const candidate = bySortedWeekday(assign(rotation, order))
    if (!repeatsOnConsecutiveDays(candidate)) {
      return candidate
    }
  }

  if (sorted.length === 7 && rotation.length >= 3) {
    const candidate = assign(rotation, sorted, true)
    if (!repeatsOnConsecutiveDays(candidate)) {
      return candidate
    }
  }

  return base
}

/**
 * Moves the routine of day `from` to `to`. A routine already on `to` trades places with it,
 * otherwise `from` becomes rest (left out, as the plan editor does). Returns the same array
 * when nothing changes.
 */
export function moveDay(days: PlanDay[], from: number, to: number): PlanDay[] {
  const routineOf = (weekday: number) =>
    days.find((day) => day.weekday === weekday)?.routineId ?? null
  const moving = routineOf(from)
  const displaced = routineOf(to)
  if (from === to || moving === null || moving === displaced) {
    return days
  }

  const rest = days.filter((day) => day.weekday !== from && day.weekday !== to)
  const next: PlanDay[] = [...rest, { weekday: to, routineId: moving }]
  if (displaced !== null) {
    next.push({ weekday: from, routineId: displaced })
  }

  return next
    .filter((day) => day.routineId !== null)
    .sort((first, second) => first.weekday - second.weekday)
}

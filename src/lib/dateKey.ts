/** Whether the text is a real calendar day written as YYYY-MM-DD (leap days included). */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1) {
    return false
  }

  return day <= new Date(Date.UTC(2000, month, 0)).getUTCDate() + leapExtra(year, month)
}

function leapExtra(year: number, month: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  // Month 2 of the year 2000 (a leap year) has 29 days: remove the day when the year is common.
  return month === 2 && !leap ? -1 : 0
}

const DAY_MS = 86_400_000

function parseDateKey(dateKey: string): { year: number; month: number; day: number } | null {
  if (!isDateKey(dateKey)) {
    return null
  }

  const [year, month, day] = dateKey.split('-').map(Number) as [number, number, number]
  return { year, month, day }
}

function toTimestamp(dateKey: string): number | null {
  const parsed = parseDateKey(dateKey)
  return parsed ? Date.UTC(parsed.year, parsed.month - 1, parsed.day) : null
}

function fromTimestamp(timestamp: number): string {
  const date = new Date(timestamp)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Today as a local date key. Never derive the key from an ISO string (that is UTC). */
export function localDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(dateKey: string, days: number): string {
  const timestamp = toTimestamp(dateKey)
  return timestamp === null ? dateKey : fromTimestamp(timestamp + days * DAY_MS)
}

export function daysBetween(from: string, to: string): number {
  const start = toTimestamp(from)
  const end = toTimestamp(to)
  return start === null || end === null ? 0 : Math.round((end - start) / DAY_MS)
}

export function isoWeekday(dateKey: string): number {
  const timestamp = toTimestamp(dateKey)
  if (timestamp === null) {
    return 1
  }

  const day = new Date(timestamp).getUTCDay()
  return day === 0 ? 7 : day
}

/** Monday of the calendar week a date is in. */
export function mondayOf(dateKey: string): string {
  return addDays(dateKey, 1 - isoWeekday(dateKey))
}

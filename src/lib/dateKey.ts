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

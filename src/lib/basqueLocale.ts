/**
 * Basque formatting for browsers without Basque locale data. Chromium ships
 * none, and there Intl silently falls back to the browser's own language. The
 * output matches what Firefox and Safari produce from CLDR.
 */

const monthNames = [
  'urtarrila',
  'otsaila',
  'martxoa',
  'apirila',
  'maiatza',
  'ekaina',
  'uztaila',
  'abuztua',
  'iraila',
  'urria',
  'azaroa',
  'abendua',
]

const shortMonthNames = [
  'urt.',
  'ots.',
  'mar.',
  'api.',
  'mai.',
  'eka.',
  'uzt.',
  'abu.',
  'ira.',
  'urr.',
  'aza.',
  'abe.',
]

const weekdayNames: Record<string, { long: string; short: string }> = {
  Mon: { long: 'astelehena', short: 'al.' },
  Tue: { long: 'asteartea', short: 'ar.' },
  Wed: { long: 'asteazkena', short: 'az.' },
  Thu: { long: 'osteguna', short: 'og.' },
  Fri: { long: 'ostirala', short: 'or.' },
  Sat: { long: 'larunbata', short: 'lr.' },
  Sun: { long: 'igandea', short: 'ig.' },
}

/** German groups and separates numbers exactly like Basque. */
export const basqueNumberLocale = 'de'

export function hasBasqueLocaleData(): boolean {
  return Intl.NumberFormat.supportedLocalesOf('eu').length > 0
}

export function formatBasqueDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  const { dateStyle, timeStyle } = options
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: options.timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  )

  const month =
    dateStyle === undefined ? options.month : dateStyle === 'medium' ? 'short' : ('long' as const)
  const showDay = dateStyle !== undefined || options.day !== undefined
  const showYear = dateStyle !== undefined || options.year !== undefined
  const weekday = dateStyle === 'full' ? 'long' : options.weekday

  const pad = (value: string | undefined) => (value ?? '').padStart(2, '0')
  const numeric = dateStyle === 'short' || month === 'numeric' || month === '2-digit'

  let day = ''
  if (numeric) {
    day = [
      showYear ? parts.year : null,
      dateStyle === 'short' || month === '2-digit' ? pad(parts.month) : parts.month,
      showDay
        ? dateStyle === 'short' || options.day === '2-digit'
          ? pad(parts.day)
          : parts.day
        : null,
    ]
      .filter(Boolean)
      .join('/')
  } else {
    const names = month === 'short' ? shortMonthNames : monthNames
    const name = month === undefined ? '' : (names[Number(parts.month) - 1] ?? '')
    day = [
      showYear ? (name && (showDay || month !== 'short') ? `${parts.year}(e)ko` : parts.year) : '',
      name && showDay && month !== 'short' ? `${name}ren` : name,
      showDay ? (name ? `${parts.day}(a)` : parts.day) : '',
    ]
      .filter(Boolean)
      .join(' ')
  }

  const weekdayName = weekday
    ? weekdayNames[parts.weekday ?? '']?.[weekday === 'long' ? 'long' : 'short']
    : undefined
  const dayText = [day, weekdayName].filter(Boolean).join(', ')

  if (timeStyle === undefined && options.hour === undefined) {
    return dayText
  }

  const showSeconds =
    (timeStyle !== undefined && timeStyle !== 'short') || options.second !== undefined
  const time = [parts.hour, parts.minute, showSeconds ? parts.second : null]
    .filter(Boolean)
    .join(':')
  return dayText ? `${dayText} (${time})` : time
}

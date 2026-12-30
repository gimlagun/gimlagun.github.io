import { addDays, isoWeekday, localDateKey } from './dateKey'

/**
 * The training days of a plan as an iCalendar file (RFC 5545): one event that repeats every week.
 * Plans have no weekdays, so the days are chosen when the file is made and never stored.
 */
export type TrainingCalendar = {
  /** Keeps its event the same one when the file is taken again. */
  planId: string
  /** ISO weekdays, 1 is Monday. At least one. */
  weekdays: readonly number[]
  /** Local time, as HH:MM. */
  time: string
  minutes: number
  title: string
  description: string
  /** Where the event leads, or null when the link would open another copy of the app. */
  url: string | null
}

export const CALENDAR_FILENAME = 'gimlagun-training.ics'
export const CALENDAR_TYPE = 'text/calendar'

/** How long before training the calendar reminds, where it follows the file. */
export const REMINDER_MINUTES = 30

const dayCodes = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'] as const

/** Lines hold up to 75 bytes; a longer one goes on in the next, after a space. */
const MAX_LINE_BYTES = 75

export function isTimeOfDay(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
}

function fold(line: string): string {
  const encoder = new TextEncoder()
  let folded = ''
  let bytes = 0
  // By character and not by byte, so no letter is cut in two.
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > MAX_LINE_BYTES) {
      folded += '\r\n '
      bytes = 1
    }
    folded += character
    bytes += size
  }
  return folded
}

/** A moment without a time zone, `minutes` after the time of that day: 18:00 stays 18:00 all year. */
function localTime(dateKey: string, time: string, minutes = 0): string {
  const moment = new Date(Date.parse(`${dateKey}T${time}:00Z`) + minutes * 60_000)
  return moment.toISOString().slice(0, 19).replace(/[-:]/g, '')
}

/** The first of the chosen days whose time is still to come. */
function firstDay(weekdays: readonly number[], time: string, now: Date): string {
  const today = localDateKey(now)
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  let day = time > clock ? today : addDays(today, 1)
  for (let tries = 0; tries < 7 && !weekdays.includes(isoWeekday(day)); tries += 1) {
    day = addDays(day, 1)
  }
  return day
}

export function trainingCalendar(calendar: TrainingCalendar, now: Date): string {
  const { planId, time, minutes, title, description, url } = calendar
  const weekdays = [...new Set(calendar.weekdays)].sort((a, b) => a - b)
  const start = firstDay(weekdays, time, now)

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gimlagun//Training days//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${planId}@gimlagun`,
    `DTSTAMP:${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`,
    // Grows each time, so a calendar that knows the event takes the newer days.
    `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
    `DTSTART:${localTime(start, time)}`,
    `DTEND:${localTime(start, time, minutes)}`,
    `RRULE:FREQ=WEEKLY;WKST=MO;BYDAY=${weekdays.map((day) => dayCodes[day - 1]).join(',')}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(url ? `${description}\n${url}` : description)}`,
    ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(title)}`,
    `TRIGGER:-PT${REMINDER_MINUTES}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map((line) => `${fold(line)}\r\n`)
    .join('')
}

function calendarFile(content: string): File {
  return new File([content], CALENDAR_FILENAME, { type: CALENDAR_TYPE })
}

/** Whether this browser hands calendar files to the share sheet. Chrome does not. */
export function canShareCalendar(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [calendarFile('')] })
  )
}

export async function shareCalendar(content: string): Promise<'shared' | 'cancelled' | 'failed'> {
  try {
    await navigator.share({ files: [calendarFile(content)] })
    return 'shared'
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

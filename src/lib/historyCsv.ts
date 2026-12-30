import i18n from '@/i18n'
import { downloadFile } from './downloadFile'
import { formatNumber } from './locale'
import { loggedResultItems, type LoggedResult } from './loggedResults'
import { localDateKey } from './planProgress'
import { exerciseKey, isAssistedKey } from './progression'
import type { PerformedItem, WorkoutSession } from './routines'
import { toDisplayWeight, type WeightUnit } from './units'

/** Null leaves the cell empty. */
type Cell = string | number | null

/** The sets of one workout, or of one result logged by hand. */
type Source = {
  finishedAt: string
  /** Hour and minutes; null when only the day is known. */
  time: string | null
  workout: string
  plan: string
  note: string
  items: PerformedItem[]
}

function localTime(iso: string): string {
  const date = new Date(iso)
  return [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
}

function sessionSource(session: WorkoutSession): Source {
  return {
    finishedAt: session.finishedAt,
    time: localTime(session.finishedAt),
    workout: session.routineName,
    plan: session.plan?.planName ?? '',
    note: session.notes,
    items: session.items,
  }
}

function loggedSource(result: LoggedResult): Source {
  return {
    finishedAt: result.performedAt,
    time: null,
    workout: i18n.t('history.loggedByHand'),
    plan: '',
    note: '',
    items: loggedResultItems(result).map((item) => ({ ...item, confirmed: true })),
  }
}

function header(unit: WeightUnit): string[] {
  const { t } = i18n
  return [
    t('log.date'),
    t('progress.csv.columns.finishedAt'),
    t('progress.csv.columns.workout'),
    t('progress.csv.columns.plan'),
    t('progress.csv.columns.exercise'),
    t('workout.set'),
    t('progress.csv.columns.side'),
    t('metrics.reps'),
    t('metrics.time'),
    t('metrics.distance'),
    t('metrics.calories'),
    t('workout.weightLabel', { unit }),
    t('workout.assistanceLabel', { unit }),
    t('history.rpe'),
    t('progress.csv.columns.confirmed'),
    t('history.sessionNotes'),
  ]
}

function sourceRows(source: Source, unit: WeightUnit): Cell[][] {
  const { t } = i18n
  const date = localDateKey(new Date(source.finishedAt))
  const setsSoFar = new Map<string, number>()

  return source.items.map((item) => {
    const key = exerciseKey(item)
    const counted = `${key}:${item.side ?? ''}`
    const set = (setsSoFar.get(counted) ?? 0) + 1
    setsSoFar.set(counted, set)

    const { value, weightKg, rpe, durationSeconds } = item.actual
    const { metric } = item.target
    const weight = toDisplayWeight(weightKg, unit)
    const assisted = isAssistedKey(key)

    return [
      date,
      source.time,
      source.workout,
      source.plan,
      item.exerciseName,
      set,
      item.side && t(`progress.csv.sides.${item.side}`),
      metric === 'reps' ? value : null,
      metric === 'time' ? value : durationSeconds,
      metric === 'distance' ? value : null,
      metric === 'calories' ? value : null,
      assisted ? null : weight,
      assisted ? weight : null,
      rpe,
      // Empty on sessions from before this was known.
      item.confirmed === undefined
        ? null
        : t(item.confirmed ? 'progress.csv.yes' : 'progress.csv.no'),
      source.note,
    ]
  })
}

/**
 * The history with one row per set, oldest first. It is written the way spreadsheets read it in
 * the language of the app: where decimals take a comma, a semicolon separates the cells.
 */
export function historyCsv(
  sessions: readonly WorkoutSession[],
  loggedResults: readonly LoggedResult[],
  unit: WeightUnit,
): string {
  const decimalComma = formatNumber(1.5).includes(',')
  const separator = decimalComma ? ';' : ','

  function cellText(cell: Cell): string {
    if (cell === null) {
      return ''
    }
    if (typeof cell === 'number') {
      return decimalComma ? String(cell).replace('.', ',') : String(cell)
    }

    // A name from a shared routine must not run as a formula: the quote makes it text.
    const text = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell
    return /[",;\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }

  const rows = [...sessions.map(sessionSource), ...loggedResults.map(loggedSource)]
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
    .flatMap((source) => sourceRows(source, unit))

  return [header(unit), ...rows].map((row) => `${row.map(cellText).join(separator)}\r\n`).join('')
}

export function downloadHistoryCsv(
  sessions: readonly WorkoutSession[],
  loggedResults: readonly LoggedResult[],
  unit: WeightUnit,
): void {
  // Without the byte order mark, Excel misreads accents.
  downloadFile(
    `gimlagun-history-${localDateKey(new Date())}.csv`,
    `\uFEFF${historyCsv(sessions, loggedResults, unit)}`,
    'text/csv;charset=utf-8',
  )
}

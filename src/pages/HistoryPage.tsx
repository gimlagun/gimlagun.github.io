import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { BackupReminder } from '@/components/history/BackupReminder'
import { LoggedCard } from '@/components/history/LoggedCard'
import { SaveError } from '@/components/history/SaveError'
import { SessionCard } from '@/components/history/SessionCard'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { formatDistance, formatTotalTime } from '@/lib/format'
import { summarizeSessions } from '@/lib/history'
import { formatDate, formatNumber } from '@/lib/locale'
import { loadLoggedResults, type LoggedResult } from '@/lib/loggedResults'
import {
  loadSessions,
  saveSessions,
  type Actual,
  type PerformedItem,
  type WorkoutSession,
} from '@/lib/routines'
import { compactButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { toDisplayWeight } from '@/lib/units'

/** Whole months are shown until at least this many entries are on screen. */
const PAGE_SIZE = 30

type Entry =
  | { id: string; at: string; session: WorkoutSession }
  | { id: string; at: string; result: LoggedResult }

type Month = { key: string; label: string; entries: Entry[] }

function byMonth(entries: Entry[]): Month[] {
  const months: Month[] = []

  for (const entry of [...entries].sort((a, b) => b.at.localeCompare(a.at))) {
    const date = new Date(entry.at)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const last = months.at(-1)

    if (last?.key === key) {
      last.entries.push(entry)
    } else {
      const label = formatDate(date, { month: 'long', year: 'numeric' })
      months.push({ key, label, entries: [entry] })
    }
  }

  return months
}

/** How many months it takes to show `count` entries. */
function monthsFor(months: Month[], count: number): number {
  let shown = 0
  let total = 0
  while (shown < months.length && total < count) {
    total += months[shown]?.entries.length ?? 0
    shown += 1
  }

  return shown
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-raised p-4">
      <dt className="text-detail font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 text-heading font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export function HistoryPage() {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const [sessions, setSessions] = useState(() => loadSessions())
  const [results, setResults] = useState(() => loadLoggedResults())
  const [routineFilter, setRoutineFilter] = useState('all')
  const [minimumMonths, setMinimumMonths] = useState(0)
  const [jumpTo, setJumpTo] = useState<string | null>(null)
  const [removed, setRemoved] = useState<WorkoutSession | null>(null)
  const [restored, setRestored] = useState<string | null>(null)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const current = useRef(sessions)
  const undoRef = useRef<HTMLButtonElement>(null)

  /** Stores the new history; the page only changes when that worked. */
  const commit = useCallback((next: WorkoutSession[]) => {
    if (!saveSessions(next)) {
      return false
    }

    current.current = next
    setSessions(next)
    return true
  }, [])

  const saveActual = useCallback(
    (sessionId: string, item: PerformedItem, actual: Actual) =>
      commit(
        current.current.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                items: session.items.map((existing) =>
                  existing === item ? { ...existing, actual } : existing,
                ),
              }
            : session,
        ),
      ),
    [commit],
  )

  const saveNotes = useCallback(
    (sessionId: string, notes: string) => {
      // A deleted session flushes its field on the way out: nothing to write.
      if (!current.current.some((session) => session.id === sessionId)) {
        return true
      }

      return commit(
        current.current.map((session) =>
          session.id === sessionId ? { ...session, notes } : session,
        ),
      )
    },
    [commit],
  )

  const deleteSession = useCallback(
    (sessionId: string) => {
      const session = current.current.find((entry) => entry.id === sessionId)
      const stored = commit(current.current.filter((entry) => entry.id !== sessionId))
      setDeleteFailed(!stored)
      if (stored && session) {
        setRemoved(session)
      }
    },
    [commit],
  )

  function undoDelete() {
    // Back in its place: the stored history stays newest first.
    const restoredHistory = removed
      ? [removed, ...current.current].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
      : []

    if (!removed || !commit(restoredHistory)) {
      setDeleteFailed(true)
      return
    }

    setDeleteFailed(false)
    setRestored(removed.id)
    setRemoved(null)
  }

  useEffect(
    () =>
      subscribeDataReplaced(() => {
        const stored = loadSessions()
        current.current = stored
        setSessions(stored)
        setResults(loadLoggedResults())
      }),
    [],
  )

  useEffect(() => {
    if (removed) {
      undoRef.current?.focus()
    }
  }, [removed])

  useEffect(() => {
    if (restored) {
      document.getElementById(`session-${restored}`)?.focus()
      setRestored(null)
    }
  }, [restored])

  useEffect(() => {
    if (jumpTo) {
      const heading = document.getElementById(`month-${jumpTo}`)
      heading?.scrollIntoView()
      heading?.focus({ preventScroll: true })
      setJumpTo(null)
    }
  }, [jumpTo])

  const routineNames = useMemo(
    () => [
      ...new Set(
        [...sessions]
          .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
          .map((session) => session.routineName),
      ),
    ],
    [sessions],
  )
  const visibleSessions = useMemo(
    () =>
      routineFilter === 'all'
        ? sessions
        : sessions.filter((session) => session.routineName === routineFilter),
    [sessions, routineFilter],
  )
  const months = useMemo(
    () => byMonth(toEntries(visibleSessions, routineFilter === 'all' ? results : [])),
    [visibleSessions, results, routineFilter],
  )
  const stats = summarizeSessions(visibleSessions)
  const shown = Math.max(minimumMonths, monthsFor(months, PAGE_SIZE))

  // An address with a workout, such as from the screen of an exercise, opens at that workout.
  const { hash } = useLocation()
  const [linked, setLinked] = useState(() =>
    hash.startsWith('#session-') ? hash.slice('#session-'.length) : null,
  )
  useEffect(() => {
    if (linked === null) {
      return
    }

    const index = months.findIndex((month) => month.entries.some(({ id }) => id === linked))
    if (index >= shown) {
      setMinimumMonths(index + 1)
      return
    }

    const heading = document.getElementById(`session-${linked}`)
    heading?.scrollIntoView({ block: 'center' })
    heading?.focus({ preventScroll: true })
    setLinked(null)
  }, [linked, months, shown])

  const empty = sessions.length === 0 && results.length === 0

  function jump(key: string) {
    const index = months.findIndex((month) => month.key === key)
    if (index !== -1) {
      setMinimumMonths(index + 1)
      setJumpTo(key)
    }
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-title font-semibold tracking-tight">{t('history.title')}</h1>
      </header>

      <BackupReminder sessions={sessions} />

      {removed ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail"
        >
          <span>{t('history.deleted', { name: removed.routineName })}</span>
          <button ref={undoRef} type="button" onClick={undoDelete} className={compactButton}>
            {t('history.undo')}
          </button>
        </div>
      ) : null}
      {deleteFailed ? <SaveError /> : null}

      {empty ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-heading font-semibold">{t('history.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-reading text-ink-muted">
            {t('history.emptyBody')}
          </p>
          <Link to="/routines" className={`${primaryButton} mt-6`}>
            {t('home.startWorkout')}
          </Link>
        </section>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-end gap-3">
              {months.length > 1 ? (
                <label className="flex items-center gap-2 text-detail">
                  <span className="font-medium">{t('history.jumpToMonth')}</span>
                  <select
                    value=""
                    onChange={(event) => jump(event.target.value)}
                    className={`${inputField} w-auto`}
                  >
                    <option value="">{t('history.chooseMonth')}</option>
                    {months.map((month) => (
                      <option key={month.key} value={month.key}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {routineNames.length > 1 ? (
                <label className="flex items-center gap-2 text-detail">
                  <span className="font-medium">{t('history.filter')}</span>
                  <select
                    value={routineFilter}
                    onChange={(event) => {
                      setRoutineFilter(event.target.value)
                      setMinimumMonths(0)
                    }}
                    className={`${inputField} w-auto`}
                  >
                    <option value="all">{t('history.allRoutines')}</option>
                    {routineNames.map((routineName) => (
                      <option key={routineName} value={routineName}>
                        {routineName}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t('history.workouts')} value={String(stats.workouts)} />
              <Stat label={t('history.time')} value={formatTotalTime(stats.totalSeconds)} />
              {stats.volumeKg > 0 ? (
                <Stat
                  label={t('history.volume')}
                  value={`${formatNumber(Math.round(toDisplayWeight(stats.volumeKg, unit) ?? 0))} ${unit}`}
                />
              ) : null}
              {stats.distanceMeters > 0 ? (
                <Stat label={t('history.distance')} value={formatDistance(stats.distanceMeters)} />
              ) : null}
            </dl>
          </section>

          {months.slice(0, shown).map((month) => (
            <section
              key={month.key}
              aria-labelledby={`month-${month.key}`}
              className="flex flex-col gap-4"
            >
              <h2
                id={`month-${month.key}`}
                tabIndex={-1}
                className="text-heading font-semibold tracking-tight"
              >
                {month.label}
              </h2>
              <ol className="flex flex-col gap-4">
                {month.entries.map((entry) => (
                  <li key={entry.id}>
                    {'session' in entry ? (
                      <SessionCard
                        session={entry.session}
                        unit={unit}
                        onSaveActual={saveActual}
                        onSaveNotes={saveNotes}
                        onDelete={deleteSession}
                      />
                    ) : (
                      <LoggedCard result={entry.result} unit={unit} />
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}

          {shown < months.length ? (
            <button
              type="button"
              onClick={() => setMinimumMonths(shown + 3)}
              className={`${secondaryButton} self-center`}
            >
              {t('history.showOlder')}
            </button>
          ) : null}
        </>
      )}
    </div>
  )
}

function toEntries(sessions: WorkoutSession[], results: LoggedResult[]): Entry[] {
  return [
    ...sessions.map((session) => ({ id: session.id, at: session.finishedAt, session })),
    ...results.map((result) => ({ id: result.id, at: result.performedAt, result })),
  ]
}

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { formatDistance, formatDuration } from '../lib/format'
import { summarizeSessions } from '../lib/history'
import { formatMetricValue } from '../lib/metrics'
import { loadSessions, sessionTotalSets, type PerformedItem } from '../lib/routines'
import { inputField, primaryButton } from '../lib/styles'
import { toDisplayWeight } from '../lib/units'
import { useWeightUnit } from '../hooks/useWeightUnit'

type ItemGroup = {
  key: string
  exerciseName: string
  items: PerformedItem[]
}

function groupItems(items: PerformedItem[]): ItemGroup[] {
  const groups = new Map<string, ItemGroup>()

  for (const item of items) {
    const key = `${item.blockId}:${item.exerciseName}`
    const group = groups.get(key)

    if (group) {
      group.items.push(item)
    } else {
      groups.set(key, { key, exerciseName: item.exerciseName, items: [item] })
    }
  }

  return [...groups.values()]
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-raised p-4">
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export function HistoryPage() {
  const { t, i18n } = useTranslation()
  const unit = useWeightUnit()
  const [sessions] = useState(() =>
    [...loadSessions()].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)),
  )
  const [routineFilter, setRoutineFilter] = useState('all')

  const routineNames = [...new Set(sessions.map((session) => session.routineName))]
  const visibleSessions =
    routineFilter === 'all'
      ? sessions
      : sessions.filter((session) => session.routineName === routineFilter)
  const stats = summarizeSessions(visibleSessions)

  const dateFormat = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('history.title')}</h1>
        <p className="text-ink-muted">{t('history.subtitle')}</p>
      </header>

      {sessions.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('history.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('history.emptyBody')}</p>
        </section>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            {routineNames.length > 1 ? (
              <div className="flex items-center justify-end">
                <label className="flex items-center gap-2 text-sm">
                  <span className="font-medium">{t('history.filter')}</span>
                  <select
                    value={routineFilter}
                    onChange={(event) => setRoutineFilter(event.target.value)}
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
              </div>
            ) : null}

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t('history.workouts')} value={String(stats.workouts)} />
              <Stat label={t('history.time')} value={formatDuration(stats.totalSeconds)} />
              {stats.volumeKg > 0 ? (
                <Stat
                  label={t('history.volume')}
                  value={`${Math.round(toDisplayWeight(stats.volumeKg, unit) ?? 0).toLocaleString(i18n.language)} ${unit}`}
                />
              ) : null}
              {stats.distanceMeters > 0 ? (
                <Stat label={t('history.distance')} value={formatDistance(stats.distanceMeters)} />
              ) : null}
            </dl>
          </section>

          <ol className="flex flex-col gap-4">
            {visibleSessions.map((session) => (
              <li key={session.id}>
                <article className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold tracking-tight">
                        {session.routineName}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {dateFormat.format(new Date(session.finishedAt))}
                      </p>
                    </div>
                    <div className="text-right text-sm text-ink-muted">
                      <p className="font-mono tabular-nums">
                        {formatDuration(session.durationSeconds)}
                      </p>
                      <p>
                        {t('routines.sessionSets', {
                          done: session.items.length,
                          total: sessionTotalSets(session),
                        })}
                      </p>
                    </div>
                  </div>

                  {session.items.length > 0 ? (
                    <details className="mt-4 border-t border-line pt-3">
                      <summary className="cursor-pointer text-sm font-medium text-accent">
                        {t('history.details')}
                      </summary>
                      <ul className="mt-3 flex flex-col gap-3">
                        {groupItems(session.items).map((group) => (
                          <li key={group.key}>
                            <p className="text-sm font-semibold">{group.exerciseName}</p>
                            <ul className="mt-1 flex flex-wrap gap-1.5">
                              {group.items.map((item) => (
                                <li
                                  key={`${item.roundIndex}-${item.setIndex}`}
                                  className="rounded-md border border-line px-2 py-0.5 text-xs text-ink"
                                >
                                  {formatMetricValue(item.target.metric, item.actual.value)}
                                  {item.actual.weightKg !== null
                                    ? ` × ${toDisplayWeight(item.actual.weightKg, unit)} ${unit}`
                                    : ''}
                                </li>
                              ))}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </article>
              </li>
            ))}
          </ol>
        </>
      )}

      <Link to="/" className={`${primaryButton} self-start`}>
        {t('history.backToRoutines')}
      </Link>
    </div>
  )
}

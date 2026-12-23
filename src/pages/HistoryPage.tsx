import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { formatDistance, formatDuration, formatPace } from '@/lib/format'
import { summarizeSessions } from '@/lib/history'
import { formatDate, formatNumber } from '@/lib/locale'
import { formatMetricValue } from '@/lib/metrics'
import { sessionTotalSets } from '@/lib/blocks'
import { loadSessions, saveSessions, type Actual, type PerformedItem } from '@/lib/routines'
import { inputField, primaryButton } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms, type WeightUnit } from '@/lib/units'
import { useWeightUnit } from '@/hooks/useWeightUnit'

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

const chipButton =
  'rounded-md border border-line px-2 py-0.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent'
const compactInput =
  'h-8 w-16 rounded-md border border-line bg-surface-raised px-2 text-xs text-ink'
const compactPrimaryButton =
  'inline-flex min-h-8 items-center justify-center rounded-md bg-accent px-2.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90'
const compactSecondaryButton =
  'inline-flex min-h-8 items-center justify-center rounded-md border border-line px-2.5 text-xs font-semibold transition-colors hover:bg-surface'

/** One performed set, shown as a chip that can be corrected in place. */
function SetChip({
  item,
  unit,
  onSave,
}: {
  item: PerformedItem
  unit: WeightUnit
  onSave: (actual: Actual) => void
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [weight, setWeight] = useState('')
  const [rpe, setRpe] = useState('')

  const metricLabel = t(`metrics.${item.target.metric}`)
  const showWeight = item.actual.weightKg !== null || item.target.weightKg !== null
  const weightLabel = t('workout.weightLabel', { unit })
  const pace =
    item.target.metric === 'distance' && item.actual.durationSeconds !== null
      ? formatPace(item.actual.durationSeconds, item.actual.value ?? 0)
      : null

  function open() {
    setValue(item.actual.value === null ? '' : String(item.actual.value))
    const displayWeight = toDisplayWeight(item.actual.weightKg, unit)
    setWeight(displayWeight === null ? '' : String(displayWeight))
    setRpe(item.actual.rpe === null ? '' : String(item.actual.rpe))
    setEditing(true)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedValue = Number.parseFloat(value)
    const parsedWeight = Number.parseFloat(weight)
    const parsedRpe = Number.parseFloat(rpe)

    onSave({
      value: Number.isNaN(parsedValue) ? null : Math.max(0, parsedValue),
      weightKg: showWeight
        ? Number.isNaN(parsedWeight)
          ? null
          : Math.max(0, toKilograms(parsedWeight, unit) ?? 0)
        : null,
      rpe: Number.isNaN(parsedRpe) ? null : Math.min(10, Math.max(1, parsedRpe)),
      durationSeconds: item.actual.durationSeconds,
    })
    setEditing(false)
  }

  if (editing) {
    return (
      <form
        onSubmit={save}
        className="flex flex-wrap items-center gap-1.5 rounded-md border border-accent bg-surface p-1.5"
      >
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          autoFocus
          value={value}
          placeholder={String(item.target.value)}
          onChange={(event) => setValue(event.target.value)}
          aria-label={`${item.exerciseName} · ${metricLabel}`}
          className={compactInput}
        />
        {showWeight ? (
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step={unit === 'kg' ? 0.5 : 1}
            value={weight}
            placeholder={toDisplayWeight(item.target.weightKg, unit)?.toString() ?? ''}
            onChange={(event) => setWeight(event.target.value)}
            aria-label={`${item.exerciseName} · ${weightLabel}`}
            className={compactInput}
          />
        ) : null}
        <input
          type="number"
          inputMode="decimal"
          min={1}
          max={10}
          step={0.5}
          value={rpe}
          onChange={(event) => setRpe(event.target.value)}
          placeholder={t('history.rpe')}
          aria-label={`${item.exerciseName} · ${t('history.rpe')}`}
          className={compactInput}
        />
        <button type="submit" className={compactPrimaryButton}>
          {t('common.save')}
        </button>
        <button type="button" onClick={() => setEditing(false)} className={compactSecondaryButton}>
          {t('common.cancel')}
        </button>
      </form>
    )
  }

  return (
    <button
      type="button"
      onClick={open}
      aria-label={`${item.exerciseName} · ${formatMetricValue(item.target.metric, item.actual.value)} · ${t('history.editSet')}`}
      className={chipButton}
    >
      <span>
        {formatMetricValue(item.target.metric, item.actual.value)}
        {item.actual.weightKg !== null
          ? ` × ${formatWeight(item.actual.weightKg, unit)} ${unit}`
          : ''}
        {item.actual.rpe !== null ? ` · ${t('history.rpe')} ${item.actual.rpe}` : ''}
        {pace ? ` · ${pace}` : ''}
      </span>
    </button>
  )
}

export function HistoryPage() {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const [sessions, setSessions] = useState(() =>
    [...loadSessions()].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt)),
  )
  const [routineFilter, setRoutineFilter] = useState('all')

  function updateActual(sessionId: string, item: PerformedItem, actual: Actual) {
    const next = sessions.map((session) =>
      session.id === sessionId
        ? {
            ...session,
            items: session.items.map((existing) =>
              existing === item ? { ...existing, actual } : existing,
            ),
          }
        : session,
    )

    setSessions(next)
    saveSessions(next)
  }

  function updateNotes(sessionId: string, notes: string) {
    const next = sessions.map((session) =>
      session.id === sessionId ? { ...session, notes } : session,
    )

    setSessions(next)
    saveSessions(next)
  }

  const routineNames = [...new Set(sessions.map((session) => session.routineName))]
  const visibleSessions =
    routineFilter === 'all'
      ? sessions
      : sessions.filter((session) => session.routineName === routineFilter)
  const stats = summarizeSessions(visibleSessions)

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
                  value={`${formatNumber(Math.round(toDisplayWeight(stats.volumeKg, unit) ?? 0))} ${unit}`}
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
                        {formatDate(session.finishedAt, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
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

                  {session.notes ? (
                    <p className="mt-3 border-t border-line pt-3 text-sm text-ink-muted">
                      {session.notes}
                    </p>
                  ) : null}

                  {session.items.length > 0 ? (
                    <details className="mt-4 border-t border-line pt-3">
                      <summary className="cursor-pointer text-sm font-medium text-accent">
                        {t('history.details')}
                      </summary>
                      <label className="mt-3 flex flex-col gap-1">
                        <span className="text-xs font-medium text-ink-muted">
                          {t('history.sessionNotes')}
                        </span>
                        <textarea
                          rows={2}
                          value={session.notes}
                          onChange={(event) => updateNotes(session.id, event.target.value)}
                          placeholder={t('history.sessionNotesPlaceholder')}
                          className={`${inputField} text-sm`}
                        />
                      </label>
                      <ul className="mt-3 flex flex-col gap-3">
                        {groupItems(session.items).map((group) => (
                          <li key={group.key}>
                            <p className="text-sm font-semibold">{group.exerciseName}</p>
                            <ul className="mt-1 flex flex-wrap gap-1.5">
                              {group.items.map((item) => (
                                <li key={`${item.roundIndex}-${item.setIndex}-${item.completedAt}`}>
                                  <SetChip
                                    item={item}
                                    unit={unit}
                                    onSave={(actual) => updateActual(session.id, item, actual)}
                                  />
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

      <Link to="/routines" className={`${primaryButton} self-start`}>
        {t('history.backToRoutines')}
      </Link>
    </div>
  )
}

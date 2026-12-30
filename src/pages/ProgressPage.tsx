import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ProgressSummary } from '@/components/history/ProgressSummary'
import { TrendChart } from '@/components/history/TrendChart'
import { exerciseCatalogById } from '@/data/exercises'
import { useProfile } from '@/hooks/useProfile'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import {
  loadFavoriteExerciseKeys,
  saveFavoriteExerciseKeys,
  toggleFavoriteExerciseKey,
} from '@/lib/favorites'
import { downloadHistoryCsv } from '@/lib/historyCsv'
import { formatDate, formatNumber } from '@/lib/locale'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import {
  buildExerciseProgress,
  isTrackableProgress,
  orderProgressByFavorites,
  type ExerciseProgress,
  type SessionExerciseProgress,
} from '@/lib/progression'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { loadSessions } from '@/lib/routines'
import { strengthRatio } from '@/lib/strengthRatio'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { toDisplayWeight, type WeightUnit } from '@/lib/units'

function formatLoad(weightKg: number, unit: WeightUnit): string {
  const value = toDisplayWeight(weightKg, unit) ?? weightKg
  return `${formatNumber(value, { maximumFractionDigits: 1 })} ${unit}`
}

function bestLabel(
  metric: ExerciseProgress['metric'],
  assisted: boolean,
  best: Pick<ExerciseProgress, 'bestValue' | 'bestWeightKg' | 'bestOneRepMaxKg'>,
  unit: WeightUnit,
): string {
  if (assisted && best.bestWeightKg !== null) {
    return formatLoad(best.bestWeightKg, unit)
  }

  if (best.bestOneRepMaxKg !== null) {
    return `≈ ${formatLoad(best.bestOneRepMaxKg, unit)}`
  }

  return formatMetricValue(metric, best.bestValue)
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
      className={`size-5 ${filled ? 'fill-current' : 'fill-none'}`}
    >
      <path d="m12 3.6 2.6 5.2 5.8.9-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.9z" />
    </svg>
  )
}

type Period = 'all' | '3m' | '1y'

const PERIOD_MONTHS: Record<Exclude<Period, 'all'>, number> = { '3m': 3, '1y': 12 }

/** Oldest instant a period includes, as an ISO string that sorts before any later one. */
function periodStart(period: Period): string {
  if (period === 'all') {
    return ''
  }

  const date = new Date()
  date.setMonth(date.getMonth() - PERIOD_MONTHS[period])
  return date.toISOString()
}

function SessionRow({
  session,
  metric,
  assisted,
  unit,
  loggedByHand,
}: {
  loggedByHand: boolean
  session: SessionExerciseProgress
  metric: ExerciseProgress['metric']
  assisted: boolean
  unit: WeightUnit
}) {
  const { t } = useTranslation()

  return (
    <li className="border-b border-line py-2 text-sm last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-ink-muted">
          {formatDate(session.finishedAt, { dateStyle: 'medium' })}
          {loggedByHand ? (
            <>
              {' · '}
              <Link to="/log" className="font-medium text-accent underline underline-offset-4">
                {t('history.loggedByHand')}
              </Link>
            </>
          ) : null}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
          <span>{t('progress.setCount', { count: session.setCount })}</span>
          <span className="font-semibold">{bestLabel(metric, assisted, session, unit)}</span>
          {session.volumeKg > 0 ? (
            <span className="text-xs text-ink-muted">{formatLoad(session.volumeKg, unit)}</span>
          ) : null}
        </span>
      </div>
      {session.sets.length > 0 ? (
        <ul
          aria-label={t('progress.performedSets')}
          className="mt-1.5 flex flex-wrap gap-1.5 tabular-nums"
        >
          {session.sets.map((set, index) => (
            <li
              key={index}
              className="rounded-md border border-line px-2 py-0.5 text-xs text-ink-muted"
            >
              {formatMetricValue(metric, set.value)}
              {set.weightKg !== null ? ` × ${formatLoad(set.weightKg, unit)}` : null}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}

function ExerciseCard({
  exercise,
  unit,
  isFavorite,
  onToggleFavorite,
  since,
  loggedIds,
  bodyWeightKg,
}: {
  bodyWeightKg: number | null
  since: string
  loggedIds: ReadonlySet<string>
  exercise: ExerciseProgress
  unit: WeightUnit
  isFavorite: boolean
  onToggleFavorite: () => void
}) {
  const { t } = useTranslation()
  const weighted = exercise.bestOneRepMaxKg !== null
  const assisted = exercise.assisted && exercise.bestWeightKg !== null
  const ratio = strengthRatio(exercise, bodyWeightKg)
  // Sessions come newest first; the trend reads left to right in time order. A
  // weighted exercise plots estimated maxes only, and an assisted one the least help, never
  // mixed with rep counts.
  const trend = exercise.sessions
    .filter((session) => session.finishedAt >= since)
    .filter((session) => !assisted || session.bestWeightKg !== null)
    .map((session) => ({
      at: session.finishedAt,
      value: weighted ? (session.bestOneRepMaxKg ?? 0) : session.trend,
    }))
    .filter((point) => assisted || point.value > 0)
    .reverse()

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-full min-[24rem]:basis-0">
          <h2 className="text-lg font-semibold tracking-tight">{exercise.name}</h2>
          <p className="text-xs text-ink-muted">
            {t(`metrics.${exercise.metric}`)} ·{' '}
            {t('progress.setCount', { count: exercise.totalSets })} ·{' '}
            {t('progress.sessionCount', { count: exercise.sessions.length })}
          </p>
        </div>
        <div className="flex items-start gap-2">
          <dl className="flex flex-wrap justify-end gap-x-6 gap-y-2 text-right">
            <div>
              <dt className="text-xs font-medium text-ink-muted">
                {assisted
                  ? t('progress.leastAssistance')
                  : weighted
                    ? t('progress.estimatedOneRepMax')
                    : t('progress.best')}
              </dt>
              <dd className="font-semibold tabular-nums">
                {bestLabel(exercise.metric, assisted, exercise, unit)}
              </dd>
              {ratio === null ? null : (
                <dd className="text-xs text-ink-muted">
                  {t('progress.bodyWeightRatio', {
                    ratio: formatNumber(ratio, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    }),
                  })}
                </dd>
              )}
            </div>
            {exercise.volumeKg > 0 ? (
              <div>
                <dt className="text-xs font-medium text-ink-muted">{t('progress.volume')}</dt>
                <dd className="font-semibold tabular-nums">
                  {formatLoad(exercise.volumeKg, unit)}
                </dd>
              </div>
            ) : null}
          </dl>
          <button
            type="button"
            aria-pressed={isFavorite}
            aria-label={
              isFavorite
                ? t('progress.unfavorite', { name: exercise.name })
                : t('progress.favorite', { name: exercise.name })
            }
            onClick={onToggleFavorite}
            className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-surface ${
              isFavorite ? 'text-accent' : 'text-ink-muted hover:text-accent'
            }`}
          >
            <StarIcon filled={isFavorite} />
          </button>
        </div>
      </div>

      {trend.length > 1 ? (
        <div className="mt-4">
          <TrendChart
            name={exercise.name}
            metricLabel={
              assisted
                ? t('workout.assistanceLabel', { unit })
                : weighted
                  ? `${t('progress.estimatedOneRepMax')} (${unit})`
                  : t(`metrics.${exercise.metric}`)
            }
            points={trend}
            format={(value) =>
              weighted || assisted
                ? formatLoad(value, unit)
                : formatMetricValue(exercise.metric, value)
            }
          />
        </div>
      ) : since && exercise.sessions.length > 1 ? (
        <p className="mt-4 text-xs text-ink-muted">{t('progress.noTrend')}</p>
      ) : null}

      <details className="mt-4 border-t border-line pt-3">
        <summary className="cursor-pointer text-sm font-medium text-accent">
          {t('progress.sessionHistory')}
        </summary>
        <ol className="mt-2 flex flex-col">
          {exercise.sessions.map((session) => (
            <SessionRow
              key={session.sessionId}
              session={session}
              metric={exercise.metric}
              assisted={assisted}
              unit={unit}
              loggedByHand={loggedIds.has(session.sessionId)}
            />
          ))}
        </ol>
      </details>
    </article>
  )
}

export function ProgressPage() {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const { profile } = useProfile()
  const [sessions, setSessions] = useState(() => loadSessions())
  const [loggedResults, setLoggedResults] = useState(() => loadLoggedResults())
  const [favorites, setFavorites] = useState(() => loadFavoriteExerciseKeys())
  const [period, setPeriod] = useState<Period>('all')

  useEffect(
    () =>
      subscribeDataReplaced(() => {
        setSessions(loadSessions())
        setLoggedResults(loadLoggedResults())
        setFavorites(loadFavoriteExerciseKeys())
      }),
    [],
  )
  const since = periodStart(period)
  const loggedIds = useMemo(
    () => new Set(loggedResults.map((result) => result.id)),
    [loggedResults],
  )
  const exercises = useMemo(
    () =>
      buildExerciseProgress([
        ...sessions,
        ...loggedResults.map((result) => ({
          id: result.id,
          finishedAt: result.performedAt,
          items: loggedResultItems(result),
        })),
      ]),
    [sessions, loggedResults],
  )

  const { main, other } = useMemo(() => {
    const favoriteKeys = new Set(favorites)
    const ordered = orderProgressByFavorites(exercises, (key) => favoriteKeys.has(key))
    const main: ExerciseProgress[] = []
    const other: ExerciseProgress[] = []

    for (const exercise of ordered) {
      // Mobility work has no progress series worth comparing, and a single
      // session without a value has nothing to compare yet: both wait below,
      // unless the user starred the exercise.
      const trackable =
        exerciseCatalogById.get(exercise.key)?.category !== 'mobility' &&
        isTrackableProgress(exercise)

      if (favoriteKeys.has(exercise.key) || trackable) {
        main.push(exercise)
      } else {
        other.push(exercise)
      }
    }

    // Nothing has enough history yet: showing the full list beats hiding it all.
    if (main.length === 0) {
      return { main: other, other: [] }
    }

    return { main, other }
  }, [exercises, favorites])

  function toggleFavorite(key: string) {
    setFavorites((previous) => {
      const next = toggleFavoriteExerciseKey(previous, key)
      saveFavoriteExerciseKeys(next)
      return next
    })
  }

  function renderCard(exercise: ExerciseProgress) {
    return (
      <li key={exercise.key}>
        <ExerciseCard
          exercise={exercise}
          unit={unit}
          bodyWeightKg={profile?.bodyWeightKg ?? null}
          since={since}
          loggedIds={loggedIds}
          isFavorite={favorites.includes(exercise.key)}
          onToggleFavorite={() => toggleFavorite(exercise.key)}
        />
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('progress.title')}</h1>
        <div className="flex flex-wrap gap-3">
          <Link to="/log" className={exercises.length === 0 ? secondaryButton : primaryButton}>
            {t('progress.logResult')}
          </Link>
          {exercises.length > 0 ? (
            <button
              type="button"
              onClick={() => downloadHistoryCsv(sessions, loggedResults, unit)}
              className={secondaryButton}
            >
              {t('progress.csv.action')}
            </button>
          ) : null}
        </div>
      </header>

      {exercises.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('progress.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('progress.emptyBody')}</p>
          <Link to="/routines" className={`${primaryButton} mt-6`}>
            {t('home.startWorkout')}
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          <ProgressSummary sessions={sessions} loggedResults={loggedResults} />
          <label className="flex items-center gap-2 self-end text-sm">
            <span className="font-medium">{t('progress.period')}</span>
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value as Period)}
              className={`${inputField} w-auto`}
            >
              <option value="all">{t('progress.periods.all')}</option>
              <option value="1y">{t('progress.periods.year')}</option>
              <option value="3m">{t('progress.periods.quarter')}</option>
            </select>
          </label>
          <ol className="flex flex-col gap-4">{main.map(renderCard)}</ol>
          {other.length > 0 ? (
            <details className="rounded-2xl border border-dashed border-line px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-accent">
                {t('progress.otherExercises', { count: other.length })}
              </summary>
              <p className="mt-2 text-xs text-ink-muted">{t('progress.otherExercisesHint')}</p>
              <ol className="mt-4 flex flex-col gap-4">{other.map(renderCard)}</ol>
            </details>
          ) : null}
        </div>
      )}
    </div>
  )
}

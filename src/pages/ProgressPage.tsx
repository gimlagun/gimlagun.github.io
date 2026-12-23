import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { exerciseCatalogById } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import {
  loadFavoriteExerciseKeys,
  saveFavoriteExerciseKeys,
  toggleFavoriteExerciseKey,
} from '@/lib/favorites'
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
import { loadSessions } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { toDisplayWeight, type WeightUnit } from '@/lib/units'

function formatLoad(weightKg: number, unit: WeightUnit): string {
  const value = toDisplayWeight(weightKg, unit) ?? weightKg
  return `${formatNumber(value, { maximumFractionDigits: 1 })} ${unit}`
}

function bestLabel(
  metric: ExerciseProgress['metric'],
  bestValue: number | null,
  bestOneRepMaxKg: number | null,
  unit: WeightUnit,
): string {
  if (bestOneRepMaxKg !== null) {
    return `≈ ${formatLoad(bestOneRepMaxKg, unit)}`
  }

  return formatMetricValue(metric, bestValue)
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

/** Simple trend line: no axes, just the shape of the series. */
function Sparkline({ values, label }: { values: number[]; label: string }) {
  const width = 240
  const height = 48
  const padding = 4
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min

  const points = values.map((value, index) => {
    const x = padding + (index / (values.length - 1)) * (width - padding * 2)
    const y =
      span === 0 ? height / 2 : padding + (1 - (value - min) / span) * (height - padding * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="h-12 w-full max-w-72 text-accent"
    >
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SessionRow({
  session,
  metric,
  unit,
}: {
  session: SessionExerciseProgress
  metric: ExerciseProgress['metric']
  unit: WeightUnit
}) {
  const { t } = useTranslation()

  return (
    <li className="border-b border-line py-2 text-sm last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-ink-muted">
          {formatDate(session.finishedAt, { dateStyle: 'medium' })}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
          <span>{t('progress.setCount', { count: session.setCount })}</span>
          <span className="font-semibold">
            {bestLabel(metric, session.bestValue, session.bestOneRepMaxKg, unit)}
          </span>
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
              {set.side ? `${t(`progress.side.${set.side}`)} · ` : null}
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
}: {
  exercise: ExerciseProgress
  unit: WeightUnit
  isFavorite: boolean
  onToggleFavorite: () => void
}) {
  const { t } = useTranslation()
  // Sessions come newest first; the trend reads left to right in time order.
  const trend = exercise.sessions
    .map((session) => session.trend)
    .filter((value) => value > 0)
    .reverse()

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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
                {exercise.bestOneRepMaxKg !== null
                  ? t('progress.estimatedOneRepMax')
                  : t('progress.best')}
              </dt>
              <dd className="font-semibold tabular-nums">
                {bestLabel(exercise.metric, exercise.bestValue, exercise.bestOneRepMaxKg, unit)}
              </dd>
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
          <Sparkline values={trend} label={t('progress.trend', { name: exercise.name })} />
        </div>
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
              unit={unit}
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
  const [sessions] = useState(() => loadSessions())
  const [loggedResults] = useState(() => loadLoggedResults())
  const [favorites, setFavorites] = useState(() => loadFavoriteExerciseKeys())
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
          isFavorite={favorites.includes(exercise.key)}
          onToggleFavorite={() => toggleFavorite(exercise.key)}
        />
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('progress.title')}
          </h1>
          <p className="text-ink-muted">{t('progress.subtitle')}</p>
        </div>
        <Link to="/log" className={primaryButton}>
          {t('progress.logResult')}
        </Link>
      </header>

      {exercises.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('progress.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('progress.emptyBody')}</p>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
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

      <Link to="/history" className={`${secondaryButton} self-start`}>
        {t('progress.backToHistory')}
      </Link>
    </div>
  )
}

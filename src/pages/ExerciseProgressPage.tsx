import { useMemo, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { ExerciseDetails } from '@/components/ExerciseDetails'
import { ExerciseChart } from '@/components/history/ExerciseChart'
import { PeriodSelect } from '@/components/history/PeriodSelect'
import { StarIcon } from '@/components/history/StarIcon'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { useExerciseProgress } from '@/hooks/useExerciseProgress'
import { useProfile } from '@/hooks/useProfile'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseSlug } from '@/lib/exercisePath'
import { resultName } from '@/lib/exerciseRef'
import { formatDate, formatNumber } from '@/lib/locale'
import { formatMetricValue } from '@/lib/metrics'
import { periodStart, readPeriod } from '@/lib/progressPeriod'
import { bestLabel, formatDone, formatLoad, shownSeries } from '@/lib/progressText'
import {
  progressSince,
  type ExerciseProgress,
  type SessionExerciseProgress,
} from '@/lib/progression'
import { strengthRatio } from '@/lib/strengthRatio'
import { secondaryButton } from '@/lib/styles'
import type { WeightUnit } from '@/lib/units'

const SESSIONS_SHOWN = 20

function Figures({ exercise, unit }: { exercise: ExerciseProgress; unit: WeightUnit }) {
  const { t } = useTranslation()
  const { profile } = useProfile()
  const { metric, assisted, bestWeightKg, bestWeightValue, bestOneRepMaxKg } = exercise
  const ratio = strengthRatio(exercise, profile?.bodyWeightKg ?? null)

  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-3">
      <div>
        <dt className="text-detail font-medium text-ink-muted">
          {bestWeightKg === null
            ? t('progress.best')
            : assisted
              ? t('progress.leastAssistance')
              : t('progress.heaviestWeight')}
        </dt>
        <dd className="text-title font-semibold tabular-nums">
          {bestWeightKg === null
            ? formatDone(metric, exercise.bestValue, t)
            : formatLoad(bestWeightKg, unit)}
        </dd>
        {bestWeightValue === null ? null : (
          <dd className="text-detail text-ink-muted tabular-nums">
            {formatDone(metric, bestWeightValue, t)}
          </dd>
        )}
      </div>
      {bestOneRepMaxKg === null ? null : (
        <div>
          <dt className="text-detail font-medium text-ink-muted">
            {t('progress.estimatedOneRepMax')}
          </dt>
          <dd className="text-heading leading-9 font-medium tabular-nums">
            ≈ {formatLoad(bestOneRepMaxKg, unit)}
          </dd>
          {ratio === null ? null : (
            <dd className="text-detail text-ink-muted">
              {t('progress.bodyWeightRatio', {
                ratio: formatNumber(ratio, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                }),
              })}
            </dd>
          )}
        </div>
      )}
    </dl>
  )
}

function SessionRow({
  session,
  metric,
  unit,
  routineName,
}: {
  session: SessionExerciseProgress
  metric: ExerciseProgress['metric']
  unit: WeightUnit
  /** Null for a result logged by hand. */
  routineName: string | null
}) {
  const { t } = useTranslation()

  return (
    <li className="border-b border-line py-3 text-detail last:border-b-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-ink-muted">
          {formatDate(session.finishedAt, { dateStyle: 'medium' })}
          {' · '}
          <Link
            to={routineName === null ? '/log' : `/history#session-${session.sessionId}`}
            className="font-medium break-words text-accent underline underline-offset-4"
          >
            {routineName ?? t('history.loggedByHand')}
          </Link>
        </span>
        <span className="shrink-0 font-semibold tabular-nums">
          {bestLabel(metric, session, unit)}
        </span>
      </div>
      <ul
        aria-label={t('progress.performedSets')}
        className="mt-1.5 flex flex-wrap gap-1.5 tabular-nums"
      >
        {session.sets.map((set, index) => (
          <li
            key={index}
            className="rounded-md border border-line px-2 py-0.5 text-detail text-ink-muted"
          >
            {formatMetricValue(metric, set.value)}
            {set.weightKg !== null ? ` × ${formatLoad(set.weightKg, unit)}` : null}
          </li>
        ))}
      </ul>
      {session.confirmed ? null : (
        <p className="mt-1.5 text-detail text-ink-muted">{t('progress.notConfirmed')}</p>
      )}
    </li>
  )
}

/** Everything about one exercise: its figures, its line and the sessions behind them. */
export function ExerciseProgressPage() {
  const { exerciseSlug: slug = '' } = useParams()
  // Another exercise starts afresh, with its instructions and its older sessions folded.
  return <ExerciseScreen key={slug} slug={slug} />
}

function ExerciseScreen({ slug }: { slug: string }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { sessions, exercises, favorites, toggleFavorite } = useExerciseProgress()
  const [sessionsShown, setSessionsShown] = useState(SESSIONS_SHOWN)
  const [showDetails, setShowDetails] = useState(false)
  const period = readPeriod(searchParams.get('period'))
  const all = exercises.find(({ key }) => exerciseSlug(key) === slug)
  const exercise = useMemo(() => all && progressSince(all, periodStart(period)), [all, period])
  const routineNames = useMemo(
    () => new Map(sessions.map((session) => [session.id, session.routineName])),
    [sessions],
  )
  const catalog = exerciseCatalogById.get(all?.key ?? slug)
  const fromProgress = (location.state as { fromProgress?: boolean } | null)?.fromProgress === true

  /** Back to the list as it was left, unless the link opens somewhere else. */
  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (fromProgress && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      void navigate(-1)
    }
  }

  const name = all
    ? resultName(all.key, all.name, language)
    : catalog
      ? localizedText(catalog.name, language)
      : t('progress.unknownExercise')
  const series = exercise ? shownSeries(exercise, unit, t) : null
  const isFavorite = all ? favorites.includes(all.key) : false

  return (
    <div className="flex flex-col gap-6 pb-6">
      <header>
        <BackLink to="/progress" onClick={goBack}>
          {t('log.backToProgress')}
        </BackLink>
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 text-title font-semibold tracking-tight break-words">{name}</h1>
          {all ? (
            <button
              type="button"
              aria-pressed={isFavorite}
              aria-label={
                isFavorite ? t('progress.unfavorite', { name }) : t('progress.favorite', { name })
              }
              onClick={() => toggleFavorite(all.key)}
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-surface-raised ${
                isFavorite ? 'text-accent' : 'text-ink-muted hover:text-accent'
              }`}
            >
              <StarIcon filled={isFavorite} className="size-6" />
            </button>
          ) : null}
        </div>
      </header>

      {catalog ? (
        <details
          open={showDetails}
          onToggle={(event) => setShowDetails(event.currentTarget.open)}
          className="rounded-2xl border border-line px-4 py-3"
        >
          <summary className="cursor-pointer text-detail font-medium text-accent">
            {t('workout.howTo')}
          </summary>
          {showDetails ? (
            <div className="mt-3 max-w-2xl">
              <ExerciseDetails exercise={catalog} />
            </div>
          ) : null}
        </details>
      ) : null}

      {!exercise || !series ? (
        catalog ? (
          <p className="text-reading text-ink-muted">{t('progress.unknownExercise')}</p>
        ) : null
      ) : (
        <>
          <div className="self-end">
            <PeriodSelect
              period={period}
              onChange={(next) =>
                setSearchParams(next === 'all' ? {} : { period: next }, {
                  replace: true,
                  state: location.state,
                })
              }
            />
          </div>
          {exercise.sessions.length === 0 ? (
            <p className="text-reading text-ink-muted">{t('progress.noResults')}</p>
          ) : (
            <>
              <Figures exercise={exercise} unit={unit} />
              {series.changed ? (
                <ExerciseChart
                  name={name}
                  metricLabel={
                    series.kind === 'oneRepMax'
                      ? `${t('progress.estimatedOneRepMax')} (${unit})`
                      : series.kind === 'weight'
                        ? t(exercise.assisted ? 'workout.assistanceLabel' : 'workout.weightLabel', {
                            unit,
                          })
                        : t(`metrics.${exercise.metric}`)
                  }
                  series={series}
                />
              ) : period !== 'all' && series.points.length === 1 ? (
                <p className="text-detail text-ink-muted">{t('progress.noTrend')}</p>
              ) : null}
              <section aria-labelledby="sessions">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <h2 id="sessions" className="text-heading font-semibold tracking-tight">
                    {t('progress.sessionHistory')}
                  </h2>
                  <p className="text-detail text-ink-muted">
                    {t('progress.sessionCount', { count: exercise.sessions.length })}
                    {' · '}
                    {t('progress.setCount', { count: exercise.totalSets })}
                  </p>
                </div>
                <ol className="mt-2 flex flex-col">
                  {exercise.sessions.slice(0, sessionsShown).map((session) => (
                    <SessionRow
                      key={session.sessionId}
                      session={session}
                      metric={exercise.metric}
                      unit={unit}
                      routineName={routineNames.get(session.sessionId) ?? null}
                    />
                  ))}
                </ol>
                {exercise.sessions.length > sessionsShown ? (
                  <button
                    type="button"
                    onClick={() => setSessionsShown(sessionsShown + SESSIONS_SHOWN)}
                    className={`${secondaryButton} mt-3`}
                  >
                    {t('history.showOlder')}
                  </button>
                ) : null}
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { ExerciseRow } from '@/components/history/ExerciseRow'
import { PeriodSelect } from '@/components/history/PeriodSelect'
import { ProgressSummary } from '@/components/history/ProgressSummary'
import { exerciseCatalogById } from '@/data/exercises'
import { useExerciseProgress } from '@/hooks/useExerciseProgress'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseRowId } from '@/lib/exercisePath'
import { resultName } from '@/lib/exerciseRef'
import { createSearchText, searchItems } from '@/lib/filter'
import { downloadHistoryCsv } from '@/lib/historyCsv'
import { periodStart, type ProgressPeriod } from '@/lib/progressPeriod'
import {
  isTrackableProgress,
  orderProgressByFavorites,
  progressSince,
  type ExerciseProgress,
} from '@/lib/progression'
import { compactButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'

/** With fewer exercises, looking is faster than typing. */
const SEARCH_FROM = 10
/** After this long without it, an exercise waits in the folded list. */
const LATELY_DAYS = 42

type ListView = {
  /** The history entry the list was left at. */
  at: string
  exerciseKey: string
  scroll: number
  query: string
  period: ProgressPeriod
  otherOpen: boolean
}

/** How the list was when an exercise was opened, so that going back returns to the same place. */
let leftView: ListView | null = null

export function ProgressPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const location = useLocation()
  const { sessions, loggedResults, exercises, favorites } = useExerciseProgress()
  const [returning] = useState(() => (leftView?.at === location.key ? leftView : null))
  const [query, setQuery] = useState(returning?.query ?? '')
  const [period, setPeriod] = useState<ProgressPeriod>(returning?.period ?? 'all')
  const [otherOpen, setOtherOpen] = useState(returning?.otherOpen ?? false)

  useEffect(() => {
    if (returning) {
      window.scrollTo(0, returning.scroll)
      document.getElementById(exerciseRowId(returning.exerciseKey))?.focus({ preventScroll: true })
    }
  }, [returning])

  const { main, other } = useMemo(() => {
    const since = periodStart(period)
    const lately = new Date(Date.now() - LATELY_DAYS * 86_400_000).toISOString()
    const favoriteKeys = new Set(favorites)
    const ordered = orderProgressByFavorites(exercises, (key) => favoriteKeys.has(key))
    const main: ExerciseProgress[] = []
    const other: ExerciseProgress[] = []

    for (const exercise of ordered) {
      // Mobility work has no progress series worth comparing, and a single
      // session without a value has nothing to compare yet: both wait below,
      // unless the user starred the exercise. So does what was not done lately.
      const trackable =
        exerciseCatalogById.get(exercise.key)?.category !== 'mobility' &&
        isTrackableProgress(exercise) &&
        exercise.lastPerformedAt >= lately

      const list = favoriteKeys.has(exercise.key) || trackable ? main : other
      list.push(progressSince(exercise, since))
    }

    // Nothing recent has enough history: showing the full list beats hiding it all.
    if (main.length === 0) {
      return { main: other, other: [] }
    }

    return { main, other }
  }, [exercises, favorites, period])

  const nameOf = (exercise: ExerciseProgress) => resultName(exercise.key, exercise.name, language)
  const showSearch = exercises.length >= SEARCH_FROM
  const searching = showSearch && query.trim() !== ''
  const found = searching
    ? searchItems([...main, ...other], query, (exercise) => createSearchText([nameOf(exercise)]))
    : main

  function renderRows(list: readonly ExerciseProgress[]) {
    return (
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3">
        {list.map((exercise) => (
          <li key={exercise.key} className="min-w-0">
            <ExerciseRow
              exercise={exercise}
              name={nameOf(exercise)}
              unit={unit}
              period={period}
              isFavorite={favorites.includes(exercise.key)}
              onOpen={() => {
                leftView = {
                  at: location.key,
                  exerciseKey: exercise.key,
                  scroll: window.scrollY,
                  query,
                  period,
                  otherOpen,
                }
              }}
            />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title font-semibold tracking-tight">{t('progress.title')}</h1>
        <Link to="/log" className={`${compactButton} shrink-0 pointer-coarse:min-h-11`}>
          {t('progress.logResult')}
        </Link>
      </header>

      {exercises.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-heading font-semibold">{t('progress.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-reading text-ink-muted">
            {t('progress.emptyBody')}
          </p>
          <Link to="/routines" className={`${primaryButton} mt-6`}>
            {t('home.startWorkout')}
          </Link>
        </section>
      ) : (
        <>
          <ProgressSummary sessions={sessions} loggedResults={loggedResults} />
          <section aria-labelledby="exercises" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="exercises" className="text-heading font-semibold tracking-tight">
                {t('progress.exercises')}
              </h2>
              <PeriodSelect period={period} onChange={setPeriod} />
            </div>
            {showSearch ? (
              <>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('catalog.search')}
                  aria-label={t('catalog.search')}
                  className={inputField}
                />
                <p
                  role="status"
                  className={found.length === 0 ? 'text-reading text-ink-muted' : 'sr-only'}
                >
                  {!searching
                    ? ''
                    : found.length === 0
                      ? t('progress.searchEmpty')
                      : t('progress.found', { count: found.length })}
                </p>
              </>
            ) : null}
            {renderRows(found)}
            {!searching && other.length > 0 ? (
              <details
                open={otherOpen}
                onToggle={(event) => setOtherOpen(event.currentTarget.open)}
                className="rounded-2xl border border-dashed border-line px-3 py-3 sm:px-4"
              >
                <summary className="cursor-pointer text-detail font-medium text-accent">
                  {t('progress.otherExercises', { count: other.length })}
                </summary>
                <p className="my-2 text-detail text-ink-muted">
                  {t('progress.otherExercisesHint')}
                </p>
                {renderRows(other)}
              </details>
            ) : null}
          </section>
          <button
            type="button"
            onClick={() => downloadHistoryCsv(sessions, loggedResults, unit)}
            className={`${secondaryButton} self-start`}
          >
            {t('progress.csv.action')}
          </button>
        </>
      )}
    </div>
  )
}

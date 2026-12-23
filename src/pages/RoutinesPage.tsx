import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { formatDuration } from '@/lib/format'
import { formatDate } from '@/lib/locale'
import { clearActiveWorkout, loadActiveWorkoutDraft } from '@/lib/activeWorkout'
import { createSearchText, searchItems } from '@/lib/filter'
import { loadSessions } from '@/lib/routines'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { RoutineCard } from '@/components/RoutineCard'
import { SessionSets } from '@/components/SessionSets'
import { TodayPlanCard } from '@/components/TodayPlanCard'

/** From this many routines on, the list gets a search box. */
const SEARCH_THRESHOLD = 10

export function RoutinesPage() {
  const { t } = useTranslation()
  const { routines, deleteRoutine } = useRoutines()
  const { plans } = usePlans()
  const [query, setQuery] = useState('')
  const showSearch = routines.length >= SEARCH_THRESHOLD
  const visibleRoutines = useMemo(
    () =>
      searchItems(routines, showSearch ? query : '', (routine) =>
        createSearchText([routine.name, routine.description]),
      ),
    [routines, showSearch, query],
  )
  const listRef = useRef<HTMLUListElement>(null)
  const [sessions] = useState(() => loadSessions().slice(0, 5))
  const [draft, setDraft] = useState(() => {
    const stored = loadActiveWorkoutDraft()
    if (!stored) {
      return null
    }

    const routine = routines.find((item) => item.id === stored.routineId)
    const doneSets = Object.values(stored.entries)
      .flat()
      .filter((entry) => entry.done).length

    if (!routine || stored.startedAt === null) {
      return null
    }

    return { routine, doneSets }
  })

  function handleDelete(routineId: string, routineName: string) {
    const planCount = plans.filter((plan) =>
      plan.days.some((day) => day.routineId === routineId),
    ).length
    const message =
      planCount > 0
        ? t('routines.deleteConfirmPlans', { name: routineName, count: planCount })
        : t('routines.deleteConfirm', { name: routineName })

    if (window.confirm(message)) {
      // The deleted card had focus: hand it to a neighbour instead of losing it.
      const index = routines.findIndex((routine) => routine.id === routineId)
      const cards = listRef.current?.children
      const next = cards?.[index + 1] ?? cards?.[index - 1] ?? document.querySelector('h1')
      if (next instanceof HTMLElement) {
        next.tabIndex = -1
        next.focus({ preventScroll: true })
      }
      deleteRoutine(routineId)
    }
  }

  return (
    <div className="flex flex-col gap-10 pb-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('routines.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/library" className={primaryButton}>
            {t('routines.library')}
          </Link>
          <Link to="/routines/new" className={secondaryButton}>
            {t('routines.new')}
          </Link>
        </div>
      </header>

      {draft ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3">
          <div>
            <p className="text-sm font-semibold">{t('routines.inProgress')}</p>
            <p className="text-xs text-ink-muted">
              {draft.routine.name} · {t('routines.sessionSetsDone', { done: draft.doneSets })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t('workout.discardConfirm'))) {
                  clearActiveWorkout()
                  setDraft(null)
                }
              }}
              className="text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              {t('routines.discardDraft')}
            </button>
            <Link to={`/workout/${draft.routine.id}`} className={primaryButton}>
              {t('routines.resume')}
            </Link>
          </div>
        </section>
      ) : null}

      <TodayPlanCard />

      {routines.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('routines.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('routines.emptyBody')}</p>
          <Link to="/library" className={`${primaryButton} mt-6`}>
            {t('routines.library')}
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {showSearch ? (
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('library.search')}
              aria-label={t('library.search')}
              className={inputField}
            />
          ) : null}
          <p
            role="status"
            className={visibleRoutines.length === 0 ? 'text-sm text-ink-muted' : 'sr-only'}
          >
            {visibleRoutines.length === 0
              ? t('routines.searchEmpty')
              : query.trim()
                ? t('library.results', { count: visibleRoutines.length })
                : ''}
          </p>
          <ul ref={listRef} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleRoutines.map((routine) => (
              <li key={routine.id}>
                <RoutineCard
                  routine={routine}
                  onDelete={() => handleDelete(routine.id, routine.name)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <section aria-labelledby="recent-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            {t('routines.recentTitle')}
          </h2>
          <Link
            to="/history"
            className="text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            {t('routines.viewAll')}
          </Link>
        </div>
        {sessions.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">{t('routines.noSessions')}</p>
        ) : (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-4"
              >
                <div>
                  <p className="font-medium">{session.routineName}</p>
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
                    <SessionSets session={session} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

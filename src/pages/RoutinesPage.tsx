import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import { formatTotalTime } from '@/lib/format'
import { formatDate } from '@/lib/locale'
import { createSearchText, searchItems } from '@/lib/filter'
import { withoutFormatting } from '@/lib/formattedText'
import { plansUsingRoutine } from '@/lib/plans'
import type { Routine } from '@/lib/routines'
import { inputField } from '@/lib/styles'
import { Disclosure } from '@/components/Disclosure'
import { AddRoutineLinks } from '@/components/home/AddRoutineLinks'
import { InstallInvitation } from '@/components/home/InstallInvitation'
import { NextWorkoutCard } from '@/components/home/NextWorkoutCard'
import { PlanCheckNote } from '@/components/home/PlanCheckNote'
import { PlanNextCard } from '@/components/home/PlanNextCard'
import { StarterPicker } from '@/components/home/StarterPicker'
import { SuggestedRoutines } from '@/components/home/SuggestedRoutines'
import { VisitReasonQuestion } from '@/components/home/VisitReasonQuestion'
import { RoutineRow } from '@/components/RoutineRow'
import { UndoNotice } from '@/components/UndoNotice'

/** From this many routines on, the list gets a search box. */
const SEARCH_THRESHOLD = 10

export function RoutinesPage() {
  const { t } = useTranslation()
  const { routines, deleteRoutine, deleted, undoDelete } = useRoutines()
  const { plans, currentPlan } = usePlans()
  const activeWorkout = useActiveWorkout()
  const [query, setQuery] = useState('')
  const showSearch = routines.length >= SEARCH_THRESHOLD
  const visibleRoutines = useMemo(
    () =>
      searchItems(routines, showSearch ? query : '', (routine) =>
        createSearchText([routine.name, withoutFormatting(routine.description)]),
      ),
    [routines, showSearch, query],
  )
  // The routines of the plan in use are folded under its name; a search looks at all of them.
  const [planOpen, setPlanOpen] = useState(false)
  const searching = showSearch && query.trim() !== ''
  const inPlan = (routine: Routine) =>
    !searching && currentPlan !== null && currentPlan.routineIds.includes(routine.id)
  const planRoutines = visibleRoutines.filter(inPlan)
  const otherRoutines = visibleRoutines.filter((routine) => !inPlan(routine))
  const [restored, setRestored] = useState<string | null>(null)
  const sessions = useSessions().slice(0, 3)

  const undoNotice = deleted ? (
    <UndoNotice
      key={deleted.routine.id}
      message={
        deleted.keptForPlans
          ? t('routines.deletedKept', {
              name: deleted.routine.name,
              count: plansUsingRoutine(plans, deleted.routine.id).length,
            })
          : t('routines.deleted', { name: deleted.routine.name })
      }
      onUndo={() => {
        undoDelete()
        setRestored(deleted.routine.id)
        if (currentPlan?.routineIds.includes(deleted.routine.id)) {
          setPlanOpen(true)
        }
      }}
    />
  ) : null

  // The Undo button is gone: the routine that came back takes the focus.
  useEffect(() => {
    if (restored) {
      document.getElementById(`routine-${restored}`)?.focus()
      setRestored(null)
    }
  }, [restored])

  const routineItem = (routine: Routine) => (
    <li key={routine.id}>
      <RoutineRow
        routine={routine}
        onDelete={() =>
          deleteRoutine(routine.id, {
            keepForPlans: plansUsingRoutine(plans, routine.id).length > 0,
          })
        }
      />
    </li>
  )

  // The training bar leads back to a workout in progress, so nothing else is suggested then.
  const inProgress = activeWorkout !== null && activeWorkout.startedAt !== null
  const firstRun = routines.length === 0 && currentPlan === null

  const recent =
    sessions.length === 0 ? null : (
      <section aria-labelledby="recent-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-heading" className="text-heading font-semibold tracking-tight">
            {t('routines.recentTitle')}
          </h2>
          <Link
            to="/history"
            className="text-detail font-medium text-accent underline-offset-4 hover:underline"
          >
            {t('routines.viewAll')}
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link
                to={`/history#session-${session.id}`}
                className="flex min-h-11 items-center gap-3 px-4 py-2 -outline-offset-2 transition-colors hover:bg-surface"
              >
                <span className="w-16 shrink-0 text-detail whitespace-nowrap text-ink-muted">
                  {formatDate(session.finishedAt, { day: 'numeric', month: 'short' })}
                </span>
                <span className="min-w-0 flex-1 font-medium break-words">
                  {session.routineName}
                </span>
                <span className="shrink-0 text-detail tabular-nums">
                  {formatTotalTime(session.durationSeconds)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )

  if (firstRun) {
    return (
      <div className="flex flex-col gap-6 pb-6">
        <h1 className="text-title font-semibold tracking-tight">{t('home.starterTitle')}</h1>
        <StarterPicker />
        {sessions.length === 0 ? <VisitReasonQuestion /> : null}
        {recent}
        {undoNotice}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <h1 className="text-title font-semibold tracking-tight">{t('home.title')}</h1>

      {inProgress ? null : currentPlan ? (
        <div className="flex flex-col gap-4">
          <PlanNextCard plan={currentPlan} />
          <PlanCheckNote plan={currentPlan} />
        </div>
      ) : (
        <NextWorkoutCard />
      )}

      {inProgress ? null : <InstallInvitation />}

      {inProgress ? null : <SuggestedRoutines />}

      <section aria-labelledby="routines-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="routines-heading" className="text-heading font-semibold tracking-tight">
            {t('routines.title')}
          </h2>
          <AddRoutineLinks />
        </div>
        {routines.length > 0 ? (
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
              className={visibleRoutines.length === 0 ? 'text-reading text-ink-muted' : 'sr-only'}
            >
              {visibleRoutines.length === 0
                ? t('routines.searchEmpty')
                : query.trim()
                  ? t('library.results', { count: visibleRoutines.length })
                  : ''}
            </p>
            {visibleRoutines.length > 0 ? (
              <ul className="divide-y divide-line rounded-2xl border border-line bg-surface-raised">
                {planRoutines.length > 0 && currentPlan ? (
                  <li>
                    <Disclosure
                      row
                      open={planOpen}
                      onToggle={setPlanOpen}
                      summaryClassName="min-h-14 px-4 py-2"
                      summary={
                        <>
                          <span className="block font-medium break-words">{currentPlan.name}</span>
                          <span className="block text-detail">
                            {t('library.results', { count: planRoutines.length })}
                          </span>
                        </>
                      }
                    >
                      {planOpen ? (
                        <ul className="divide-y divide-line border-t border-l-4 border-line">
                          {planRoutines.map(routineItem)}
                        </ul>
                      ) : null}
                    </Disclosure>
                  </li>
                ) : null}
                {otherRoutines.map(routineItem)}
              </ul>
            ) : null}
          </div>
        ) : null}
      </section>

      {recent}
      {undoNotice}
    </div>
  )
}

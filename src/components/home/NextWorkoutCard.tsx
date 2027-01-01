import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RoutineFigure } from '@/components/RoutineFigure'
import { RoutineStats } from '@/components/RoutineStats'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { formatDate } from '@/lib/locale'
import { nextRoutine, sessionFinishedToday } from '@/lib/nextRoutine'
import { primaryButton, secondaryButton } from '@/lib/styles'

/** What to train next without a plan; quieter Start when a workout is already done today. */
export function NextWorkoutCard() {
  const { t } = useTranslation()
  const { routines } = useRoutines()
  const sessions = useSessions()
  const today = useToday()
  const next = nextRoutine(routines, sessions)

  if (!next) {
    return null
  }

  const { routine, lastFinishedAt } = next
  const doneToday = sessionFinishedToday(sessions, today)

  return (
    <section
      aria-labelledby="next-workout-heading"
      className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-surface-raised p-5 sm:p-6"
    >
      {doneToday ? (
        <p className="text-detail font-semibold">
          {t('home.doneToday', { routine: doneToday.routineName })}
        </p>
      ) : null}
      <div className="flex items-start gap-4">
        <RoutineFigure routine={routine} />
        <div className="min-w-0">
          <h2 id="next-workout-heading" className="text-detail font-medium text-ink-muted">
            {t('home.nextTitle')}
          </h2>
          <p className="text-heading font-semibold tracking-tight">
            <Link to={`/routines/${routine.id}`} className="underline-offset-4 hover:underline">
              {routine.name}
            </Link>
          </p>
          <RoutineStats routine={routine} className="mt-1" />
          <p className="mt-1 text-detail text-ink-muted">
            {lastFinishedAt
              ? t('home.lastDone', { date: formatDate(lastFinishedAt, { dateStyle: 'medium' }) })
              : t('home.neverDone')}
          </p>
        </div>
      </div>
      <div>
        <Link
          to={`/workout/${routine.id}`}
          aria-label={t('home.startRoutine', { routine: routine.name })}
          className={doneToday ? secondaryButton : primaryButton}
        >
          {t('routines.start')}
        </Link>
      </div>
    </section>
  )
}

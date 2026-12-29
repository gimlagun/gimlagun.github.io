import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useRoutines } from '@/hooks/useRoutines'
import { exerciseCount } from '@/lib/blockHelpers'
import { routineEstimate } from '@/lib/timeEstimate'
import { formatEstimate } from '@/lib/format'
import { formatDateKey } from '@/lib/locale'
import { planWeek, planWeekIndex, type PlanSlotState } from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import type { WorkoutSession } from '@/lib/routines'
import { compactPrimaryButton, inputField } from '@/lib/styles'

const slotClasses: Record<PlanSlotState['state'], string> = {
  done: 'border-accent/40 bg-accent-soft',
  missed: 'border-line bg-surface-raised',
  today: 'border-accent bg-surface-raised',
  upcoming: 'border-line bg-surface-raised',
  rest: 'border-dashed border-line bg-surface',
  before: 'border-dashed border-line bg-surface',
}

/** The plan's current calendar week, Monday to Sunday. */
export function PlanWeekStrip({
  plan,
  sessions,
  today,
}: {
  plan: TrainingPlan
  sessions: WorkoutSession[]
  today: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { routines, getRoutine } = useRoutines()
  const [selectedRoutineId, setSelectedRoutineId] = useState('')
  const pickerId = useId()
  const weekIndex = planWeekIndex(plan, today)
  const week = planWeek(plan, sessions, today)

  if (weekIndex === null || week.length === 0) {
    return <p className="text-sm text-ink-muted">{t('plans.notStarted')}</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="hidden gap-2 sm:grid sm:grid-cols-7">
        {week.map((slot) => {
          const routine = slot.routineId ? getRoutine(slot.routineId) : undefined
          const canStart =
            plan.status === 'active' &&
            routine !== undefined &&
            slot.state !== 'done' &&
            slot.date >= plan.startDate

          return (
            <li
              key={slot.weekday}
              className={`flex flex-col gap-1.5 rounded-xl border p-3 text-sm ${slotClasses[slot.state]}`}
            >
              <span className="flex items-baseline justify-between gap-1 text-[11px] font-medium tracking-wide text-ink-muted uppercase">
                <span>{t(`planWeek.weekdays.${slot.weekday}`)}</span>
                <span className="tracking-normal tabular-nums">
                  {slot.date >= plan.startDate
                    ? formatDateKey(slot.date, { day: 'numeric', month: 'short' })
                    : ''}
                </span>
              </span>
              <span className="font-medium">
                {slot.routineId ? (routine?.name ?? t('plans.missingRoutine')) : t('planWeek.rest')}
              </span>
              {routine ? (
                <span className="text-xs text-ink-muted tabular-nums">
                  {t('plans.exerciseCount', { count: exerciseCount(routine.blocks) })} ·{' '}
                  {formatEstimate(routineEstimate(routine.blocks))}
                </span>
              ) : null}
              <span className="text-xs text-ink-muted">{t(`planWeek.states.${slot.state}`)}</span>
              {canStart ? (
                <Link
                  to={`/workout/${slot.routineId}?plan=${plan.id}&week=${weekIndex}&weekday=${slot.weekday}`}
                  aria-label={t('plans.startSlot', {
                    routine: routine?.name ?? '',
                    weekday: t(`planWeek.weekdays.${slot.weekday}`),
                  })}
                  className={`${compactPrimaryButton} mt-auto`}
                >
                  {t('routines.start')}
                </Link>
              ) : null}
            </li>
          )
        })}
      </ol>

      {routines.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2">
          <label htmlFor={pickerId} className="text-xs font-medium text-ink-muted">
            {t('plans.startAnyRoutine')}
          </label>
          <select
            id={pickerId}
            value={selectedRoutineId}
            onChange={(event) => setSelectedRoutineId(event.target.value)}
            className={`${inputField} min-w-0 flex-1 sm:max-w-xs`}
          >
            <option value="">{t('plans.startAnyRoutineChoose')}</option>
            {routines.map((routine) => (
              <option key={routine.id} value={routine.id}>
                {routine.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedRoutineId}
            onClick={() => navigate(`/workout/${selectedRoutineId}`)}
            className={`${compactPrimaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {t('routines.start')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

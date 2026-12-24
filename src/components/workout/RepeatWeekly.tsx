import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useToday } from '@/hooks/useToday'
import { isoWeekday, localDateKey, planSlotContext } from '@/lib/planProgress'
import type { Routine, SessionPlanContext, WorkoutSession } from '@/lib/routines'
import { choiceChip, compactPrimaryButton } from '@/lib/styles'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

/** After a workout with no plan: turns the routine into a weekly plan, crediting this session. */
export function RepeatWeekly({
  routine,
  session,
  onCredit,
}: {
  routine: Routine
  session: WorkoutSession
  /** Called with the plan slot the finished session now counts for. */
  onCredit: (context: SessionPlanContext) => void
}) {
  const { t } = useTranslation()
  const { activePlans, createPlan } = usePlans()
  const today = useToday()
  const [weekdays, setWeekdays] = useState<number[]>(() => [isoWeekday(today)])
  const [createdId, setCreatedId] = useState<string | null>(null)

  function toggle(weekday: number) {
    setWeekdays((previous) =>
      previous.includes(weekday)
        ? previous.filter((item) => item !== weekday)
        : [...previous, weekday].sort((a, b) => a - b),
    )
  }

  function submit() {
    if (weekdays.length === 0) {
      return
    }

    const plan = createPlan({
      name: routine.name,
      description: '',
      startDate: today,
      days: weekdays.map((weekday) => ({ weekday, routineId: routine.id })),
    })
    const todayWeekday = isoWeekday(today)
    const finishedToday = localDateKey(new Date(session.finishedAt)) === today

    if (finishedToday && weekdays.includes(todayWeekday)) {
      onCredit(planSlotContext(plan, 1, todayWeekday))
      return
    }

    setCreatedId(plan.id)
  }

  if (createdId) {
    return (
      <Link to={`/plans/${createdId}`} className="text-sm font-medium underline underline-offset-4">
        {t('plans.backToPlan')}
      </Link>
    )
  }

  // Back to the workout and finished again: the plan is already there.
  if (activePlans.length > 0) {
    return null
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 text-left"
    >
      <div>
        <h2 id="repeat-weekly-title" className="text-sm font-medium">
          {t('plans.repeatTitle')}
        </h2>
        <p className="text-sm text-ink-muted">{t('plans.repeatBody')}</p>
      </div>
      <div role="group" aria-labelledby="repeat-weekly-title" className="flex flex-wrap gap-2">
        {WEEKDAYS.map((weekday) => (
          <button
            key={weekday}
            type="button"
            aria-pressed={weekdays.includes(weekday)}
            onClick={() => toggle(weekday)}
            className={choiceChip(weekdays.includes(weekday))}
          >
            {t(`planWeek.weekdays.${weekday}`)}
          </button>
        ))}
      </div>
      <div>
        <button
          type="submit"
          disabled={weekdays.length === 0}
          className={`${compactPrimaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {t('plans.repeatSave')}
        </button>
      </div>
    </form>
  )
}

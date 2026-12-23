import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { localDateKey } from '@/lib/planProgress'
import type { TrainingPlanInput } from '@/lib/plans'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

export function PlanEditorPage() {
  const { t } = useTranslation()
  const { planId } = useParams()
  const navigate = useNavigate()
  const { getPlan, createPlan, updatePlan } = usePlans()
  const { routines } = useRoutines()

  const existing = planId ? getPlan(planId) : undefined
  const editing = planId !== undefined

  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [startDate, setStartDate] = useState(existing?.startDate ?? localDateKey(new Date()))
  const [repeatForever, setRepeatForever] = useState(existing ? existing.weeks === null : false)
  const [weeks, setWeeks] = useState(
    existing?.weeks === null || existing?.weeks === undefined ? '8' : String(existing.weeks),
  )
  const [dayRoutines, setDayRoutines] = useState<Record<number, string>>(() => {
    const result: Record<number, string> = {}
    for (const weekday of WEEKDAYS) {
      result[weekday] = existing?.days.find((day) => day.weekday === weekday)?.routineId ?? ''
    }
    return result
  })
  const [error, setError] = useState<string | null>(null)

  if (editing && !existing) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('plans.notFound')}</h1>
        <Link to="/plans" className={primaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) {
      setError(t('plans.editor.errorName'))
      return
    }

    if (!startDate) {
      setError(t('plans.editor.errorStart'))
      return
    }

    const days = WEEKDAYS.flatMap((weekday) => {
      const routineId = dayRoutines[weekday]
      return routineId ? [{ weekday, routineId }] : []
    })

    if (days.length === 0) {
      setError(t('plans.editor.errorDays'))
      return
    }

    const parsedWeeks = Number.parseInt(weeks, 10)
    const input: TrainingPlanInput = {
      name: name.trim(),
      description: description.trim(),
      startDate,
      weeks: repeatForever ? null : Math.max(1, Number.isNaN(parsedWeeks) ? 8 : parsedWeeks),
      days,
    }

    if (existing) {
      updatePlan(existing.id, input)
      navigate(`/plans/${existing.id}`)
    } else {
      const created = createPlan(input)
      navigate(`/plans/${created.id}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-6 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {editing ? t('plans.editor.editTitle') : t('plans.editor.newTitle')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('plans.editor.subtitle')}</p>
      </header>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="plan-name" className="text-sm font-medium">
          {t('plans.editor.name')}
        </label>
        <input
          id="plan-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('plans.editor.namePlaceholder')}
          className={inputField}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="plan-description" className="text-sm font-medium">
          {t('plans.editor.description')}
        </label>
        <textarea
          id="plan-description"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t('plans.editor.descriptionPlaceholder')}
          className={`${inputField} min-h-16 py-3`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan-start" className="text-sm font-medium">
            {t('plans.editor.startDate')}
          </label>
          <input
            id="plan-start"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className={inputField}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan-weeks" className="text-sm font-medium">
            {t('plans.editor.weeks')}
          </label>
          <input
            id="plan-weeks"
            type="number"
            inputMode="numeric"
            min={1}
            value={weeks}
            disabled={repeatForever}
            onChange={(event) => setWeeks(event.target.value)}
            className={`${inputField} disabled:cursor-not-allowed disabled:opacity-40`}
          />
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={repeatForever}
              onChange={(event) => setRepeatForever(event.target.checked)}
            />
            {t('plans.editor.repeatForever')}
          </label>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('plans.editor.daysHeading')}</h2>
        <p className="text-sm text-ink-muted">{t('plans.editor.daysHint')}</p>

        {routines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-muted">
            {t('plans.editor.noRoutines')}{' '}
            <Link
              to="/routines/new"
              className="font-medium text-accent underline-offset-4 hover:underline"
            >
              {t('plans.editor.createRoutine')}
            </Link>
          </p>
        ) : null}

        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {WEEKDAYS.map((weekday) => (
            <li
              key={weekday}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <label htmlFor={`plan-day-${weekday}`} className="text-sm font-medium">
                {t(`planWeek.weekdaysLong.${weekday}`)}
              </label>
              <select
                id={`plan-day-${weekday}`}
                value={dayRoutines[weekday] ?? ''}
                onChange={(event) =>
                  setDayRoutines((previous) => ({ ...previous, [weekday]: event.target.value }))
                }
                className={`${inputField} w-full sm:w-64`}
              >
                <option value="">{t('planWeek.rest')}</option>
                {routines.map((routine) => (
                  <option key={routine.id} value={routine.id}>
                    {routine.name}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </section>

      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primaryButton}>
          {t('plans.editor.save')}
        </button>
        <Link to={existing ? `/plans/${existing.id}` : '/plans'} className={secondaryButton}>
          {t('common.cancel')}
        </Link>
      </div>
    </form>
  )
}

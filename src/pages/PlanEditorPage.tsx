import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import {
  defaultRoutines,
  materializeLibraryRoutine,
  type LibraryRoutineRef,
} from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { isDateKey } from '@/lib/dateKey'
import { isPlanDraft } from '@/lib/formDrafts'
import { localDateKey } from '@/lib/planProgress'
import type { TrainingPlanInput } from '@/lib/plans'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

export function PlanEditorPage() {
  const { t, i18n } = useTranslation()
  const { planId } = useParams()
  const navigate = useNavigate()
  const { getPlan, createPlan, updatePlan } = usePlans()
  const { routines, getRoutine, createRoutine } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language
  const availableLibrary = defaultRoutines.filter(
    (routine) => !routines.some((userRoutine) => userRoutine.libraryRoutineId === routine.id),
  )

  const existing = planId ? getPlan(planId) : undefined
  const editing = planId !== undefined
  // The plan keeps offering its own routines, also those deleted from the user's list.
  const keptIds = new Set(existing?.days.map((day) => day.routineId))
  const keptRoutines = [...keptIds].flatMap((id) => {
    const routine = id ? getRoutine(id) : undefined
    return routine?.planOnly ? [routine] : []
  })
  const selectableRoutines = [...routines, ...keptRoutines]

  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [startDate, setStartDate] = useState(existing?.startDate ?? localDateKey(new Date()))
  const [dayRoutines, setDayRoutines] = useState<Record<number, string>>(() => {
    const result: Record<number, string> = {}
    for (const weekday of WEEKDAYS) {
      result[weekday] = existing?.days.find((day) => day.weekday === weekday)?.routineId ?? ''
    }
    return result
  })
  const [error, setError] = useState<string | null>(null)
  const draft = useFormDraft({
    key: `plan:${planId ?? 'new'}`,
    value: { name, description, startDate, dayRoutines },
    isDraft: isPlanDraft,
  })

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

  /** Routines may have been added or deleted since the draft was stored. */
  function currentChoice(choice: string): string {
    const libraryId = choice.startsWith('library:') ? choice.slice('library:'.length) : null
    if (libraryId === null) {
      return selectableRoutines.some((routine) => routine.id === choice) ? choice : ''
    }

    return routines.find((routine) => routine.libraryRoutineId === libraryId)?.id ?? choice
  }

  function restoreDraft() {
    if (!draft.offer || (draft.dirty && !window.confirm(t('editor.unsavedConfirm')))) {
      return
    }

    setName(draft.offer.name)
    setDescription(draft.offer.description)
    setStartDate(draft.offer.startDate)
    setDayRoutines(
      Object.fromEntries(
        Object.entries(draft.offer.dayRoutines).map(([weekday, choice]) => [
          weekday,
          currentChoice(choice),
        ]),
      ),
    )
    setError(null)
    draft.dismissOffer()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) {
      setError(t('plans.editor.errorName'))
      return
    }

    if (!isDateKey(startDate)) {
      setError(t('plans.editor.errorStart'))
      return
    }

    // Library picks become real routines only when the plan is saved.
    const created: LibraryRoutineRef[] = []
    const days = WEEKDAYS.flatMap((weekday) => {
      const choice = dayRoutines[weekday] ?? ''
      if (!choice) {
        return []
      }

      if (!choice.startsWith('library:')) {
        return [{ weekday, routineId: choice }]
      }

      const libraryId = choice.slice('library:'.length)
      const materialized = materializeLibraryRoutine(libraryId, [...routines, ...created], language)
      if (!materialized) {
        return []
      }

      const routine: LibraryRoutineRef =
        materialized.kind === 'existing'
          ? materialized.routine
          : createRoutine(materialized.routine)
      if (materialized.kind === 'new') {
        created.push(routine)
      }

      return [{ weekday, routineId: routine.id }]
    })

    if (days.length === 0) {
      setError(t('plans.editor.errorDays'))
      return
    }

    const input: TrainingPlanInput = {
      name: name.trim(),
      description: description.trim(),
      startDate,
      days,
    }

    draft.clear()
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
        <BackLink to={existing ? `/plans/${existing.id}` : '/plans'}>
          {existing ? t('plans.backToPlan') : t('plans.backToPlans')}
        </BackLink>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {editing ? t('plans.editor.editTitle') : t('plans.editor.newTitle')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('plans.editor.subtitle')}</p>
      </header>

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={restoreDraft}
        onDiscard={draft.dismissOffer}
      />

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

      <div className="flex flex-col gap-1.5">
        <label htmlFor="plan-start" className="text-sm font-medium">
          {t('plans.editor.startDate')}
        </label>
        <input
          id="plan-start"
          type="date"
          max="9999-12-31"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          className={inputField}
        />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('plans.editor.daysHeading')}</h2>
        <p className="text-sm text-ink-muted">{t('plans.editor.daysHint')}</p>

        {selectableRoutines.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm text-ink-muted">
            {t('plans.editor.noRoutines')}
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
                {selectableRoutines.length > 0 ? (
                  <optgroup label={t('plans.editor.myRoutines')}>
                    {selectableRoutines.map((routine) => (
                      <option key={routine.id} value={routine.id}>
                        {routine.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {availableLibrary.length > 0 ? (
                  <optgroup label={t('plans.editor.library')}>
                    {availableLibrary.map((routine) => (
                      <option key={routine.id} value={`library:${routine.id}`}>
                        {localizedText(routine.name, language)}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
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
        <Link
          to={existing ? `/plans/${existing.id}` : '/plans'}
          onClick={(event) => {
            if (!draft.dirty) {
              return
            }

            if (window.confirm(t('editor.unsavedConfirm'))) {
              draft.clear()
            } else {
              event.preventDefault()
            }
          }}
          className={secondaryButton}
        >
          {t('common.cancel')}
        </Link>
      </div>
    </form>
  )
}

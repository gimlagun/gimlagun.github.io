import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MoveButtons } from '@/components/MoveButtons'
import { useConfirm } from '@/hooks/useConfirm'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { RoutineFigure } from '@/components/RoutineFigure'
import { TimesPerWeekPicker } from '@/components/TimesPerWeekPicker'
import {
  createRoutineFromDefault,
  defaultRoutines,
  materializeLibraryRoutine,
  type LibraryRoutineRef,
} from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import type { Block } from '@/lib/blockModel'
import { isPlanDraft } from '@/lib/formDrafts'
import type { TrainingPlanInput } from '@/lib/plans'
import { bottomBar, dangerButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { countEvent } from '@/lib/usage'

export function PlanEditorPage() {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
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
  const keptRoutines = (existing?.routineIds ?? []).flatMap((id) => {
    const routine = getRoutine(id)
    return routine?.planOnly ? [routine] : []
  })
  const selectableRoutines = [...routines, ...keptRoutines]

  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [timesPerWeek, setTimesPerWeek] = useState(existing?.timesPerWeek ?? 3)
  const [sessions, setSessions] = useState<string[]>(() =>
    (existing?.routineIds ?? []).filter((id) => getRoutine(id)),
  )
  const [error, setError] = useState<string | null>(null)
  const draft = useFormDraft({
    key: `plan:${planId ?? 'new'}`,
    value: { name, description, timesPerWeek, sessions },
    isDraft: isPlanDraft,
  })

  if (editing && !existing) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('plans.notFound')}</h1>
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

  function askToRestore() {
    if (draft.dirty) {
      ask({
        message: t('editor.unsavedConfirm'),
        confirm: t('editor.discardChanges'),
        keep: t('editor.keepEditing'),
        onConfirm: restoreDraft,
      })
    } else {
      restoreDraft()
    }
  }

  function restoreDraft() {
    if (!draft.offer) {
      return
    }

    setName(draft.offer.name)
    setDescription(draft.offer.description)
    setTimesPerWeek(draft.offer.timesPerWeek)
    setSessions([...new Set(draft.offer.sessions.map(currentChoice).filter(Boolean))])
    setError(null)
    draft.dismissOffer()
  }

  function sessionName(choice: string): string {
    const library = defaultRoutines.find(({ id }) => `library:${id}` === choice)
    return library
      ? localizedText(library.name, language)
      : (getRoutine(choice)?.name ?? t('plans.missingRoutine'))
  }

  function sessionBlocks(choice: string): Block[] {
    const library = defaultRoutines.find(({ id }) => `library:${id}` === choice)
    return library
      ? createRoutineFromDefault(library, language).blocks
      : (getRoutine(choice)?.blocks ?? [])
  }

  function move(index: number, by: -1 | 1) {
    setSessions((previous) => {
      const next = previous.filter((_, position) => position !== index)
      next.splice(index + by, 0, ...previous.slice(index, index + 1))
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) {
      setError(t('plans.editor.errorName'))
      return
    }

    // Library picks become real routines only when the plan is saved.
    const created: LibraryRoutineRef[] = []
    const chosen = sessions.flatMap((choice) => {
      if (!choice.startsWith('library:')) {
        return [choice]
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

      return [routine.id]
    })
    // A library pick may be the user's copy that is in the list already.
    const routineIds = [...new Set(chosen)]

    if (routineIds.length === 0) {
      setError(t('plans.editor.errorSessions'))
      return
    }

    const input: TrainingPlanInput = {
      name: name.trim(),
      description: description.trim(),
      timesPerWeek,
      routineIds,
    }

    draft.clear()
    if (existing) {
      updatePlan(existing.id, input)
      navigate(`/plans/${existing.id}`)
    } else {
      const created = createPlan(input)
      countEvent('plan-own')
      navigate(`/plans/${created.id}`)
    }
  }

  const backPath = existing ? `/plans/${existing.id}` : '/plans'
  const addable = selectableRoutines.filter(({ id }) => !sessions.includes(id))
  const addableLibrary = availableLibrary.filter(({ id }) => !sessions.includes(`library:${id}`))

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <BackLink to={backPath}>
          {existing ? t('plans.backToPlan') : t('plans.backToPlans')}
        </BackLink>
        <h1 className="text-title font-semibold tracking-tight">
          {editing ? t('plans.editor.editTitle') : t('plans.editor.newTitle')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('plans.editor.subtitle')}</p>
      </header>

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={askToRestore}
        onDiscard={draft.dismissOffer}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="plan-name" className="text-detail font-medium">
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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-detail font-medium">{t('plans.timesHeading')}</legend>
        <TimesPerWeekPicker value={timesPerWeek} onChange={setTimesPerWeek} />
        <p className="text-detail text-ink-muted">{t('plans.timesHint')}</p>
      </fieldset>

      <section className="flex flex-col gap-3">
        <h2 className="text-heading font-semibold tracking-tight">{t('plans.sessionsHeading')}</h2>
        <p className="text-detail text-ink-muted">{t('plans.sessionsHint')}</p>

        {sessions.length > 0 ? (
          <ol className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
            {sessions.map((choice, index) => {
              const routine = sessionName(choice)
              return (
                <li
                  key={choice}
                  className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 px-4 py-3"
                >
                  <span className="flex min-w-48 flex-1 items-center gap-3">
                    <RoutineFigure
                      routine={{ blocks: sessionBlocks(choice) }}
                      className="size-12"
                    />
                    <span className="min-w-0 text-reading font-medium break-words">
                      {index + 1}. {routine}
                    </span>
                  </span>
                  <div className="flex gap-2">
                    <MoveButtons
                      index={index}
                      count={sessions.length}
                      upLabel={t('plans.moveUpLabel', { routine })}
                      downLabel={t('plans.moveDownLabel', { routine })}
                      onMove={(direction) => move(index, direction)}
                    />
                    <button
                      type="button"
                      onClick={() => setSessions(sessions.filter((_, at) => at !== index))}
                      aria-label={t('plans.editor.removeLabel', { routine })}
                      className={dangerButton}
                    >
                      {t('plans.editor.remove')}
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : null}

        <label htmlFor="plan-add" className="text-detail font-medium">
          {t('plans.editor.add')}
        </label>
        <select
          id="plan-add"
          value=""
          onChange={(event) => {
            const choice = event.target.value
            if (choice) {
              setSessions((previous) => [...previous, choice])
              setError(null)
            }
          }}
          className={inputField}
        >
          <option value="">{t('plans.editor.addPlaceholder')}</option>
          {addable.length > 0 ? (
            <optgroup label={t('plans.editor.myRoutines')}>
              {addable.map((routine) => (
                <option key={routine.id} value={routine.id}>
                  {routine.name}
                </option>
              ))}
            </optgroup>
          ) : null}
          {addableLibrary.length > 0 ? (
            <optgroup label={t('plans.editor.library')}>
              {addableLibrary.map((routine) => (
                <option key={routine.id} value={`library:${routine.id}`}>
                  {localizedText(routine.name, language)}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </section>

      {/* Last, as in the routine editor: what the plan needs least. */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="plan-description" className="text-detail font-medium">
          {t('plans.editor.description')}
        </label>
        <textarea
          id="plan-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t('plans.editor.descriptionPlaceholder')}
          className={`${inputField} min-h-24 py-3`}
        />
      </div>

      <div data-bottom-bar className={bottomBar}>
        {error ? (
          <p role="alert" className="w-full text-detail font-medium text-danger">
            {error}
          </p>
        ) : null}
        <button type="submit" className={primaryButton}>
          {t('plans.editor.save')}
        </button>
        <Link
          to={backPath}
          onClick={(event) => {
            if (!draft.dirty) {
              return
            }

            event.preventDefault()
            ask({
              message: t('editor.unsavedConfirm'),
              confirm: t('editor.discardChanges'),
              keep: t('editor.keepEditing'),
              onConfirm: () => {
                draft.clear()
                navigate(backPath)
              },
            })
          }}
          className={secondaryButton}
        >
          {t('common.cancel')}
        </Link>
      </div>
      {confirmDialog}
    </form>
  )
}

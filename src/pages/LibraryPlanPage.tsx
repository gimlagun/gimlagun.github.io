import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useConfirm } from '@/hooks/useConfirm'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { TimesPerWeekPicker } from '@/components/TimesPerWeekPicker'
import {
  libraryPlanById,
  libraryPlanEquipment,
  libraryPlanLongestMinutes,
  libraryPlanRoutines,
} from '@/data/libraryPlans'
import { defaultRoutineEstimatedMinutes } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useFormDraft } from '@/hooks/useFormDraft'
import { formatEstimate } from '@/lib/format'
import { isLibraryPlanDraft } from '@/lib/formDrafts'
import { libraryPlanConfig, libraryPlanTimes } from '@/lib/planOffer'
import type { PlanSource } from '@/lib/planSource'
import { primaryButton } from '@/lib/styles'
import { countEvent } from '@/lib/usage'

export function LibraryPlanPage() {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const { libraryPlanId } = useParams()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()

  const plan = libraryPlanId ? libraryPlanById(libraryPlanId) : undefined
  const [timesPerWeek, setTimesPerWeek] = useState(() => (plan ? libraryPlanTimes(plan) : 3))

  const [planName, setPlanName] = useState<string | null>(null)
  const draft = useFormDraft({
    key: `library-plan:${libraryPlanId ?? ''}`,
    value: {
      timesPerWeek,
      name: planName,
    },
    isDraft: isLibraryPlanDraft,
  })

  if (!plan) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('plans.notFound')}</h1>
        <Link to="/plans" className={primaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    )
  }

  const routines = libraryPlanRoutines(plan)
  const longestMinutes = libraryPlanLongestMinutes(plan)
  const equipment = libraryPlanEquipment(plan)

  const source: PlanSource = {
    planSourceVersion: 1,
    name: localizedText(plan.name, language),
    description: localizedText(plan.description, language),
    timesPerWeek,
    days: plan.rotation.map((library) => ({ library })),
    routines: [],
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
    const offer = draft.offer
    if (!offer) {
      return
    }

    setTimesPerWeek(offer.timesPerWeek)
    setPlanName(offer.name)
    draft.dismissOffer()
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to="/plans">{t('plans.backToPlans')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight">
          {localizedText(plan.name, language)}
        </h1>
        <p className="mt-2 text-ink-muted">{localizedText(plan.description, language)}</p>
        <div className="mt-3 flex flex-wrap gap-1.5 text-detail font-medium">
          {plan.goals.map((goal) => (
            <span key={goal} className="rounded-full border border-line px-2.5 py-0.5">
              {t(`planGenerator.goals.${goal}`)}
            </span>
          ))}
          {plan.levels.map((level) => (
            <span key={level} className="rounded-full border border-line px-2.5 py-0.5">
              {t(`library.levels.${level}`)}
            </span>
          ))}
          {equipment.map((item) => (
            <span key={item} className="rounded-full border border-line px-2.5 py-0.5">
              {t(`catalog.equipment.${item}`)}
            </span>
          ))}
        </div>
      </header>

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={askToRestore}
        onDiscard={draft.dismissOffer}
      />

      <section className="flex flex-col gap-3">
        <h2 className="text-heading font-semibold tracking-tight">{t('plans.planRotation')}</h2>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <Link
                to={`/library/${routine.id}`}
                className="text-detail font-medium underline-offset-4 hover:underline"
              >
                {localizedText(routine.name, language)}
              </Link>
              <span className="text-detail tabular-nums">
                {formatEstimate(defaultRoutineEstimatedMinutes(routine) * 60)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-detail text-ink-muted">
          {t('plans.planLongest', { minutes: longestMinutes })}
        </p>
        <p className="text-reading text-ink-muted">{t('plans.planReadOnly')}</p>
      </section>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('plans.timesHeading')}
        </legend>
        <p className="text-detail text-ink-muted">{t('plans.timesHint')}</p>
        <TimesPerWeekPicker value={timesPerWeek} onChange={setTimesPerWeek} />
      </fieldset>

      <PlanSourcePreview
        source={source}
        targetMinutes={longestMinutes}
        generator={libraryPlanConfig(plan, timesPerWeek)}
        reuseByName={false}
        name={planName}
        onNameChange={setPlanName}
        onSaved={(planId) => {
          draft.clear()
          countEvent('plan-library')
          navigate(`/plans/${planId}`)
        }}
        renderDayAction={(_, day) =>
          'library' in day ? (
            <p className="text-detail text-ink-muted">
              {t('plans.planDayFromLibrary')}{' '}
              <Link
                to={`/library/${day.library}`}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                {day.library}
              </Link>
            </p>
          ) : null
        }
      />
      {confirmDialog}
    </div>
  )
}

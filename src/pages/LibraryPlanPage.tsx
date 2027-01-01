import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useConfirm } from '@/hooks/useConfirm'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { TimesPerWeekPicker } from '@/components/TimesPerWeekPicker'
import {
  libraryPlanById,
  libraryPlanGear,
  libraryPlanLongestMinutes,
  libraryPlanText,
} from '@/data/libraryPlans'
import { localizedText } from '@/data/exercises'
import { useFormDraft } from '@/hooks/useFormDraft'
import { formatEstimate } from '@/lib/format'
import { isLibraryPlanDraft } from '@/lib/formDrafts'
import { libraryPlanConfig, libraryPlanTimes } from '@/lib/planOffer'
import type { PlanSource } from '@/lib/planSource'
import { timesAWeek } from '@/lib/planTimes'
import { primaryButton } from '@/lib/styles'
import { countEvent } from '@/lib/usage'
import { isRecord } from '@/lib/validators'

export function LibraryPlanPage() {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const { libraryPlanId } = useParams()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()
  const { state } = useLocation()
  // The list passes its filters along, so going back returns to the same plans.
  const back =
    isRecord(state) && typeof state.plansSearch === 'string'
      ? { pathname: '/plans', search: state.plansSearch, hash: '#ready-made-plans' }
      : '/plans'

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

  const longestMinutes = libraryPlanLongestMinutes(plan)
  const equipment = libraryPlanGear(plan)

  const source: PlanSource = {
    planSourceVersion: 1,
    name: localizedText(plan.name, language),
    description: libraryPlanText(plan, language),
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
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to={back}>{t('plans.backToPlans')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight">
          {localizedText(plan.name, language)}
        </h1>
        <p className="mt-2 text-ink-muted">{localizedText(plan.description, language)}</p>
        <p className="mt-2 text-reading font-medium">
          {timesAWeek(plan.dayCounts, t)} · <span>{formatEstimate(longestMinutes * 60)}</span>
        </p>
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
          {equipment.length === 0 ? (
            <span className="rounded-full border border-line px-2.5 py-0.5">
              {t('plans.noEquipment')}
            </span>
          ) : null}
        </div>
      </header>

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={askToRestore}
        onDiscard={draft.dismissOffer}
      />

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
        closedDaysInHtml
        name={planName}
        onNameChange={setPlanName}
        notes={
          <div className="flex flex-col gap-2">
            <h3 className="text-detail font-semibold">{t('plans.adviceHeading')}</h3>
            <p className="text-reading">{localizedText(plan.advice, language)}</p>
            <p className="text-detail text-ink-muted">{t('plans.planReadOnly')}</p>
          </div>
        }
        onSaved={(planId) => {
          draft.clear()
          countEvent('plan-library')
          navigate(`/plans/${planId}`)
        }}
        renderDayAction={(_, day) =>
          'library' in day ? (
            <Link
              to={`/library/${day.library}`}
              className="text-detail font-medium text-accent underline-offset-4 hover:underline"
            >
              {t('planGenerator.libraryDay')}
            </Link>
          ) : null
        }
      />
      {confirmDialog}
    </div>
  )
}

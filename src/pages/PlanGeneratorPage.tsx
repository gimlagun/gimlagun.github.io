import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useConfirm } from '@/hooks/useConfirm'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { ProfileNote } from '@/components/ProfileNote'
import { WeeklyVolume } from '@/components/WeeklyVolume'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { TimesPerWeekPicker } from '@/components/TimesPerWeekPicker'
import {
  BalancePicker,
  EaseOnPicker,
  EquipmentPicker,
  OtherCardioPicker,
} from '@/components/GeneratorAnswers'
import { GeneratorNotes } from '@/components/GeneratorNotes'
import { exerciseCatalog, sportIds, type EquipmentId, type SportId } from '@/data/exercises'
import {
  equipmentForPreset,
  equipmentPresets,
  type EaseOnArea,
  type ExperienceLevel,
  type GeneratorGoal,
} from '@/data/planTemplates'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { isGeneratedPlanDraft, type GeneratedPlanDraft } from '@/lib/formDrafts'
import {
  generatePlan,
  regenerateDay,
  type GeneratorContext,
  type GeneratorNote,
  type GeneratorOptions,
} from '@/lib/planGenerator'
import { loadGeneratorOptions, saveGeneratorOptions } from '@/lib/planGeneratorOptions'
import { compilePlanSource, type PlanSource } from '@/lib/planSource'
import {
  addPlanEdit,
  applyPlanSwaps,
  undoPlanEdit,
  withoutPlanSwaps,
  type PlanSwaps,
  planSwapKey,
} from '@/lib/planSwaps'
import { joinsQualities, weekUsesSports } from '@/lib/fitnessWeek'
import { jumpHistory, withJumpLimits } from '@/lib/jumps'
import { loadProfile, profileAge, withProfile } from '@/lib/profile'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import { hashString } from '@/lib/random'
import { loadSessions } from '@/lib/routines'
import { loadStarterAnswers } from '@/lib/starter'
import type { BlockEdit } from '@/lib/swapExercise'
import { bottomBar, choiceChip, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { countEvent } from '@/lib/usage'
import { longestRunSeconds, runLimitSeconds } from '@/lib/runs'

const GOALS = [
  'strength',
  'muscle',
  'fitness',
  'conditioning',
  'sport',
] as const satisfies readonly GeneratorGoal[]

const EXPERIENCES = [
  'beginner',
  'intermediate',
  'advanced',
] as const satisfies readonly ExperienceLevel[]

const SESSION_LENGTHS = [20, 30, 45, 60, 75] as const
const OTHER_WAYS = [
  { id: 'readyMade', to: '/plans#ready-made-plans' },
  { id: 'import', to: '/plans/import' },
  { id: 'manual', to: '/plans/new/manual' },
] as const

type Preview = {
  source: PlanSource
  notes: GeneratorNote[]
  options: GeneratorOptions
  seed: number
}

function performedIdsFromSessions(): string[] {
  return [
    ...new Set(
      loadSessions().flatMap((session) =>
        session.items.flatMap((item) => (item.catalogId ? [item.catalogId] : [])),
      ),
    ),
  ]
}

export function PlanGeneratorPage() {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { getPlan } = usePlans()
  const language = i18n.resolvedLanguage ?? i18n.language
  const refreshPlanId = searchParams.get('refresh')
  const refreshPlan = refreshPlanId ? getPlan(refreshPlanId) : undefined
  const refreshConfig = refreshPlan?.generator ?? null
  // The user may train more or less often since the plan was generated.
  const [refreshOptions] = useState((): GeneratorOptions | null => {
    if (!refreshPlan || !refreshConfig) {
      return null
    }

    return { ...refreshConfig.options, timesPerWeek: refreshPlan.timesPerWeek }
  })
  const [saved] = useState(loadGeneratorOptions)
  const initial = refreshOptions ?? saved
  // The home's answers fill in what the user has not said here yet.
  const [starter] = useState(() => (initial ? null : loadStarterAnswers()))

  // The profile goes over what is remembered, but a refreshed plan keeps its own answers.
  const [start] = useState(() => {
    if (refreshOptions) {
      return refreshOptions
    }

    return withProfile(
      {
        experience: saved?.experience ?? 'beginner',
        equipment:
          saved?.equipment ??
          (starter ? equipmentForPreset(starter.equipment) : equipmentPresets['full-gym']),
        easeOn: saved?.easeOn ?? [],
        balance: saved?.balance,
      },
      loadProfile(),
    )
  })

  const [age] = useState(() => profileAge(loadProfile()))
  const sessions = useMemo(loadSessions, [])
  const [sports] = useState(() => loadProfile()?.sports ?? [])
  const jumps = useMemo(() => jumpHistory(sessions, new Date()), [sessions])
  const [maxRunSeconds] = useState(() =>
    runLimitSeconds(longestRunSeconds(sessions, new Date()), loadProfile()?.sports ?? []),
  )
  const performedCatalogIds = useMemo(
    () => [
      ...new Set(
        sessions.flatMap((session) =>
          session.items.flatMap((item) => (item.catalogId ? [item.catalogId] : [])),
        ),
      ),
    ],
    [sessions],
  )
  const favoriteKeys = useMemo(loadFavoriteExerciseKeys, [])

  const [goal, setGoal] = useState<GeneratorGoal>(initial?.goal ?? 'fitness')
  const [sport, setSport] = useState<SportId | null>(() => {
    const sports = refreshOptions ? null : loadProfile()?.sports
    return (sports?.length === 1 ? sports[0] : initial?.sport) ?? null
  })
  const [experience, setExperience] = useState<ExperienceLevel>(start.experience)
  const [timesPerWeek, setTimesPerWeek] = useState(initial?.timesPerWeek ?? 3)
  const [sessionMinutes, setSessionMinutes] = useState(
    initial?.sessionMinutes ?? starter?.minutes ?? 45,
  )
  const [equipment, setEquipment] = useState<EquipmentId[]>(start.equipment)
  const [easeOn, setEaseOn] = useState<EaseOnArea[]>(start.easeOn)
  const [balance, setBalance] = useState(start.balance)
  const [otherCardio, setOtherCardio] = useState(
    () =>
      (refreshOptions ? undefined : loadProfile()?.otherCardio) ??
      initial?.otherCardio ??
      undefined,
  )
  const [generation, setGeneration] = useState(0)
  // Counts single-day changes, so every press uses a new seed.
  const [dayVariation, setDayVariation] = useState(0)
  // Swaps and regenerated days, which only live in the preview.
  const [edited, setEdited] = useState(false)
  const [swaps, setSwaps] = useState<PlanSwaps>({})
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Survives a new preview: regenerating or changing an answer keeps the user's name.
  const [planName, setPlanName] = useState<string | null>(refreshPlan?.name ?? null)
  const [preview, setPreview] = useState<Preview | null>(() => {
    if (!refreshConfig || !refreshOptions) {
      return null
    }

    const seed = refreshConfig.seed + 7919
    const result = generatePlan(refreshOptions, {
      seed,
      t: (key, params) => String(i18n.t(key, params as never)),
      language,
      favoriteKeys: loadFavoriteExerciseKeys(),
      performedCatalogIds: performedIdsFromSessions(),
      age,
      jumps,
      sports,
      maxRunSeconds,
      // Only a ready-made plan is matched to the library again.
      useLibrary: refreshConfig.custom !== true,
    })

    return { ...result, options: refreshOptions, seed }
  })

  const options: GeneratorOptions = {
    goal,
    sport,
    experience,
    timesPerWeek,
    sessionMinutes,
    equipment,
    easeOn,
    ...(balance === undefined ? {} : { balance }),
    ...(otherCardio ? { otherCardio } : {}),
  }

  // The preview is only worth keeping when the same answers would not give it back.
  const nameTyped =
    planName !== null && planName !== (refreshPlan?.name ?? preview?.source.name ?? null)
  const draft = useFormDraft<GeneratedPlanDraft | null>({
    key: refreshPlan ? `generate:${refreshPlan.id}` : 'generate',
    value:
      preview && (edited || generation > 0 || nameTyped)
        ? {
            source: preview.source,
            notes: preview.notes,
            options: preview.options,
            seed: preview.seed,
            swaps,
            generation,
            dayVariation,
            edited,
            name: planName,
          }
        : null,
    isDraft: isGeneratedPlanDraft,
  })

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

    setGoal(offer.options.goal)
    setSport(offer.options.sport)
    setExperience(offer.options.experience)
    setTimesPerWeek(offer.options.timesPerWeek)
    setSessionMinutes(offer.options.sessionMinutes)
    setEquipment(offer.options.equipment)
    setEaseOn(offer.options.easeOn)
    setBalance(offer.options.balance)
    setOtherCardio(offer.options.otherCardio)
    setSwaps(offer.swaps)
    setGeneration(offer.generation)
    setDayVariation(offer.dayVariation)
    setPlanName(offer.name)
    setPreview({
      source: offer.source,
      notes: offer.notes,
      options: offer.options,
      seed: offer.seed,
    })
    // Leaving again keeps what was put back.
    setEdited(true)
    draft.dismissOffer()
  }

  const draftNotice = (
    <DraftNotice
      offered={draft.offer !== null}
      saveFailed={draft.saveFailed}
      onRestore={askToRestore}
      onDiscard={draft.dismissOffer}
    />
  )

  function seedFor(value: GeneratorOptions, variation: number): number {
    return hashString(JSON.stringify(value)) + variation * 7919
  }

  function contextFor(seed: number, useLibrary: boolean): GeneratorContext {
    return {
      seed,
      t: (key, params) => String(t(key, params as never)),
      language,
      favoriteKeys,
      performedCatalogIds,
      age,
      jumps,
      sports,
      maxRunSeconds,
      useLibrary,
    }
  }

  function show(value: GeneratorOptions, variation: number, useLibrary: boolean) {
    saveGeneratorOptions(value)
    const seed = seedFor(value, variation)
    const result = generatePlan(value, contextFor(seed, useLibrary))
    setPreview({ ...result, options: value, seed })
    setEdited(false)
    setSwaps({})
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGeneration(0)
    show(options, 0, true)
  }

  function regenerateAll() {
    if (!preview) {
      return
    }

    const next = generation + 1
    setGeneration(next)
    show(preview.options, next, false)
  }

  /** Does it at once, unless the user's changes would go with it. */
  function discardThen(action: () => void) {
    if (edited) {
      ask({
        message: t('planGenerator.changeAnswersConfirm'),
        confirm: t('editor.discardChanges'),
        keep: t('editor.keepEditing'),
        onConfirm: action,
      })
    } else {
      action()
    }
  }

  function buildCustom() {
    discardThen(regenerateAll)
  }

  function regenerateOneDay(index: number) {
    if (!preview) {
      return
    }

    const next = dayVariation + 1
    setDayVariation(next)
    setEdited(true)
    const source = regenerateDay(
      preview.source,
      index,
      preview.options,
      contextFor(preview.seed + next * 104729, false),
    )
    setPreview({ ...preview, source })

    if (source === preview.source) {
      return
    }

    // The new session starts clean.
    const day = source.days[index]
    if (day) {
      setSwaps((previous) => withoutPlanSwaps(previous, [planSwapKey(day)]))
    }
  }

  function edit(key: string, change: BlockEdit) {
    setEdited(true)
    setSwaps((previous) => addPlanEdit(previous, key, change))
  }

  function undoEdit(key: string) {
    setSwaps((previous) => undoPlanEdit(previous, key))
  }

  function changeAnswers() {
    discardThen(() => {
      setPreview(null)
      setEdited(false)
      setSwaps({})
      setGeneration(0)
    })
  }

  const isLibraryPlan = preview?.notes.some((note) => note.code === 'library-plan') ?? false

  const volume = useMemo(() => {
    if (!preview) {
      return []
    }

    const compiled = compilePlanSource(preview.source, {
      catalog: exerciseCatalog,
      existingRoutines: [],
      language,
    })

    return weeklyMuscleVolume(
      applyPlanSwaps(compiled, preview.source, swaps, []).routines,
      preview.source.timesPerWeek,
    )
  }, [preview, swaps, language])

  const hasPreview = preview !== null
  const wasPreview = useRef(hasPreview)
  useEffect(() => {
    // Moving between the questions and the preview starts at the top of the new step.
    if (wasPreview.current === hasPreview) {
      return
    }

    wasPreview.current = hasPreview
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [hasPreview])

  if (preview) {
    return (
      <div className="flex max-w-3xl flex-col gap-6 pb-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-title font-semibold tracking-tight outline-none"
          >
            {t('planGenerator.previewTitle')}
          </h1>
          <button type="button" onClick={changeAnswers} className={secondaryButton}>
            {t('planGenerator.changeAnswers')}
          </button>
        </header>

        {draftNotice}

        <ProfileNote
          experience={preview.options.experience}
          equipment={preview.options.equipment}
          easeOn={preview.options.easeOn}
          balance={preview.options.balance}
          otherCardio={
            joinsQualities(preview.options) ? (preview.options.otherCardio ?? null) : undefined
          }
          usesSports={weekUsesSports(preview.options, sports)}
        />

        {refreshPlan ? (
          <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-reading text-ink-muted">
            {t('planGenerator.refreshing', { plan: refreshPlan.name })}
          </p>
        ) : null}

        <PlanSourcePreview
          source={preview.source}
          generator={{ options: preview.options, seed: preview.seed, custom: !isLibraryPlan }}
          reuseByName={false}
          name={planName}
          onNameChange={setPlanName}
          onSaved={(planId) => {
            draft.clear()
            if (!refreshPlan) {
              countEvent(isLibraryPlan ? 'plan-library' : 'plan-generated')
            }
            navigate(`/plans/${planId}`)
          }}
          targetMinutes={preview.options.sessionMinutes}
          notes={<GeneratorNotes notes={preview.notes} />}
          volume={<WeeklyVolume volume={volume} />}
          toolbar={
            isLibraryPlan ? (
              <button type="button" onClick={buildCustom} className={secondaryButton}>
                {t('planGenerator.buildCustom')}
              </button>
            ) : (
              <button type="button" onClick={regenerateAll} className={secondaryButton}>
                {t('planGenerator.regenerateAll')}
              </button>
            )
          }
          renderDayAction={(index, day) =>
            'library' in day ? (
              <Link
                to={`/library/${day.library}`}
                className="text-detail font-medium text-accent underline-offset-4 hover:underline"
              >
                {t('planGenerator.libraryDay')}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => regenerateOneDay(index)}
                className="self-start text-detail font-medium text-accent underline-offset-4 hover:underline"
              >
                {t('planGenerator.regenerateDay')}
              </button>
            )
          }
          swaps={swaps}
          onEdit={edit}
          onUndoEdit={undoEdit}
          swapOptions={withJumpLimits(preview.options, { age, jumps })}
        />
        {confirmDialog}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to="/plans">{t('plans.backToPlans')}</BackLink>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-title font-semibold tracking-tight outline-none"
        >
          {t('planGenerator.title')}
        </h1>
      </header>

      {draftNotice}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('planGenerator.goal')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={goal === id}
              onClick={() => setGoal(id)}
              className={choiceChip(goal === id)}
            >
              {t(`planGenerator.goals.${id}`)}
            </button>
          ))}
        </div>

        {goal === 'sport' ? (
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor="generator-sport" className="text-detail font-medium">
              {t('planGenerator.sport')}
            </label>
            <select
              id="generator-sport"
              value={sport ?? ''}
              onChange={(event) => setSport((event.target.value || null) as SportId | null)}
              className={inputField}
            >
              <option value="">{t('planGenerator.sportPlaceholder')}</option>
              {sportIds.map((id) => (
                <option key={id} value={id}>
                  {t(`catalog.sports.${id}`)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('planGenerator.experience')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {EXPERIENCES.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={experience === id}
              onClick={() => setExperience(id)}
              className={choiceChip(experience === id)}
            >
              {t(`library.levels.${id}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('plans.timesHeading')}
        </legend>
        <TimesPerWeekPicker value={timesPerWeek} onChange={setTimesPerWeek} />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('planGenerator.sessionLength')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {SESSION_LENGTHS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={sessionMinutes === minutes}
              onClick={() => setSessionMinutes(minutes)}
              className={choiceChip(sessionMinutes === minutes)}
            >
              {t('planGenerator.minutes', { count: minutes })}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('planGenerator.equipment')}
        </legend>
        <EquipmentPicker equipment={equipment} onChange={setEquipment} />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('planGenerator.easeOn')}
        </legend>
        <EaseOnPicker easeOn={easeOn} onChange={setEaseOn} />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading font-semibold tracking-tight">
          {t('balanceWork.label')}
        </legend>
        <BalancePicker
          value={balance ?? null}
          onChange={(value) => setBalance(value ?? undefined)}
        />
      </fieldset>

      {joinsQualities({ goal, sessionMinutes }) ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-heading font-semibold tracking-tight">
            {t('otherCardio.label')}
          </legend>
          <OtherCardioPicker
            value={otherCardio ?? null}
            onChange={(value) => setOtherCardio(value ?? undefined)}
          />
        </fieldset>
      ) : null}

      <PlanDisclaimer />

      <div data-bottom-bar className={bottomBar}>
        <button type="submit" className={primaryButton}>
          {t('planGenerator.generate')}
        </button>
      </div>

      {refreshPlan ? null : (
        <section aria-labelledby="other-ways-heading" className="flex flex-col gap-3">
          <h2 id="other-ways-heading" className="text-heading font-semibold tracking-tight">
            {t('plans.otherWays')}
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {OTHER_WAYS.map((way) => (
              <li key={way.id}>
                <Link
                  to={way.to}
                  className="flex h-full flex-col gap-1 rounded-xl border border-line bg-surface-raised p-4 transition-colors hover:border-accent"
                >
                  <span className="font-semibold tracking-tight">
                    {t(`plans.newOptions.${way.id}.title`)}
                  </span>
                  <span className="text-detail text-ink-muted">
                    {t(`plans.newOptions.${way.id}.body`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {confirmDialog}
    </form>
  )
}

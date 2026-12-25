import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { DraftNotice } from '@/components/DraftNotice'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import {
  equipmentIds,
  exerciseCatalog,
  sportIds,
  type EquipmentId,
  type SportId,
} from '@/data/exercises'
import {
  easeOnAreaIds,
  equipmentForPreset,
  equipmentPresetIds,
  equipmentPresets,
  presetForEquipment,
  type EaseOnArea,
  type EquipmentPresetId,
  type ExperienceLevel,
  type GeneratorGoal,
} from '@/data/planTemplates'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useToday } from '@/hooks/useToday'
import { isDateKey } from '@/lib/dateKey'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { isGeneratedPlanDraft, type GeneratedPlanDraft } from '@/lib/formDrafts'
import {
  generatePlan,
  regenerateDay,
  type GeneratorContext,
  type GeneratorNote,
  type GeneratorOptions,
} from '@/lib/planGenerator'
import { formatNumber } from '@/lib/locale'
import { loadGeneratorOptions, saveGeneratorOptions } from '@/lib/planGeneratorOptions'
import { compilePlanSource, type PlanSource } from '@/lib/planSource'
import {
  addPlanEdit,
  applyPlanSwaps,
  undoPlanEdit,
  withoutPlanSwaps,
  type PlanSwaps,
} from '@/lib/planSwaps'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import { hashString } from '@/lib/random'
import { loadSessions } from '@/lib/routines'
import { loadStarterAnswers } from '@/lib/starter'
import type { BlockEdit } from '@/lib/swapExercise'
import { choiceChip, inputField, primaryButton, secondaryButton } from '@/lib/styles'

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
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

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

function toggle<T>(items: readonly T[], item: T): T[] {
  return items.includes(item) ? items.filter((entry) => entry !== item) : [...items, item]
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
  const today = useToday()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { getPlan, archivePlan } = usePlans()
  const language = i18n.resolvedLanguage ?? i18n.language
  const refreshPlanId = searchParams.get('refresh')
  const refreshPlan = refreshPlanId ? getPlan(refreshPlanId) : undefined
  const refreshConfig = refreshPlan?.generator ?? null
  // The user may have moved the training days since the plan was generated.
  const [refreshOptions] = useState((): GeneratorOptions | null => {
    if (!refreshPlan || !refreshConfig) {
      return null
    }

    const current = [
      ...new Set(refreshPlan.days.filter((day) => day.routineId).map((day) => day.weekday)),
    ].sort((a, b) => a - b)
    return {
      ...refreshConfig.options,
      weekdays: current.length > 0 ? current : refreshConfig.options.weekdays,
    }
  })
  const [saved] = useState(loadGeneratorOptions)
  const initial = refreshOptions ?? saved
  // The home's answers fill in what the user has not said here yet.
  const [starter] = useState(() => (initial ? null : loadStarterAnswers()))

  const sessions = useMemo(loadSessions, [])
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
  const [sport, setSport] = useState<SportId | null>(initial?.sport ?? null)
  const [experience, setExperience] = useState<ExperienceLevel>(initial?.experience ?? 'beginner')
  const [weekdays, setWeekdays] = useState<number[]>(initial?.weekdays ?? [1, 3, 5])
  const [sessionMinutes, setSessionMinutes] = useState(
    initial?.sessionMinutes ?? starter?.minutes ?? 45,
  )
  const [equipment, setEquipment] = useState<EquipmentId[]>(
    initial?.equipment ??
      (starter ? equipmentForPreset(starter.equipment) : equipmentPresets['full-gym']),
  )
  const [easeOn, setEaseOn] = useState<EaseOnArea[]>(initial?.easeOn ?? [])
  const [generation, setGeneration] = useState(0)
  // Counts single-day changes, so every press uses a new seed.
  const [dayVariation, setDayVariation] = useState(0)
  // Swaps and regenerated days, which only live in the preview.
  const [edited, setEdited] = useState(false)
  const [swaps, setSwaps] = useState<PlanSwaps>({})
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Survives a new preview: regenerating or changing an answer keeps the user's name.
  const [planName, setPlanName] = useState<string | null>(refreshPlan?.name ?? null)
  const [startDate, setStartDate] = useState<string | null>(null)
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
      // Only a ready-made plan is matched to the library again.
      useLibrary: refreshConfig.custom !== true,
    })

    return { ...result, options: refreshOptions, seed }
  })

  const options: GeneratorOptions = {
    goal,
    sport,
    experience,
    weekdays,
    sessionMinutes,
    equipment,
    easeOn,
  }

  // The preview is only worth keeping when the same answers would not give it back.
  const nameTyped =
    planName !== null && planName !== (refreshPlan?.name ?? preview?.source.name ?? null)
  const draft = useFormDraft<GeneratedPlanDraft | null>({
    key: refreshPlan ? `generate:${refreshPlan.id}` : 'generate',
    value:
      preview && (edited || generation > 0 || nameTyped || startDate !== null)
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
            // A half-typed date must not cost the rest of the draft.
            startDate: isDateKey(startDate) ? startDate : null,
          }
        : null,
    isDraft: isGeneratedPlanDraft,
  })

  function restoreDraft() {
    const offer = draft.offer
    if (!offer || (draft.dirty && !window.confirm(t('editor.unsavedConfirm')))) {
      return
    }

    setGoal(offer.options.goal)
    setSport(offer.options.sport)
    setExperience(offer.options.experience)
    setWeekdays(offer.options.weekdays)
    setSessionMinutes(offer.options.sessionMinutes)
    setEquipment(offer.options.equipment)
    setEaseOn(offer.options.easeOn)
    setSwaps(offer.swaps)
    setGeneration(offer.generation)
    setDayVariation(offer.dayVariation)
    setPlanName(offer.name)
    setStartDate(offer.startDate !== null && offer.startDate < today ? null : offer.startDate)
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
      onRestore={restoreDraft}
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
    if (weekdays.length === 0) {
      return
    }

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

  function buildCustom() {
    if (edited && !window.confirm(t('planGenerator.changeAnswersConfirm'))) {
      return
    }

    regenerateAll()
  }

  function regenerateOneDay(weekday: number) {
    if (!preview) {
      return
    }

    const next = dayVariation + 1
    setDayVariation(next)
    setEdited(true)
    const source = regenerateDay(
      preview.source,
      weekday,
      preview.options,
      contextFor(preview.seed + next * 104729, false),
    )
    setPreview({ ...preview, source })

    if (source === preview.source) {
      return
    }

    // The new routine starts clean, even under the same name; the old one keeps its swaps
    // while another day still trains it.
    const nameOn = (from: PlanSource, day: number) => {
      const entry = from.days.find((candidate) => candidate.weekday === day)
      return entry && 'routine' in entry ? entry.routine : null
    }
    const oldName = nameOn(preview.source, weekday)
    const newName = nameOn(source, weekday)
    const stillUsed = preview.source.days.some(
      (day) => day.weekday !== weekday && 'routine' in day && day.routine === oldName,
    )
    setSwaps((previous) =>
      withoutPlanSwaps(previous, [
        ...(oldName && !stillUsed ? [`routine:${oldName}`] : []),
        ...(newName ? [`routine:${newName}`] : []),
      ]),
    )
  }

  function edit(key: string, change: BlockEdit) {
    setEdited(true)
    setSwaps((previous) => addPlanEdit(previous, key, change))
  }

  function undoEdit(key: string) {
    setSwaps((previous) => undoPlanEdit(previous, key))
  }

  function changeAnswers() {
    if (edited && !window.confirm(t('planGenerator.changeAnswersConfirm'))) {
      return
    }

    setPreview(null)
    setEdited(false)
    setSwaps({})
    setGeneration(0)
  }

  const isLibraryPlan = preview?.notes.some((note) => note.code === 'library-plan') ?? false

  const volume = useMemo(() => {
    if (!preview) {
      return []
    }

    const compiled = compilePlanSource(preview.source, {
      catalog: exerciseCatalog,
      existingRoutines: [],
      today,
      language,
    })

    return weeklyMuscleVolume(applyPlanSwaps(compiled, preview.source, swaps, []).routines)
  }, [preview, swaps, today, language])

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

  function noteParams(note: GeneratorNote): Record<string, unknown> {
    if (note.code === 'library-plan') {
      return { plan: note.detail ?? '' }
    }
    if (note.code === 'limitation') {
      return { area: t(`planGenerator.easeOnAreas.${note.detail ?? ''}`) }
    }
    if (note.code === 'slot-level' || note.code === 'slot-dropped') {
      return { pattern: t(`planGenerator.patterns.${note.detail ?? ''}`) }
    }

    return {}
  }

  function notesFor(notes: GeneratorNote[]): ReactNode {
    if (notes.length === 0) {
      return null
    }

    return (
      <ul className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-sm">
        {notes.map((note, index) => (
          <li key={`${note.code}-${index}`} className="text-ink-muted">
            {t(`planGenerator.notes.${note.code}`, noteParams(note))}
          </li>
        ))}
      </ul>
    )
  }

  function volumeFor(): ReactNode {
    if (volume.length === 0) {
      return null
    }

    return (
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">{t('planGenerator.volumeTitle')}</h3>
        <ul className="flex flex-wrap gap-1.5">
          {volume.map(({ muscle, sets }) => (
            <li
              key={muscle}
              className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-ink-muted"
            >
              {t(`catalog.muscles.${muscle}`)} · {formatNumber(sets)}
            </li>
          ))}
        </ul>
      </section>
    )
  }

  if (preview) {
    return (
      <div className="flex max-w-3xl flex-col gap-6 pb-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
          >
            {t('planGenerator.previewTitle')}
          </h1>
          <button type="button" onClick={changeAnswers} className={secondaryButton}>
            {t('planGenerator.changeAnswers')}
          </button>
        </header>

        {draftNotice}

        {refreshPlan ? (
          <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted">
            {t('planGenerator.refreshing', { plan: refreshPlan.name })}
          </p>
        ) : null}

        <PlanSourcePreview
          source={preview.source}
          generator={{ options: preview.options, seed: preview.seed, custom: !isLibraryPlan }}
          reuseByName={false}
          name={planName}
          onNameChange={setPlanName}
          startDate={startDate}
          onStartDateChange={setStartDate}
          onSaved={(planId) => {
            draft.clear()
            if (refreshPlan) {
              archivePlan(refreshPlan.id)
            }
            navigate(`/plans/${planId}`)
          }}
          targetMinutes={preview.options.sessionMinutes}
          notes={notesFor(preview.notes)}
          volume={volumeFor()}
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
          renderDayAction={(weekday, day) =>
            'library' in day ? (
              <Link
                to={`/library/${day.library}`}
                className="text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                {t('planGenerator.libraryDay')}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => regenerateOneDay(weekday)}
                className="self-start text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                {t('planGenerator.regenerateDay')}
              </button>
            )
          }
          swaps={swaps}
          onEdit={edit}
          onUndoEdit={undoEdit}
          swapOptions={preview.options}
        />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
        >
          {t('planGenerator.title')}
        </h1>
      </header>

      {draftNotice}

      <fieldset className="flex flex-col gap-3">
        <legend className="text-xl font-semibold tracking-tight">{t('planGenerator.goal')}</legend>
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
            <label htmlFor="generator-sport" className="text-sm font-medium">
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
        <legend className="text-xl font-semibold tracking-tight">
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
        <legend className="text-xl font-semibold tracking-tight">
          {t('planGenerator.trainingDays')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((weekday) => {
            const selected = weekdays.includes(weekday)

            return (
              <button
                key={weekday}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setWeekdays((previous) =>
                    previous.includes(weekday)
                      ? previous.length > 1
                        ? previous.filter((entry) => entry !== weekday)
                        : previous
                      : [...previous, weekday].sort((a, b) => a - b),
                  )
                }
                className={choiceChip(selected)}
              >
                {t(`planWeek.weekdays.${weekday}`)}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-xl font-semibold tracking-tight">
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
        <legend className="text-xl font-semibold tracking-tight">
          {t('planGenerator.equipment')}
        </legend>
        <div className="flex flex-wrap gap-2">
          {equipmentPresetIds.map((id: EquipmentPresetId) => (
            <button
              key={id}
              type="button"
              aria-pressed={presetForEquipment(equipment) === id}
              onClick={() => setEquipment([...equipmentPresets[id]])}
              className={choiceChip(presetForEquipment(equipment) === id)}
            >
              {t(`planGenerator.equipmentPresets.${id}`)}
            </button>
          ))}
        </div>
        <details className="rounded-xl border border-line p-3">
          <summary className="cursor-pointer text-sm font-medium">
            {t('planGenerator.editEquipment')}
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {equipmentIds.map((id) => (
              <label key={id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={equipment.includes(id)}
                  onChange={() => setEquipment((previous) => toggle(previous, id))}
                />
                {t(`catalog.equipment.${id}`)}
              </label>
            ))}
          </div>
        </details>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-xl font-semibold tracking-tight">
          {t('planGenerator.easeOn')}
        </legend>
        <p className="text-sm text-ink-muted">{t('planGenerator.easeOnHint')}</p>
        <div className="flex flex-wrap gap-2">
          {easeOnAreaIds.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={easeOn.includes(id)}
              onClick={() => setEaseOn((previous) => toggle(previous, id))}
              className={choiceChip(easeOn.includes(id))}
            >
              {t(`planGenerator.easeOnAreas.${id}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <PlanDisclaimer />

      <div>
        <button type="submit" disabled={weekdays.length === 0} className={primaryButton}>
          {t('planGenerator.generate')}
        </button>
      </div>

      {refreshPlan ? null : (
        <section aria-labelledby="other-ways-heading" className="flex flex-col gap-3">
          <h2 id="other-ways-heading" className="text-xl font-semibold tracking-tight">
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
                  <span className="text-sm text-ink-muted">
                    {t(`plans.newOptions.${way.id}.body`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </form>
  )
}

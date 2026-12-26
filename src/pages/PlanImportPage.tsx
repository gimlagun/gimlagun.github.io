import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { AiMessage } from '@/components/AiMessage'
import { DraftNotice } from '@/components/DraftNotice'
import { NumberInput } from '@/components/NumberInput'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { equipmentIds, exerciseCatalog, type EquipmentId } from '@/data/exercises'
import {
  equipmentForPreset,
  equipmentPresets,
  experienceLevelIds,
  presetForEquipment,
  type ExperienceLevel,
} from '@/data/planTemplates'
import { useFormDraft } from '@/hooks/useFormDraft'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { isDateKey } from '@/lib/dateKey'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { isPlanImportDraft, loadFormDraft, type PlanImportDraft } from '@/lib/formDrafts'
import { loadGeneratorOptions } from '@/lib/planGeneratorOptions'
import { buildPlanBrief, buildRepairPrompt } from '@/lib/planPrompt'
import type { PlanAnswerFix } from '@/lib/planAnswer'
import {
  defaultExerciseChoices,
  locatePlanError,
  parsePlanSource,
  type ExerciseOverride,
  type PlanSource,
  type PlanSourceError,
  type PlanSourceErrorCode,
} from '@/lib/planSource'
import { loadStarterAnswers } from '@/lib/starter'
import { choiceChip, compactButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { buildTrainingSummary } from '@/lib/trainingSummary'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

const DRAFT_KEY = 'plan-import'

/** A plan ready for the review, with the ranges the app settled. */
type Review = { source: PlanSource; fixes: PlanAnswerFix[] }

const TEXT_ERRORS = new Set<PlanSourceErrorCode>(['invalidJson', 'incomplete', 'promptPasted'])

/** Errors about the whole text, which need no place in the plan. */
const WHOLE_PLAN_ERRORS = new Set<PlanSourceErrorCode>([
  'invalidJson',
  'invalidVersion',
  'emptyPlan',
  'incomplete',
  'promptPasted',
])

/** What the user already told the generator or the home, so nobody answers twice. */
function knownAnswers() {
  const options = loadGeneratorOptions()
  const starter = options ? null : loadStarterAnswers()

  return {
    weekdays: options?.weekdays ?? [1, 3, 5],
    sessionMinutes: options?.sessionMinutes ?? starter?.minutes ?? 45,
    experience: options?.experience ?? 'beginner',
    equipment:
      options?.equipment ??
      (starter ? equipmentForPreset(starter.equipment) : equipmentPresets['full-gym']),
    easeOn: options?.easeOn ?? [],
  }
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <NumberInput
        id={id}
        inputMode="numeric"
        min={min}
        max={max}
        integer
        value={value}
        onValueChange={(next) => onChange(next ?? min)}
        className={inputField}
      />
    </div>
  )
}

export function PlanImportPage() {
  const [round, setRound] = useState(0)

  return (
    <PlanImportForm
      key={round}
      restarted={round > 0}
      onStartOver={() => setRound((previous) => previous + 1)}
    />
  )
}

function PlanImportForm({
  restarted,
  onStartOver,
}: {
  /** The user chose to start over: the page begins at its title. */
  restarted: boolean
  onStartOver: () => void
}) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const today = useToday()
  const { routines } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language
  // jsdom and some webviews have no clipboard even though the DOM type says otherwise.
  const clipboard = (typeof navigator === 'undefined' ? undefined : navigator.clipboard) as
    Clipboard | undefined

  // Applied, not offered: this flow sends the user to another app, and a phone may reload the page
  // before they come back.
  const [restored] = useState(() => loadFormDraft(DRAFT_KEY, isPlanImportDraft))
  const [known] = useState(knownAnswers)

  const [goal, setGoal] = useState(restored?.goal ?? '')
  const [weekdays, setWeekdays] = useState(restored?.weekdays ?? known.weekdays)
  const [sessionMinutes, setSessionMinutes] = useState(
    restored?.sessionMinutes ?? known.sessionMinutes,
  )
  const [experience, setExperience] = useState<ExperienceLevel>(
    restored?.experience ?? known.experience,
  )
  const [equipment, setEquipment] = useState<EquipmentId[]>(restored?.equipment ?? known.equipment)
  const [notes, setNotes] = useState(
    () =>
      restored?.notes ??
      (known.easeOn.length > 0
        ? `${t('planGenerator.easeOn')}: ${known.easeOn
            .map((area) => t(`planGenerator.easeOnAreas.${area}`))
            .join(', ')}`
        : ''),
  )

  const [includeTraining, setIncludeTraining] = useState(restored?.includeTraining ?? false)
  const sessions = useSessions()
  const training = useMemo(
    () => buildTrainingSummary(sessions, loadFavoriteExerciseKeys(), new Date()),
    [sessions],
  )

  const [answer, setAnswer] = useState(restored?.answer ?? '')
  const [errors, setErrors] = useState<PlanSourceError[]>([])
  const [review, setReview] = useState<Review | null>(() => {
    const result = restored?.reviewing ? parseAnswer(restored.answer) : null
    return result?.ok ? result : null
  })
  const [overrides, setOverrides] = useState<Record<string, ExerciseOverride>>(
    restored?.overrides ?? {},
  )
  const [planName, setPlanName] = useState<string | null>(restored?.name ?? null)
  const [startDate, setStartDate] = useState<string | null>(
    restored?.startDate && restored.startDate >= today ? restored.startDate : null,
  )
  // The text only matters when pasting with one tap is not possible, or something is being fixed.
  const [byHand, setByHand] = useState(
    !clipboard?.readText || (answer.trim() !== '' && review === null),
  )
  const [pasteBlocked, setPasteBlocked] = useState(false)
  const answerRef = useRef<HTMLTextAreaElement>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const reviewRef = useRef<HTMLHeadingElement>(null)
  const [previews, setPreviews] = useState(0)

  const draft = useFormDraft<PlanImportDraft>({
    key: DRAFT_KEY,
    value: {
      goal,
      weekdays,
      sessionMinutes,
      experience,
      equipment,
      notes,
      includeTraining,
      answer,
      reviewing: review !== null,
      overrides,
      name: planName,
      // A half-typed date must not cost the rest of the draft.
      startDate: isDateKey(startDate) ? startDate : null,
    },
    isDraft: isPlanImportDraft,
  })

  useEffect(() => {
    if (restarted) {
      window.scrollTo(0, 0)
      headingRef.current?.focus({ preventScroll: true })
    }
  }, [restarted])

  useEffect(() => {
    // The review opens below the answer, out of sight on a phone.
    if (previews > 0) {
      reviewRef.current?.focus({ preventScroll: true })
      reviewRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [previews])

  const equipmentPreset = presetForEquipment(equipment)
  const equipmentSummary = equipmentPreset
    ? t(`planGenerator.equipmentPresets.${equipmentPreset}`)
    : equipment.length > 0
      ? equipment.map((id) => t(`catalog.equipment.${id}`)).join(', ')
      : t('planGenerator.equipmentPresets.none')

  function parseAnswer(text: string) {
    const result = parsePlanSource(text, {
      existingRoutineNames: routines.map((routine) => routine.name),
    })
    if (!result.ok || !result.source.startDate || result.source.startDate >= today) {
      return result
    }

    // An AI does not know today's date: a plan never starts in the past.
    return { ...result, source: { ...result.source, startDate: undefined } }
  }

  /** Nothing in the text could be read as a plan. */
  const textError = errors.find(({ code }) => TEXT_ERRORS.has(code))

  function toggleWeekday(weekday: number) {
    setWeekdays((previous) =>
      previous.includes(weekday)
        ? previous.length > 1
          ? previous.filter((entry) => entry !== weekday)
          : previous
        : [...previous, weekday].sort((a, b) => a - b),
    )
  }

  function startOver() {
    if (draft.dirty && !window.confirm(t('editor.unsavedConfirm'))) {
      return
    }

    draft.clear()
    onStartOver()
  }

  const brief = buildPlanBrief({
    goal,
    weekdays,
    sessionMinutes,
    equipment,
    experience,
    notes,
    outputLanguage: language,
    training: includeTraining ? training : null,
  })

  /** Another answer is another plan: the errors and the review of the previous one go. */
  function changeAnswer(next: string) {
    setAnswer(next)
    setPasteBlocked(false)
    setErrors([])
    setReview(null)
    setOverrides({})
    setPlanName(null)
    setStartDate(null)
  }

  /** Where something is in the plan, in the user's words. */
  function describePath(path: string): string {
    const { routine, day, block, exercise, field } = locatePlanError(
      path === '$' ? '' : path,
      answer,
    )
    return [
      typeof routine === 'number' ? t('planImport.location.routine', { number: routine }) : routine,
      day === undefined ? undefined : t('planImport.location.day', { number: day }),
      block === undefined ? undefined : t('planImport.location.block', { number: block }),
      exercise === undefined ? undefined : t('planImport.location.exercise', { number: exercise }),
      field && i18n.exists(`planImport.fields.${field}`)
        ? t(`planImport.fields.${field}`)
        : undefined,
    ]
      .filter(Boolean)
      .join(', ')
  }

  function describeError(error: PlanSourceError): string {
    const where = WHOLE_PLAN_ERRORS.has(error.code) ? '' : describePath(error.path)
    const message = t(`planImport.errors.${error.code}`)

    return where ? `${where}: ${message}` : message
  }

  function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    openReview(answer)
  }

  function openReview(text: string) {
    const result = parseAnswer(text)

    if (!result.ok) {
      setErrors(result.errors)
      setReview(null)
      return
    }

    setErrors([])
    setReview(result)
    setOverrides((previous) => ({
      ...defaultExerciseChoices(result.source, exerciseCatalog),
      ...previous,
    }))
    setPreviews((previous) => previous + 1)
  }

  /** A whole answer from the clipboard or a file goes straight to the review. */
  function receiveAnswer(text: string) {
    // The same answer again keeps the choices made in its review.
    if (text !== answer) {
      changeAnswer(text)
    }
    openReview(text)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      receiveAnswer(await file.text())
    }
  }

  async function pasteAnswer() {
    const text = await clipboard?.readText().catch(() => '')
    setPasteBlocked(!text?.trim())
    if (text?.trim()) {
      receiveAnswer(text)
    } else {
      setByHand(true)
      // The field appears with this change.
      requestAnimationFrame(() => answerRef.current?.focus())
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
        >
          {t('planImport.title')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('planImport.subtitle')}</p>
      </header>

      {restored ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm">
          <span>{t('planImport.resumed')}</span>
          <button type="button" onClick={startOver} className={compactButton}>
            {t('planImport.startOver')}
          </button>
        </div>
      ) : null}
      <DraftNotice
        offered={false}
        saveFailed={draft.saveFailed}
        onRestore={draft.dismissOffer}
        onDiscard={draft.dismissOffer}
      />

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-xl font-semibold tracking-tight">{t('planImport.briefTitle')}</h2>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="brief-goal" className="text-sm font-medium">
            {t('planImport.goal')}
          </label>
          <textarea
            id="brief-goal"
            rows={3}
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder={t('planImport.goalPlaceholder')}
            className={`${inputField} min-h-20 py-3`}
          />
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{t('planImport.trainingDays')}</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((weekday) => {
              const selected = weekdays.includes(weekday)
              return (
                <button
                  key={weekday}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleWeekday(weekday)}
                  className={choiceChip(selected)}
                >
                  {t(`planWeek.weekdays.${weekday}`)}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="brief-experience" className="text-sm font-medium">
              {t('planImport.experience')}
            </label>
            <select
              id="brief-experience"
              value={experience}
              onChange={(event) => setExperience(event.target.value as ExperienceLevel)}
              className={inputField}
            >
              {experienceLevelIds.map((level) => (
                <option key={level} value={level}>
                  {t(`library.levels.${level}`)}
                </option>
              ))}
            </select>
          </div>
          <NumberField
            id="brief-minutes"
            label={t('planImport.sessionMinutes')}
            value={sessionMinutes}
            min={10}
            onChange={setSessionMinutes}
          />
        </div>

        <details className="rounded-xl border border-line p-3">
          <summary className="cursor-pointer text-sm font-medium">
            {t('planImport.equipment')}
            <span className="font-normal text-ink-muted"> · {equipmentSummary}</span>
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {equipmentIds.map((id) => (
              <label key={id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={equipment.includes(id)}
                  onChange={() =>
                    setEquipment((previous) =>
                      previous.includes(id)
                        ? previous.filter((item) => item !== id)
                        : [...previous, id],
                    )
                  }
                />
                {t(`catalog.equipment.${id}`)}
              </label>
            ))}
          </div>
        </details>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="brief-notes" className="text-sm font-medium">
            {t('planImport.notes')}
          </label>
          <textarea
            id="brief-notes"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={t('planImport.notesPlaceholder')}
            className={`${inputField} min-h-16 py-3`}
          />
        </div>

        {training ? (
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={includeTraining}
              onChange={(event) => setIncludeTraining(event.target.checked)}
            />
            <span>
              <span className="block font-medium">{t('planImport.includeTraining')}</span>
              <span className="block text-ink-muted">{t('planImport.includeTrainingHint')}</span>
            </span>
          </label>
        ) : null}

        <AiMessage
          text={brief}
          copyLabel={t('planImport.copyPrompt')}
          showLabel={t('planImport.showPrompt')}
          primary
        />
        <p className="text-xs text-ink-muted">{t('planImport.privacy')}</p>
      </section>

      <form
        onSubmit={handlePreview}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <h2 className="text-xl font-semibold tracking-tight">{t('planImport.answerTitle')}</h2>

        {clipboard?.readText ? (
          <button type="button" onClick={pasteAnswer} className={`${primaryButton} self-start`}>
            {t('planImport.pasteAnswer')}
          </button>
        ) : null}
        {pasteBlocked ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {t('planImport.pasteBlocked')}
          </p>
        ) : null}

        {errors.length > 0 ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-xl border border-danger/40 bg-surface p-4 text-sm"
          >
            {textError ? (
              <p className="font-medium text-danger">{describeError(textError)}</p>
            ) : (
              <>
                <p className="font-semibold text-danger">{t('planImport.errorsTitle')}</p>
                <p>{t('planImport.errorsBody')}</p>
              </>
            )}
            {textError ? null : (
              <details className="w-full">
                <summary className="cursor-pointer font-medium">
                  {t('planImport.errorsDetail')}
                </summary>
                <ul className="mt-2 flex flex-col gap-1">
                  {errors.map((error, index) => (
                    <li key={`${error.code}-${error.path}-${index}`}>
                      {describeError(error)}
                      {error.detail ? ` (${error.detail})` : ''}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {textError?.code === 'promptPasted' ? null : (
              <AiMessage
                text={buildRepairPrompt(errors, answer)}
                copyLabel={t('planImport.copyRepair')}
                showLabel={t('planImport.showRepair')}
              />
            )}
          </div>
        ) : null}

        <details
          open={byHand}
          onToggle={(event) => setByHand(event.currentTarget.open)}
          className="rounded-xl border border-line p-3"
        >
          <summary className="cursor-pointer text-sm font-medium">{t('planImport.byHand')}</summary>
          <div className="mt-3 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="plan-answer" className="text-sm font-medium">
                {t('planImport.answerLabel')}
              </label>
              <textarea
                id="plan-answer"
                ref={answerRef}
                rows={8}
                value={answer}
                onChange={(event) => changeAnswer(event.target.value)}
                className={`${inputField} min-h-40 py-3 font-mono text-xs`}
              />
            </div>
            <button
              type="submit"
              disabled={answer.trim() === ''}
              className={`${secondaryButton} self-start disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {t('planImport.previewAction')}
            </button>
            <label className="flex max-w-full min-w-0 flex-col gap-1.5 text-sm font-medium">
              {t('planImport.fileLabel')}
              <input
                type="file"
                accept=".json,.txt,.md,application/json,text/plain"
                onChange={handleFile}
                className="w-full min-w-0 text-sm text-ink-muted"
              />
            </label>
          </div>
        </details>
      </form>

      {review ? (
        <PlanSourcePreview
          source={review.source}
          notes={
            review.fixes.length > 0 ? (
              <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-sm">
                <p>{t('planImport.fixesTitle')}</p>
                <ul className="text-ink-muted">
                  {review.fixes.map((fix) => (
                    <li key={fix.path}>
                      {t('planImport.fix', {
                        where: describePath(fix.path),
                        from: fix.from,
                        to: fix.to,
                      })}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null
          }
          heading={t('planImport.reviewStep')}
          headingRef={reviewRef}
          reuseByName={false}
          name={planName}
          onNameChange={setPlanName}
          startDate={startDate}
          onStartDateChange={setStartDate}
          onSaved={(planId) => {
            draft.clear()
            navigate(`/plans/${planId}`)
          }}
          targetMinutes={sessionMinutes}
          exerciseOverrides={overrides}
          onExerciseOverridesChange={setOverrides}
        />
      ) : null}
    </div>
  )
}

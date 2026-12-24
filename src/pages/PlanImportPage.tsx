import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { equipmentIds, type EquipmentId } from '@/data/exercises'
import { useRoutines } from '@/hooks/useRoutines'
import { buildPlanBrief, buildRepairPrompt } from '@/lib/planPrompt'
import {
  locatePlanError,
  parsePlanSource,
  type ExerciseOverride,
  type PlanSource,
  type PlanSourceError,
} from '@/lib/planSource'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

type Experience = 'beginner' | 'intermediate' | 'advanced'
type CopyStatus = 'prompt' | 'repair' | 'promptError' | 'repairError' | null

const EXPERIENCE_LEVELS: Experience[] = ['beginner', 'intermediate', 'advanced']

function PromptText({
  label,
  value,
  open,
  onToggle,
}: {
  label: string
  value: string
  open: boolean
  onToggle: (open: boolean) => void
}) {
  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      className="rounded-xl border border-line p-3"
    >
      <summary className="cursor-pointer text-sm font-medium">{label}</summary>
      <textarea
        readOnly
        rows={10}
        value={value}
        aria-label={label}
        onFocus={(event) => event.target.select()}
        className={`${inputField} mt-3 py-3 font-mono text-xs`}
      />
    </details>
  )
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
  const { t, i18n } = useTranslation()
  const { routines } = useRoutines()
  const language = i18n.resolvedLanguage ?? i18n.language
  // jsdom and some webviews have no clipboard even though the DOM type says otherwise.
  const clipboard = (typeof navigator === 'undefined' ? undefined : navigator.clipboard) as
    Clipboard | undefined

  const [goal, setGoal] = useState('')
  const [daysPerWeek, setDaysPerWeek] = useState(3)
  const [sessionMinutes, setSessionMinutes] = useState(45)
  const [experience, setExperience] = useState<Experience>('beginner')
  const [equipment, setEquipment] = useState<EquipmentId[]>([...equipmentIds])
  const [notes, setNotes] = useState('')

  const [answer, setAnswer] = useState('')
  const [errors, setErrors] = useState<PlanSourceError[]>([])
  const [source, setSource] = useState<PlanSource | null>(null)
  const [overrides, setOverrides] = useState<Record<string, ExerciseOverride>>({})
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [showRepair, setShowRepair] = useState(false)

  const brief = buildPlanBrief({
    goal,
    daysPerWeek: Math.min(7, daysPerWeek),
    sessionMinutes,
    equipment,
    experience,
    notes,
    outputLanguage: language,
  })

  async function copyText(text: string): Promise<boolean> {
    if (!clipboard?.writeText) {
      return false
    }

    try {
      await clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  async function copyPrompt() {
    const copied = await copyText(brief)
    setCopyStatus(copied ? 'prompt' : 'promptError')
    if (!copied) {
      setShowPrompt(true)
    }
  }

  async function copyRepair() {
    const copied = await copyText(buildRepairPrompt(errors, answer))
    setCopyStatus(copied ? 'repair' : 'repairError')
    if (!copied) {
      setShowRepair(true)
    }
  }

  /** Editing the answer makes the errors of the previous one stale. */
  function changeAnswer(next: string) {
    setAnswer(next)
    setErrors([])
  }

  function describeError(error: PlanSourceError): string {
    const { routine, day, block, exercise, field } = locatePlanError(
      error.path === '$' ? '' : error.path,
      answer,
    )
    const where = [
      typeof routine === 'number' ? t('planImport.location.routine', { number: routine }) : routine,
      day === undefined ? undefined : t('planImport.location.day', { number: day }),
      block === undefined ? undefined : t('planImport.location.block', { number: block }),
      exercise === undefined ? undefined : t('planImport.location.exercise', { number: exercise }),
      field,
    ]
      .filter(Boolean)
      .join(', ')
    const message = t(`planImport.errors.${error.code}`)

    return where ? `${where}: ${message}` : message
  }

  function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = parsePlanSource(answer, {
      existingRoutineNames: routines.map((routine) => routine.name),
    })

    if (!result.ok) {
      setErrors(result.errors)
      setSource(null)
      return
    }

    setErrors([])
    setSource(result.source)
    setOverrides({})
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      changeAnswer(await file.text())
    }
  }

  async function pasteFromClipboard() {
    if (!clipboard?.readText) {
      return
    }

    try {
      changeAnswer(await clipboard.readText())
    } catch {
      // Clipboard permission denied: the textarea still works.
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('planImport.title')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('planImport.subtitle')}</p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-xl font-semibold tracking-tight">{t('planImport.briefTitle')}</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="brief-goal" className="text-sm font-medium">
              {t('planImport.goal')}
            </label>
            <input
              id="brief-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder={t('planImport.goalPlaceholder')}
              className={inputField}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="brief-experience" className="text-sm font-medium">
              {t('planImport.experience')}
            </label>
            <select
              id="brief-experience"
              value={experience}
              onChange={(event) => setExperience(event.target.value as Experience)}
              className={inputField}
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {t(`library.levels.${level}`)}
                </option>
              ))}
            </select>
          </div>
          <NumberField
            id="brief-days"
            label={t('planImport.daysPerWeek')}
            value={daysPerWeek}
            min={1}
            max={7}
            onChange={(value) => setDaysPerWeek(Math.min(7, value))}
          />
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

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={copyPrompt} className={primaryButton}>
            {t('planImport.copyPrompt')}
          </button>
          {copyStatus === 'prompt' ? (
            <span className="text-sm font-medium text-accent">{t('planImport.copiedPrompt')}</span>
          ) : copyStatus === 'promptError' ? (
            <span className="text-sm font-medium text-danger">{t('planImport.copyError')}</span>
          ) : null}
        </div>
        <p className="text-xs text-ink-muted">{t('planImport.privacy')}</p>
        <PromptText
          label={t('planImport.showPrompt')}
          value={brief}
          open={showPrompt}
          onToggle={setShowPrompt}
        />
      </section>

      <form
        onSubmit={handlePreview}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <h2 className="text-xl font-semibold tracking-tight">{t('planImport.answerTitle')}</h2>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan-answer" className="text-sm font-medium">
            {t('planImport.answerLabel')}
          </label>
          <textarea
            id="plan-answer"
            rows={8}
            value={answer}
            onChange={(event) => changeAnswer(event.target.value)}
            placeholder={t('planImport.answerPlaceholder')}
            className={`${inputField} min-h-40 py-3 font-mono text-xs`}
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex max-w-full min-w-0 flex-col gap-1.5 text-sm font-medium">
            {t('planImport.fileLabel')}
            <input
              type="file"
              accept=".json,.txt,.md,application/json,text/plain"
              onChange={handleFile}
              className="w-full min-w-0 text-sm text-ink-muted"
            />
          </label>
          {clipboard?.readText ? (
            <button type="button" onClick={pasteFromClipboard} className={secondaryButton}>
              {t('planImport.pasteClipboard')}
            </button>
          ) : null}
        </div>

        {errors.length > 0 ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-surface p-4"
          >
            <p className="text-sm font-semibold text-danger">{t('planImport.errorsTitle')}</p>
            <ul className="flex flex-col gap-1 text-sm">
              {errors.map((error, index) => (
                <li key={`${error.code}-${error.path}-${index}`}>
                  {describeError(error)}
                  {error.detail ? ` · ${error.detail}` : ''}
                  {error.path && error.path !== '$' ? (
                    <span className="block font-mono text-xs text-ink-muted">{error.path}</span>
                  ) : null}
                </li>
              ))}
            </ul>
            <button type="button" onClick={copyRepair} className={secondaryButton}>
              {t('planImport.copyRepair')}
            </button>
            {copyStatus === 'repair' ? (
              <p className="text-sm font-medium text-accent">{t('planImport.copiedRepair')}</p>
            ) : copyStatus === 'repairError' ? (
              <p className="text-sm font-medium text-danger">{t('planImport.copyError')}</p>
            ) : null}
            <PromptText
              label={t('planImport.showRepair')}
              value={buildRepairPrompt(errors, answer)}
              open={showRepair}
              onToggle={setShowRepair}
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={answer.trim() === ''}
          className={`${primaryButton} self-start disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {t('planImport.previewAction')}
        </button>
      </form>

      {source ? (
        <PlanSourcePreview
          source={source}
          heading={t('planImport.reviewStep')}
          targetMinutes={sessionMinutes}
          exerciseOverrides={overrides}
          onExerciseOverridesChange={setOverrides}
        />
      ) : null}
    </div>
  )
}

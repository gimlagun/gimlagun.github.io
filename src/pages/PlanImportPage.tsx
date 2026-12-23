import { useEffect, useId, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Chevron } from '@/components/Chevron'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { equipmentIds, exerciseCatalog, localizedText, type EquipmentId } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { routineEstimatedSeconds, routineExerciseCount } from '@/lib/blocks'
import { formatEstimate } from '@/lib/format'
import { buildPlanBrief, buildRepairPrompt } from '@/lib/planPrompt'
import {
  compilePlanSource,
  normalizeExerciseQuery,
  parsePlanSource,
  resolveCatalogExercise,
  suggestCatalogExercises,
  type ExerciseOverride,
  type PlanSource,
  type PlanSourceError,
} from '@/lib/planSource'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

type Experience = 'beginner' | 'intermediate' | 'advanced'
type CopyStatus = 'prompt' | 'repair' | 'error' | null

const EXPERIENCE_LEVELS: Experience[] = ['beginner', 'intermediate', 'advanced']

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
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const commit = () => {
    const parsed = Number.parseInt(draft, 10)
    const clamped = Math.max(min, Number.isNaN(parsed) ? min : parsed)
    const next = max === undefined ? clamped : Math.min(max, clamped)
    setDraft(String(next))
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit()
          }
        }}
        className={inputField}
      />
    </div>
  )
}

export function PlanImportPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const today = useToday()
  const { routines, createRoutine } = useRoutines()
  const { createPlan } = usePlans()
  const language = i18n.resolvedLanguage ?? i18n.language
  // jsdom and some webviews have no clipboard even though the DOM type says otherwise.
  const clipboard = (typeof navigator === 'undefined' ? undefined : navigator.clipboard) as
    Clipboard | undefined

  const [goal, setGoal] = useState('')
  const [daysPerWeek, setDaysPerWeek] = useState(3)
  const [sessionMinutes, setSessionMinutes] = useState(45)
  const [weeks, setWeeks] = useState(8)
  const [experience, setExperience] = useState<Experience>('beginner')
  const [equipment, setEquipment] = useState<EquipmentId[]>([...equipmentIds])
  const [notes, setNotes] = useState('')

  const [answer, setAnswer] = useState('')
  const [errors, setErrors] = useState<PlanSourceError[]>([])
  const [source, setSource] = useState<PlanSource | null>(null)
  const [overrides, setOverrides] = useState<Record<string, ExerciseOverride>>({})
  const [planName, setPlanName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>(null)
  const [openDay, setOpenDay] = useState<number | null>(null)
  const dayPanelId = useId()

  const brief = buildPlanBrief({
    goal,
    daysPerWeek: Math.min(7, daysPerWeek),
    sessionMinutes,
    weeks,
    equipment,
    experience,
    notes,
    outputLanguage: language,
  })

  const compiled = useMemo(() => {
    if (!source) {
      return null
    }

    return compilePlanSource(source, {
      catalog: exerciseCatalog,
      existingRoutines: routines,
      language,
      today,
      targetMinutes: sessionMinutes,
      exerciseOverrides: overrides,
    })
  }, [source, routines, language, today, sessionMinutes, overrides])

  const exerciseRows = useMemo(() => {
    if (!compiled) {
      return []
    }

    return compiled.exercises
      .map((row) => ({ ...row, base: resolveCatalogExercise(exerciseCatalog, row.query) }))
      .filter((row) => row.base.kind !== 'matched')
  }, [compiled])

  const unresolvedCount = exerciseRows.filter((row) => overrides[row.query] === undefined).length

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
    setCopyStatus((await copyText(brief)) ? 'prompt' : 'error')
  }

  async function copyRepair() {
    setCopyStatus((await copyText(buildRepairPrompt(errors, answer))) ? 'repair' : 'error')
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
    setOpenDay(null)
    setPlanName(result.source.name)
    setStartDate(result.source.startDate ?? today)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      setAnswer(await file.text())
    }
  }

  async function pasteFromClipboard() {
    if (!clipboard?.readText) {
      return
    }

    try {
      setAnswer(await clipboard.readText())
    } catch {
      // Clipboard permission denied: the textarea still works.
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!compiled || unresolvedCount > 0) {
      return
    }

    const created = compiled.routines.map((routine) => createRoutine(routine))
    const byName = new Map(
      [...routines, ...created].map((routine) => [
        normalizeExerciseQuery(routine.name),
        routine.id,
      ]),
    )

    const days = compiled.days.flatMap((day) => {
      if (day.routineName === null) {
        return []
      }

      const routineId = byName.get(normalizeExerciseQuery(day.routineName))
      return routineId ? [{ weekday: day.weekday, routineId }] : []
    })

    if (days.length === 0) {
      return
    }

    const plan = createPlan({
      ...compiled.plan,
      name: planName.trim() || compiled.plan.name,
      startDate,
      days,
    })

    navigate(`/plans/${plan.id}`)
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
          <NumberField
            id="brief-weeks"
            label={t('planImport.weeks')}
            value={weeks}
            min={1}
            onChange={setWeeks}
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
          ) : copyStatus === 'error' ? (
            <span className="text-sm font-medium text-danger">{t('planImport.copyError')}</span>
          ) : null}
        </div>
        <p className="text-xs text-ink-muted">{t('planImport.privacy')}</p>
      </section>

      <form
        onSubmit={handlePreview}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <h2 className="text-xl font-semibold tracking-tight">{t('planImport.answerTitle')}</h2>
        <p className="text-sm text-ink-muted">{t('planImport.answerHint')}</p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="plan-answer" className="text-sm font-medium">
            {t('planImport.answerLabel')}
          </label>
          <textarea
            id="plan-answer"
            rows={8}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder={t('planImport.answerPlaceholder')}
            className={`${inputField} min-h-40 py-3 font-mono text-xs`}
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t('planImport.fileLabel')}
            <input
              type="file"
              accept=".json,.txt,.md,application/json,text/plain"
              onChange={handleFile}
              className="text-sm text-ink-muted"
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
                  <span className="font-mono text-xs text-ink-muted">{error.path}</span>{' '}
                  {t(`planImport.errors.${error.code}`)}
                  {error.detail ? ` · ${error.detail}` : ''}
                </li>
              ))}
            </ul>
            <button type="button" onClick={copyRepair} className={secondaryButton}>
              {t('planImport.copyRepair')}
            </button>
            {copyStatus === 'repair' ? (
              <p className="text-sm font-medium text-accent">{t('planImport.copiedRepair')}</p>
            ) : null}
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

      {compiled && source ? (
        <form
          onSubmit={handleSave}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
        >
          <h2 className="text-xl font-semibold tracking-tight">{t('planImport.previewTitle')}</h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="import-plan-name" className="text-sm font-medium">
                {t('planImport.planName')}
              </label>
              <input
                id="import-plan-name"
                value={planName}
                onChange={(event) => setPlanName(event.target.value)}
                className={inputField}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="import-plan-start" className="text-sm font-medium">
                {t('planImport.startDate')}
              </label>
              <input
                id="import-plan-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className={inputField}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{t('planImport.weekHeading')}</h3>
            <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
              {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
                const day = compiled.days.find((entry) => entry.weekday === weekday)
                const routineName = day?.routineName ?? null
                const created = routineName
                  ? compiled.routines.find(
                      (routine) =>
                        normalizeExerciseQuery(routine.name) ===
                        normalizeExerciseQuery(routineName),
                    )
                  : undefined
                const reused = routineName
                  ? routines.find(
                      (routine) =>
                        normalizeExerciseQuery(routine.name) ===
                        normalizeExerciseQuery(routineName),
                    )
                  : undefined
                const routine = created ?? reused
                const panelId = `${dayPanelId}-${weekday}`
                const isOpen = openDay === weekday

                if (!routineName) {
                  return (
                    <li
                      key={weekday}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                    >
                      <span className="font-medium">{t(`planWeek.weekdaysLong.${weekday}`)}</span>
                      <span className="text-xs text-ink-muted">{t('planWeek.rest')}</span>
                    </li>
                  )
                }

                return (
                  <li key={weekday}>
                    <button
                      type="button"
                      onClick={() => setOpenDay(isOpen ? null : weekday)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition-colors hover:bg-surface"
                    >
                      <span className="min-w-0">
                        <span className="block text-[11px] font-medium tracking-wide text-ink-muted uppercase">
                          {t(`planWeek.weekdaysLong.${weekday}`)}
                        </span>
                        <span className="block truncate font-medium">{routineName}</span>
                      </span>
                      <span className="flex items-center gap-2 text-xs text-ink-muted">
                        {routine ? (
                          <span className="tabular-nums">
                            {t('plans.exerciseCount', {
                              count: routineExerciseCount(routine),
                            })}{' '}
                            · {formatEstimate(routineEstimatedSeconds(routine))}
                          </span>
                        ) : null}
                        <Chevron open={isOpen} />
                      </span>
                    </button>
                    {isOpen ? (
                      <div
                        id={panelId}
                        className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-3"
                      >
                        {routine ? (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <RoutineStats routine={routine} />
                              <span className="text-xs font-medium text-ink-muted">
                                {created ? t('planImport.willCreate') : t('planImport.willReuse')}
                              </span>
                            </div>
                            {routine.blocks.map((block) => (
                              <RoutineBlockSummary key={block.id} block={block} />
                            ))}
                          </>
                        ) : (
                          <p className="text-sm text-ink-muted">{t('plans.missingRoutineBody')}</p>
                        )}
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </div>

          {compiled.warnings.length > 0 ? (
            <ul className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-sm">
              {compiled.warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`} className="text-ink-muted">
                  {t(`planImport.warnings.${warning.code}`, warning.params ?? {})}
                </li>
              ))}
            </ul>
          ) : null}

          {exerciseRows.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{t('planImport.exercisesTitle')}</h3>
              <p className="text-xs text-ink-muted">{t('planImport.exercisesHint')}</p>
              <ul className="flex flex-col gap-2">
                {exerciseRows.map((row) => {
                  const candidates =
                    row.base.kind === 'ambiguous'
                      ? row.base.candidates
                      : suggestCatalogExercises(exerciseCatalog, row.query)

                  return (
                    <li
                      key={row.query}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{row.query}</p>
                        <p className="text-xs text-ink-muted">
                          {row.base.kind === 'ambiguous'
                            ? t('planImport.ambiguousHint', { count: row.base.candidates.length })
                            : t('planImport.unknownHint')}
                        </p>
                      </div>
                      <select
                        aria-label={t('planImport.chooseExercise', { exercise: row.query })}
                        value={overrides[row.query] ?? ''}
                        onChange={(event) =>
                          setOverrides((previous) => ({
                            ...previous,
                            [row.query]: event.target.value as ExerciseOverride,
                          }))
                        }
                        className={`${inputField} w-full sm:w-64`}
                      >
                        <option value="">{t('planImport.chooseExercisePlaceholder')}</option>
                        {candidates.map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {localizedText(candidate.name, language)}
                          </option>
                        ))}
                        <option value="free">{t('planImport.keepFreeText')}</option>
                      </select>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={unresolvedCount > 0}
              className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {t('planImport.save')}
            </button>
            {unresolvedCount > 0 ? (
              <span className="text-sm text-ink-muted">{t('planImport.saveHint')}</span>
            ) : null}
          </div>
        </form>
      ) : null}
    </div>
  )
}

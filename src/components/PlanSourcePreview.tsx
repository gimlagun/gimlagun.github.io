import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Chevron } from '@/components/Chevron'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import {
  alternativeExercises,
  exerciseCatalog,
  localizedText,
  type CatalogExercise,
} from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { blockExercises, routineEstimatedSeconds, routineExerciseCount } from '@/lib/blocks'
import { isDateKey } from '@/lib/dateKey'
import type { PlanGeneratorConfig } from '@/lib/plans'
import { catalogExercise, exerciseName } from '@/lib/exerciseRef'
import { formatEstimate } from '@/lib/format'
import {
  compilePlanSource,
  normalizeExerciseQuery,
  resolveCatalogExercise,
  suggestCatalogExercises,
  type ExerciseOverride,
  type PlanSource,
  type PlanSourceDay,
} from '@/lib/planSource'
import type { RoutineInput } from '@/lib/routines'
import { inputField, primaryButton } from '@/lib/styles'

const NO_OVERRIDES: Record<string, ExerciseOverride> = {}

/** Where one exercise sits in a plan source, for a swap. */
export type PlanSourceExerciseLocation = {
  routineIndex: number
  blockIndex: number
  /** Index inside the block's exercise list; 0 for a sets block. */
  exerciseIndex: number
}

export type PlanSourcePreviewProps = {
  source: PlanSource
  /** Session length the source was built for, for the long-session warning. */
  targetMinutes?: number | null
  exerciseOverrides?: Record<string, ExerciseOverride>
  onExerciseOverridesChange?: (overrides: Record<string, ExerciseOverride>) => void
  /** Extra content under the week list, such as generator notes or volume. */
  notes?: ReactNode
  volume?: ReactNode
  /** Extra controls next to the preview title, such as regenerate. */
  toolbar?: ReactNode
  /** Per-day controls inside the expanded day, such as regenerate or a library link. */
  renderDayAction?: (weekday: number, day: PlanSourceDay) => ReactNode
  /** Offers an alternative exercise under each block when set. */
  onSwapExercise?: (location: PlanSourceExerciseLocation, alternativeId: string) => void
  /** Narrows the swap alternatives, for example to the user's equipment and level. */
  swapFilter?: (alternative: CatalogExercise, current: CatalogExercise) => boolean
  /** Replaces the default navigation to the saved plan. */
  onSaved?: (planId: string) => void
  /** Generator answers stored on the plan, so it can be refreshed later. */
  generator?: PlanGeneratorConfig | null
  /** False for generated plans: a routine with a stock name never replaces the new one. */
  reuseByName?: boolean
  /** The name the user chose, when the page keeps it across new sources. */
  name?: string | null
  onNameChange?: (name: string) => void
  /** Title of the step, when the page numbers its steps. */
  heading?: string
}

/**
 * The review step shared by the AI import, the ready-made plans and the
 * generator: compile a plan source, show the week and the exercises to
 * resolve, then create the routines and the plan.
 */
export function PlanSourcePreview({
  source,
  targetMinutes = null,
  exerciseOverrides,
  onExerciseOverridesChange,
  notes,
  volume,
  toolbar,
  renderDayAction,
  onSwapExercise,
  swapFilter,
  onSaved,
  generator = null,
  reuseByName = true,
  name = null,
  onNameChange,
  heading,
}: PlanSourcePreviewProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const today = useToday()
  const { routines, createRoutine } = useRoutines()
  const { createPlan } = usePlans()
  const language = i18n.resolvedLanguage ?? i18n.language

  const [planName, setPlanName] = useState(name ?? source.name)
  const [startDate, setStartDate] = useState(source.startDate ?? today)
  const [startError, setStartError] = useState(false)
  const [openDay, setOpenDay] = useState<number | null>(null)
  const dayPanelId = useId()
  const startRef = useRef<HTMLInputElement>(null)
  const overrides = exerciseOverrides ?? NO_OVERRIDES

  useEffect(() => {
    setPlanName(name ?? source.name)
  }, [name, source.name])

  useEffect(() => {
    setStartDate(source.startDate ?? today)
  }, [source.startDate, today])

  const compiled = useMemo(
    () =>
      compilePlanSource(source, {
        catalog: exerciseCatalog,
        existingRoutines: routines,
        today,
        targetMinutes,
        exerciseOverrides: overrides,
        language,
        reuseByName,
      }),
    [source, routines, today, targetMinutes, overrides, language, reuseByName],
  )

  const exerciseRows = useMemo(
    () =>
      compiled.exercises
        .map((row) => ({ ...row, base: resolveCatalogExercise(exerciseCatalog, row.query) }))
        .filter((row) => row.base.kind !== 'matched'),
    [compiled],
  )

  const unresolvedCount = exerciseRows.filter((row) => overrides[row.query] === undefined).length

  function setOverride(query: string, override: ExerciseOverride) {
    onExerciseOverridesChange?.({ ...overrides, [query]: override })
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (unresolvedCount > 0) {
      return
    }

    if (!isDateKey(startDate)) {
      setStartError(true)
      startRef.current?.focus()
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
      generator,
    })

    if (onSaved) {
      onSaved(plan.id)
    } else {
      navigate(`/plans/${plan.id}`)
    }
  }

  function routineFor(name: string) {
    const normalized = normalizeExerciseQuery(name)
    return (
      compiled.routines.find((routine) => normalizeExerciseQuery(routine.name) === normalized) ??
      routines.find((routine) => normalizeExerciseQuery(routine.name) === normalized)
    )
  }

  function swapsFor(sourceDay: PlanSourceDay | undefined, routine: RoutineInput): ReactNode {
    if (!onSwapExercise || !sourceDay || !('routine' in sourceDay) || !sourceDay.routine) {
      return null
    }

    // The compiled routine may have a numbered name, so look it up by the source day.
    const sourceName = normalizeExerciseQuery(sourceDay.routine)
    const routineIndex = source.routines.findIndex(
      (entry) => normalizeExerciseQuery(entry.name) === sourceName,
    )
    const sourceRoutine = source.routines[routineIndex]
    if (!sourceRoutine) {
      return null
    }

    const rows: ReactNode[] = []
    sourceRoutine.blocks.forEach((_, blockIndex) => {
      const block = routine.blocks[blockIndex]
      if (!block) {
        return
      }

      blockExercises(block).forEach((exercise, exerciseIndex) => {
        const entry = catalogExercise(exercise.ref)
        if (!entry) {
          return
        }

        const alternatives = alternativeExercises(entry).filter((alternative) =>
          swapFilter ? swapFilter(alternative, entry) : true,
        )
        if (alternatives.length === 0) {
          return
        }

        const name = exerciseName(exercise.ref, language)
        rows.push(
          <div
            key={`${blockIndex}-${exerciseIndex}`}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-sm">{name}</span>
            <select
              aria-label={t('planImport.swapExercise', { exercise: name })}
              value=""
              onChange={(event) => {
                if (event.target.value) {
                  onSwapExercise({ routineIndex, blockIndex, exerciseIndex }, event.target.value)
                }
              }}
              className={`${inputField} w-full sm:w-56`}
            >
              <option value="">{t('planImport.keepExercise')}</option>
              {alternatives.map((alternative) => (
                <option key={alternative.id} value={alternative.id}>
                  {localizedText(alternative.name, language)}
                </option>
              ))}
            </select>
          </div>,
        )
      })
    })

    if (rows.length === 0) {
      return null
    }

    return (
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <p className="text-xs font-medium text-ink-muted">{t('planImport.swapHint')}</p>
        {rows}
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold tracking-tight">
          {heading ?? t('planImport.previewTitle')}
        </h2>
        {toolbar}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="preview-plan-name" className="text-sm font-medium">
            {t('planImport.planName')}
          </label>
          <input
            id="preview-plan-name"
            value={planName}
            onChange={(event) => {
              setPlanName(event.target.value)
              onNameChange?.(event.target.value)
            }}
            className={inputField}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="preview-plan-start" className="text-sm font-medium">
            {t('planImport.startDate')}
          </label>
          <input
            id="preview-plan-start"
            type="date"
            max="9999-12-31"
            ref={startRef}
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value)
              setStartError(false)
            }}
            aria-invalid={startError}
            aria-describedby={startError ? 'preview-plan-start-error' : undefined}
            className={inputField}
          />
          {startError ? (
            <p
              id="preview-plan-start-error"
              role="alert"
              className="text-sm font-medium text-danger"
            >
              {t('plans.editor.errorStart')}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">{t('planImport.weekHeading')}</h3>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
          {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
            const day = compiled.days.find((entry) => entry.weekday === weekday)
            const routineName = day?.routineName ?? null
            const sourceDay = source.days.find((entry) => entry.weekday === weekday)
            const routine = routineName ? routineFor(routineName) : undefined
            const created = routineName
              ? compiled.routines.some(
                  (entry) =>
                    normalizeExerciseQuery(entry.name) === normalizeExerciseQuery(routineName),
                )
              : false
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
                    {routine && !created ? (
                      <span className="block text-xs text-ink-muted">
                        {t('planImport.willReuse')}
                      </span>
                    ) : null}
                  </span>
                  <span className="flex items-center gap-2 text-xs text-ink-muted">
                    {routine ? (
                      <span className="tabular-nums">
                        {t('plans.exerciseCount', { count: routineExerciseCount(routine) })} ·{' '}
                        {formatEstimate(routineEstimatedSeconds(routine))}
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
                    {renderDayAction && sourceDay ? renderDayAction(weekday, sourceDay) : null}
                    {routine ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <RoutineStats routine={routine} />
                          {created ? (
                            <span className="text-xs font-medium text-ink-muted">
                              {t('planImport.willCreate')}
                            </span>
                          ) : null}
                        </div>
                        {routine.blocks.map((block) => (
                          <RoutineBlockSummary key={block.id} block={block} />
                        ))}
                        {swapsFor(sourceDay, routine)}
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

      {volume}
      {notes}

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
                      setOverride(row.query, event.target.value as ExerciseOverride)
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

      <PlanDisclaimer />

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
  )
}

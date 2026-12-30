import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Chevron } from '@/components/Chevron'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import {
  RoutineBlockSummary,
  type ExerciseNote,
  type RowEdit,
} from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { ExerciseSwapPicker } from '@/components/ExerciseSwapPicker'
import { exerciseCatalog, exerciseCatalogById, localizedText } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import type { Block, Exercise } from '@/lib/blockModel'
import { exerciseCount } from '@/lib/blockHelpers'
import { routineEstimate } from '@/lib/timeEstimate'
import { isDateKey } from '@/lib/dateKey'
import type { GeneratorOptions } from '@/lib/planGenerator'
import type { PlanAnswers, PlanGeneratorConfig } from '@/lib/plans'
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
import { applyPlanSwaps, NO_PLAN_SWAPS, planSwapKey, type PlanSwaps } from '@/lib/planSwaps'
import { exerciseName } from '@/lib/exerciseRef'
import type { Routine } from '@/lib/routines'
import { compactButton, inputField, primaryButton } from '@/lib/styles'
import type { BlockEdit } from '@/lib/swapExercise'

const NO_OVERRIDES: Record<string, ExerciseOverride> = {}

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
  /** Swaps already made, by source day (see `planSwapKey`). The page owns them. */
  swaps?: PlanSwaps
  /** Offers Swap, the amounts and removal of every exercise when set. */
  onEdit?: (key: string, edit: BlockEdit) => void
  /** Drops the last edit of a day, for the Undo of a removal. */
  onUndoEdit?: (key: string) => void
  /** The plan's answers, to offer only exercises that fit them. */
  swapOptions?: GeneratorOptions | null
  /** Replaces the default navigation to the saved plan. */
  onSaved?: (planId: string) => void
  /** Generator answers stored on the plan, so it can be refreshed later. */
  generator?: PlanGeneratorConfig | null
  /** Answers stored on a plan made with AI, so a change starts from them. */
  answers?: PlanAnswers
  /** False for new plans: a routine with a stock name never replaces the new one. */
  reuseByName?: boolean
  /** The name the user chose, when the page keeps it across new sources. */
  name?: string | null
  onNameChange?: (name: string) => void
  /** The start date the user chose, when the page keeps it across new sources. */
  startDate?: string | null
  onStartDateChange?: (date: string) => void
  /** Title of the step, when the page numbers its steps. */
  heading?: string
  /** Lets the page move focus to that title. */
  headingRef?: RefObject<HTMLHeadingElement | null>
  /**
   * Routines the source's days name that `useRoutines().routines` may leave out (kept only for a
   * plan). They come first in every lookup by name.
   */
  ownRoutines?: readonly Routine[]
  /** A note under an exercise row, such as what a refresh replaced. */
  exerciseNote?: (exercise: Exercise, key: string) => ExerciseNote | null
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
  swaps = NO_PLAN_SWAPS,
  onEdit,
  onUndoEdit,
  swapOptions = null,
  onSaved,
  generator = null,
  answers,
  reuseByName = true,
  name = null,
  onNameChange,
  startDate: chosenStartDate = null,
  onStartDateChange,
  heading,
  headingRef,
  ownRoutines,
  exerciseNote,
}: PlanSourcePreviewProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const today = useToday()
  const { routines: userRoutines, createRoutine } = useRoutines()
  const { createPlan } = usePlans()
  const language = i18n.resolvedLanguage ?? i18n.language

  // Own routines first: a lookup by name finds the plan's routine before a user's namesake.
  const routines = useMemo(
    () => (ownRoutines ? [...ownRoutines, ...userRoutines] : userRoutines),
    [ownRoutines, userRoutines],
  )

  const [planName, setPlanName] = useState(name ?? source.name)
  const [startDate, setStartDate] = useState(chosenStartDate ?? source.startDate ?? today)
  const [startError, setStartError] = useState(false)
  const [openDay, setOpenDay] = useState<number | null>(null)
  const dayPanelId = useId()
  const startRef = useRef<HTMLInputElement>(null)
  const overrides = exerciseOverrides ?? NO_OVERRIDES
  const [swapping, setSwapping] = useState<{
    key: string
    blockIndex: number
    exerciseIndex: number
    exercise: Exercise
  } | null>(null)

  const [removed, setRemoved] = useState<{
    key: string
    blockIndex: number
    exerciseIndex: number
    blocksBefore: number
    message: string
  } | null>(null)
  const [refocus, setRefocus] = useState<string | null>(null)
  const statusRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPlanName(name ?? source.name)
  }, [name, source.name])

  useEffect(() => {
    setStartDate(chosenStartDate ?? source.startDate ?? today)
  }, [chosenStartDate, source.startDate, today])

  const base = useMemo(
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

  // Swaps are laid over the compiled plan: ready-made days hold blocks a source cannot express.
  const compiled = useMemo(
    () => applyPlanSwaps(base, source, swaps, routines),
    [base, source, swaps, routines],
  )

  useEffect(() => {
    statusRef.current?.focus({ preventScroll: true })
  }, [removed])

  useEffect(() => {
    if (refocus) {
      document.getElementById(refocus)?.focus({ preventScroll: true })
      setRefocus(null)
    }
  }, [refocus])

  const exerciseRows = useMemo(
    () =>
      base.exercises
        .map((row) => ({ ...row, base: resolveCatalogExercise(exerciseCatalog, row.query) }))
        .filter((row) => row.base.kind !== 'matched'),
    [base],
  )

  /** The AI's name of the exercise being looked up in the whole catalog. */
  const [searching, setSearching] = useState<string | null>(null)

  function setOverride(query: string, override: ExerciseOverride) {
    onExerciseOverridesChange?.({ ...overrides, [query]: override })
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isDateKey(startDate)) {
      setStartError(true)
      startRef.current?.focus()
      return
    }

    const created = compiled.routines.map((routine) => createRoutine(routine))
    // A Map keeps the last entry of a name: the plan's own routines go after the user's.
    const byName = new Map(
      [...userRoutines, ...(ownRoutines ?? []), ...created].map((routine) => [
        normalizeExerciseQuery(routine.name),
        routine.id,
      ]),
    )

    const days = compiled.days.flatMap((day) => {
      if (day.routineName === null) {
        return []
      }

      const routineId = day.routineId ?? byName.get(normalizeExerciseQuery(day.routineName))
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
      ...(answers ? { answers } : {}),
    })

    if (onSaved) {
      onSaved(plan.id)
    } else {
      navigate(`/plans/${plan.id}`)
    }
  }

  function editExercise(
    key: string,
    routine: { name: string; blocks: Block[] },
    blockIndex: number,
    exerciseIndex: number,
    edit: RowEdit,
  ) {
    if ('sets' in edit) {
      onEdit?.(key, { blockIndex, sets: edit.sets })
      return
    }

    if ('value' in edit) {
      onEdit?.(key, { blockIndex, exerciseIndex, value: edit.value })
      return
    }

    const block = routine.blocks[blockIndex]
    const exercise = block ? block.exercises[exerciseIndex] : undefined
    onEdit?.(key, { blockIndex, exerciseIndex, remove: true })
    setRemoved({
      key,
      blockIndex,
      exerciseIndex,
      blocksBefore: routine.blocks.length,
      message: t('planImport.removed', {
        exercise: exercise ? exerciseName(exercise.ref, language) : '',
        routine: routine.name,
      }),
    })
  }

  /** Where a removed exercise was, while its removal is still the last edit of the day. */
  function removalStatus(
    key: string | null,
    panelId: string,
    index: number,
    routine: { blocks: Block[] },
    before: boolean,
  ): ReactNode {
    const edits = key ? swaps[key] : undefined
    const last = edits?.[edits.length - 1]
    if (
      !removed ||
      removed.key !== key ||
      !last ||
      !('remove' in last) ||
      last.blockIndex !== removed.blockIndex ||
      last.exerciseIndex !== removed.exerciseIndex
    ) {
      return null
    }

    // A block that went with its only exercise leaves a gap before the one that moved up.
    const blockGone = routine.blocks.length < removed.blocksBefore
    const here = blockGone
      ? before && index === Math.min(removed.blockIndex, routine.blocks.length)
      : !before && index === removed.blockIndex
    if (!here || !key) {
      return null
    }

    return (
      <div
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className="flex items-center justify-between gap-3 text-sm text-ink-muted focus:outline-none"
      >
        <span>{removed.message}</span>
        <button
          type="button"
          onClick={() => {
            onUndoEdit?.(key)
            setRemoved(null)
            setRefocus(panelId)
          }}
          className={compactButton}
        >
          {t('editor.undo')}
        </button>
      </div>
    )
  }

  function routineFor(name: string, id?: string) {
    if (id) {
      return routines.find((routine) => routine.id === id)
    }

    const normalized = normalizeExerciseQuery(name)
    return (
      compiled.routines.find((routine) => normalizeExerciseQuery(routine.name) === normalized) ??
      routines.find((routine) => normalizeExerciseQuery(routine.name) === normalized)
    )
  }

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          className="scroll-mt-24 text-xl font-semibold tracking-tight outline-none"
        >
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
              onStartDateChange?.(event.target.value)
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
            const swapKey = sourceDay ? planSwapKey(sourceDay) : null
            const routine = routineName ? routineFor(routineName, day?.routineId) : undefined
            const created =
              routineName && !day?.routineId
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
                        {t('plans.exerciseCount', { count: exerciseCount(routine.blocks) })} ·{' '}
                        {formatEstimate(routineEstimate(routine.blocks))}
                      </span>
                    ) : null}
                    <Chevron open={isOpen} />
                  </span>
                </button>
                {isOpen ? (
                  <div
                    id={panelId}
                    tabIndex={-1}
                    className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-3 focus:outline-none"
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
                        {routine.blocks.map((block, blockIndex) => (
                          <Fragment key={block.id}>
                            {removalStatus(swapKey, panelId, blockIndex, routine, true)}
                            <RoutineBlockSummary
                              block={block}
                              canRemove={exerciseCount(routine.blocks) > 1}
                              noteFor={
                                exerciseNote && swapKey
                                  ? (exercise) => exerciseNote(exercise, swapKey)
                                  : undefined
                              }
                              swap={
                                onEdit && swapKey
                                  ? {
                                      options: swapOptions,
                                      onUse: (exerciseIndex, exerciseId) =>
                                        onEdit(swapKey, { blockIndex, exerciseIndex, exerciseId }),
                                      onPick: (exerciseIndex) => {
                                        const exercise = block.exercises[exerciseIndex]
                                        if (exercise) {
                                          setSwapping({
                                            key: swapKey,
                                            blockIndex,
                                            exerciseIndex,
                                            exercise,
                                          })
                                        }
                                      },
                                    }
                                  : undefined
                              }
                              onEdit={
                                onEdit && swapKey
                                  ? (exerciseIndex, edit) =>
                                      editExercise(
                                        swapKey,
                                        routine,
                                        blockIndex,
                                        exerciseIndex,
                                        edit,
                                      )
                                  : undefined
                              }
                            />
                            {removalStatus(swapKey, panelId, blockIndex, routine, false)}
                          </Fragment>
                        ))}
                        {removalStatus(swapKey, panelId, routine.blocks.length, routine, true)}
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
              const choice = overrides[row.query] ?? 'free'
              const chosen = exerciseCatalogById.get(choice)
              const suggestions =
                row.base.kind === 'ambiguous'
                  ? row.base.candidates
                  : suggestCatalogExercises(exerciseCatalog, row.query)
              const candidates =
                chosen && !suggestions.includes(chosen) ? [chosen, ...suggestions] : suggestions

              return (
                <li
                  key={row.query}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.query}</p>
                    <p className="text-xs text-ink-muted">
                      {chosen ? t('planImport.matchedHint') : t('planImport.unknownHint')}
                    </p>
                  </div>
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <select
                      aria-label={t('planImport.chooseExercise', { exercise: row.query })}
                      value={choice}
                      onChange={(event) =>
                        setOverride(row.query, event.target.value as ExerciseOverride)
                      }
                      className={`${inputField} min-w-0 flex-1 sm:w-64 sm:flex-none`}
                    >
                      {candidates.map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {localizedText(candidate.name, language)}
                        </option>
                      ))}
                      <option value="free">{t('planImport.keepFreeText')}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSearching(row.query)}
                      aria-label={t('planImport.searchExercise', { exercise: row.query })}
                      className={compactButton}
                    >
                      {t('planImport.search')}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      <PlanDisclaimer />

      <ExerciseCatalogPicker
        open={searching !== null}
        title={searching ? t('planImport.chooseExercise', { exercise: searching }) : undefined}
        onClose={() => setSearching(null)}
        onSelect={(entry) => {
          if (searching) {
            setOverride(searching, entry.id)
          }
        }}
      />

      <ExerciseSwapPicker
        exercise={swapping?.exercise ?? null}
        options={swapOptions}
        onClose={() => setSwapping(null)}
        onSelect={(exerciseId) => {
          if (swapping) {
            onEdit?.(swapping.key, {
              blockIndex: swapping.blockIndex,
              exerciseIndex: swapping.exerciseIndex,
              exerciseId,
            })
          }
        }}
      />

      <button type="submit" className={`${primaryButton} self-start`}>
        {t('planImport.save')}
      </button>
    </form>
  )
}

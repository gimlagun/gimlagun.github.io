import { useEffect, useId, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { exerciseCatalogById } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatTimeSpan } from '@/lib/format'
import { MAX_SETS, MAX_TARGET_VALUE } from '@/lib/limits'
import type { Block, Exercise, Target } from '@/lib/blockModel'
import { restAfterRound, targetForRound, timedRoundSeconds } from '@/lib/blockHelpers'
import { blockPreset } from '@/lib/blockPreset'
import { exerciseAmount } from '@/lib/exerciseAmount'
import {
  exerciseCatalogId,
  exerciseDescription,
  exerciseName,
  resolveSides,
} from '@/lib/exerciseRef'
import { amountWithUnit, formatAmount, formatMetricValue } from '@/lib/metrics'
import type { GeneratorOptions } from '@/lib/planGenerator'
import type { Metric, WarmupSet } from '@/lib/routines'
import { blockSets } from '@/lib/swapExercise'
import { formatWeight, type WeightUnit } from '@/lib/units'
import { Chevron } from './Chevron'
import { ExerciseDetails } from './ExerciseDetails'

/** Joins the parts of a block summary, dropping the ones that do not apply. */
function metaLine(parts: Array<string | false>): string {
  return parts.filter((part): part is string => Boolean(part)).join(' · ')
}

function blockMeta(block: Block, t: TFunction): string {
  const { format } = block
  const count = blockSets(block) ?? 0
  const time = (key: string, seconds: number) =>
    seconds > 0 && `${t(`routines.blockMeta.${key}`)}: ${formatTimeSpan(seconds)}`
  const rounds = t('routines.blockMeta.roundCount', { count })
  /**
   * The window of a set or round holds its rest too, so it reads as when the next one starts. That
   * is only true with a next one, and with no rest added after the window.
   */
  const window = (next: string, duration: string) =>
    format.kind === 'every' &&
    (count > 1 && format.restBetweenRounds === 0
      ? t(`routines.blockMeta.${next}`, { time: formatTimeSpan(format.seconds) })
      : time(duration, format.seconds))

  switch (blockPreset(block)) {
    case 'sets':
      return metaLine([
        t('progress.setCount', { count }),
        window('nextSet', 'setDuration'),
        // The clock of a hold.
        format.kind === 'timed' && time('setDuration', timedRoundSeconds(block)),
        format.kind === 'untilDone' && time('rest', format.restBetweenRounds),
        format.kind === 'every' && time('rest', format.restBetweenRounds),
        format.kind === 'timed' && time('rest', restAfterRound(format)),
      ])
    case 'circuit':
      return metaLine([
        rounds,
        format.kind === 'every' && format.per === 'exercise'
          ? t('routines.blockMeta.nextExercise', { time: formatTimeSpan(format.seconds) })
          : window('nextRound', 'roundDuration'),
        format.kind === 'timed' && time('roundDuration', timedRoundSeconds(block)),
        format.kind === 'untilDone' && time('restBetweenExercises', format.restBetweenExercises),
        format.kind === 'timed' && time('restBetweenExercises', format.restSeconds),
        format.kind !== 'amrap' &&
          format.kind !== 'forTime' &&
          time('restBetweenRounds', restAfterRound(format)),
      ])
    case 'interval': {
      const [only] = block.exercises
      const work =
        format.kind === 'timed'
          ? formatAmount('time', format.workSeconds)
          : only
            ? formatAmount(targetForRound(only, 0).metric, targetForRound(only, 0).value)
            : ''
      return metaLine([
        `${blockSets(block)} × ${work}`,
        format.kind !== 'amrap' &&
          format.kind !== 'forTime' &&
          time('rest', restAfterRound(format)),
      ])
    }
    case 'amrap':
      return format.kind === 'amrap' ? formatTimeSpan(format.seconds) : ''
    case 'emom':
      return format.kind === 'every' ? `${format.rounds} × ${formatTimeSpan(format.seconds)}` : ''
    case 'ladder':
      return amountList(block.exercises[0]?.targets ?? [], t)
    case 'forTime':
      return metaLine([
        rounds,
        format.kind === 'forTime' &&
          Boolean(format.capSeconds) &&
          `${t('workout.timeCap')}: ${formatTimeSpan(format.capSeconds ?? 0)}`,
      ])
  }
}

/** The amounts of the rounds: "21 · 15 · 9 reps", with the word once when all of them count reps. */
function amountList(targets: readonly Target[], t: TFunction): string {
  const onlyReps = targets.every(({ metric, value }) => metric === 'reps' && value !== null)
  return targets
    .map(({ metric, value }, index) =>
      onlyReps && index < targets.length - 1
        ? formatAmount(metric, value)
        : amountWithUnit(metric, value, t),
    )
    .join(' · ')
}

/** Two opposite arrows: the same width in every language, unlike the word. */
function SwapIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4" />
    </svg>
  )
}

/** A note under an exercise the refresh replaced: what it was, and a way to keep it. */
export type ExerciseNote = { was: string; onKeep: () => void }

/** The two ways to swap an exercise of a block, by its index in it. */
export type BlockSwap = {
  /** The user's answers, for the alternatives in the open exercise. */
  options: GeneratorOptions | null
  /** Opens the picker. */
  onPick: (exerciseIndex: number) => void
  /** Swaps in an alternative seen in the open exercise. */
  onUse: (exerciseIndex: number, exerciseId: string) => void
}

/** A change from an exercise row; the block and the exercise are told by the callers. */
export type RowEdit = { sets: number } | { value: number } | { remove: true }

/** The sets or rounds a block repeats, when the block has them. */
function blockAmount(block: Block): { kind: 'sets' | 'rounds'; value: number } | null {
  const value = blockSets(block)
  switch (blockPreset(block)) {
    case 'sets':
      return value === null ? null : { kind: 'sets', value }
    case 'circuit':
    case 'emom':
    case 'forTime':
      return value === null ? null : { kind: 'rounds', value }
    default:
      return null
  }
}

/** Whether every round asks for the same effort, or none. */
function sameEffort(exercise: Exercise): boolean {
  return exercise.targets.every((target) => target.rpe === exercise.targets[0]?.rpe)
}

/** What the exercise asks for, in a few words: one amount, or the amount of every round. */
function exerciseAmountText(
  block: Block,
  exercise: Exercise,
  unit: WeightUnit,
  t: TFunction,
): string {
  const { targets } = exercise
  const first = targetForRound(exercise, 0)
  const held = block.format.kind === 'timed' && first.metric === 'time' && first.value === null
  const text = (target: typeof first) =>
    held
      ? formatAmount('time', exerciseAmount(block, exercise))
      : amountWithUnit(target.metric, target.value, t)

  if (targets.length === 1) {
    return text(first)
  }

  if (targets.every((target) => target.weightKg === null) && sameEffort(exercise)) {
    return amountList(targets, t)
  }

  // The effort is said once when it is the same in every round, else with its round.
  const effort = (target: typeof first) =>
    sameEffort(exercise) || target.rpe === null
      ? ''
      : ` (${t('workout.targetEffort', { value: target.rpe })})`

  return targets
    .map(
      (target) =>
        (target.weightKg === null
          ? text(target)
          : `${target.value === null ? text(target) : formatAmount(target.metric, target.value)} × ${formatWeight(target.weightKg, unit)} ${unit}`) +
        effort(target),
    )
    .join(' · ')
}

function stepUp(metric: Metric | null, value: number): number {
  if (metric === 'time') {
    return 5
  }
  if (metric === 'distance') {
    return value < 200 ? 10 : 100
  }

  return 1
}

function stepDown(metric: Metric | null, value: number): number {
  return metric === 'distance' && value > 200 ? 100 : stepUp(metric, value)
}

/** − value +, with room for a thumb. Stays a button at the minimum so focus is not lost. */
function Stepper({
  label,
  exercise,
  display,
  value,
  metric,
  max,
  onChange,
}: {
  label: string
  exercise: string
  display: string
  value: number
  metric: Metric | null
  max: number
  onChange: (value: number) => void
}) {
  const { t } = useTranslation()
  const atMinimum = value <= 1
  const button =
    'inline-flex size-11 items-center justify-center rounded-lg border border-line text-heading font-semibold leading-none transition-colors hover:border-accent'

  return (
    // On a narrow phone the label goes above the buttons.
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <span className="text-detail font-medium">{label}</span>
      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          aria-label={t('planImport.less', { what: label, exercise })}
          aria-disabled={atMinimum}
          onClick={() => {
            if (!atMinimum) {
              onChange(Math.max(1, value - stepDown(metric, value)))
            }
          }}
          className={`${button} ${atMinimum ? 'opacity-40' : ''}`}
        >
          <span aria-hidden="true">−</span>
        </button>
        <span
          aria-live="polite"
          className="min-w-10 text-center text-detail font-medium tabular-nums"
        >
          {display}
        </span>
        <button
          type="button"
          aria-label={t('planImport.more', { what: label, exercise })}
          aria-disabled={value >= max}
          onClick={() => {
            if (value < max) {
              onChange(Math.min(max, value + stepUp(metric, value)))
            }
          }}
          className={`${button} ${value >= max ? 'opacity-40' : ''}`}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}

/** One exercise line; expands into the full catalog details when available. */
function ExerciseSummaryRow({
  exercise,
  amountText,
  stepValue,
  amount,
  warmup,
  swap,
  onEdit,
  canRemove,
  note,
}: {
  exercise: Exercise
  /** The ramp-up sets before the working ones; empty when the block has none. */
  warmup: WarmupSet[]
  /** What it asks for; null in a ladder, where the scheme sets the reps. */
  amountText: string | null
  /** The number the amount stepper moves; null when there is nothing to step. */
  stepValue: number | null
  amount: ReturnType<typeof blockAmount>
  swap?: { options: GeneratorOptions | null; onPick: () => void; onUse: (id: string) => void }
  onEdit?: (edit: RowEdit) => void
  canRemove: boolean
  note: ExerciseNote | null
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const catalogId = exerciseCatalogId(exercise.ref)
  const catalog = catalogId ? exerciseCatalogById.get(catalogId) : undefined
  const name = exerciseName(exercise.ref, language)
  const description = exerciseDescription(exercise.ref, language)
  const hasDetails = Boolean(catalog || description || onEdit)
  const rowRef = useRef<HTMLLIElement>(null)
  const [keeping, setKeeping] = useState(false)
  // A swap closes the row: the new exercise shows in its place, with Undo near.
  const [shownId, setShownId] = useState(catalogId)
  if (shownId !== catalogId) {
    setShownId(catalogId)
    setOpen(false)
  }

  // The button pressed inside the row went with it. A parent with an Undo line takes the focus after.
  const swappingInside = useRef(false)
  useEffect(() => {
    if (swappingInside.current) {
      swappingInside.current = false
      rowRef.current?.focus()
    }
  }, [catalogId])

  // The note goes away with its Keep button: focus moves to the row instead of the page.
  useEffect(() => {
    if (keeping && !note) {
      rowRef.current?.focus({ preventScroll: true })
      setKeeping(false)
    }
  }, [keeping, note])

  const noteLine = note ? (
    <div className="flex flex-wrap items-center gap-x-3">
      <span className="min-w-0 text-detail break-words text-ink-muted">
        {t('plans.refresh.was', { exercise: note.was })}
      </span>
      <button
        type="button"
        onClick={() => {
          setKeeping(true)
          note.onKeep()
        }}
        className="inline-flex min-h-11 items-center text-left text-detail font-medium text-accent underline-offset-4 hover:underline"
      >
        {t('plans.refresh.keep', { exercise: note.was })}
      </button>
    </div>
  ) : null

  const [first] = exercise.targets
  const metric = first?.metric ?? 'reps'
  const weightKg = exercise.targets.length === 1 ? (first?.weightKg ?? null) : null
  const effort = sameEffort(exercise) ? (first?.rpe ?? null) : null
  const target = (
    <span className="text-detail">
      {metaLine([
        amountText ?? false,
        resolveSides(exercise) !== 'together' && t('routines.perSide'),
        weightKg !== null && `${formatWeight(weightKg, unit)} ${unit}`,
        effort !== null && t('workout.targetEffort', { value: effort }),
      ])}
    </span>
  )

  const warmupLine =
    warmup.length > 0 ? (
      <p className="text-detail text-ink-muted">
        <span className="font-medium">{t('workout.warmup')}:</span>{' '}
        {warmup
          .map((set) =>
            set.weightKg === null
              ? amountWithUnit(metric, set.value, t)
              : `${formatMetricValue(metric, set.value)} × ${formatWeight(set.weightKg, unit)} ${unit}`,
          )
          .join(' · ')}
      </p>
    ) : null

  const exerciseNote = exercise.note ? (
    <p className="text-detail break-words text-ink-muted">{exercise.note}</p>
  ) : null

  const swapLabel = t('planImport.swapExercise', { exercise: name })
  const swapButton = swap ? (
    <button
      type="button"
      onClick={swap.onPick}
      aria-label={swapLabel}
      title={swapLabel}
      className="-my-1 -mr-3 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-accent"
    >
      <SwapIcon />
    </button>
  ) : null

  if (!hasDetails) {
    return (
      <li ref={rowRef} tabIndex={-1} className="focus:outline-none">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium">{name}</span>
          <span className="flex items-center gap-2">
            {target}
            {swapButton}
          </span>
        </div>
        {warmupLine}
        {exerciseNote}
        {noteLine}
      </li>
    )
  }

  const steppers = onEdit ? (
    <div className="flex flex-col gap-1">
      {amount ? (
        <Stepper
          label={t(`editor.${amount.kind}`)}
          exercise={name}
          display={String(amount.value)}
          value={amount.value}
          metric={null}
          max={MAX_SETS}
          onChange={(sets) => onEdit({ sets })}
        />
      ) : null}
      {amountText === null || stepValue === null ? null : (
        <Stepper
          label={t(`metrics.${metric}`)}
          exercise={name}
          display={formatMetricValue(metric, stepValue)}
          value={stepValue}
          metric={metric}
          max={MAX_TARGET_VALUE}
          onChange={(value) => onEdit({ value })}
        />
      )}
    </div>
  ) : null

  const removeButton =
    onEdit && canRemove ? (
      <button
        type="button"
        onClick={() => onEdit({ remove: true })}
        className="self-start py-2 text-detail font-medium text-danger underline-offset-4 hover:underline"
      >
        {t('planImport.removeExercise')}
      </button>
    ) : null

  return (
    <li ref={rowRef} tabIndex={-1} className="focus:outline-none">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
        >
          {/* Next to Swap there is no room for both on one line on a phone. Without it, only long ones wrap. */}
          <span
            className={
              swap
                ? 'flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-3'
                : 'flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3'
            }
          >
            <span className="font-medium">{name}</span>
            {target}
          </span>
          <Chevron open={open} />
        </button>
        {swapButton}
      </div>
      {warmupLine}
      {exerciseNote}
      {noteLine}
      {open ? (
        <div
          id={panelId}
          className="mt-2 flex flex-col gap-3 rounded-xl border border-line bg-surface p-3"
        >
          {catalog ? (
            <ExerciseDetails
              exercise={catalog}
              before={steppers}
              after={removeButton}
              swap={
                swap && {
                  name,
                  options: swap.options,
                  onUse: (exerciseId) => {
                    swappingInside.current = true
                    swap.onUse(exerciseId)
                  },
                  onMore: () => {
                    swappingInside.current = true
                    swap.onPick()
                  },
                }
              }
            />
          ) : (
            <>
              {steppers}
              {description ? <p className="text-reading text-ink-muted">{description}</p> : null}
              {removeButton}
            </>
          )}
        </div>
      ) : null}
    </li>
  )
}

export function RoutineBlockSummary({
  block,
  swap,
  onEdit,
  canRemove = false,
  noteFor,
}: {
  block: Block
  /** Offers Swap on every exercise. */
  swap?: BlockSwap
  /** Offers the amounts and removal of an exercise, by its index in the block. */
  onEdit?: (exerciseIndex: number, edit: RowEdit) => void
  /** Whether the routine can lose an exercise. */
  canRemove?: boolean
  /** A note under an exercise, such as what a refresh replaced. */
  noteFor?: (exercise: Exercise) => ExerciseNote | null
}) {
  const { t } = useTranslation()
  const { exercises } = block
  const unit = useWeightUnit()
  const preset = blockPreset(block)

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
          {t(`editor.blockKinds.${preset}`)}
        </h3>
        <span className="text-detail tabular-nums">{blockMeta(block, t)}</span>
      </div>

      {exercises.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1 text-detail">
          {exercises.map((exercise, index) => (
            <ExerciseSummaryRow
              key={exercise.id}
              exercise={exercise}
              amountText={preset === 'ladder' ? null : exerciseAmountText(block, exercise, unit, t)}
              stepValue={exerciseAmount(block, exercise)}
              amount={blockAmount(block)}
              warmup={exercise.warmup}
              swap={
                swap && {
                  options: swap.options,
                  onPick: () => swap.onPick(index),
                  onUse: (exerciseId) => swap.onUse(index, exerciseId),
                }
              }
              onEdit={onEdit ? (edit) => onEdit(index, edit) : undefined}
              canRemove={canRemove}
              note={noteFor?.(exercise) ?? null}
            />
          ))}
        </ul>
      ) : null}
    </article>
  )
}

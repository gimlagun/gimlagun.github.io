import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalogById } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatTimeSpan } from '@/lib/format'
import { MAX_SETS, MAX_TARGET_VALUE } from '@/lib/limits'
import { formatMetricValue } from '@/lib/metrics'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogId, exerciseDescription, exerciseName } from '@/lib/exerciseRef'
import type { Exercise, Metric, RoutineBlock, WarmupSet } from '@/lib/routines'
import { formatWeight } from '@/lib/units'
import { Chevron } from './Chevron'
import { ExerciseDetails } from './ExerciseDetails'

/** Joins the parts of a block summary, dropping the ones that do not apply. */
function metaLine(parts: Array<string | false>): string {
  return parts.filter((part): part is string => Boolean(part)).join(' · ')
}

function blockMeta(block: RoutineBlock, t: (key: string) => string): string {
  switch (block.kind) {
    case 'sets':
      return metaLine([
        `${t('routines.sets')}: ${block.sets}`,
        block.setDurationSeconds !== null &&
          block.setDurationSeconds > 0 &&
          `${t('routines.blockMeta.setDuration')}: ${formatTimeSpan(block.setDurationSeconds)}`,
        block.restSeconds > 0 &&
          `${t('routines.blockMeta.rest')}: ${formatTimeSpan(block.restSeconds)}`,
      ])
    case 'circuit':
      return metaLine([
        `${t('routines.blockMeta.rounds')}: ${block.rounds}`,
        block.roundDurationSeconds !== null &&
          block.roundDurationSeconds > 0 &&
          `${t('routines.blockMeta.roundDuration')}: ${formatTimeSpan(block.roundDurationSeconds)}`,
        block.restBetweenExercisesSeconds > 0 &&
          `${t('routines.blockMeta.restBetweenExercises')}: ${formatTimeSpan(block.restBetweenExercisesSeconds)}`,
        block.restBetweenRoundsSeconds > 0 &&
          `${t('routines.blockMeta.restBetweenRounds')}: ${formatTimeSpan(block.restBetweenRoundsSeconds)}`,
      ])
    case 'interval':
      return metaLine([
        `${block.rounds} × ${formatMetricValue(block.work.metric, block.work.value)}`,
        block.restSeconds > 0 &&
          `${t('routines.blockMeta.rest')}: ${formatTimeSpan(block.restSeconds)}`,
      ])
    case 'amrap':
      return formatTimeSpan(block.durationSeconds)
    case 'emom':
      return `${block.rounds} × ${formatTimeSpan(block.everySeconds)}`
    case 'ladder':
      return block.scheme.join(' · ')
    case 'forTime':
      return metaLine([
        `${t('routines.blockMeta.rounds')}: ${block.rounds}`,
        Boolean(block.timeCapSeconds) &&
          `${t('workout.timeCap')}: ${formatTimeSpan(block.timeCapSeconds ?? 0)}`,
      ])
  }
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

/** A change from an exercise row; the block and the exercise are told by the callers. */
export type RowEdit = { sets: number } | { value: number } | { remove: true }

/** The sets or rounds a block repeats, when the block has them. */
function blockAmount(block: RoutineBlock): { kind: 'sets' | 'rounds'; value: number } | null {
  switch (block.kind) {
    case 'sets':
      return { kind: 'sets', value: block.sets }
    case 'circuit':
    case 'emom':
    case 'forTime':
      return { kind: 'rounds', value: block.rounds }
    default:
      return null
  }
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
    'inline-flex size-11 items-center justify-center rounded-lg border border-line text-lg font-semibold leading-none transition-colors hover:border-accent'

  return (
    // On a narrow phone the label goes above the buttons.
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <span className="text-sm font-medium">{label}</span>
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
        <span aria-live="polite" className="min-w-10 text-center text-sm font-medium tabular-nums">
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
  hideValue,
  amount,
  warmup,
  onSwap,
  onEdit,
  canRemove,
  note,
}: {
  exercise: Exercise
  /** The ramp-up sets before the working ones; empty when the block has none. */
  warmup: WarmupSet[]
  /** In a ladder the scheme sets the reps, not the target of the exercise. */
  hideValue: boolean
  amount: ReturnType<typeof blockAmount>
  onSwap?: () => void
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

  // The note goes away with its Keep button: focus moves to the row instead of the page.
  useEffect(() => {
    if (keeping && !note) {
      rowRef.current?.focus({ preventScroll: true })
      setKeeping(false)
    }
  }, [keeping, note])

  const noteLine = note ? (
    <div className="flex flex-wrap items-center gap-x-3">
      <span className="min-w-0 text-xs break-words text-ink-muted">
        {t('plans.refresh.was', { exercise: note.was })}
      </span>
      <button
        type="button"
        onClick={() => {
          setKeeping(true)
          note.onKeep()
        }}
        className="inline-flex min-h-11 items-center text-left text-xs font-medium text-accent underline-offset-4 hover:underline"
      >
        {t('plans.refresh.keep', { exercise: note.was })}
      </button>
    </div>
  ) : null

  const target = (
    <span className="text-xs text-ink-muted">
      {metaLine([
        !hideValue && formatMetricValue(exercise.target.metric, exercise.target.value),
        exercise.perSide && t('routines.perSide'),
        exercise.target.weightKg !== null &&
          `${formatWeight(exercise.target.weightKg, unit)} ${unit}`,
      ])}
    </span>
  )

  const warmupLine =
    warmup.length > 0 ? (
      <p className="text-xs text-ink-muted">
        <span className="font-medium">{t('workout.warmup')}:</span>{' '}
        {warmup
          .map((set) =>
            [
              formatMetricValue(exercise.target.metric, set.value),
              set.weightKg === null ? null : `${formatWeight(set.weightKg, unit)} ${unit}`,
            ]
              .filter(Boolean)
              .join(' × '),
          )
          .join(' · ')}
      </p>
    ) : null

  const swapLabel = t('planImport.swapExercise', { exercise: name })
  const swap = onSwap ? (
    <button
      type="button"
      onClick={onSwap}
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
            {swap}
          </span>
        </div>
        {warmupLine}
        {noteLine}
      </li>
    )
  }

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
          {/* Next to Swap there is no room for both on one line on a phone. */}
          <span
            className={
              swap
                ? 'flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-3'
                : 'flex min-w-0 flex-1 items-center justify-between gap-3'
            }
          >
            <span className="font-medium">{name}</span>
            {target}
          </span>
          <Chevron open={open} />
        </button>
        {swap}
      </div>
      {warmupLine}
      {noteLine}
      {open ? (
        <div
          id={panelId}
          className="mt-2 flex flex-col gap-3 rounded-xl border border-line bg-surface p-3"
        >
          {onEdit ? (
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
              {hideValue ? null : (
                <Stepper
                  label={t(`metrics.${exercise.target.metric}`)}
                  exercise={name}
                  display={formatMetricValue(exercise.target.metric, exercise.target.value)}
                  value={exercise.target.value}
                  metric={exercise.target.metric}
                  max={MAX_TARGET_VALUE}
                  onChange={(value) => onEdit({ value })}
                />
              )}
            </div>
          ) : null}
          {catalog ? (
            <ExerciseDetails exercise={catalog} />
          ) : description ? (
            <p className="text-sm text-ink-muted">{description}</p>
          ) : null}
          {onEdit && canRemove ? (
            <button
              type="button"
              onClick={() => onEdit({ remove: true })}
              className="self-start py-2 text-sm font-medium text-danger underline-offset-4 hover:underline"
            >
              {t('planImport.removeExercise')}
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

export function RoutineBlockSummary({
  block,
  onSwap,
  onEdit,
  canRemove = false,
  noteFor,
}: {
  block: RoutineBlock
  /** Offers Swap on every exercise, by its index in the block. */
  onSwap?: (exerciseIndex: number) => void
  /** Offers the amounts and removal of an exercise, by its index in the block. */
  onEdit?: (exerciseIndex: number, edit: RowEdit) => void
  /** Whether the routine can lose an exercise. */
  canRemove?: boolean
  /** A note under an exercise, such as what a refresh replaced. */
  noteFor?: (exercise: Exercise) => ExerciseNote | null
}) {
  const { t } = useTranslation()
  const exercises = blockExercises(block)

  return (
    <article className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
          {t(`editor.blockKinds.${block.kind}`)}
        </h3>
        <span className="text-xs text-ink-muted tabular-nums">{blockMeta(block, t)}</span>
      </div>

      {exercises.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {exercises.map((exercise, index) => (
            <ExerciseSummaryRow
              key={exercise.id}
              exercise={exercise}
              hideValue={block.kind === 'ladder'}
              amount={blockAmount(block)}
              warmup={block.kind === 'sets' ? block.warmup : []}
              onSwap={onSwap ? () => onSwap(index) : undefined}
              onEdit={onEdit ? (edit) => onEdit(index, edit) : undefined}
              canRemove={canRemove}
              note={noteFor?.(exercise) ?? null}
            />
          ))}
        </ul>
      ) : block.kind === 'interval' ? (
        <p className="mt-2 text-sm font-medium">{block.name}</p>
      ) : null}
    </article>
  )
}

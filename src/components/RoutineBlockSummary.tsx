import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalogById } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatTimeSpan } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogId, exerciseDescription, exerciseName } from '@/lib/exerciseRef'
import type { Exercise, RoutineBlock } from '@/lib/routines'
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

/** One exercise line; expands into the full catalog details when available. */
function ExerciseSummaryRow({
  exercise,
  hideValue,
  onSwap,
}: {
  exercise: Exercise
  /** In a ladder the scheme sets the reps, not the target of the exercise. */
  hideValue: boolean
  onSwap?: () => void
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
  const hasDetails = Boolean(catalog || description)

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
      <li className="flex items-center justify-between gap-3">
        <span className="font-medium">{name}</span>
        <span className="flex items-center gap-2">
          {target}
          {swap}
        </span>
      </li>
    )
  }

  return (
    <li>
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
      {open ? (
        <div id={panelId} className="mt-2 rounded-xl border border-line bg-surface p-3">
          {catalog ? (
            <ExerciseDetails exercise={catalog} />
          ) : (
            <p className="text-sm text-ink-muted">{description}</p>
          )}
        </div>
      ) : null}
    </li>
  )
}

export function RoutineBlockSummary({
  block,
  onSwap,
}: {
  block: RoutineBlock
  /** Offers Swap on every exercise, by its index in the block. */
  onSwap?: (exerciseIndex: number) => void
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
              onSwap={onSwap ? () => onSwap(index) : undefined}
            />
          ))}
        </ul>
      ) : block.kind === 'interval' ? (
        <p className="mt-2 text-sm font-medium">{block.name}</p>
      ) : null}
    </article>
  )
}

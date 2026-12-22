import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseCatalog } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import { blockExercises } from '@/lib/blocks'
import type { Exercise, RoutineBlock } from '@/lib/routines'
import { formatWeight } from '@/lib/units'
import { ExerciseDetails } from './ExerciseDetails'

function blockMeta(block: RoutineBlock, t: (key: string) => string): string {
  switch (block.kind) {
    case 'sets':
      return `${t('editor.sets')}: ${block.sets} · ${t('editor.rest')}: ${block.restSeconds}s`
    case 'circuit':
      return `${t('editor.rounds')}: ${block.rounds} · ${t('editor.restBetweenRounds')}: ${block.restBetweenRoundsSeconds}s`
    case 'interval':
      return `${block.rounds} × ${formatMetricValue(block.work.metric, block.work.value)} · ${t('editor.rest')}: ${block.restSeconds}s`
    case 'amrap':
      return formatDuration(block.durationSeconds)
    case 'emom':
      return `${block.rounds} × ${formatDuration(block.everySeconds)}`
    case 'ladder':
      return block.scheme.join(' · ')
    case 'forTime':
      return `${t('editor.rounds')}: ${block.rounds}${
        block.timeCapSeconds
          ? ` · ${t('workout.timeCap')}: ${formatDuration(block.timeCapSeconds)}`
          : ''
      }`
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/** One exercise line; expands into the full catalog details when available. */
function ExerciseSummaryRow({ exercise }: { exercise: Exercise }) {
  const unit = useWeightUnit()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const catalog = exercise.catalogId
    ? exerciseCatalog.find((entry) => entry.id === exercise.catalogId)
    : undefined
  const hasDetails = Boolean(catalog || exercise.description)

  const target = (
    <span className="text-xs text-ink-muted">
      {formatMetricValue(exercise.target.metric, exercise.target.value)}
      {exercise.target.weightKg !== null
        ? ` · ${formatWeight(exercise.target.weightKg, unit)} ${unit}`
        : ''}
    </span>
  )

  if (!hasDetails) {
    return (
      <li className="flex items-center justify-between gap-3">
        <span className="font-medium">{exercise.name}</span>
        {target}
      </li>
    )
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="font-medium">{exercise.name}</span>
        <span className="flex items-center gap-2">
          {target}
          <Chevron open={open} />
        </span>
      </button>
      {open ? (
        <div id={panelId} className="mt-2 rounded-xl border border-line bg-surface p-3">
          {catalog ? (
            <ExerciseDetails exercise={catalog} />
          ) : (
            <p className="text-sm text-ink-muted">{exercise.description}</p>
          )}
        </div>
      ) : null}
    </li>
  )
}

export function RoutineBlockSummary({ block }: { block: RoutineBlock }) {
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
          {exercises.map((exercise) => (
            <ExerciseSummaryRow key={exercise.id} exercise={exercise} />
          ))}
        </ul>
      ) : block.kind === 'interval' ? (
        <p className="mt-2 text-sm font-medium">{block.name}</p>
      ) : null}
    </article>
  )
}

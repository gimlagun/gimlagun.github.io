import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatDuration } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import { blockExercises } from '@/lib/blocks'
import type { RoutineBlock } from '@/lib/routines'
import { toDisplayWeight } from '@/lib/units'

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

export function RoutineBlockSummary({ block }: { block: RoutineBlock }) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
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
        <ul className="mt-2 flex flex-col gap-1">
          {exercises.map((exercise) => (
            <li key={exercise.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{exercise.name}</span>
              <span className="text-xs text-ink-muted">
                {formatMetricValue(exercise.target.metric, exercise.target.value)}
                {exercise.target.weightKg !== null
                  ? ` · ${toDisplayWeight(exercise.target.weightKg, unit)} ${unit}`
                  : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : block.kind === 'interval' ? (
        <p className="mt-2 text-sm font-medium">{block.name}</p>
      ) : null}
    </article>
  )
}

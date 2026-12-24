import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseLoadKind, exerciseName } from '@/lib/exerciseRef'
import { formatMetricValue } from '@/lib/metrics'
import type { Exercise } from '@/lib/routines'
import { compactButton } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'

/** One weight field per exercise, applied to every set of this session. */
export function SessionLoadsPanel({
  exercises,
  lastLoads,
  open,
  onToggle,
  onChange,
}: {
  exercises: Exercise[]
  /** Heaviest weight of the previous time, per exercise id. */
  lastLoads: Record<string, number>
  open: boolean
  onToggle: () => void
  onChange: (exerciseId: string, weightKg: number | null) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const unit = useWeightUnit()

  return (
    <section
      aria-labelledby="loads-heading"
      className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="loads-heading" className="text-lg font-semibold tracking-tight">
            {t('workout.loads')}
          </h2>
          <p className="text-xs text-ink-muted">{t('workout.loadsHint')}</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls="session-loads"
          className={`${compactButton} shrink-0`}
        >
          {open ? t('workout.hideLoads') : t('workout.showLoads')}
        </button>
      </div>

      <ul id="session-loads" className={`mt-3 flex-col gap-2 ${open ? 'flex' : 'hidden'}`}>
        {exercises.map((exercise) => {
          const name = exerciseName(exercise.ref, language)
          const weightLabel =
            exerciseLoadKind(exercise.ref) === 'bodyweight'
              ? t('workout.addedWeightLabel', { unit })
              : t('workout.weightLabel', { unit })

          return (
            <li
              key={exercise.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="text-xs text-ink-muted">
                  {exercise.target.metric === 'reps' && exercise.target.value !== null
                    ? t('workout.repCount', { count: exercise.target.value })
                    : formatMetricValue(exercise.target.metric, exercise.target.value)}
                  {exercise.perSide ? ` (${t('routines.perSide')})` : ''}
                </p>
                {lastLoads[exercise.id] !== undefined ? (
                  <p className="flex flex-wrap items-center gap-x-2 text-xs font-medium">
                    {t('workout.lastTime')} {formatWeight(lastLoads[exercise.id] ?? null, unit)}{' '}
                    {unit}
                    {lastLoads[exercise.id] !== exercise.target.weightKg ? (
                      <button
                        type="button"
                        onClick={() => onChange(exercise.id, lastLoads[exercise.id] ?? null)}
                        aria-label={t('workout.useLastFor', { name })}
                        className={compactButton}
                      >
                        {t('workout.useLast')}
                      </button>
                    ) : null}
                  </p>
                ) : null}
              </div>
              <label className="flex shrink-0 items-center gap-1">
                <NumberInput
                  min={0}
                  max={weightInputMax(unit)}
                  value={toDisplayWeight(exercise.target.weightKg, unit)}
                  onValueChange={(next) =>
                    onChange(exercise.id, next === null ? null : (toKilograms(next, unit) ?? 0))
                  }
                  aria-label={`${name} · ${t('workout.loads')} · ${weightLabel}`}
                  className="h-10 w-20 rounded-lg border border-line-strong bg-surface-raised px-2 text-right text-sm text-ink"
                />
                <span className="text-xs text-ink-muted">{unit}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

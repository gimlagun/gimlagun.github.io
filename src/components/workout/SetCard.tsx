import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatDuration, formatPace } from '@/lib/format'
import type { LoadKind } from '@/lib/exerciseRef'
import type { Metric, SetEntry } from '@/lib/routines'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import { primeSounds } from '@/lib/sounds'
import { compactButton } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'

export function SetCard({
  title,
  name,
  metric,
  entry,
  contextLabel,
  showWeight = true,
  loadKind = 'external',
  hold = null,
  onToggle,
  onChange,
  onStartHold,
  onResetHold,
}: {
  title: string
  name: string
  metric: Metric
  entry: SetEntry
  contextLabel: string
  showWeight?: boolean
  loadKind?: LoadKind
  /** The running hold of this very set, with the whole seconds it has left. */
  hold?: { remaining: number } | null
  onToggle: () => void
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
  /** Starts the shared hold; it logs the set when it ends. */
  onStartHold?: () => void
  onResetHold?: () => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const weightLabel =
    loadKind === 'bodyweight'
      ? t('workout.addedWeightLabel', { unit })
      : t('workout.weightLabel', { unit })
  const pace =
    metric === 'distance' && entry.durationSeconds !== null
      ? formatPace(entry.durationSeconds, entry.value ?? 0)
      : null
  const timed = metric === 'time'
  const target = timed && entry.value !== null && entry.value > 0 ? entry.value : null
  const remaining =
    target === null ? null : entry.done ? target : hold !== null ? hold.remaining : target

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        entry.done ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          {title}
          {entry.rpe !== null ? (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
              {t('workout.rpe', { value: entry.rpe })}
            </span>
          ) : null}
        </span>
        {timed ? (
          <span className="font-mono text-sm font-semibold tabular-nums">
            {remaining === null ? '--:--' : formatDuration(remaining)}
          </span>
        ) : (
          <input
            type="checkbox"
            checked={entry.done}
            onChange={onToggle}
            aria-label={`${name} · ${contextLabel}`}
            className="size-6 shrink-0 accent-accent"
          />
        )}
      </div>

      <div className={`mt-2 grid gap-2 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-muted">{metricLabel}</span>
          <NumberInput
            inputMode="numeric"
            min={0}
            max={MAX_TARGET_VALUE}
            value={entry.value}
            onValueChange={(value) => onChange({ value })}
            aria-label={`${name} · ${contextLabel} · ${metricLabel}`}
            className="h-10 w-full rounded-lg border border-line-strong bg-surface-raised px-2 text-sm text-ink"
          />
        </label>
        {showWeight ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-muted">{weightLabel}</span>
            <NumberInput
              min={0}
              max={weightInputMax(unit)}
              value={toDisplayWeight(entry.weightKg, unit)}
              onValueChange={(next) =>
                onChange({
                  weightKg: next === null ? null : Math.max(0, toKilograms(next, unit) ?? 0),
                })
              }
              aria-label={`${name} · ${contextLabel} · ${weightLabel}`}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface-raised px-2 text-sm text-ink"
            />
          </label>
        ) : null}
      </div>

      {entry.durationSeconds !== null ? (
        <p className="mt-1 text-xs text-ink-muted">
          {pace ? t('workout.pace', { pace }) : formatDuration(entry.durationSeconds)}
        </p>
      ) : null}

      {timed ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {entry.done ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label={`${name} · ${contextLabel} · ${t('workout.undoSet')}`}
              className={compactButton}
            >
              {t('workout.undoSet')}
            </button>
          ) : hold ? (
            <button
              type="button"
              onClick={onResetHold}
              aria-label={`${name} · ${contextLabel} · ${t('workout.resetTimer')}`}
              className={compactButton}
            >
              {t('workout.resetTimer')}
            </button>
          ) : (
            <button
              type="button"
              disabled={target === null}
              onClick={() => {
                primeSounds()
                onStartHold?.()
              }}
              aria-label={`${name} · ${contextLabel} · ${t('workout.startTimer')}`}
              className={compactButton}
            >
              {t('workout.startTimer')}
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { LoadKind } from '@/lib/exerciseRef'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import type { Metric, SetEntry } from '@/lib/routines'
import { iconButton } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'

const METRIC_STEPS: Record<Metric, number> = { reps: 1, time: 5, distance: 10, calories: 1 }

function Field({
  label,
  name,
  value,
  step,
  max,
  large,
  onChange,
}: {
  label: string
  name: string
  value: number | null
  step: number
  max: number
  large: boolean
  onChange: (value: number | null) => void
}) {
  const { t } = useTranslation()
  const nudge = (delta: number) =>
    onChange(Math.min(max, Math.max(0, Math.round(((value ?? 0) + delta) * 100) / 100)))

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink-muted display:text-base">{label}</span>
      <div className="flex items-center gap-1">
        {large ? (
          <button
            type="button"
            onClick={() => nudge(-step)}
            aria-label={`${name} · ${t('workout.less')}`}
            className={`${iconButton} text-xl`}
          >
            −
          </button>
        ) : null}
        <NumberInput
          min={0}
          max={max}
          value={value}
          onValueChange={onChange}
          aria-label={name}
          className={`rounded-xl border border-line-strong bg-surface px-1 text-center font-semibold text-ink tabular-nums ${
            large
              ? 'h-14 w-20 text-3xl display:h-28 display:w-[4ch] display:text-[4rem]'
              : 'h-11 w-20'
          }`}
        />
        {large ? (
          <button
            type="button"
            onClick={() => nudge(step)}
            aria-label={`${name} · ${t('workout.more')}`}
            className={`${iconButton} text-xl`}
          >
            +
          </button>
        ) : null}
      </div>
    </div>
  )
}

/** The result and weight of one set, edited where the set is logged. */
export function SetFields({
  context,
  metric,
  entry,
  loadKind = 'external',
  showWeight,
  large = false,
  onChange,
}: {
  /** Names the fields apart from the ones in the full routine. */
  context: string
  metric: Metric
  entry: SetEntry
  loadKind?: LoadKind
  showWeight: boolean
  large?: boolean
  onChange: (patch: Partial<Pick<SetEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const weightLabel =
    loadKind === 'bodyweight'
      ? t('workout.addedWeightLabel', { unit })
      : t('workout.weightLabel', { unit })

  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
      <Field
        label={metricLabel}
        name={`${context} · ${metricLabel}`}
        value={entry.value}
        step={METRIC_STEPS[metric]}
        max={MAX_TARGET_VALUE}
        large={large}
        onChange={(value) => onChange({ value })}
      />
      {showWeight ? (
        <Field
          label={weightLabel}
          name={`${context} · ${weightLabel}`}
          value={toDisplayWeight(entry.weightKg, unit)}
          step={unit === 'kg' ? 2.5 : 5}
          max={weightInputMax(unit)}
          large={large}
          onChange={(next) =>
            onChange({
              weightKg: next === null ? null : Math.max(0, toKilograms(next, unit) ?? 0),
            })
          }
        />
      ) : null}
    </div>
  )
}

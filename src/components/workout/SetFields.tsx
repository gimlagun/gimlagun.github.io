import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseLoadKind, loadLabelKeys } from '@/lib/exerciseRef'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import type { ExerciseRef, Metric } from '@/lib/routines'
import type { RunEntry } from '@/lib/runState'
import { toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax, weightInputStep } from '@/lib/weightInput'

const METRIC_STEPS: Record<Metric, number> = { reps: 1, time: 5, distance: 10, calories: 1 }

const stepButton =
  'inline-flex w-11 shrink-0 items-center justify-center text-xl font-semibold transition-colors hover:bg-surface-raised max-[360px]:w-9 roomy:w-16 roomy:text-3xl display:w-20 display:text-4xl'

/** A number with its steppers in one box, so two of them fit side by side on a phone. */
export function StepperField({
  label,
  name,
  value,
  step,
  max,
  required = false,
  onChange,
}: {
  label: string
  name: string
  value: number | null
  step: number
  max: number
  /** The number is still to be given: the box asks for it. */
  required?: boolean
  onChange: (value: number | null) => void
}) {
  const { t } = useTranslation()
  const nudge = (delta: number) =>
    onChange(Math.min(max, Math.max(0, Math.round(((value ?? 0) + delta) * 100) / 100)))

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-xs font-medium text-ink-muted roomy:text-base display:text-lg">
        {label}
      </span>
      <div className="flex h-12 items-stretch overflow-hidden rounded-xl border border-line-strong bg-surface focus-within:border-accent roomy:h-16 display:h-18">
        <button
          type="button"
          onClick={() => nudge(-step)}
          aria-label={`${name} · ${t('workout.less')}`}
          className={stepButton}
        >
          −
        </button>
        <NumberInput
          min={0}
          max={max}
          value={value}
          onValueChange={onChange}
          aria-label={name}
          aria-invalid={required && value === null ? true : undefined}
          placeholder={required ? '?' : undefined}
          className="w-0 min-w-0 flex-1 bg-transparent text-center text-2xl font-semibold text-ink tabular-nums max-[360px]:text-xl roomy:text-4xl display:text-[3.5rem]"
        />
        <button
          type="button"
          onClick={() => nudge(step)}
          aria-label={`${name} · ${t('workout.more')}`}
          className={stepButton}
        >
          +
        </button>
      </div>
    </div>
  )
}

/** The result and weight of one set, edited where the set is logged. */
export function SetFields({
  context,
  metric,
  entry,
  exerciseRef,
  showValue = true,
  showWeight,
  onChange,
}: {
  /** Names the fields apart from the ones in the full routine. */
  context: string
  metric: Metric
  entry: RunEntry
  /** Labels the weight and sets its steps; none for an interval. */
  exerciseRef?: ExerciseRef
  /** False when a clock already decides the result, as in a timed hold. */
  showValue?: boolean
  showWeight: boolean
  onChange: (patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const metricLabel = t(`metrics.${metric}`)
  const weightLabel = t(loadLabelKeys[exerciseRef ? exerciseLoadKind(exerciseRef) : 'external'], {
    unit,
  })

  return (
    <div className="flex max-w-3xl gap-2 display:gap-4">
      {showValue ? (
        <StepperField
          label={metricLabel}
          name={`${context} · ${metricLabel}`}
          value={entry.value}
          step={METRIC_STEPS[metric]}
          max={MAX_TARGET_VALUE}
          required
          onChange={(value) => onChange({ value })}
        />
      ) : null}
      {showWeight ? (
        <StepperField
          label={weightLabel}
          name={`${context} · ${weightLabel}`}
          value={toDisplayWeight(entry.weightKg, unit)}
          step={weightInputStep(exerciseRef, unit)}
          max={weightInputMax(unit)}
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

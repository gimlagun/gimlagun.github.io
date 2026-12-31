import { useTranslation } from 'react-i18next'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { Exercise } from '@/lib/blockModel'
import { amountTop, targetForRound } from '@/lib/blockHelpers'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import { iconButton, inputField } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'
import { LinkButton, NumberField } from './fields'

/** The ramp-up sets of an exercise, before the working ones. */
export function WarmupFields({
  exercise,
  idPrefix,
  onChange,
}: {
  exercise: Exercise
  idPrefix: string
  onChange: (exercise: Exercise) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const first = targetForRound(exercise, 0)
  const { warmup } = exercise
  const setWarmup = (next: Exercise['warmup']) => onChange({ ...exercise, warmup: next })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-detail font-medium">{t('editor.warmup')}</span>
        <LinkButton
          onClick={() =>
            setWarmup([...warmup, { value: amountTop(first.value) ?? 0, weightKg: null }])
          }
        >
          {t('editor.addWarmup')}
        </LinkButton>
      </div>
      {warmup.map((set, index) => (
        <div
          key={index}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2"
        >
          <NumberField
            id={`${idPrefix}-warmup-${index}-value`}
            label={t(`metrics.${first.metric}`)}
            value={set.value}
            min={0}
            max={MAX_TARGET_VALUE}
            onChange={(value) =>
              setWarmup(
                warmup.map((item, itemIndex) => (itemIndex === index ? { ...item, value } : item)),
              )
            }
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`${idPrefix}-warmup-${index}-weight`}
              className="text-detail font-medium"
            >
              {t('editor.weight', { unit })}
            </label>
            <NumberInput
              id={`${idPrefix}-warmup-${index}-weight`}
              min={0}
              max={weightInputMax(unit)}
              value={toDisplayWeight(set.weightKg, unit)}
              onValueChange={(next) =>
                setWarmup(
                  warmup.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, weightKg: next === null ? null : toKilograms(next, unit) }
                      : item,
                  ),
                )
              }
              className={inputField}
            />
          </div>
          <button
            type="button"
            onClick={() => setWarmup(warmup.filter((_, i) => i !== index))}
            aria-label={t('editor.removeWarmup')}
            className={iconButton}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

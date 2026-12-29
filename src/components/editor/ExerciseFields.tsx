import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { alternativeExercises } from '@/data/exercises'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { Block, Exercise, Target } from '@/lib/blockModel'
import { targetForRound } from '@/lib/blockHelpers'
import { isClockHold, mapTargets, withMetric, withNumber, withSameTargets } from '@/lib/editorBlock'
import {
  catalogExercise,
  exerciseHasName,
  exerciseLoadKind,
  exerciseName,
  exerciseTakesWarmup,
  exerciseTakesWeight,
  loadLabelKeys,
  resolveSides,
} from '@/lib/exerciseRef'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import { formatAmount, metricOptions } from '@/lib/metrics'
import { catalogExerciseRef, type Metric } from '@/lib/routines'
import { inputField } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'
import { useFieldErrorProps } from './editorContext'
import { FieldError, LinkButton, MoreOptions, NumberField, ReadOnlyAmount } from './fields'
import { WarmupFields } from './WarmupFields'

/** Which of the fields of a target an exercise shows: the block may ask for them elsewhere. */
export type TargetFields = 'all' | 'weight' | 'none'

/** The exercise of a block: its name, what it asks for, and what sets it apart. */
export function ExerciseFields({
  block,
  exercise,
  idPrefix,
  onChange,
  onSwap,
  fields = 'all',
  children,
  options,
  optionsInUse = false,
  warmup = false,
}: {
  block: Block
  exercise: Exercise
  idPrefix: string
  onChange: (exercise: Exercise) => void
  /** Replaces the exercise with a catalog one through the swap rules: weights are not kept. */
  onSwap: (exerciseId: string) => void
  fields?: TargetFields
  /** Fields of the block that belong with the main ones. */
  children?: ReactNode
  /** Rarely used fields of the block, shown with those of the exercise. */
  options?: ReactNode
  optionsInUse?: boolean
  /** Whether the ramp-up sets are edited here. */
  warmup?: boolean
}) {
  const { t, i18n } = useTranslation()
  const [catalogOpen, setCatalogOpen] = useState(false)
  const nameId = `${idPrefix}-name`
  const nameErrorProps = useFieldErrorProps(nameId)
  const description = exercise.ref.source === 'custom' ? exercise.ref.description : ''
  // The catalog says how the sides go; only free text asks.
  const current = catalogExercise(exercise.ref)
  const fromCatalog = current !== undefined
  const suggested = useMemo(() => (current ? alternativeExercises(current) : []), [current])
  const unit = useWeightUnit()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { format } = block

  const first = targetForRound(exercise, 0)
  const sides = resolveSides(exercise)
  const metricLabel = t(`metrics.${first.metric}`)
  const amountLabel =
    sides === 'together' ? metricLabel : `${metricLabel} (${t('routines.perSide')})`
  const several = exercise.targets.length > 1
  const number = !several && typeof first.value === 'number' ? first.value : null
  // A hold on a clock is as long as the block's work time, which is asked there.
  const hold = isClockHold(format, exercise)
  const weights = exercise.targets.map((target) => target.weightKg)
  const sameWeight = weights.every((weight) => weight === weights[0])
  const takesWarmup = exerciseTakesWarmup(exercise.ref)
  const setTargets = (change: (target: Target) => Target) => onChange(mapTargets(exercise, change))

  const amountField = hold ? null : number !== null ? (
    <NumberField
      id={`${idPrefix}-target`}
      label={amountLabel}
      value={number}
      min={first.metric === 'reps' ? 1 : 0}
      max={MAX_TARGET_VALUE}
      onChange={(value) => setTargets((target) => ({ ...target, value }))}
    />
  ) : (
    <ReadOnlyAmount
      id={`${idPrefix}-target`}
      label={amountLabel}
      text={exercise.targets.map((target) => formatAmount(target.metric, target.value)).join(' · ')}
      action={t(several ? 'editor.sameEveryRound' : 'editor.useNumber')}
      onAction={() => onChange(several ? withSameTargets(exercise) : withNumber(exercise))}
    />
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={nameId} className="text-sm font-medium">
            {t('editor.exerciseName')}
          </label>
          <LinkButton onClick={() => setCatalogOpen(true)}>
            {t('editor.chooseFromCatalog')}
          </LinkButton>
        </div>
        <input
          id={nameId}
          required
          {...nameErrorProps}
          value={exerciseName(exercise.ref, language)}
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...exercise,
              ref: { ...exercise.ref, name: value },
            })
          }}
          onBlur={() => {
            if (exercise.ref.source === 'catalog' && exercise.ref.name?.trim() === '') {
              onChange({ ...exercise, ref: { ...exercise.ref, name: null } })
            }
          }}
          placeholder={t('editor.exerciseNamePlaceholder')}
          className={inputField}
        />
        <FieldError fieldId={nameId} />

        <ExerciseCatalogPicker
          open={catalogOpen}
          onClose={() => setCatalogOpen(false)}
          onSelectCustom={(name) =>
            onChange({ ...exercise, ref: { source: 'custom', name, description: '' } })
          }
          suggested={current ? suggested : undefined}
          excludeId={current?.id}
          onSelect={(entry) => {
            if (current) {
              if (entry.id !== current.id) {
                onSwap(entry.id)
              }
              return
            }

            const ref = catalogExerciseRef(entry.id)
            // A weight belongs to the exercise it was typed for: only a blank one keeps it.
            const keepWeight = !exerciseHasName(exercise.ref, language) && exerciseTakesWeight(ref)
            onChange({
              ...exercise,
              ref,
              sides: resolveSides({ ref, sides: exercise.sides }),
              targets: [
                // The block asks for the work elsewhere: the exercise only gives it a name.
                fields === 'none'
                  ? first
                  : {
                      ...first,
                      metric: entry.metric,
                      value:
                        format.kind === 'timed' && entry.metric === 'time'
                          ? null
                          : entry.defaultValue,
                      weightKg: keepWeight ? first.weightKg : null,
                    },
              ],
            })
          }}
        />
      </div>

      {fields === 'none' ? null : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fields === 'all' ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${idPrefix}-metric`} className="text-sm font-medium">
                  {t('editor.metric')}
                </label>
                <select
                  id={`${idPrefix}-metric`}
                  value={first.metric}
                  onChange={(event) =>
                    onChange(withMetric(format, exercise, event.target.value as Metric))
                  }
                  className={inputField}
                >
                  {metricOptions.map((metric) => (
                    <option key={metric} value={metric}>
                      {t(`metrics.${metric}`)}
                    </option>
                  ))}
                </select>
              </div>
              {amountField}
            </>
          ) : null}
          {exerciseTakesWeight(exercise.ref, first.weightKg) && sameWeight ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${idPrefix}-weight`} className="text-sm font-medium">
                {t(loadLabelKeys[exerciseLoadKind(exercise.ref)], { unit })}
              </label>
              <NumberInput
                id={`${idPrefix}-weight`}
                min={0}
                max={weightInputMax(unit)}
                value={toDisplayWeight(first.weightKg, unit)}
                onValueChange={(next) =>
                  setTargets((target) => ({
                    ...target,
                    weightKg: next === null ? null : toKilograms(next, unit),
                  }))
                }
                className={inputField}
              />
            </div>
          ) : null}
          {sameWeight ? null : (
            <ReadOnlyAmount
              id={`${idPrefix}-weights`}
              label={t(loadLabelKeys[exerciseLoadKind(exercise.ref)], { unit })}
              text={weights
                .map((weight) => (weight === null ? '–' : formatWeight(weight, unit)))
                .join(' · ')}
              action={t('editor.sameEveryRound')}
              onAction={() => onChange(withSameTargets(exercise))}
            />
          )}
        </div>
      )}

      {children}

      {fromCatalog && !options && !(warmup && takesWarmup) ? null : (
        <MoreOptions
          inUse={
            optionsInUse ||
            (!fromCatalog && sides !== 'together') ||
            description !== '' ||
            (warmup && takesWarmup && exercise.warmup.length > 0)
          }
        >
          {exercise.ref.source === 'custom' ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${idPrefix}-description`} className="text-sm font-medium">
                {t('editor.exerciseDescription')}
              </label>
              <textarea
                id={`${idPrefix}-description`}
                rows={2}
                value={exercise.ref.description}
                onChange={(event) =>
                  onChange({
                    ...exercise,
                    ref:
                      exercise.ref.source === 'custom'
                        ? { ...exercise.ref, description: event.target.value }
                        : exercise.ref,
                  })
                }
                placeholder={t('editor.exerciseDescriptionPlaceholder')}
                className={`${inputField} min-h-16 py-3`}
              />
            </div>
          ) : null}

          {fromCatalog ? null : (
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={sides !== 'together'}
                onChange={(event) =>
                  onChange({
                    ...exercise,
                    sides: event.target.checked
                      ? exercise.sides === 'together'
                        ? 'inTurn'
                        : exercise.sides
                      : 'together',
                  })
                }
                className="size-4 accent-accent"
              />
              {t('editor.perSide')}
            </label>
          )}
          {warmup && takesWarmup ? (
            <WarmupFields exercise={exercise} idPrefix={idPrefix} onChange={onChange} />
          ) : null}
          {options}
        </MoreOptions>
      )}
    </div>
  )
}

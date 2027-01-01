import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { alternativeExercises } from '@/data/exercises'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { Block, Exercise, Target } from '@/lib/blockModel'
import { formatRounds, targetForRound } from '@/lib/blockHelpers'
import { amountKind, isClockHold, mapTargets, withMetric, withSameTargets } from '@/lib/editorBlock'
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
import { MAX_NOTE_LENGTH } from '@/lib/limits'
import { metricOptions } from '@/lib/metrics'
import { catalogExerciseRef, type Metric } from '@/lib/routines'
import { isTimedEffort } from '@/lib/swapExercise'
import { inputField } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'
import { useFieldErrorProps } from './editorContext'
import { AmountFields, AmountKindSelect } from './AmountFields'
import { EffortSelect } from './EffortFields'
import { FieldError, LinkButton, MoreOptions, ReadOnlyAmount } from './fields'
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
  // A hold on a clock is as long as the block's work time, which is asked there.
  const hold = isClockHold(format, exercise)
  const weights = exercise.targets.map((target) => target.weightKg)
  const sameWeight = weights.every((weight) => weight === weights[0])
  const takesWarmup = exerciseTakesWarmup(exercise.ref)
  const setTargets = (change: (target: Target) => Target) => onChange(mapTargets(exercise, change))

  // A target for each round, for the formats whose rounds are worked one by one.
  const rounds = formatRounds(format)
  const canDiffer =
    fields === 'all' &&
    rounds !== null &&
    rounds > 1 &&
    (format.kind === 'untilDone' || format.kind === 'every' || format.kind === 'timed')
  // Kept in state: rows that are equal for now are still rows.
  const [differOpen, setDifferOpen] = useState(several)
  if (several && !differOpen) {
    setDifferOpen(true)
  }
  const differ = canDiffer && differOpen
  const perSetLabel =
    block.exercises.length > 1 ? 'editor.differentEachRound' : 'editor.differentEachSet'
  const rowKey = block.exercises.length > 1 ? 'editor.roundNumber' : 'editor.setNumber'
  const setRound = (round: number, change: (target: Target) => Target) =>
    onChange({
      ...exercise,
      targets: Array.from({ length: rounds ?? 1 }, (_, index) => {
        const target = targetForRound(exercise, index)
        return index === round ? change(target) : target
      }),
    })

  const loadLabel = t(loadLabelKeys[exerciseLoadKind(exercise.ref)], { unit })
  const weightField = (
    id: string,
    target: Target,
    onWeight: (weightKg: number | null) => void,
    ariaLabel?: string,
  ) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-detail font-medium">
        {loadLabel}
      </label>
      <NumberInput
        id={id}
        aria-label={ariaLabel}
        min={0}
        max={weightInputMax(unit)}
        value={toDisplayWeight(target.weightKg, unit)}
        onValueChange={(next) => onWeight(next === null ? null : toKilograms(next, unit))}
        className={inputField}
      />
    </div>
  )

  const amountField =
    hold || differ ? null : (
      <AmountFields
        id={`${idPrefix}-target`}
        label={amountLabel}
        metric={first.metric}
        value={first.value}
        onChange={(value) => setTargets((target) => ({ ...target, value }))}
      />
    )

  const kind = amountKind(first.value)
  const kindInUse = fields === 'all' && !hold && !differ && kind !== 'exact'

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={nameId} className="text-detail font-medium">
            {t('editor.exerciseName')}
          </label>
          <LinkButton onClick={() => setCatalogOpen(true)}>
            {t('editor.chooseFromCatalog')}
          </LinkButton>
        </div>
        {/* Long names take a second line instead of hiding their end. It is still one line of text. */}
        <textarea
          id={nameId}
          rows={1}
          required
          {...nameErrorProps}
          value={exerciseName(exercise.ref, language)}
          onChange={(event) => {
            const value = event.target.value.replace(/\s*\n\s*/g, ' ')
            onChange({
              ...exercise,
              ref: { ...exercise.ref, name: value },
            })
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
          onBlur={() => {
            if (exercise.ref.source === 'catalog' && exercise.ref.name?.trim() === '') {
              onChange({ ...exercise, ref: { ...exercise.ref, name: null } })
            }
          }}
          placeholder={t('editor.exerciseNamePlaceholder')}
          className={`${inputField} field-sizing-content resize-none py-2`}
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
          focusSearch={!current}
          onSelect={(entry) => {
            if (current) {
              if (entry.id !== current.id) {
                onSwap(entry.id)
              }
              return
            }

            const ref = catalogExerciseRef(entry.id)
            // A weight belongs to the exercise it was typed for: only a blank one keeps it.
            // Work on the clock with no amount stays so, whichever exercise is picked.
            const timedEffort = isTimedEffort(block, exercise)
            const keepWeight = !exerciseHasName(exercise.ref, language) && exerciseTakesWeight(ref)
            onChange({
              ...exercise,
              ref,
              sides: resolveSides({ ref, sides: 'together' }),
              targets: [
                // The block asks for the work elsewhere: the exercise only gives it a name.
                fields === 'none'
                  ? first
                  : timedEffort
                    ? { ...first, weightKg: keepWeight ? first.weightKg : null }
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
              <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
                <label htmlFor={`${idPrefix}-metric`} className="text-detail font-medium">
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
          {!differ && exerciseTakesWeight(exercise.ref, first.weightKg) && sameWeight
            ? weightField(`${idPrefix}-weight`, first, (weightKg) =>
                setTargets((target) => ({ ...target, weightKg })),
              )
            : null}
          {!differ && !sameWeight ? (
            <ReadOnlyAmount
              id={`${idPrefix}-weights`}
              label={loadLabel}
              text={weights
                .map((weight) => (weight === null ? '–' : formatWeight(weight, unit)))
                .join(' · ')}
              action={t('editor.sameEveryRound')}
              onAction={() => setTargets((target) => ({ ...target, weightKg: first.weightKg }))}
            />
          ) : null}
        </div>
      )}

      {differ ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: rounds ?? 0 }, (_, round) => {
            const target = targetForRound(exercise, round)
            const name = t(rowKey, { number: round + 1 })
            const rowId = round === 0 ? `${idPrefix}-target` : `${idPrefix}-target-${round}`
            return (
              <div
                key={round}
                role="group"
                aria-label={name}
                className="flex flex-col gap-3 rounded-lg border border-line p-3"
              >
                <p className="text-detail font-semibold text-ink-muted">{name}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {hold ? null : (
                    <>
                      <AmountKindSelect
                        id={`${idPrefix}-kind-${round}`}
                        ariaLabel={`${name} · ${t('editor.amountKind')}`}
                        exercise={exercise}
                        metric={target.metric}
                        value={target.value}
                        onChange={(value) => setRound(round, (item) => ({ ...item, value }))}
                      />
                      <AmountFields
                        id={rowId}
                        label={amountLabel}
                        ariaPrefix={name}
                        metric={target.metric}
                        value={target.value}
                        onChange={(value) => setRound(round, (item) => ({ ...item, value }))}
                      />
                    </>
                  )}
                  {exerciseTakesWeight(exercise.ref, target.weightKg)
                    ? weightField(
                        `${idPrefix}-weight-${round}`,
                        target,
                        (weightKg) => setRound(round, (item) => ({ ...item, weightKg })),
                        `${name} · ${loadLabel}`,
                      )
                    : null}
                  <EffortSelect
                    id={`${idPrefix}-effort-${round}`}
                    label={t('editor.effortShort')}
                    ariaLabel={`${name} · ${t('editor.effort')}`}
                    metric={target.metric}
                    value={target.rpe}
                    onChange={(rpe) => setRound(round, (item) => ({ ...item, rpe }))}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : null}

      {children}

      <MoreOptions
        inUse={
          optionsInUse ||
          (!fromCatalog && sides !== 'together') ||
          description !== '' ||
          (warmup && takesWarmup && exercise.warmup.length > 0) ||
          kindInUse ||
          differ ||
          exercise.targets.some((target) => target.rpe !== null) ||
          exercise.note !== ''
        }
      >
        {exercise.ref.source === 'custom' ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-description`} className="text-detail font-medium">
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
          <label className="flex min-h-11 items-center gap-2 text-detail font-medium">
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
        {fields === 'all' && !hold && !differ ? (
          <AmountKindSelect
            id={`${idPrefix}-kind`}
            exercise={exercise}
            metric={first.metric}
            value={first.value}
            onChange={(value) => setTargets((target) => ({ ...target, value }))}
          />
        ) : null}
        {canDiffer ? (
          <label className="flex min-h-11 items-center gap-2 text-detail font-medium">
            <input
              type="checkbox"
              checked={differ}
              onChange={(event) => {
                setDifferOpen(event.target.checked)
                onChange(
                  event.target.checked
                    ? {
                        ...exercise,
                        targets: Array.from({ length: rounds ?? 1 }, () => first),
                      }
                    : withSameTargets(exercise),
                )
              }}
              className="size-4 accent-accent"
            />
            {t(perSetLabel)}
          </label>
        ) : null}
        {differ ? null : (
          <EffortSelect
            id={`${idPrefix}-effort`}
            label={t('editor.effort')}
            metric={first.metric}
            value={first.rpe}
            onChange={(rpe) => setTargets((target) => ({ ...target, rpe }))}
          />
        )}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-note`} className="text-detail font-medium">
            {t('editor.note')}
          </label>
          <input
            id={`${idPrefix}-note`}
            maxLength={MAX_NOTE_LENGTH}
            value={exercise.note}
            onChange={(event) => onChange({ ...exercise, note: event.target.value })}
            placeholder={t('editor.notePlaceholder')}
            className={inputField}
          />
        </div>
        {options}
      </MoreOptions>
    </div>
  )
}

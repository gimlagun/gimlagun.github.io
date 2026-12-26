import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { alternativeExercises } from '@/data/exercises'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { NumberInput } from '@/components/NumberInput'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { assertNever } from '@/lib/blocks'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE } from '@/lib/limits'
import {
  catalogExercise,
  exerciseHasName,
  exerciseLoadKind,
  loadLabelKeys,
  exerciseName,
  exercisePerSide,
  exerciseTakesWarmup,
  exerciseTakesWeight,
} from '@/lib/exerciseRef'
import { metricOptions } from '@/lib/metrics'
import { addExerciseId, intervalNameId, schemeId } from '@/lib/routineForm'
import {
  catalogExerciseRef,
  createExercise,
  type AmrapBlock,
  type CircuitBlock,
  type EmomBlock,
  type Exercise,
  type ForTimeBlock,
  type IntervalBlock,
  type LadderBlock,
  type Metric,
  type RoutineBlock,
  type SetsBlock,
} from '@/lib/routines'
import { swapExercise } from '@/lib/swapExercise'
import { dangerButton, iconButton, inputField, secondaryButton } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'
import { useEditor, useFieldErrorProps } from './editorContext'
import { FieldError, LinkButton, MoreOptions, NumberField, OptionalNumberField } from './fields'
import { weightInputMax } from '@/lib/weightInput'

/** The block with one exercise swapped for a catalog one. Its kind never changes. */
function swapBlockExercise(
  block: RoutineBlock,
  exerciseIndex: number,
  exerciseId: string,
): RoutineBlock {
  const [next] = swapExercise([block], { blockIndex: 0, exerciseIndex, exerciseId })
  return next ?? block
}

function ExerciseFields({
  exercise,
  idPrefix,
  onChange,
  onSwap,
  children,
  options,
  optionsInUse = false,
}: {
  exercise: Exercise
  idPrefix: string
  onChange: (exercise: Exercise) => void
  /** Replaces the exercise with a catalog one through the swap rules: weights are not kept. */
  onSwap: (exerciseId: string) => void
  /** Fields of the block that belong with the main ones. */
  children?: ReactNode
  /** Rarely used fields of the block, shown with those of the exercise. */
  options?: ReactNode
  optionsInUse?: boolean
}) {
  const { t, i18n } = useTranslation()
  const [catalogOpen, setCatalogOpen] = useState(false)
  const nameId = `${idPrefix}-name`
  const nameErrorProps = useFieldErrorProps(nameId)
  const description = exercise.ref.source === 'custom' ? exercise.ref.description : ''
  // The catalog says whether its exercises are per side; only free text asks.
  const current = catalogExercise(exercise.ref)
  const fromCatalog = current !== undefined
  const suggested = useMemo(() => (current ? alternativeExercises(current) : []), [current])
  const metricLabel = t(`metrics.${exercise.target.metric}`)
  const unit = useWeightUnit()
  const language = i18n.resolvedLanguage ?? i18n.language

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
              target: {
                ...exercise.target,
                metric: entry.metric,
                value: entry.defaultValue,
                weightKg: keepWeight ? exercise.target.weightKg : null,
              },
              perSide: entry.perSide ?? false,
            })
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-metric`} className="text-sm font-medium">
            {t('editor.metric')}
          </label>
          <select
            id={`${idPrefix}-metric`}
            value={exercise.target.metric}
            onChange={(event) =>
              onChange({
                ...exercise,
                target: { ...exercise.target, metric: event.target.value as Metric },
              })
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
        <NumberField
          id={`${idPrefix}-target`}
          label={
            exercisePerSide(exercise) ? `${metricLabel} (${t('routines.perSide')})` : metricLabel
          }
          value={exercise.target.value}
          min={exercise.target.metric === 'reps' ? 1 : 0}
          max={MAX_TARGET_VALUE}
          onChange={(value) => onChange({ ...exercise, target: { ...exercise.target, value } })}
        />
        {exerciseTakesWeight(exercise.ref, exercise.target.weightKg) ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-weight`} className="text-sm font-medium">
              {t(loadLabelKeys[exerciseLoadKind(exercise.ref)], { unit })}
            </label>
            <NumberInput
              id={`${idPrefix}-weight`}
              min={0}
              max={weightInputMax(unit)}
              value={toDisplayWeight(exercise.target.weightKg, unit)}
              onValueChange={(next) =>
                onChange({
                  ...exercise,
                  target: {
                    ...exercise.target,
                    weightKg: next === null ? null : toKilograms(next, unit),
                  },
                })
              }
              className={inputField}
            />
          </div>
        ) : null}
      </div>

      {children}

      {fromCatalog && !options ? null : (
        <MoreOptions
          inUse={optionsInUse || (!fromCatalog && exercise.perSide) || description !== ''}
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
                checked={exercise.perSide}
                onChange={(event) => onChange({ ...exercise, perSide: event.target.checked })}
                className="size-4 accent-accent"
              />
              {t('editor.perSide')}
            </label>
          )}
          {options}
        </MoreOptions>
      )}
    </div>
  )
}

function SetsBlockFields({
  block,
  onChange,
}: {
  block: SetsBlock
  onChange: (next: SetsBlock) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const takesWarmup = exerciseTakesWarmup(block.exercise.ref)

  return (
    <ExerciseFields
      exercise={block.exercise}
      idPrefix={`${block.id}-exercise`}
      onChange={(exercise) =>
        onChange({
          ...block,
          exercise,
          warmup: exerciseTakesWarmup(exercise.ref) ? block.warmup : [],
        })
      }
      onSwap={(exerciseId) => {
        const next = swapBlockExercise(block, 0, exerciseId)
        if (next.kind === 'sets') {
          onChange(next)
        }
      }}
      optionsInUse={Boolean(block.setDurationSeconds) || (takesWarmup && block.warmup.length > 0)}
      options={
        <>
          <OptionalNumberField
            id={`${block.id}-set-duration`}
            label={t('editor.setDuration')}
            value={block.setDurationSeconds}
            max={MAX_SECONDS}
            onChange={(setDurationSeconds) => onChange({ ...block, setDurationSeconds })}
          />
          {takesWarmup ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{t('editor.warmup')}</span>
                <LinkButton
                  onClick={() =>
                    onChange({
                      ...block,
                      warmup: [
                        ...block.warmup,
                        { value: block.exercise.target.value, weightKg: null },
                      ],
                    })
                  }
                >
                  {t('editor.addWarmup')}
                </LinkButton>
              </div>
              {block.warmup.map((set, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2"
                >
                  <NumberField
                    id={`${block.id}-warmup-${index}-value`}
                    label={t(`metrics.${block.exercise.target.metric}`)}
                    value={set.value}
                    min={0}
                    max={MAX_TARGET_VALUE}
                    onChange={(value) =>
                      onChange({
                        ...block,
                        warmup: block.warmup.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, value } : item,
                        ),
                      })
                    }
                  />
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor={`${block.id}-warmup-${index}-weight`}
                      className="text-sm font-medium"
                    >
                      {t('editor.weight', { unit })}
                    </label>
                    <NumberInput
                      id={`${block.id}-warmup-${index}-weight`}
                      min={0}
                      max={weightInputMax(unit)}
                      value={toDisplayWeight(set.weightKg, unit)}
                      onValueChange={(next) =>
                        onChange({
                          ...block,
                          warmup: block.warmup.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  weightKg: next === null ? null : toKilograms(next, unit),
                                }
                              : item,
                          ),
                        })
                      }
                      className={inputField}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...block, warmup: block.warmup.filter((_, i) => i !== index) })
                    }
                    aria-label={t('editor.removeWarmup')}
                    className={iconButton}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField
          id={`${block.id}-sets`}
          label={t('editor.sets')}
          value={block.sets}
          min={1}
          max={MAX_SETS}
          onChange={(sets) => onChange({ ...block, sets })}
        />
        <NumberField
          id={`${block.id}-rest`}
          label={t('editor.rest')}
          value={block.restSeconds}
          min={0}
          max={MAX_SECONDS}
          onChange={(restSeconds) => onChange({ ...block, restSeconds })}
        />
      </div>
    </ExerciseFields>
  )
}

/** The exercises of a block that has several. */
function ExerciseListEditor({
  exercises,
  blockId,
  onChange,
  onSwap,
}: {
  exercises: Exercise[]
  blockId: string
  onChange: (exercises: Exercise[]) => void
  onSwap: (exerciseIndex: number, exerciseId: string) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { removeExercise } = useEditor()
  const addErrorProps = useFieldErrorProps(addExerciseId(blockId))

  return (
    <div className="flex flex-col gap-2">
      {exercises.map((exercise, index) => (
        <div key={exercise.id} className="rounded-xl border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink-muted">
              {t('editor.exerciseLegend', { number: index + 1 })}
            </p>
            <button
              type="button"
              onClick={() => removeExercise(blockId, exercise)}
              aria-label={[
                `${t('editor.removeExercise')}: ${t('editor.exerciseLegend', { number: index + 1 })}`,
                exerciseName(exercise.ref, language),
              ]
                .filter(Boolean)
                .join(', ')}
              className={`${dangerButton} px-2 text-xs`}
            >
              {t('editor.removeExercise')}
            </button>
          </div>
          <ExerciseFields
            exercise={exercise}
            idPrefix={`${blockId}-${exercise.id}`}
            onChange={(next) =>
              onChange(exercises.map((item) => (item.id === exercise.id ? next : item)))
            }
            onSwap={(exerciseId) => onSwap(index, exerciseId)}
          />
        </div>
      ))}

      <button
        id={addExerciseId(blockId)}
        type="button"
        onClick={() => onChange([...exercises, createExercise()])}
        {...addErrorProps}
        className={`${secondaryButton} self-start`}
      >
        {t('editor.addExercise')}
      </button>
      <FieldError fieldId={addExerciseId(blockId)} />
    </div>
  )
}

function CircuitBlockFields({
  block,
  onChange,
}: {
  block: CircuitBlock
  onChange: (next: CircuitBlock) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-rounds`}
          label={t('editor.rounds')}
          value={block.rounds}
          min={1}
          max={MAX_SETS}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-rest-exercises`}
          label={t('editor.restBetweenExercises')}
          value={block.restBetweenExercisesSeconds}
          min={0}
          max={MAX_SECONDS}
          onChange={(restBetweenExercisesSeconds) =>
            onChange({ ...block, restBetweenExercisesSeconds })
          }
        />
        <NumberField
          id={`${block.id}-rest-rounds`}
          label={t('editor.restBetweenRounds')}
          value={block.restBetweenRoundsSeconds}
          min={0}
          max={MAX_SECONDS}
          onChange={(restBetweenRoundsSeconds) => onChange({ ...block, restBetweenRoundsSeconds })}
        />
      </div>

      <MoreOptions inUse={Boolean(block.roundDurationSeconds)}>
        <OptionalNumberField
          id={`${block.id}-round-duration`}
          label={t('editor.roundDuration')}
          value={block.roundDurationSeconds}
          max={MAX_SECONDS}
          onChange={(roundDurationSeconds) => onChange({ ...block, roundDurationSeconds })}
        />
      </MoreOptions>

      <ExerciseListEditor
        exercises={block.exercises}
        blockId={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
        onSwap={(exerciseIndex, exerciseId) => {
          const next = swapBlockExercise(block, exerciseIndex, exerciseId)
          if (next.kind === 'circuit') {
            onChange(next)
          }
        }}
      />
    </>
  )
}

function IntervalBlockFields({
  block,
  onChange,
}: {
  block: IntervalBlock
  onChange: (next: IntervalBlock) => void
}) {
  const { t } = useTranslation()
  const fieldId = intervalNameId(block.id)
  const errorProps = useFieldErrorProps(fieldId)

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId} className="text-sm font-medium">
          {t('editor.intervalName')}
        </label>
        <input
          id={fieldId}
          {...errorProps}
          required
          value={block.name}
          onChange={(event) =>
            // Another name is another exercise.
            onChange({ ...block, name: event.target.value, catalogId: undefined })
          }
          placeholder={t('editor.intervalNamePlaceholder')}
          className={inputField}
        />
        <FieldError fieldId={fieldId} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${block.id}-work-metric`} className="text-sm font-medium">
            {t('editor.metric')}
          </label>
          <select
            id={`${block.id}-work-metric`}
            value={block.work.metric}
            onChange={(event) =>
              onChange({
                ...block,
                work: { ...block.work, metric: event.target.value as 'time' | 'distance' },
              })
            }
            className={inputField}
          >
            {(['time', 'distance'] as const).map((metric) => (
              <option key={metric} value={metric}>
                {t(`metrics.${metric}`)}
              </option>
            ))}
          </select>
        </div>
        <NumberField
          id={`${block.id}-work-value`}
          label={t(`metrics.${block.work.metric}`)}
          value={block.work.value}
          min={1}
          max={MAX_TARGET_VALUE}
          onChange={(value) => onChange({ ...block, work: { ...block.work, value } })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-rounds`}
          label={t('editor.rounds')}
          value={block.rounds}
          min={1}
          max={MAX_SETS}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-rest`}
          label={t('editor.rest')}
          value={block.restSeconds}
          min={0}
          max={MAX_SECONDS}
          onChange={(restSeconds) => onChange({ ...block, restSeconds })}
        />
      </div>
    </>
  )
}

function AmrapBlockFields({
  block,
  onChange,
}: {
  block: AmrapBlock
  onChange: (next: AmrapBlock) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <NumberField
        id={`${block.id}-duration`}
        label={t('editor.duration')}
        value={block.durationSeconds}
        min={30}
        max={MAX_SECONDS}
        onChange={(durationSeconds) => onChange({ ...block, durationSeconds })}
      />
      <ExerciseListEditor
        exercises={block.exercises}
        blockId={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
        onSwap={(exerciseIndex, exerciseId) => {
          const next = swapBlockExercise(block, exerciseIndex, exerciseId)
          if (next.kind === 'amrap') {
            onChange(next)
          }
        }}
      />
    </>
  )
}

function EmomBlockFields({
  block,
  onChange,
}: {
  block: EmomBlock
  onChange: (next: EmomBlock) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-rounds`}
          label={t('editor.rounds')}
          value={block.rounds}
          min={1}
          max={MAX_SETS}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-every`}
          label={t('editor.everySeconds')}
          value={block.everySeconds}
          min={10}
          max={MAX_SECONDS}
          onChange={(everySeconds) => onChange({ ...block, everySeconds })}
        />
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        blockId={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
        onSwap={(exerciseIndex, exerciseId) => {
          const next = swapBlockExercise(block, exerciseIndex, exerciseId)
          if (next.kind === 'emom') {
            onChange(next)
          }
        }}
      />
    </>
  )
}

/** The numbers of a typed scheme such as "21, 15, 9", "21 15 9" or "21-15-9". */
function parseScheme(text: string): number[] {
  return (text.match(/\d+/g) ?? [])
    .map(Number)
    .filter(Number.isFinite)
    .map((step) => Math.min(step, MAX_TARGET_VALUE))
    .slice(0, MAX_SETS)
}

function LadderBlockFields({
  block,
  onChange,
}: {
  block: LadderBlock
  onChange: (next: LadderBlock) => void
}) {
  const { t } = useTranslation()
  const fieldId = schemeId(block.id)
  const errorProps = useFieldErrorProps(fieldId)
  const [draft, setDraft] = useState(block.scheme.join(', '))
  const [editing, setEditing] = useState(false)
  // Follow outside changes of the scheme, but never rewrite the text being typed.
  const shown = editing ? draft : block.scheme.join(', ')

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId} className="text-sm font-medium">
          {t('editor.scheme')}
        </label>
        <input
          id={fieldId}
          {...errorProps}
          value={shown}
          onFocus={() => {
            setDraft(block.scheme.join(', '))
            setEditing(true)
          }}
          onBlur={() => setEditing(false)}
          onChange={(event) => {
            setDraft(event.target.value)
            setEditing(true)
            onChange({ ...block, scheme: parseScheme(event.target.value) })
          }}
          placeholder="21, 15, 9"
          className={inputField}
        />
        <FieldError fieldId={fieldId} />
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        blockId={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
        onSwap={(exerciseIndex, exerciseId) => {
          const next = swapBlockExercise(block, exerciseIndex, exerciseId)
          if (next.kind === 'ladder') {
            onChange(next)
          }
        }}
      />
    </>
  )
}

function ForTimeBlockFields({
  block,
  onChange,
}: {
  block: ForTimeBlock
  onChange: (next: ForTimeBlock) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-rounds`}
          label={t('editor.rounds')}
          value={block.rounds}
          min={1}
          max={MAX_SETS}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <OptionalNumberField
          id={`${block.id}-cap`}
          label={t('editor.timeCap')}
          value={block.timeCapSeconds}
          max={MAX_SECONDS}
          onChange={(timeCapSeconds) => onChange({ ...block, timeCapSeconds })}
        />
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        blockId={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
        onSwap={(exerciseIndex, exerciseId) => {
          const next = swapBlockExercise(block, exerciseIndex, exerciseId)
          if (next.kind === 'forTime') {
            onChange(next)
          }
        }}
      />
    </>
  )
}

export function BlockFields({
  block,
  onChange,
}: {
  block: RoutineBlock
  onChange: (next: RoutineBlock) => void
}) {
  switch (block.kind) {
    case 'sets':
      return <SetsBlockFields block={block} onChange={onChange} />
    case 'circuit':
      return <CircuitBlockFields block={block} onChange={onChange} />
    case 'interval':
      return <IntervalBlockFields block={block} onChange={onChange} />
    case 'amrap':
      return <AmrapBlockFields block={block} onChange={onChange} />
    case 'emom':
      return <EmomBlockFields block={block} onChange={onChange} />
    case 'ladder':
      return <LadderBlockFields block={block} onChange={onChange} />
    case 'forTime':
      return <ForTimeBlockFields block={block} onChange={onChange} />
    default:
      return assertNever(block)
  }
}

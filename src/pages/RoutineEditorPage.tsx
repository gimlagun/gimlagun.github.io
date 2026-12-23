import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { DraftNotice } from '@/components/DraftNotice'
import { NumberInput } from '@/components/NumberInput'
import { useFormDraft } from '@/hooks/useFormDraft'
import { useRoutines } from '@/hooks/useRoutines'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseHasName, exerciseLoadKind, exerciseName } from '@/lib/exerciseRef'
import { isRoutineDraft } from '@/lib/formDrafts'
import { formatEstimate } from '@/lib/format'
import { metricOptions } from '@/lib/metrics'
import {
  assertNever,
  blockExercises,
  blockIsEmpty,
  blockKindIds,
  blockSpecs,
  createSetsBlock,
  routineEstimatedSeconds,
  type BlockKind,
} from '@/lib/blocks'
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
import { dangerButton, iconButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { toDisplayWeight, toKilograms } from '@/lib/units'

const blockLegendKeys: Record<BlockKind, string> = {
  sets: 'editor.exerciseLegend',
  circuit: 'editor.circuitLegend',
  interval: 'editor.intervalLegend',
  amrap: 'editor.amrapLegend',
  emom: 'editor.emomLegend',
  ladder: 'editor.ladderLegend',
  forTime: 'editor.forTimeLegend',
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <NumberInput
        id={id}
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isNaN(value) ? null : value}
        onValueChange={(next) => onChange(next ?? min ?? 0)}
        className={inputField}
      />
    </div>
  )
}

function ExerciseFields({
  exercise,
  idPrefix,
  onChange,
}: {
  exercise: Exercise
  idPrefix: string
  onChange: (exercise: Exercise) => void
}) {
  const { t, i18n } = useTranslation()
  const [catalogOpen, setCatalogOpen] = useState(false)
  const unit = useWeightUnit()
  const language = i18n.resolvedLanguage ?? i18n.language

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-name`} className="text-sm font-medium">
            {t('editor.exerciseName')}
          </label>
          <button
            type="button"
            onClick={() => setCatalogOpen(true)}
            className="text-xs font-semibold text-accent underline-offset-4 hover:underline"
          >
            {t('editor.chooseFromCatalog')}
          </button>
        </div>
        <input
          id={`${idPrefix}-name`}
          required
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

        <ExerciseCatalogPicker
          open={catalogOpen}
          onClose={() => setCatalogOpen(false)}
          onSelectCustom={(name) =>
            onChange({ ...exercise, ref: { source: 'custom', name, description: '' } })
          }
          onSelect={(catalogExercise) =>
            onChange({
              ...exercise,
              ref: catalogExerciseRef(catalogExercise.id),
              target: {
                ...exercise.target,
                metric: catalogExercise.metric,
                value: catalogExercise.defaultValue,
              },
              perSide: catalogExercise.perSide ?? false,
            })
          }
        />
      </div>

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
          label={t(`metrics.${exercise.target.metric}`)}
          value={exercise.target.value}
          min={exercise.target.metric === 'reps' ? 1 : 0}
          onChange={(value) => onChange({ ...exercise, target: { ...exercise.target, value } })}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-weight`} className="text-sm font-medium">
            {exerciseLoadKind(exercise.ref) === 'bodyweight'
              ? t('editor.addedWeight', { unit })
              : t('editor.weight', { unit })}
          </label>
          <NumberInput
            id={`${idPrefix}-weight`}
            min={0}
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
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={exercise.perSide}
          onChange={(event) => onChange({ ...exercise, perSide: event.target.checked })}
          className="size-4 accent-accent"
        />
        {t('editor.perSide')}
      </label>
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

  return (
    <>
      <ExerciseFields
        exercise={block.exercise}
        idPrefix={`${block.id}-exercise`}
        onChange={(exercise) => onChange({ ...block, exercise })}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField
          id={`${block.id}-sets`}
          label={t('editor.sets')}
          value={block.sets}
          min={1}
          onChange={(sets) => onChange({ ...block, sets })}
        />
        <NumberField
          id={`${block.id}-rest`}
          label={t('editor.rest')}
          value={block.restSeconds}
          min={0}
          onChange={(restSeconds) => onChange({ ...block, restSeconds })}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${block.id}-set-duration`} className="text-sm font-medium">
            {t('editor.setDuration')}
          </label>
          <NumberInput
            id={`${block.id}-set-duration`}
            inputMode="numeric"
            min={0}
            value={block.setDurationSeconds}
            onValueChange={(setDurationSeconds) => onChange({ ...block, setDurationSeconds })}
            className={inputField}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">{t('editor.warmup')}</span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...block,
                warmup: [...block.warmup, { value: block.exercise.target.value, weightKg: null }],
              })
            }
            className="text-xs font-semibold text-accent underline-offset-4 hover:underline"
          >
            {t('editor.addWarmup')}
          </button>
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
              <label htmlFor={`${block.id}-warmup-${index}-weight`} className="text-sm font-medium">
                {t('editor.weight', { unit })}
              </label>
              <NumberInput
                id={`${block.id}-warmup-${index}-weight`}
                min={0}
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
    </>
  )
}

function ExerciseListEditor({
  exercises,
  idPrefix,
  onChange,
}: {
  exercises: Exercise[]
  idPrefix: string
  onChange: (exercises: Exercise[]) => void
}) {
  const { t } = useTranslation()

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
              onClick={() => onChange(exercises.filter((item) => item.id !== exercise.id))}
              className={`${dangerButton} min-h-9 px-2 text-xs`}
            >
              {t('editor.removeExercise')}
            </button>
          </div>
          <ExerciseFields
            exercise={exercise}
            idPrefix={`${idPrefix}-${exercise.id}`}
            onChange={(next) =>
              onChange(exercises.map((item) => (item.id === exercise.id ? next : item)))
            }
          />
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...exercises, createExercise()])}
        className={`${secondaryButton} self-start`}
      >
        {t('editor.addExercise')}
      </button>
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
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-rest-exercises`}
          label={t('editor.restBetweenExercises')}
          value={block.restBetweenExercisesSeconds}
          min={0}
          onChange={(restBetweenExercisesSeconds) =>
            onChange({ ...block, restBetweenExercisesSeconds })
          }
        />
        <NumberField
          id={`${block.id}-rest-rounds`}
          label={t('editor.restBetweenRounds')}
          value={block.restBetweenRoundsSeconds}
          min={0}
          onChange={(restBetweenRoundsSeconds) => onChange({ ...block, restBetweenRoundsSeconds })}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${block.id}-round-duration`} className="text-sm font-medium">
            {t('editor.roundDuration')}
          </label>
          <NumberInput
            id={`${block.id}-round-duration`}
            inputMode="numeric"
            min={0}
            value={block.roundDurationSeconds}
            onValueChange={(roundDurationSeconds) => onChange({ ...block, roundDurationSeconds })}
            className={inputField}
          />
        </div>
      </div>

      <ExerciseListEditor
        exercises={block.exercises}
        idPrefix={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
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

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${block.id}-name`} className="text-sm font-medium">
          {t('editor.intervalName')}
        </label>
        <input
          id={`${block.id}-name`}
          required
          value={block.name}
          onChange={(event) => onChange({ ...block, name: event.target.value })}
          placeholder={t('editor.intervalNamePlaceholder')}
          className={inputField}
        />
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
          onChange={(value) => onChange({ ...block, work: { ...block.work, value } })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-rounds`}
          label={t('editor.rounds')}
          value={block.rounds}
          min={1}
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-rest`}
          label={t('editor.rest')}
          value={block.restSeconds}
          min={0}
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
        onChange={(durationSeconds) => onChange({ ...block, durationSeconds })}
      />
      <ExerciseListEditor
        exercises={block.exercises}
        idPrefix={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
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
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <NumberField
          id={`${block.id}-every`}
          label={t('editor.everySeconds')}
          value={block.everySeconds}
          min={10}
          onChange={(everySeconds) => onChange({ ...block, everySeconds })}
        />
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        idPrefix={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
      />
    </>
  )
}

function LadderBlockFields({
  block,
  onChange,
}: {
  block: LadderBlock
  onChange: (next: LadderBlock) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${block.id}-scheme`} className="text-sm font-medium">
          {t('editor.scheme')}
        </label>
        <input
          id={`${block.id}-scheme`}
          value={block.scheme.join(', ')}
          onChange={(event) =>
            onChange({
              ...block,
              scheme: event.target.value
                .split(/[^0-9]+/)
                .filter(Boolean)
                .map(Number),
            })
          }
          placeholder="21, 15, 9"
          className={inputField}
        />
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        idPrefix={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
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
          onChange={(rounds) => onChange({ ...block, rounds })}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${block.id}-cap`} className="text-sm font-medium">
            {t('editor.timeCap')}
          </label>
          <NumberInput
            id={`${block.id}-cap`}
            inputMode="numeric"
            min={0}
            value={block.timeCapSeconds}
            onValueChange={(timeCapSeconds) => onChange({ ...block, timeCapSeconds })}
            className={inputField}
          />
        </div>
      </div>
      <ExerciseListEditor
        exercises={block.exercises}
        idPrefix={block.id}
        onChange={(exercises) => onChange({ ...block, exercises })}
      />
    </>
  )
}

function BlockFields({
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

function sanitizeExercise(exercise: Exercise): Exercise {
  const ref =
    exercise.ref.source === 'catalog'
      ? { ...exercise.ref, name: exercise.ref.name?.trim() || null }
      : {
          ...exercise.ref,
          name: exercise.ref.name.trim(),
          description: exercise.ref.description.trim(),
        }

  return {
    ...exercise,
    ref,
    perSide: exercise.perSide === true,
    target: {
      ...exercise.target,
      value:
        exercise.target.metric === 'reps'
          ? Math.max(1, exercise.target.value || 1)
          : Math.max(0, exercise.target.value || 0),
    },
  }
}

function sanitizeBlock(block: RoutineBlock): RoutineBlock {
  if (block.kind === 'sets') {
    return {
      ...block,
      exercise: sanitizeExercise(block.exercise),
      sets: Math.max(1, block.sets || 1),
      restSeconds: Math.max(0, block.restSeconds || 0),
      setDurationSeconds:
        block.setDurationSeconds && block.setDurationSeconds > 0 ? block.setDurationSeconds : null,
    }
  }

  if (block.kind === 'interval') {
    return {
      ...block,
      name: block.name.trim(),
      rounds: Math.max(1, block.rounds || 1),
      work: { metric: block.work.metric, value: Math.max(1, block.work.value || 1) },
      restSeconds: Math.max(0, block.restSeconds || 0),
    }
  }

  if (block.kind === 'amrap') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      durationSeconds: Math.max(30, block.durationSeconds || 30),
    }
  }

  if (block.kind === 'emom') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      everySeconds: Math.max(10, block.everySeconds || 10),
    }
  }

  if (block.kind === 'ladder') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      scheme: block.scheme.map((value) => Math.max(1, value || 1)),
    }
  }

  if (block.kind === 'forTime') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      timeCapSeconds:
        block.timeCapSeconds && block.timeCapSeconds > 0 ? block.timeCapSeconds : null,
    }
  }

  if (block.kind === 'circuit') {
    return {
      ...block,
      exercises: block.exercises.map(sanitizeExercise),
      rounds: Math.max(1, block.rounds || 1),
      restBetweenExercisesSeconds: Math.max(0, block.restBetweenExercisesSeconds || 0),
      restBetweenRoundsSeconds: Math.max(0, block.restBetweenRoundsSeconds || 0),
      roundDurationSeconds:
        block.roundDurationSeconds && block.roundDurationSeconds > 0
          ? block.roundDurationSeconds
          : null,
    }
  }

  return assertNever(block)
}

export function RoutineEditorPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routineId } = useParams()
  const navigate = useNavigate()
  const { getRoutine, createRoutine, updateRoutine } = useRoutines()

  const existing = routineId ? getRoutine(routineId) : undefined

  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [blocks, setBlocks] = useState<RoutineBlock[]>(
    existing && existing.blocks.length > 0 ? existing.blocks : [createSetsBlock()],
  )
  const [error, setError] = useState<string | null>(null)
  const [newBlockKind, setNewBlockKind] = useState<BlockKind>('sets')
  const [removedBlock, setRemovedBlock] = useState<{ block: RoutineBlock; index: number } | null>(
    null,
  )

  const draft = useFormDraft({
    key: `routine:${routineId ?? 'new'}`,
    value: { name, description, blocks },
    isDraft: isRoutineDraft,
  })
  const { dirty } = draft

  useEffect(() => {
    if (!dirty) {
      return
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (!removedBlock) {
      return
    }

    const timeout = window.setTimeout(() => setRemovedBlock(null), 8000)
    return () => window.clearTimeout(timeout)
  }, [removedBlock])

  if (routineId && !existing) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('editor.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('editor.backToRoutines')}
        </Link>
      </div>
    )
  }

  function restoreDraft() {
    if (!draft.offer || (dirty && !window.confirm(t('editor.unsavedConfirm')))) {
      return
    }

    setName(draft.offer.name)
    setDescription(draft.offer.description)
    setBlocks(draft.offer.blocks)
    setRemovedBlock(null)
    setError(null)
    draft.dismissOffer()
  }

  function replaceBlock(next: RoutineBlock) {
    setBlocks((previous) => previous.map((block) => (block.id === next.id ? next : block)))
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((previous) => {
      const target = index + direction
      if (target < 0 || target >= previous.length) {
        return previous
      }

      const next = [...previous]
      const current = next[index]
      const other = next[target]
      if (!current || !other) {
        return previous
      }

      next[index] = other
      next[target] = current
      return next
    })
  }

  function addBlock() {
    setBlocks((previous) => [...previous, blockSpecs[newBlockKind].create()])
  }

  function removeBlock(block: RoutineBlock) {
    const index = blocks.findIndex((item) => item.id === block.id)
    if (index === -1) {
      return
    }

    setRemovedBlock({ block, index })
    setBlocks((previous) => previous.filter((item) => item.id !== block.id))
  }

  function undoRemove() {
    if (!removedBlock) {
      return
    }

    setBlocks((previous) => {
      const next = [...previous]
      next.splice(removedBlock.index, 0, removedBlock.block)
      return next
    })
    setRemovedBlock(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) {
      setError(t('editor.errorName'))
      return
    }
    if (blocks.length === 0 || blocks.some(blockIsEmpty)) {
      setError(t('editor.errorExercises'))
      return
    }
    if (blocks.some((block) => block.kind === 'interval' && !block.name.trim())) {
      setError(t('editor.errorIntervalName'))
      return
    }
    if (blocks.some((block) => block.kind === 'ladder' && block.scheme.length === 0)) {
      setError(t('editor.errorScheme'))
      return
    }
    if (
      blocks.some(
        (block) =>
          block.kind !== 'interval' &&
          blockExercises(block).some((exercise) => !exerciseHasName(exercise.ref, language)),
      )
    ) {
      setError(t('editor.errorExerciseName'))
      return
    }

    const input = {
      name: name.trim(),
      description: description.trim(),
      blocks: blocks.map(sanitizeBlock),
    }

    if (existing) {
      updateRoutine(existing.id, input)
    } else {
      createRoutine(input)
    }

    draft.clear()
    navigate('/routines')
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-3xl flex-col gap-8 pb-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {existing ? t('editor.editTitle') : t('editor.newTitle')}
      </h1>

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={restoreDraft}
        onDiscard={draft.dismissOffer}
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="routine-name" className="text-sm font-medium">
            {t('editor.routineName')}
          </label>
          <input
            id="routine-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('editor.routineNamePlaceholder')}
            className={inputField}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="routine-description" className="text-sm font-medium">
            {t('editor.description')}
          </label>
          <textarea
            id="routine-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t('editor.descriptionPlaceholder')}
            className={`${inputField} min-h-20 py-3`}
          />
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">{t('editor.exercisesHeading')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="block-type" className="sr-only">
              {t('editor.blockType')}
            </label>
            <select
              id="block-type"
              value={newBlockKind}
              onChange={(event) => setNewBlockKind(event.target.value as BlockKind)}
              className={`${inputField} w-auto`}
            >
              {blockKindIds.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`editor.blockKinds.${kind}`)}
                </option>
              ))}
            </select>
            <button type="button" onClick={addBlock} className={secondaryButton}>
              {t('editor.addBlock')}
            </button>
          </div>
        </div>

        <p className="text-xs font-medium text-ink-muted">
          {t('routines.estimatedTime')}: {formatEstimate(routineEstimatedSeconds({ blocks }))}
        </p>

        {removedBlock ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-2 text-sm"
          >
            <span className="text-ink-muted">{t('editor.blockRemoved')}</span>
            <button
              type="button"
              onClick={undoRemove}
              className="font-semibold text-accent underline-offset-4 hover:underline"
            >
              {t('editor.undo')}
            </button>
          </div>
        ) : null}

        {blocks.map((block, index) => (
          <fieldset
            key={block.id}
            className="rounded-2xl border border-line bg-surface-raised p-4 sm:p-5"
          >
            <legend className="px-1 text-xs font-semibold text-ink-muted">
              {t(blockLegendKeys[block.kind], { number: index + 1 })}
            </legend>

            <div className="flex flex-col gap-4">
              <BlockFields block={block} onChange={replaceBlock} />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => removeBlock(block)} className={dangerButton}>
                  {t('editor.removeBlock')}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveBlock(index, -1)}
                    disabled={index === 0}
                    aria-label={t('editor.moveUp')}
                    className={iconButton}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(index, 1)}
                    disabled={index === blocks.length - 1}
                    aria-label={t('editor.moveDown')}
                    className={iconButton}
                  >
                    ↓
                  </button>
                </div>
              </div>
            </div>
          </fieldset>
        ))}
      </section>

      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}

      <div
        data-bottom-bar
        className="tall:sticky bottom-(--bottom-nav) z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <button type="submit" className={primaryButton}>
          {t('editor.save')}
        </button>
        <Link
          to="/routines"
          onClick={(event) => {
            if (!dirty) {
              return
            }

            if (window.confirm(t('editor.unsavedConfirm'))) {
              draft.clear()
            } else {
              event.preventDefault()
            }
          }}
          className={secondaryButton}
        >
          {t('common.cancel')}
        </Link>
      </div>
    </form>
  )
}

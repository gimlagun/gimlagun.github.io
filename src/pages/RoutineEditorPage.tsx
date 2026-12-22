import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ExerciseCatalogPicker } from '../components/ExerciseCatalogPicker'
import { localizedText } from '../data/exercises'
import { useRoutines } from '../hooks/useRoutines'
import { useWeightUnit } from '../hooks/useWeightUnit'
import { metricOptions } from '../lib/metrics'
import {
  blockExercises,
  blockIsEmpty,
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createExercise,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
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
} from '../lib/routines'
import { dangerButton, iconButton, inputField, primaryButton, secondaryButton } from '../lib/styles'
import { toDisplayWeight, toKilograms } from '../lib/units'

const blockFactories = {
  sets: createSetsBlock,
  circuit: createCircuitBlock,
  interval: createIntervalBlock,
  amrap: createAmrapBlock,
  emom: createEmomBlock,
  ladder: createLadderBlock,
  forTime: createForTimeBlock,
} as const

type BlockKind = keyof typeof blockFactories

function NumberField({
  id,
  label,
  value,
  min,
  step,
  onChange,
}: {
  id: string
  label: string
  value: number
  min?: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        step={step}
        value={Number.isNaN(value) ? '' : value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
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
          value={exercise.name}
          onChange={(event) => onChange({ ...exercise, name: event.target.value, catalogId: null })}
          placeholder={t('editor.exerciseNamePlaceholder')}
          className={inputField}
        />

        <ExerciseCatalogPicker
          open={catalogOpen}
          onClose={() => setCatalogOpen(false)}
          onSelect={(catalogExercise) =>
            onChange({
              ...exercise,
              name: localizedText(catalogExercise.name, language),
              description: localizedText(catalogExercise.description, language),
              catalogId: catalogExercise.id,
              target: {
                ...exercise.target,
                metric: catalogExercise.metric,
                value: catalogExercise.defaultValue,
              },
            })
          }
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-description`} className="text-sm font-medium">
          {t('editor.exerciseDescription')}
        </label>
        <textarea
          id={`${idPrefix}-description`}
          rows={2}
          value={exercise.description}
          onChange={(event) => onChange({ ...exercise, description: event.target.value })}
          placeholder={t('editor.exerciseDescriptionPlaceholder')}
          className={`${inputField} min-h-16 py-3`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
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
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${idPrefix}-weight`} className="text-sm font-medium">
          {t('editor.weight', { unit })}
        </label>
        <input
          id={`${idPrefix}-weight`}
          type="number"
          inputMode="decimal"
          min={0}
          step={unit === 'kg' ? 0.5 : 1}
          value={toDisplayWeight(exercise.target.weightKg, unit) ?? ''}
          onChange={(event) => {
            const parsed = Number.parseFloat(event.target.value)
            onChange({
              ...exercise,
              target: {
                ...exercise.target,
                weightKg: Number.isNaN(parsed) ? null : toKilograms(parsed, unit),
              },
            })
          }}
          className={inputField}
        />
      </div>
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

  return (
    <>
      <ExerciseFields
        exercise={block.exercise}
        idPrefix={`${block.id}-exercise`}
        onChange={(exercise) => onChange({ ...block, exercise })}
      />

      <div className="grid grid-cols-2 gap-3">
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
          step={5}
          onChange={(restSeconds) => onChange({ ...block, restSeconds })}
        />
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
      <div className="grid grid-cols-3 gap-3">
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
          step={5}
          onChange={(restBetweenExercisesSeconds) =>
            onChange({ ...block, restBetweenExercisesSeconds })
          }
        />
        <NumberField
          id={`${block.id}-rest-rounds`}
          label={t('editor.restBetweenRounds')}
          value={block.restBetweenRoundsSeconds}
          min={0}
          step={5}
          onChange={(restBetweenRoundsSeconds) => onChange({ ...block, restBetweenRoundsSeconds })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${block.id}-round-duration`} className="text-sm font-medium">
          {t('editor.roundDuration')}
        </label>
        <input
          id={`${block.id}-round-duration`}
          type="number"
          inputMode="numeric"
          min={0}
          step={15}
          value={block.roundDurationSeconds ?? ''}
          onChange={(event) => {
            const parsed = Number.parseInt(event.target.value, 10)
            onChange({
              ...block,
              roundDurationSeconds: Number.isNaN(parsed) ? null : Math.max(0, parsed),
            })
          }}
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
          step={5}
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
        step={30}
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
          step={5}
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
          <input
            id={`${block.id}-cap`}
            type="number"
            inputMode="numeric"
            min={0}
            step={30}
            value={block.timeCapSeconds ?? ''}
            onChange={(event) => {
              const parsed = Number.parseInt(event.target.value, 10)
              onChange({
                ...block,
                timeCapSeconds: Number.isNaN(parsed) ? null : Math.max(0, parsed),
              })
            }}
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

function sanitizeExercise(exercise: Exercise): Exercise {
  return {
    ...exercise,
    name: exercise.name.trim(),
    description: exercise.description.trim(),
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

export function RoutineEditorPage() {
  const { t } = useTranslation()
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

  const snapshotRef = useRef<string | null>(null)
  if (snapshotRef.current === null) {
    snapshotRef.current = JSON.stringify({ name, description, blocks })
  }
  const dirty = snapshotRef.current !== JSON.stringify({ name, description, blocks })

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
        <Link to="/" className={primaryButton}>
          {t('editor.backToRoutines')}
        </Link>
      </div>
    )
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
      next[index] = next[target]
      next[target] = current
      return next
    })
  }

  function addBlock() {
    setBlocks((previous) => [...previous, blockFactories[newBlockKind]()])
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
          blockExercises(block).some((exercise) => !exercise.name.trim()),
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

    navigate('/')
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-8 pb-6">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {existing ? t('editor.editTitle') : t('editor.newTitle')}
      </h1>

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
              {(Object.keys(blockFactories) as BlockKind[]).map((kind) => (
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
              {block.kind === 'sets' && t('editor.exerciseLegend', { number: index + 1 })}
              {block.kind === 'circuit' && t('editor.circuitLegend', { number: index + 1 })}
              {block.kind === 'interval' && t('editor.intervalLegend', { number: index + 1 })}
              {block.kind === 'amrap' && t('editor.amrapLegend', { number: index + 1 })}
              {block.kind === 'emom' && t('editor.emomLegend', { number: index + 1 })}
              {block.kind === 'ladder' && t('editor.ladderLegend', { number: index + 1 })}
              {block.kind === 'forTime' && t('editor.forTimeLegend', { number: index + 1 })}
            </legend>

            <div className="flex flex-col gap-4">
              {block.kind === 'sets' ? (
                <SetsBlockFields block={block} onChange={replaceBlock} />
              ) : block.kind === 'circuit' ? (
                <CircuitBlockFields block={block} onChange={replaceBlock} />
              ) : block.kind === 'interval' ? (
                <IntervalBlockFields block={block} onChange={replaceBlock} />
              ) : block.kind === 'amrap' ? (
                <AmrapBlockFields block={block} onChange={replaceBlock} />
              ) : block.kind === 'emom' ? (
                <EmomBlockFields block={block} onChange={replaceBlock} />
              ) : block.kind === 'ladder' ? (
                <LadderBlockFields block={block} onChange={replaceBlock} />
              ) : (
                <ForTimeBlockFields block={block} onChange={replaceBlock} />
              )}

              <div className="flex items-center justify-between gap-2">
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

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <button type="submit" className={primaryButton}>
          {t('editor.save')}
        </button>
        <Link
          to="/"
          onClick={(event) => {
            if (dirty && !window.confirm(t('editor.unsavedConfirm'))) {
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

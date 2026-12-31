import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Block } from '@/lib/blockModel'
import { targetForRound } from '@/lib/blockHelpers'
import { blockPreset } from '@/lib/blockPreset'
import {
  blockOptionsInUse,
  intervalWork,
  numberFor,
  schemeOf,
  setsRest,
  swapBlockExercise,
  withIntervalWork,
  withNumber,
  withScheme,
  withSetsRest,
  type IntervalWork,
} from '@/lib/editorBlock'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE } from '@/lib/limits'
import { formatAmount } from '@/lib/metrics'
import { inputField } from '@/lib/styles'
import { useFieldErrorProps } from './editorContext'
import { CircuitFields } from './CircuitFields'
import { ExerciseFields } from './ExerciseFields'
import { ExerciseListEditor } from './ExerciseListEditor'
import { FieldError, NumberField, OptionalNumberField, ReadOnlyAmount } from './fields'
import { RepeatFields } from './RepeatFields'
import { SetsFields } from './SetsFields'
import { useRounds } from './useRounds'

/** One effort by time or distance, repeated with rest in between. */
function IntervalFields({ block, onChange }: { block: Block; onChange: (next: Block) => void }) {
  const { t } = useTranslation()
  const { format } = block
  const setRounds = useRounds(block, onChange)
  const [exercise] = block.exercises
  if (!exercise || (format.kind !== 'timed' && format.kind !== 'untilDone')) {
    return <ExerciseListEditor block={block} onChange={onChange} />
  }

  const work = intervalWork(block)
  const first = targetForRound(exercise, 0)
  const rest = setsRest(format)
  const distance =
    typeof first.value === 'number' && exercise.targets.length === 1 ? first.value : null

  return (
    <>
      <ExerciseFields
        block={block}
        exercise={exercise}
        idPrefix={`${block.id}-${exercise.id}`}
        fields="none"
        onChange={(next) => onChange({ ...block, exercises: [next] })}
        onSwap={(exerciseId) => onChange(swapBlockExercise(block, 0, exerciseId))}
        options={<RepeatFields block={block} onChange={onChange} />}
        optionsInUse={blockOptionsInUse(block)}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${block.id}-work-metric`} className="text-detail font-medium">
              {t('editor.metric')}
            </label>
            <select
              id={`${block.id}-work-metric`}
              value={work}
              onChange={(event) =>
                onChange(
                  withIntervalWork(block, event.target.value === 'distance' ? 'distance' : 'time'),
                )
              }
              className={inputField}
            >
              {(['time', 'distance'] as const satisfies readonly IntervalWork[]).map((metric) => (
                <option key={metric} value={metric}>
                  {t(`metrics.${metric}`)}
                </option>
              ))}
            </select>
          </div>
          {format.kind === 'timed' ? (
            <NumberField
              id={`${block.id}-work-value`}
              label={t('editor.workSeconds')}
              value={format.workSeconds}
              min={1}
              max={MAX_SECONDS}
              onChange={(workSeconds) => onChange({ ...block, format: { ...format, workSeconds } })}
            />
          ) : distance !== null ? (
            <NumberField
              id={`${block.id}-work-value`}
              label={t('metrics.distance')}
              value={distance}
              min={1}
              max={MAX_TARGET_VALUE}
              onChange={(value) =>
                onChange({
                  ...block,
                  exercises: [{ ...exercise, targets: [{ ...first, value }] }],
                })
              }
            />
          ) : (
            <ReadOnlyAmount
              id={`${block.id}-work-value`}
              label={t('metrics.distance')}
              text={exercise.targets
                .map((target) => formatAmount(target.metric, target.value))
                .join(' · ')}
              action={t(exercise.targets.length > 1 ? 'editor.sameEveryRound' : 'editor.useNumber')}
              onAction={() => onChange({ ...block, exercises: [withNumber(exercise)] })}
            />
          )}
          <FieldError fieldId={`${block.id}-work-value`} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id={`${block.id}-rounds`}
            label={t('editor.rounds')}
            value={format.rounds}
            min={1}
            max={MAX_SETS}
            onChange={setRounds}
          />
          <NumberField
            id={`${block.id}-rest`}
            label={t('editor.rest')}
            value={rest}
            min={0}
            max={MAX_SECONDS}
            onChange={(seconds) => onChange({ ...block, format: withSetsRest(format, seconds) })}
          />
        </div>
      </ExerciseFields>
    </>
  )
}

function AmrapFields({ block, onChange }: { block: Block; onChange: (next: Block) => void }) {
  const { t } = useTranslation()
  const { format } = block

  return (
    <>
      {format.kind === 'amrap' ? (
        <NumberField
          id={`${block.id}-duration`}
          label={t('editor.duration')}
          value={format.seconds}
          min={30}
          max={MAX_SECONDS}
          onChange={(seconds) => onChange({ ...block, format: { ...format, seconds } })}
        />
      ) : null}
      <ExerciseListEditor block={block} onChange={onChange} repeat />
    </>
  )
}

function ForTimeFields({ block, onChange }: { block: Block; onChange: (next: Block) => void }) {
  const { t } = useTranslation()
  const { format } = block
  const setRounds = useRounds(block, onChange)

  return (
    <>
      {format.kind === 'forTime' ? (
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            id={`${block.id}-rounds`}
            label={t('editor.rounds')}
            value={format.rounds}
            min={1}
            max={MAX_SETS}
            onChange={setRounds}
          />
          <OptionalNumberField
            id={`${block.id}-cap`}
            label={t('editor.timeCap')}
            value={format.capSeconds}
            max={MAX_SECONDS}
            onChange={(capSeconds) => onChange({ ...block, format: { ...format, capSeconds } })}
          />
        </div>
      ) : null}
      <ExerciseListEditor block={block} onChange={onChange} />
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

/** The reps change every round, such as 21, 15, 9. */
function LadderFields({ block, onChange }: { block: Block; onChange: (next: Block) => void }) {
  const { t } = useTranslation()
  const { format } = block
  const fieldId = `${block.id}-scheme`
  const errorProps = useFieldErrorProps(fieldId)
  const ladder = block.exercises.find((exercise) => exercise.targets.length > 1)
  const scheme = ladder ? schemeOf(ladder) : null
  const stored = scheme?.join(', ') ?? ''
  const [draft, setDraft] = useState(stored)
  const [editing, setEditing] = useState(false)
  // Follow outside changes of the scheme, but never rewrite the text being typed.
  const shown = editing ? draft : stored

  return (
    <>
      {format.kind === 'forTime' && ladder ? (
        <div className="flex flex-col gap-1.5">
          {scheme ? (
            <>
              <label htmlFor={fieldId} className="text-detail font-medium">
                {t('editor.scheme')}
              </label>
              <input
                id={fieldId}
                {...errorProps}
                value={shown}
                onFocus={() => {
                  setDraft(stored)
                  setEditing(true)
                }}
                onBlur={() => setEditing(false)}
                onChange={(event) => {
                  setDraft(event.target.value)
                  setEditing(true)
                  const next = parseScheme(event.target.value)
                  // Fewer than two rounds is no ladder: wait for more numbers.
                  if (next.length >= 2) {
                    onChange({
                      ...block,
                      format: { ...format, rounds: next.length },
                      exercises: withScheme(block.exercises, next),
                    })
                  }
                }}
                placeholder="21, 15, 9"
                className={inputField}
              />
            </>
          ) : (
            <ReadOnlyAmount
              id={fieldId}
              label={t('editor.scheme')}
              text={ladder.targets
                .map((target) => formatAmount(target.metric, target.value))
                .join(' · ')}
              action={t('editor.useNumber')}
              onAction={() => {
                const next = ladder.targets.map((target) =>
                  numberFor(ladder, target.metric, target.value),
                )
                onChange({ ...block, exercises: withScheme(block.exercises, next) })
              }}
            />
          )}
          <FieldError fieldId={fieldId} />
        </div>
      ) : null}
      <ExerciseListEditor block={block} onChange={onChange} fields="weight" />
    </>
  )
}

/** The fields of a block, by what it is called: the format's own numbers, and its exercises. */
export function BlockFields({
  block,
  onChange,
}: {
  block: Block
  onChange: (next: Block) => void
}) {
  const preset = blockPreset(block)
  switch (block.format.kind) {
    case 'amrap':
      return <AmrapFields block={block} onChange={onChange} />
    case 'forTime':
      return preset === 'ladder' ? (
        <LadderFields block={block} onChange={onChange} />
      ) : (
        <ForTimeFields block={block} onChange={onChange} />
      )
    default:
      if (block.exercises.length > 1) {
        return <CircuitFields block={block} onChange={onChange} />
      }
      return preset === 'interval' ? (
        <IntervalFields block={block} onChange={onChange} />
      ) : (
        <SetsFields block={block} onChange={onChange} />
      )
  }
}

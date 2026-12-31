import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Block, Exercise } from '@/lib/blockModel'
import { createExercise, createTarget } from '@/lib/blockHelpers'
import { blockOptionsInUse, swapBlockExercise } from '@/lib/editorBlock'
import { exerciseName } from '@/lib/exerciseRef'
import { addExerciseId } from '@/lib/routineForm'
import { dangerButton, secondaryButton } from '@/lib/styles'
import { useEditor, useFieldErrorProps } from './editorContext'
import { ExerciseFields, type TargetFields } from './ExerciseFields'
import { FieldError, MoreOptions } from './fields'
import { RepeatFields } from './RepeatFields'

/** The exercises of a block that has several, or none yet. */
export function ExerciseListEditor({
  block,
  onChange,
  fields,
  extra,
  repeat = false,
}: {
  block: Block
  onChange: (block: Block) => void
  fields?: TargetFields
  /** More fields of one exercise, such as its own work time. */
  extra?: (exercise: Exercise) => ReactNode
  /** Offers to repeat the whole block: with the options of the exercise when it is the only one. */
  repeat?: boolean
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { removeExercise } = useEditor()
  const { exercises, id: blockId } = block
  const addErrorProps = useFieldErrorProps(addExerciseId(blockId))
  const alone = exercises.length === 1
  const setExercises = (next: Exercise[]) => onChange({ ...block, exercises: next })

  return (
    <div className="flex flex-col gap-2">
      {exercises.map((exercise, index) => (
        <div key={exercise.id} className="rounded-xl border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-detail font-semibold text-ink-muted">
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
              className={`${dangerButton} px-2 text-detail`}
            >
              {t('editor.removeExercise')}
            </button>
          </div>
          <ExerciseFields
            block={block}
            exercise={exercise}
            idPrefix={`${blockId}-${exercise.id}`}
            fields={fields}
            onChange={(next) =>
              setExercises(exercises.map((item) => (item.id === exercise.id ? next : item)))
            }
            onSwap={(exerciseId) => onChange(swapBlockExercise(block, index, exerciseId))}
            options={
              repeat && alone ? <RepeatFields block={block} onChange={onChange} /> : undefined
            }
            optionsInUse={repeat && alone && blockOptionsInUse(block)}
          >
            {extra?.(exercise)}
          </ExerciseFields>
        </div>
      ))}

      {repeat && !alone && exercises.length > 0 ? (
        <MoreOptions inUse={blockOptionsInUse(block)}>
          <RepeatFields block={block} onChange={onChange} />
        </MoreOptions>
      ) : null}

      <button
        id={addExerciseId(blockId)}
        type="button"
        onClick={() => setExercises([...exercises, newExercise(block)])}
        {...addErrorProps}
        className={`${secondaryButton} self-start`}
      >
        {t('editor.addExercise')}
      </button>
      <FieldError fieldId={addExerciseId(blockId)} />
    </div>
  )
}

/** A blank exercise that fits the block: in a ladder, with the same amounts in every round. */
function newExercise(block: Block): Exercise {
  const ladder =
    block.format.kind === 'forTime'
      ? block.exercises.find((exercise) => exercise.targets.length > 1)
      : undefined
  return createExercise(
    ladder
      ? {
          targets: ladder.targets.map((target) =>
            createTarget({ metric: target.metric, value: target.value }),
          ),
        }
      : {},
  )
}

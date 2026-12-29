import { useTranslation } from 'react-i18next'
import type { Block } from '@/lib/blockModel'
import { restAfterRound } from '@/lib/blockHelpers'
import { blockPreset } from '@/lib/blockPreset'
import { withRounds } from '@/lib/blockRounds'
import { withOwnPace, withRoundClock } from '@/lib/editorBlock'
import { MAX_SECONDS, MAX_SETS } from '@/lib/limits'
import { ExerciseListEditor } from './ExerciseListEditor'
import { LinkButton, NumberField, OptionalNumberField } from './fields'

/** Several exercises in a row, repeated for rounds: at the user's pace, or by the clock. */
export function CircuitFields({
  block,
  onChange,
}: {
  block: Block
  onChange: (next: Block) => void
}) {
  const { t } = useTranslation()
  const { format } = block
  if (format.kind === 'amrap' || format.kind === 'forTime') {
    return <ExerciseListEditor block={block} onChange={onChange} />
  }

  const rounds = (
    <NumberField
      id={`${block.id}-rounds`}
      label={t('editor.rounds')}
      value={format.rounds}
      min={1}
      max={MAX_SETS}
      onChange={(next) => onChange(withRounds(block, next))}
    />
  )

  if (format.kind === 'untilDone') {
    return (
      <>
        <div className="grid grid-cols-2 gap-3">
          {rounds}
          <NumberField
            id={`${block.id}-rest-exercises`}
            label={t('editor.restBetweenExercises')}
            value={format.restBetweenExercises}
            min={0}
            max={MAX_SECONDS}
            onChange={(restBetweenExercises) =>
              onChange({ ...block, format: { ...format, restBetweenExercises } })
            }
          />
          <NumberField
            id={`${block.id}-rest-rounds`}
            label={t('editor.restBetweenRounds')}
            value={format.restBetweenRounds}
            min={0}
            max={MAX_SECONDS}
            onChange={(restBetweenRounds) =>
              onChange({ ...block, format: { ...format, restBetweenRounds } })
            }
          />
        </div>
        <LinkButton onClick={() => onChange(withRoundClock(block))}>
          {t('editor.timeEachRound')}
        </LinkButton>
        <ExerciseListEditor block={block} onChange={onChange} />
      </>
    )
  }

  if (format.kind === 'every') {
    return (
      <>
        <div className="grid grid-cols-2 gap-3">
          {rounds}
          <NumberField
            id={`${block.id}-every`}
            label={t(
              format.per === 'round' && blockPreset(block) === 'circuit'
                ? 'editor.roundDuration'
                : 'editor.everySeconds',
            )}
            value={format.seconds}
            min={10}
            max={MAX_SECONDS}
            onChange={(seconds) => onChange({ ...block, format: { ...format, seconds } })}
          />
          <NumberField
            id={`${block.id}-rest-rounds`}
            label={t('editor.restBetweenRounds')}
            value={format.restBetweenRounds}
            min={0}
            max={MAX_SECONDS}
            onChange={(restBetweenRounds) =>
              onChange({ ...block, format: { ...format, restBetweenRounds } })
            }
          />
        </div>
        <LinkButton onClick={() => onChange(withOwnPace(block))}>{t('editor.ownPace')}</LinkButton>
        <ExerciseListEditor block={block} onChange={onChange} />
      </>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {rounds}
        <NumberField
          id={`${block.id}-work`}
          label={t('editor.workSeconds')}
          value={format.workSeconds}
          min={1}
          max={MAX_SECONDS}
          onChange={(workSeconds) => onChange({ ...block, format: { ...format, workSeconds } })}
        />
        <NumberField
          id={`${block.id}-rest-exercises`}
          label={t('editor.restBetweenExercises')}
          value={format.restSeconds}
          min={0}
          max={MAX_SECONDS}
          onChange={(restSeconds) => onChange({ ...block, format: { ...format, restSeconds } })}
        />
        <NumberField
          id={`${block.id}-rest-rounds`}
          label={t('editor.restBetweenRounds')}
          value={restAfterRound(format)}
          min={0}
          max={MAX_SECONDS}
          onChange={(restBetweenRounds) =>
            onChange({ ...block, format: { ...format, restBetweenRounds } })
          }
        />
      </div>
      <ExerciseListEditor
        block={block}
        onChange={onChange}
        extra={(exercise) => (
          <OptionalNumberField
            id={`${block.id}-${exercise.id}-work`}
            label={t('editor.stationWork')}
            value={exercise.workSeconds}
            max={MAX_SECONDS}
            onChange={(workSeconds) =>
              onChange({
                ...block,
                exercises: block.exercises.map((item) =>
                  item.id === exercise.id ? { ...item, workSeconds } : item,
                ),
              })
            }
          />
        )}
      />
    </>
  )
}

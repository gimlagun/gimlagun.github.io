import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Block } from '@/lib/blockModel'
import {
  blockOptionsInUse,
  setsRest,
  swapBlockExercise,
  withRestMode,
  withSetsRest,
  type RestMode,
} from '@/lib/editorBlock'
import { MAX_SECONDS, MAX_SETS } from '@/lib/limits'
import { inputField } from '@/lib/styles'
import { ExerciseFields } from './ExerciseFields'
import { ExerciseListEditor } from './ExerciseListEditor'
import { NumberField } from './fields'
import { RepeatFields } from './RepeatFields'
import { useRounds } from './useRounds'

/** The sets of one exercise: how many, and how it rests between them. */
export function SetsFields({ block, onChange }: { block: Block; onChange: (next: Block) => void }) {
  const { t } = useTranslation()
  const { format } = block
  const setRounds = useRounds(block, onChange)
  const [exercise] = block.exercises
  // A rest on top of the clock of each set is rare: it shows when the block came with one.
  const [extraRest] = useState(format.kind === 'every' && format.restBetweenRounds > 0)
  if (!exercise || format.kind === 'amrap' || format.kind === 'forTime') {
    return <ExerciseListEditor block={block} onChange={onChange} />
  }

  const restField = (
    <NumberField
      id={`${block.id}-rest`}
      label={t(format.kind === 'timed' ? 'editor.rest' : 'editor.restAfterSet')}
      value={setsRest(format)}
      min={0}
      max={MAX_SECONDS}
      onChange={(seconds) => onChange({ ...block, format: withSetsRest(format, seconds) })}
    />
  )
  const mode: RestMode = format.kind === 'every' ? 'every' : 'rest'

  return (
    <ExerciseFields
      block={block}
      exercise={exercise}
      idPrefix={`${block.id}-${exercise.id}`}
      warmup
      options={<RepeatFields block={block} onChange={onChange} />}
      optionsInUse={blockOptionsInUse(block)}
      onChange={(next) => onChange({ ...block, exercises: [next] })}
      onSwap={(exerciseId) => onChange(swapBlockExercise(block, 0, exerciseId))}
    >
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
        <NumberField
          id={`${block.id}-sets`}
          label={t('editor.sets')}
          value={format.rounds}
          min={1}
          max={MAX_SETS}
          onChange={setRounds}
        />
        {format.kind === 'timed' ? (
          <>
            <NumberField
              id={`${block.id}-work`}
              label={t('editor.workSeconds')}
              value={format.workSeconds}
              min={1}
              max={MAX_SECONDS}
              onChange={(workSeconds) => onChange({ ...block, format: { ...format, workSeconds } })}
            />
            {restField}
          </>
        ) : (
          <>
            {format.kind === 'every' ? (
              <NumberField
                id={`${block.id}-set-every`}
                label={t(
                  extraRest || format.restBetweenRounds > 0
                    ? 'editor.setSeconds'
                    : 'editor.setEverySeconds',
                )}
                value={format.seconds}
                min={10}
                max={MAX_SECONDS}
                onChange={(seconds) => onChange({ ...block, format: { ...format, seconds } })}
              />
            ) : (
              restField
            )}
            {/* A whole row on a phone, where half of one cuts its options. */}
            <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
              <label htmlFor={`${block.id}-rest-mode`} className="text-detail font-medium">
                {t('editor.restMode')}
              </label>
              <select
                id={`${block.id}-rest-mode`}
                value={mode}
                onChange={(event) =>
                  onChange(withRestMode(block, event.target.value === 'every' ? 'every' : 'rest'))
                }
                className={inputField}
              >
                <option value="rest">{t('editor.restModes.rest')}</option>
                <option value="every">{t('editor.restModes.every')}</option>
              </select>
            </div>
            {format.kind === 'every' && (extraRest || format.restBetweenRounds > 0)
              ? restField
              : null}
          </>
        )}
      </div>
    </ExerciseFields>
  )
}

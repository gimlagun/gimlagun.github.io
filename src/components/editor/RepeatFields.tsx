import { useTranslation } from 'react-i18next'
import type { Block } from '@/lib/blockModel'
import { MAX_SECONDS, MAX_SETS } from '@/lib/limits'
import { NumberField } from './fields'

/** The fields of the whole block that few need: repeating it, and a window for each exercise. */
export function RepeatFields({
  block,
  onChange,
}: {
  block: Block
  onChange: (next: Block) => void
}) {
  const { t } = useTranslation()
  const { format, repeat } = block

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          id={`${block.id}-repeat`}
          label={t('editor.repeatTimes')}
          value={repeat.times}
          min={1}
          max={MAX_SETS}
          onChange={(times) => onChange({ ...block, repeat: { ...repeat, times } })}
        />
        {repeat.times > 1 ? (
          <NumberField
            id={`${block.id}-repeat-rest`}
            label={t('editor.repeatRest')}
            value={repeat.restSeconds}
            min={0}
            max={MAX_SECONDS}
            onChange={(restSeconds) => onChange({ ...block, repeat: { ...repeat, restSeconds } })}
          />
        ) : null}
      </div>
      <p className="text-detail text-ink-muted">{t('editor.repeatHint')}</p>
      {format.kind === 'every' && block.exercises.length > 1 ? (
        <label className="flex min-h-11 items-center gap-2 text-detail font-medium">
          <input
            type="checkbox"
            checked={format.per === 'exercise'}
            onChange={(event) =>
              onChange({
                ...block,
                format: { ...format, per: event.target.checked ? 'exercise' : 'round' },
              })
            }
            className="size-4 accent-accent"
          />
          {t('editor.eachOwnWindow')}
        </label>
      ) : null}
    </div>
  )
}

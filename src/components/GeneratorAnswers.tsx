import { useTranslation } from 'react-i18next'
import { Disclosure } from '@/components/Disclosure'
import { equipmentIds, sportIds, type EquipmentId, type SportId } from '@/data/exercises'
import {
  easeOnAreaIds,
  equipmentPresetIds,
  equipmentPresets,
  otherCardioIds,
  presetForEquipment,
  type EaseOnArea,
  type OtherCardio,
} from '@/data/planTemplates'
import { choiceChip } from '@/lib/styles'
import { Choices } from './Question'

// The answers both generators ask for. Each goes inside its question.

function toggle<T>(items: readonly T[], item: T): T[] {
  return items.includes(item) ? items.filter((entry) => entry !== item) : [...items, item]
}

export function EquipmentPicker({
  equipment,
  onChange,
}: {
  /** Null while not answered: no preset looks chosen. */
  equipment: EquipmentId[] | null
  onChange: (equipment: EquipmentId[]) => void
}) {
  const { t } = useTranslation()
  const preset = equipment === null ? null : presetForEquipment(equipment)

  return (
    <>
      <Choices
        options={equipmentPresetIds.map((id) => ({
          id,
          label: t(`planGenerator.equipmentPresets.${id}`),
        }))}
        value={preset}
        onChange={(id) => onChange([...equipmentPresets[id]])}
      />
      <Disclosure
        boxed
        summary={
          <>
            {t('planGenerator.editEquipment')}
            {/* No preset looks chosen: say what is. */}
            {equipment && equipment.length > 0 && !preset ? (
              <span className="font-normal text-ink-muted">
                {' '}
                · {equipment.map((id) => t(`catalog.equipment.${id}`)).join(', ')}
              </span>
            ) : null}
          </>
        }
      >
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {equipmentIds.map((id) => (
            <label key={id} className="flex items-center gap-2 text-detail">
              <input
                type="checkbox"
                checked={equipment?.includes(id) ?? false}
                onChange={() => onChange(toggle(equipment ?? [], id))}
              />
              {t(`catalog.equipment.${id}`)}
            </label>
          ))}
        </div>
        <p className="mt-3 text-detail text-ink-muted">{t('planGenerator.doorHint')}</p>
      </Disclosure>
    </>
  )
}

export function EaseOnPicker({
  easeOn,
  onChange,
}: {
  easeOn: EaseOnArea[]
  onChange: (easeOn: EaseOnArea[]) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <p className="text-detail text-ink-muted">{t('planGenerator.easeOnHint')}</p>
      <div className="flex flex-wrap gap-2">
        {easeOnAreaIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={easeOn.includes(id)}
            onClick={() => onChange(toggle(easeOn, id))}
            className={choiceChip(easeOn.includes(id))}
          >
            {t(`planGenerator.easeOnAreas.${id}`)}
          </button>
        ))}
      </div>
    </>
  )
}

export function SportsPicker({
  sports,
  onChange,
}: {
  sports: SportId[]
  onChange: (sports: SportId[]) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <p className="text-detail text-ink-muted">{t('profile.sportsHint')}</p>
      <div className="flex flex-wrap gap-2">
        {sportIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={sports.includes(id)}
            onClick={() => onChange(toggle(sports, id))}
            className={choiceChip(sports.includes(id))}
          >
            {t(`catalog.sports.${id}`)}
          </button>
        ))}
      </div>
    </>
  )
}

export function OtherCardioPicker({
  value,
  onChange,
}: {
  value: OtherCardio | null
  /** Null when the chosen one is pressed again. */
  onChange: (value: OtherCardio | null) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <p className="text-detail text-ink-muted">{t('otherCardio.hint')}</p>
      <Choices
        options={otherCardioIds.map((id) => ({ id, label: t(`otherCardio.options.${id}`) }))}
        value={value}
        onChange={onChange}
        onUnset={() => onChange(null)}
      />
    </>
  )
}

const balanceAnswers = { auto: null, always: true, never: false } as const
const balanceIds = ['auto', 'always', 'never'] as const

export function BalancePicker({
  value,
  onChange,
}: {
  /** Null goes by age. */
  value: boolean | null
  onChange: (value: boolean | null) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <p className="text-detail text-ink-muted">{t('balanceWork.hint')}</p>
      <Choices
        options={balanceIds.map((id) => ({ id, label: t(`balanceWork.options.${id}`) }))}
        value={balanceIds.find((id) => balanceAnswers[id] === value) ?? 'auto'}
        onChange={(id) => onChange(balanceAnswers[id])}
      />
    </>
  )
}

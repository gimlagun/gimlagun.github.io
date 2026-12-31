import { useTranslation } from 'react-i18next'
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

// The answers both generators ask for. The page gives each one its fieldset and legend.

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
      <div className="flex flex-wrap gap-2">
        {equipmentPresetIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={preset === id}
            onClick={() => onChange([...equipmentPresets[id]])}
            className={choiceChip(preset === id)}
          >
            {t(`planGenerator.equipmentPresets.${id}`)}
          </button>
        ))}
      </div>
      <details className="rounded-xl border border-line p-3">
        <summary className="cursor-pointer text-detail font-medium">
          {t('planGenerator.editEquipment')}
        </summary>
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
      </details>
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
      <div className="flex flex-wrap gap-2">
        {otherCardioIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(value === id ? null : id)}
            className={choiceChip(value === id)}
          >
            {t(`otherCardio.options.${id}`)}
          </button>
        ))}
      </div>
    </>
  )
}

const balanceChoices = [
  ['auto', null],
  ['always', true],
  ['never', false],
] as const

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
      <div className="flex flex-wrap gap-2">
        {balanceChoices.map(([id, choice]) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === choice}
            onClick={() => (value === choice ? undefined : onChange(choice))}
            className={choiceChip(value === choice)}
          >
            {t(`balanceWork.options.${id}`)}
          </button>
        ))}
      </div>
    </>
  )
}

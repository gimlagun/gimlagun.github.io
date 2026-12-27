import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { experienceLevelIds } from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import { formatNumber } from '@/lib/locale'
import {
  birthYearPatch,
  MAX_BODY_WEIGHT_KG,
  MIN_BIRTH_YEAR,
  MIN_BODY_WEIGHT_KG,
  type ProfileAnswers,
} from '@/lib/profile'
import { choiceChip, compactButton } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms, type WeightUnit } from '@/lib/units'
import { BalanceCheckbox, EaseOnPicker, EquipmentPicker } from './GeneratorAnswers'
import { ProfileNumberField } from './ProfileFields'

const legendClass = 'mb-2 text-sm font-semibold'

/** The optional answers new routines and plans start from. Saved at once. */
export function ProfileCard({ unit }: { unit: WeightUnit }) {
  const { t } = useTranslation()
  const { profile, update, clear } = useProfile()
  const [failed, setFailed] = useState(false)
  const [switchedOn, setSwitchedOn] = useState(false)
  // Gives the number fields a fresh start when the profile is cleared.
  const [clears, setClears] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function save(patch: Partial<ProfileAnswers>) {
    setFailed(!update(patch))
  }

  function saveBirthYear(year: number | null): string | null {
    const max = new Date().getFullYear()
    if (year !== null && !(Number.isInteger(year) && year >= MIN_BIRTH_YEAR && year <= max)) {
      return t('profile.birthYearError', { min: MIN_BIRTH_YEAR, max })
    }

    const patch = birthYearPatch(profile, year)
    setSwitchedOn(
      patch.balance === true && !(profile?.balance && profile.easeOn?.includes('jumping')),
    )
    save(patch)
    return null
  }

  function saveBodyWeight(value: number | null): string | null {
    const kg = toKilograms(value, unit)
    if (kg !== null && !(kg >= MIN_BODY_WEIGHT_KG && kg <= MAX_BODY_WEIGHT_KG)) {
      const limit = (limitKg: number) => formatNumber(toDisplayWeight(limitKg, unit) ?? limitKg)
      return t('profile.bodyWeightError', {
        min: limit(MIN_BODY_WEIGHT_KG),
        max: limit(MAX_BODY_WEIGHT_KG),
        unit,
      })
    }

    save({ bodyWeightKg: kg })
    return null
  }

  function handleClear() {
    clear()
    setFailed(false)
    setSwitchedOn(false)
    setClears((count) => count + 1)
    // The pressed button goes with the profile.
    headingRef.current?.focus({ preventScroll: true })
  }

  return (
    <section id="profile" className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
        {t('profile.title')}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{t('profile.intro')}</p>

      <div className="mt-4 flex flex-col gap-5">
        <fieldset>
          <legend className={legendClass}>{t('planGenerator.experience')}</legend>
          <div className="flex flex-wrap gap-2">
            {experienceLevelIds.map((id) => {
              const selected = profile?.experience === id

              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => save({ experience: selected ? null : id })}
                  className={choiceChip(selected)}
                >
                  {t(`library.levels.${id}`)}
                </button>
              )
            })}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className={legendClass}>{t('planGenerator.equipment')}</legend>
          <EquipmentPicker
            equipment={profile?.equipment ?? null}
            onChange={(equipment) => save({ equipment })}
          />
        </fieldset>
        <div key={clears} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <ProfileNumberField
              label={t('profile.birthYear')}
              hint={t('profile.birthYearHint')}
              shown={String(profile?.birthYear ?? '')}
              inputMode="numeric"
              onCommit={saveBirthYear}
            />
            <p role="status" className="text-sm font-medium empty:hidden">
              {switchedOn ? t('profile.switchedOn') : ''}
            </p>
          </div>
          <ProfileNumberField
            // Another unit is another text for the same weight.
            key={unit}
            label={t('profile.bodyWeight', { unit })}
            hint={t('profile.bodyWeightHint')}
            shown={formatWeight(profile?.bodyWeightKg ?? null, unit)}
            inputMode="decimal"
            onCommit={saveBodyWeight}
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className={legendClass}>{t('planGenerator.easeOn')}</legend>
          <EaseOnPicker easeOn={profile?.easeOn ?? []} onChange={(easeOn) => save({ easeOn })} />
        </fieldset>
        <BalanceCheckbox
          checked={profile?.balance ?? false}
          onChange={(balance) => save({ balance })}
        />
      </div>

      {failed ? (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {t('profile.saveFailed')}
        </p>
      ) : null}
      {profile ? (
        <button type="button" onClick={handleClear} className={`${compactButton} mt-4`}>
          {t('profile.clear')}
        </button>
      ) : null}
    </section>
  )
}

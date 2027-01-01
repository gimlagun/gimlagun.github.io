import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BackLink } from '@/components/BackLink'
import { useProfile } from '@/hooks/useProfile'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatNumber } from '@/lib/locale'
import {
  MAX_BODY_WEIGHT_KG,
  MIN_BIRTH_YEAR,
  MIN_BODY_WEIGHT_KG,
  type ProfileAnswers,
} from '@/lib/profile'
import { compactButton } from '@/lib/styles'
import { formatWeight, toDisplayWeight, toKilograms } from '@/lib/units'
import { SportsPicker } from '@/components/GeneratorAnswers'
import { PersonalQuestions } from '@/components/PersonalQuestions'
import { ProfileNumberField } from '@/components/ProfileFields'
import { Question } from '@/components/Question'

/** The optional answers new routines and plans start from. Saved at once. */
export function ProfilePage() {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const { profile, update, clear } = useProfile()
  const [failed, setFailed] = useState(false)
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

    save({ birthYear: year })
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
    setClears((count) => count + 1)
    // The pressed button goes with the profile.
    headingRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <BackLink to="/settings">{t('data.backToSettings')}</BackLink>
        <h1 ref={headingRef} tabIndex={-1} className="text-title font-semibold tracking-tight">
          {t('profile.title')}
        </h1>
        <p className="mt-3 text-ink-muted">{t('profile.intro')}</p>
      </header>

      <PersonalQuestions
        answers={{
          experience: profile?.experience ?? null,
          equipment: profile?.equipment ?? null,
          easeOn: profile?.easeOn ?? null,
          otherCardio: profile?.otherCardio ?? null,
          balance: profile?.balance ?? null,
        }}
        onChange={save}
        canUnset
      />
      <Question label={t('profile.sports')}>
        <SportsPicker sports={profile?.sports ?? []} onChange={(sports) => save({ sports })} />
      </Question>
      <div key={clears} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
        <ProfileNumberField
          label={t('profile.birthYear')}
          hint={t('profile.birthYearHint')}
          shown={String(profile?.birthYear ?? '')}
          inputMode="numeric"
          onCommit={saveBirthYear}
        />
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

      {failed ? (
        <p role="alert" className="text-detail font-medium text-danger">
          {t('profile.saveFailed')}
        </p>
      ) : null}
      {profile ? (
        <button type="button" onClick={handleClear} className={`${compactButton} self-start`}>
          {t('profile.clear')}
        </button>
      ) : null}
    </div>
  )
}

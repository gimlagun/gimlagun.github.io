import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { experienceLevelIds } from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import type { ProfileAnswers } from '@/lib/profile'
import { choiceChip, compactButton } from '@/lib/styles'
import { EaseOnPicker, EquipmentPicker } from './GeneratorAnswers'

const legendClass = 'mb-2 text-sm font-semibold'

/** The optional answers new routines and plans start from. Saved at once. */
export function ProfileCard() {
  const { t } = useTranslation()
  const { profile, update, clear } = useProfile()
  const [failed, setFailed] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function save(patch: Partial<ProfileAnswers>) {
    setFailed(!update(patch))
  }

  function handleClear() {
    clear()
    setFailed(false)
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
        <fieldset className="flex flex-col gap-2">
          <legend className={legendClass}>{t('planGenerator.easeOn')}</legend>
          <EaseOnPicker easeOn={profile?.easeOn ?? []} onChange={(easeOn) => save({ easeOn })} />
        </fieldset>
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

import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel, OtherCardio } from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import { wantsBalance } from '@/lib/profile'
import { profileParts } from './answerSummary'

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.every((item) => b.includes(item)) && b.every((item) => a.includes(item))
}

/**
 * The way from a generator to the profile. Says when the answers are the profile's, and what a
 * profile is for when there is none.
 */
export function ProfileNote({
  experience,
  equipment,
  easeOn,
  balance = false,
  otherCardio,
}: {
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  balance?: boolean
  /** Null while not answered. Missing when it changes nothing, and then it is not mentioned. */
  otherCardio?: OtherCardio | null
}) {
  const { t, i18n } = useTranslation()
  const { profile } = useProfile()

  const matches =
    profile !== null &&
    (profile.experience === null || profile.experience === experience) &&
    (profile.equipment === null || sameSet(profile.equipment, equipment)) &&
    (profile.easeOn === null || sameSet(profile.easeOn, easeOn)) &&
    (wantsBalance(profile) ?? balance) === balance &&
    (otherCardio === undefined ||
      profile.otherCardio === null ||
      profile.otherCardio === otherCardio)
  const language = i18n.resolvedLanguage ?? i18n.language
  const parts =
    profile && matches
      ? profileParts(
          { ...profile, otherCardio: otherCardio === undefined ? null : profile.otherCardio },
          t,
          language,
        )
      : []

  let text = ''
  let link = t('profile.title')
  if (profile === null) {
    text = t('profile.invite')
    link = t('profile.setUp')
  } else if (parts.length > 0) {
    text = `${t('profile.forYou')} ${parts.join(' · ')}`
    link = t('profile.link')
  }

  return (
    <p className="text-sm text-ink-muted">
      {text}{' '}
      <Link to="/profile" className="font-medium text-accent underline-offset-4 hover:underline">
        {link}
      </Link>
    </p>
  )
}

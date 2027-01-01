import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel, OtherCardio } from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import { profileParts } from './answerSummary'

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.every((item) => b.includes(item)) && b.every((item) => a.includes(item))
}

/** What a profile is for, while there is none. */
export function ProfileInvite() {
  const { t } = useTranslation()
  const { profile } = useProfile()

  return profile ? null : (
    <p className="text-detail text-ink-muted">
      {t('profile.invite')}{' '}
      <Link to="/profile" className="font-medium text-accent underline-offset-4 hover:underline">
        {t('profile.setUp')}
      </Link>
    </p>
  )
}

/**
 * The way from a generator to the profile. Says when the answers are the profile's, and what a
 * profile is for when there is none.
 */
export function ProfileNote({
  experience,
  equipment,
  easeOn,
  balance,
  otherCardio,
  usesSports = false,
}: {
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  balance?: boolean
  /** Null while not answered. Missing when it changes nothing, and then it is not mentioned. */
  otherCardio?: OtherCardio | null
  /** Whether the profile's sports change anything here. If not, they are not mentioned. */
  usesSports?: boolean
}) {
  const { t, i18n } = useTranslation()
  const { profile } = useProfile()

  const matches =
    profile !== null &&
    (profile.experience === null || profile.experience === experience) &&
    (profile.equipment === null || sameSet(profile.equipment, equipment)) &&
    (profile.easeOn === null || sameSet(profile.easeOn, easeOn)) &&
    (profile.balance === null || profile.balance === balance) &&
    (otherCardio === undefined ||
      profile.otherCardio === null ||
      profile.otherCardio === otherCardio)
  const language = i18n.resolvedLanguage ?? i18n.language
  const parts =
    profile && matches
      ? profileParts(
          {
            ...profile,
            otherCardio: otherCardio === undefined ? null : profile.otherCardio,
            sports: usesSports ? profile.sports : null,
          },
          t,
          language,
        )
      : []

  if (profile === null) {
    return <ProfileInvite />
  }

  let text = ''
  let link = t('profile.title')
  if (parts.length > 0) {
    text = `${t('profile.forYou')} ${parts.join(' · ')}`
    link = t('profile.link')
  }

  return (
    <p className="text-detail text-ink-muted">
      {text}{' '}
      <Link to="/profile" className="font-medium text-accent underline-offset-4 hover:underline">
        {link}
      </Link>
    </p>
  )
}

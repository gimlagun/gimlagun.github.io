import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel } from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import { answerSummary } from './answerSummary'

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.every((item) => b.includes(item)) && b.every((item) => a.includes(item))
}

/** Says that a generator's answers are the profile's. Nothing without a profile or when they differ. */
export function ProfileNote({
  experience,
  equipment,
  easeOn,
  balance = false,
}: {
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  balance?: boolean
}) {
  const { t, i18n } = useTranslation()
  const { profile } = useProfile()

  const matches =
    profile !== null &&
    (profile.experience === null || profile.experience === experience) &&
    (profile.equipment === null || sameSet(profile.equipment, equipment)) &&
    (profile.easeOn === null || sameSet(profile.easeOn, easeOn)) &&
    (profile.balance === null || profile.balance === balance)
  if (!matches) {
    return null
  }

  const language = i18n.resolvedLanguage ?? i18n.language
  const summary = answerSummary({ experience, equipment, easeOn, balance }, t, language)
  const parts = [
    profile.experience === null ? null : summary.experience,
    profile.equipment === null ? null : summary.equipment,
    profile.easeOn === null ? null : summary.easeOn,
    profile.balance === null ? null : summary.balance,
  ].filter(Boolean)

  return parts.length > 0 ? (
    <p className="text-sm text-ink-muted">
      {t('profile.forYou')} {parts.join(' · ')}{' '}
      <Link
        to="/settings"
        className="ml-1 font-medium text-accent underline-offset-4 hover:underline"
      >
        {t('profile.link')}
      </Link>
    </p>
  ) : null
}

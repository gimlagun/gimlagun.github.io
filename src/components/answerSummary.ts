import type { TFunction } from 'i18next'
import type { EquipmentId } from '@/data/exercises'
import { wantsBalance, type ProfileAnswers } from '@/lib/profile'
import { formatWeight, type WeightUnit } from '@/lib/units'
import { presetForEquipment, type EaseOnArea, type ExperienceLevel } from '@/data/planTemplates'

/** The generators' shared answers in words. `easeOn` is null when there is nothing to name. */
export function answerSummary(
  answers: {
    experience: ExperienceLevel
    equipment: EquipmentId[]
    easeOn: EaseOnArea[]
    balance?: boolean
  },
  t: TFunction,
  language: string,
): { equipment: string; experience: string; easeOn: string | null; balance: string | null } {
  return {
    equipment: t(
      `routineGenerator.page.equipment.${presetForEquipment(answers.equipment) ?? 'custom'}`,
    ),
    experience: t(`library.levels.${answers.experience}`),
    easeOn:
      answers.easeOn.length > 0
        ? t('routineGenerator.page.easeOn', {
            areas: answers.easeOn
              .map((id) => t(`planGenerator.easeOnAreas.${id}`).toLocaleLowerCase(language))
              .join(', '),
          })
        : null,
    balance: answers.balance ? t('routineGenerator.page.balance') : null,
  }
}

/** The profile's answers that new routines and plans start from, in words. */
export function profileParts(profile: ProfileAnswers, t: TFunction, language: string): string[] {
  const summary = answerSummary(
    {
      experience: profile.experience ?? 'beginner',
      equipment: profile.equipment ?? [],
      easeOn: profile.easeOn ?? [],
      balance: wantsBalance(profile) ?? false,
    },
    t,
    language,
  )

  return [
    profile.experience === null ? null : summary.experience,
    profile.equipment === null ? null : summary.equipment,
    summary.easeOn,
    summary.balance,
    profile.otherCardio === null ? null : t(`otherCardio.summary.${profile.otherCardio}`),
  ].filter((part) => part !== null)
}

/** The profile in one line: its training answers or, without any, its numbers. May be empty. */
export function profileSummary(
  profile: ProfileAnswers,
  t: TFunction,
  language: string,
  unit: WeightUnit,
): string {
  const parts = profileParts(profile, t, language)
  if (parts.length === 0) {
    if (profile.birthYear !== null) {
      parts.push(`${t('profile.birthYear')}: ${profile.birthYear}`)
    }
    if (profile.bodyWeightKg !== null) {
      parts.push(`${formatWeight(profile.bodyWeightKg, unit)} ${unit}`)
    }
  }

  return parts.join(' · ')
}

/** The options without a `balance` that is off: the generators' seeds come from the options. */
export function withoutBalanceOff<T extends { balance?: boolean }>(options: T): T {
  const next = { ...options }
  if (!next.balance) {
    delete next.balance
  }

  return next
}

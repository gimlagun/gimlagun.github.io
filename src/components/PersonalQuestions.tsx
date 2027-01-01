import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { EquipmentId, SportId } from '@/data/exercises'
import {
  experienceLevelIds,
  type EaseOnArea,
  type ExperienceLevel,
  type OtherCardio,
} from '@/data/planTemplates'
import { useProfile } from '@/hooks/useProfile'
import type { ProfileAnswers } from '@/lib/profile'
import { Disclosure } from './Disclosure'
import { BalancePicker, EaseOnPicker, EquipmentPicker, OtherCardioPicker } from './GeneratorAnswers'
import { Choices, Question } from './Question'
import { profileParts } from './answerSummary'

/** What the generators ask about the user, and the profile remembers. In the order they are asked. */
const personalQuestionIds = ['experience', 'equipment', 'easeOn', 'otherCardio', 'balance'] as const

type PersonalQuestionId = (typeof personalQuestionIds)[number]
export type PersonalAnswers = Pick<ProfileAnswers, PersonalQuestionId>

/** The questions about the user, the same on every page that asks them. */
export function PersonalQuestions({
  answers,
  onChange,
  only = personalQuestionIds,
  canUnset = false,
}: {
  answers: PersonalAnswers
  onChange: (patch: Partial<PersonalAnswers>) => void
  only?: readonly PersonalQuestionId[]
  /** Whether the level may be left without an answer. */
  canUnset?: boolean
}) {
  const { t } = useTranslation()

  return personalQuestionIds
    .filter((id) => only.includes(id))
    .map((id) => {
      switch (id) {
        case 'experience':
          return (
            <Question key={id} label={t('planGenerator.experience')}>
              <Choices
                options={experienceLevelIds.map((level) => ({
                  id: level,
                  label: t(`library.levels.${level}`),
                }))}
                value={answers.experience}
                onChange={(experience) => onChange({ experience })}
                onUnset={canUnset ? () => onChange({ experience: null }) : undefined}
              />
            </Question>
          )
        case 'equipment':
          return (
            <Question key={id} label={t('planGenerator.equipment')}>
              <EquipmentPicker
                equipment={answers.equipment}
                onChange={(equipment) => onChange({ equipment })}
              />
            </Question>
          )
        case 'easeOn':
          return (
            <Question key={id} label={t('planGenerator.easeOn')}>
              <EaseOnPicker
                easeOn={answers.easeOn ?? []}
                onChange={(easeOn) => onChange({ easeOn })}
              />
            </Question>
          )
        case 'otherCardio':
          return (
            <Question key={id} label={t('otherCardio.label')}>
              <OtherCardioPicker
                value={answers.otherCardio}
                onChange={(otherCardio) => onChange({ otherCardio })}
              />
            </Question>
          )
        case 'balance':
          return (
            <Question key={id} label={t('balanceWork.label')}>
              <BalancePicker
                value={answers.balance}
                onChange={(balance) => onChange({ balance })}
              />
            </Question>
          )
      }
    })
}

/** The answers of a generator about the user. Missing ones are not said. */
type GeneratorAnswers = {
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  balance?: boolean
  otherCardio?: OtherCardio
}

/**
 * The same questions in a generator. What the profile answers is one line with "Change", and only the rest is asked.
 * Never writes the profile.
 */
export function PersonalQuestionsFold({
  answers,
  onChange,
  asksCardio,
  sports = [],
  foldAll = false,
}: {
  answers: GeneratorAnswers
  onChange: (answers: GeneratorAnswers) => void
  /** Whether cardio outside the app changes anything here. */
  asksCardio: boolean
  /** The profile's sports, when they change what is generated. They are named, not asked. */
  sports?: SportId[]
  /** Folds what the profile does not answer too. */
  foldAll?: boolean
}) {
  const { t, i18n } = useTranslation()
  const { profile } = useProfile()
  const language = i18n.resolvedLanguage ?? i18n.language

  const given: PersonalAnswers = {
    experience: answers.experience,
    equipment: answers.equipment,
    easeOn: answers.easeOn,
    balance: answers.balance ?? null,
    otherCardio: answers.otherCardio ?? null,
  }
  const asked = personalQuestionIds.filter((id) => id !== 'otherCardio' || asksCardio)
  const folded = asked.filter((id) => foldAll || (profile && profile[id] !== null))
  const open = asked.filter((id) => !folded.includes(id))
  const shown = (id: PersonalQuestionId) => folded.includes(id)
  const line = profileParts(
    {
      experience: shown('experience') ? given.experience : null,
      equipment: shown('equipment') ? given.equipment : null,
      easeOn: shown('easeOn') ? given.easeOn : null,
      balance: shown('balance') ? given.balance : null,
      otherCardio: shown('otherCardio') ? given.otherCardio : null,
      sports,
      birthYear: null,
      bodyWeightKg: null,
    },
    t,
    language,
  ).join(' · ')

  function change(patch: Partial<PersonalAnswers>) {
    const next = { ...given, ...patch }
    onChange({
      experience: next.experience ?? answers.experience,
      equipment: next.equipment ?? [],
      easeOn: next.easeOn ?? [],
      balance: next.balance ?? undefined,
      otherCardio: next.otherCardio ?? undefined,
    })
  }

  return (
    <>
      {folded.length > 0 ? (
        <Disclosure
          boxed
          action={t('profile.change')}
          summary={
            <>
              <span className="block text-reading font-semibold">{t('profile.about')}</span>
              {line ? <span className="block">{line}</span> : null}
            </>
          }
        >
          <div className="mt-3 flex flex-col gap-6">
            <PersonalQuestions answers={given} onChange={change} only={folded} />
            {profile ? (
              <p className="text-detail text-ink-muted">
                {t('profile.notChanged')}{' '}
                <Link
                  to="/profile"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  {t('profile.title')}
                </Link>
              </p>
            ) : null}
          </div>
        </Disclosure>
      ) : null}
      <PersonalQuestions answers={given} onChange={change} only={open} />
    </>
  )
}

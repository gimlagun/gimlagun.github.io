import { useTranslation } from 'react-i18next'
import type { EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel } from '@/data/planTemplates'
import { choiceChip } from '@/lib/styles'
import { answerSummary } from './answerSummary'
import { Disclosure } from './Disclosure'
import { PersonalQuestions } from './PersonalQuestions'

/** Requests to tap, under the field where the user writes what they want from the AI. */
export function RequestExamples({
  examples,
}: {
  examples: readonly { text: string; onChoose: () => void }[]
}) {
  const { t } = useTranslation()

  return (
    <div
      role="group"
      aria-label={t('planImport.examplesLabel')}
      className="mt-1.5 flex flex-wrap gap-2"
    >
      {examples.map(({ text, onChoose }) => (
        <button
          key={text}
          type="button"
          onClick={onChoose}
          className={`${choiceChip(false)} min-h-11 px-4 text-left`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

type AthleteAnswers = {
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
}

/** What the prompt says about the user, in one line that opens to change it. */
export function AthleteFold({
  answers,
  onChange,
}: {
  answers: AthleteAnswers
  onChange: (answers: AthleteAnswers) => void
}) {
  const { t, i18n } = useTranslation()
  const summary = answerSummary(answers, t, i18n.resolvedLanguage ?? i18n.language)

  return (
    <Disclosure
      boxed
      summary={
        <>
          {t('planImport.answers')}
          <span className="font-normal text-ink-muted">
            {' · '}
            {[summary.experience, summary.equipment, summary.easeOn].filter(Boolean).join(' · ')}
          </span>
        </>
      }
    >
      <div className="mt-3 flex flex-col gap-6">
        <PersonalQuestions
          answers={{ ...answers, otherCardio: null, balance: null }}
          onChange={(patch) =>
            onChange({
              experience: patch.experience ?? answers.experience,
              equipment: patch.equipment ?? answers.equipment,
              easeOn: patch.easeOn ?? answers.easeOn,
            })
          }
          only={['experience', 'equipment', 'easeOn']}
        />
      </div>
    </Disclosure>
  )
}

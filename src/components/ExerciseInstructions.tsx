import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import {
  localizedText,
  type ExerciseInstructions as Instructions,
  type LocalizedText,
} from '@/data/exercises'

function LabeledList({ label, items }: { label: string; items: LocalizedText[] }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const labelId = useId()

  return (
    <div className="flex flex-col gap-1">
      <p id={labelId} className="font-semibold text-ink">
        {label}
      </p>
      <ul aria-labelledby={labelId} className="flex list-disc flex-col gap-1 pl-[1.5em]">
        {items.map((item) => (
          <li key={item.en}>{localizedText(item, language)}</li>
        ))}
      </ul>
    </div>
  )
}

/** How an exercise is done: numbered steps, then what goes wrong and other ways to do it. The place that uses it sets the size of the text. */
export function ExerciseInstructions({ instructions }: { instructions: Instructions }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { steps, mistakes = [], options = [] } = instructions

  return (
    <div className="flex flex-col gap-2 text-ink-muted">
      <ol className="flex list-decimal flex-col gap-1 pl-[1.5em] text-ink">
        {steps.map((step) => (
          <li key={step.en}>{localizedText(step, language)}</li>
        ))}
      </ol>
      {mistakes.length > 0 ? (
        <LabeledList label={t('catalog.mistakes', { count: mistakes.length })} items={mistakes} />
      ) : null}
      {options.length > 0 ? <LabeledList label={t('catalog.options')} items={options} /> : null}
    </div>
  )
}

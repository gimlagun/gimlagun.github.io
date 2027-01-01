import { useTranslation } from 'react-i18next'
import { FormattedText } from './FormattedText'

/** The long text of a routine. It goes after the exercises, which are what people come to see. */
export function RoutineAbout({ description }: { description: string }) {
  const { t } = useTranslation()

  return description.trim() ? (
    <section className="flex flex-col gap-2">
      <h2 className="text-heading font-semibold tracking-tight">{t('routines.aboutHeading')}</h2>
      <FormattedText text={description} className="text-reading" />
    </section>
  ) : null
}

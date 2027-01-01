import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LegalSection } from '@/components/LegalSection'
import { useHashHeading } from '@/hooks/useHashHeading'
import { useSync } from '@/hooks/useSync'
import { feedbackRepoUrl } from '@/lib/feedback'
import { formatDateKey } from '@/lib/locale'
import { secondaryButton } from '@/lib/styles'

/** Change it whenever the meaning of the terms changes. */
const UPDATED_ON = '2026-12-30'

const sectionKeys = [
  'service',
  'health',
  'data',
  'thirdParties',
  'use',
  'liability',
  'changes',
] as const

export function TermsPage() {
  const { t } = useTranslation()
  const { available } = useSync()
  const healthRef = useHashHeading('health')

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-title font-semibold tracking-tight">{t('terms.title')}</h1>
        <p className="mt-2 text-reading text-ink-muted">
          {t('privacy.updated', { date: formatDateKey(UPDATED_ON, { dateStyle: 'long' }) })}
        </p>
        <p className="mt-4 text-ink-muted">{t('terms.intro')}</p>
      </header>

      {sectionKeys.map((key) => (
        <LegalSection
          key={key}
          title={t(`terms.sections.${key}.title`)}
          headingRef={key === 'health' ? healthRef : undefined}
          paragraphs={[
            t(
              key === 'thirdParties' && available
                ? 'terms.sections.thirdParties.bodySync'
                : `terms.sections.${key}.body`,
            ),
          ]}
          links={
            key === 'changes'
              ? [{ href: `${feedbackRepoUrl}/issues`, label: t('privacy.links.issues') }]
              : []
          }
        />
      ))}

      <Link to="/privacy" className={`${secondaryButton} self-start`}>
        {t('privacy.title')}
      </Link>
    </div>
  )
}

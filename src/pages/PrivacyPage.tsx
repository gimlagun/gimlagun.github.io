import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LegalSection } from '@/components/LegalSection'
import { useSync } from '@/hooks/useSync'
import { feedbackRepoUrl } from '@/lib/feedback'
import { formatDateKey } from '@/lib/locale'
import { secondaryButton } from '@/lib/styles'

/** Change it whenever the meaning of the policy changes. */
const UPDATED_ON = '2027-01-02'

type Section = {
  key: 'device' | 'google' | 'usage' | 'hosting' | 'sharing' | 'delete' | 'contact'
  paragraphs: readonly ('p1' | 'p2' | 'p3' | 'p4' | 'p5')[]
  links?: readonly { key: string; href: string }[]
  /** Only true of builds with Google Drive sync. */
  syncOnly?: boolean
}

const sections: readonly Section[] = [
  { key: 'device', paragraphs: ['p1', 'p2'] },
  {
    key: 'google',
    paragraphs: ['p1', 'p2', 'p3', 'p4', 'p5'],
    syncOnly: true,
    links: [
      {
        key: 'googlePolicy',
        href: 'https://developers.google.com/terms/api-services-user-data-policy',
      },
      { key: 'googlePrivacy', href: 'https://policies.google.com/privacy' },
      { key: 'googleConnections', href: 'https://myaccount.google.com/connections' },
    ],
  },
  {
    key: 'usage',
    paragraphs: ['p1', 'p2', 'p3'],
    links: [{ key: 'goatcounterPrivacy', href: 'https://www.goatcounter.com/help/privacy' }],
  },
  {
    key: 'hosting',
    paragraphs: ['p1'],
    links: [
      {
        key: 'githubPrivacy',
        href: 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement',
      },
    ],
  },
  { key: 'sharing', paragraphs: ['p1', 'p2', 'p3', 'p4'] },
  { key: 'delete', paragraphs: ['p1', 'p2'] },
  {
    key: 'contact',
    paragraphs: ['p1', 'p2'],
    links: [{ key: 'issues', href: `${feedbackRepoUrl}/issues` }],
  },
]

export function PrivacyPage() {
  const { t } = useTranslation()
  const { available } = useSync()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-title font-semibold tracking-tight">{t('privacy.title')}</h1>
        <p className="mt-2 text-reading text-ink-muted">
          {t('privacy.updated', { date: formatDateKey(UPDATED_ON, { dateStyle: 'long' }) })}
        </p>
        <p className="mt-4 text-ink-muted">
          {t(available ? 'privacy.introSync' : 'privacy.intro')}
        </p>
      </header>

      {sections
        .filter((section) => available || !section.syncOnly)
        .map(({ key, paragraphs, links }) => (
          <LegalSection
            key={key}
            title={t(`privacy.sections.${key}.title`)}
            paragraphs={paragraphs.map((paragraph) =>
              t(
                available && key === 'delete' && paragraph === 'p1'
                  ? 'privacy.sections.delete.p1Sync'
                  : `privacy.sections.${key}.${paragraph}`,
              ),
            )}
            links={links?.map((link) => ({
              href: link.href,
              label: t(`privacy.links.${link.key}`),
            }))}
          />
        ))}

      <Link to="/data" className={`${secondaryButton} self-start`}>
        {t('about.backup')}
      </Link>
    </div>
  )
}

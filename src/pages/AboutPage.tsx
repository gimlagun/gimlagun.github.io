import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSync } from '@/hooks/useSync'
import { textLink } from '@/lib/styles'

const pointKeys = ['privacy', 'offline'] as const

/** The license of the recordings asks for this credit. */
const voiceLinks = [
  { key: 'model', url: 'https://huggingface.co/HiTZ/StyleTTS2-eu' },
  { key: 'recordings', url: 'https://doi.org/10.5281/zenodo.17952596' },
  { key: 'license', url: 'https://creativecommons.org/licenses/by/4.0/' },
] as const

export function AboutPage() {
  const { t } = useTranslation()
  const { available } = useSync()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-title font-semibold tracking-tight">{t('about.title')}</h1>
        <p className="mt-3 text-ink-muted">{t('about.intro')}</p>
      </header>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {pointKeys.map((key) => {
          const suffix = key === 'privacy' && available ? 'Sync' : ''

          return (
            <li key={key} className="rounded-2xl border border-line bg-surface-raised p-5">
              <h2 className="font-semibold">{t(`about.points.${key}.title${suffix}`)}</h2>
              <p className="mt-1.5 text-reading text-ink-muted">
                {t(`about.points.${key}.body${suffix}`)}
              </p>
            </li>
          )
        })}
      </ul>

      <section>
        <h2 className="text-heading font-semibold">{t('about.voice.title')}</h2>
        <p className="mt-1.5 text-reading text-ink-muted">{t('about.voice.body')}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-6">
          {voiceLinks.map(({ key, url }) => (
            <a key={key} href={url} target="_blank" rel="noreferrer" className={textLink}>
              {t(`about.voice.${key}`)}
            </a>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-x-6">
        <Link to="/data" className={textLink}>
          {t('about.backup')}
        </Link>
        <Link to="/privacy" className={textLink}>
          {t('privacy.title')}
        </Link>
        <Link to="/terms" className={textLink}>
          {t('terms.title')}
        </Link>
      </div>
    </div>
  )
}

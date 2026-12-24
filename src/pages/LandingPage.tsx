import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useSync } from '@/hooks/useSync'
import { useThemeSync } from '@/hooks/useThemeSync'
import { primaryButton, secondaryButton } from '@/lib/styles'

const featureKeys = ['formats', 'workout', 'plans', 'catalog', 'library', 'progress'] as const

export function LandingPage() {
  const { t } = useTranslation()
  const { available } = useSync()
  useThemeSync()

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:px-8 display:max-w-7xl">
          <Link to="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            Gimlagun
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto w-full max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 lg:px-8 lg:pt-28 display:max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.18em] text-accent uppercase">
              {t('landing.eyebrow')}
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t('landing.title')}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-ink-muted">{t('landing.subtitle')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/routines" className={primaryButton}>
                {t('landing.cta')}
              </Link>
              <Link to="/library" className={secondaryButton}>
                {t('landing.secondaryCta')}
              </Link>
            </div>
            <p className="mt-4 text-sm text-ink-muted">
              {t(available ? 'landing.ctaHintSync' : 'landing.ctaHint')}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="landing-features"
          className="border-y border-line bg-surface-raised"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 display:max-w-7xl">
            <h2 id="landing-features" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('landing.featuresTitle')}
            </h2>
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featureKeys.map((key) => (
                <li key={key} className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="font-semibold">{t(`landing.features.${key}.title`)}</h3>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    {t(`landing.features.${key}.body`)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 display:max-w-7xl">
          <div className="flex flex-col gap-6 rounded-3xl border border-line bg-accent-soft p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {t('landing.finalTitle')}
              </h2>
            </div>
            <Link to="/routines" className={`${primaryButton} self-start lg:self-auto`}>
              {t('landing.finalCta')}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-5 text-sm text-ink-muted sm:px-6 lg:px-8 display:max-w-7xl">
          <Link
            to="/about"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.about')}
          </Link>
          <Link
            to="/privacy"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.privacy')}
          </Link>
          <Link
            to="/terms"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.terms')}
          </Link>
        </div>
      </footer>
    </div>
  )
}

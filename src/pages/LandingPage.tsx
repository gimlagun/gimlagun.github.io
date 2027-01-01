import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { StarterPicker } from '@/components/home/StarterPicker'
import { audienceGroups } from '@/components/landing/audienceGroups'
import {
  InstructionsPiece,
  NextSessionPiece,
  ProgressPiece,
} from '@/components/landing/PromisePieces'
import { WorkoutPreview } from '@/components/landing/WorkoutPreview'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { useSync } from '@/hooks/useSync'
import { useThemeSync } from '@/hooks/useThemeSync'
import { secondaryButton, textLink } from '@/lib/styles'

const promises = [
  { key: 'start', Piece: InstructionsPiece },
  { key: 'repeat', Piece: NextSessionPiece },
  { key: 'progress', Piece: ProgressPiece },
] as const

const container = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 display:max-w-7xl'
const sectionTitle = 'text-title font-semibold tracking-tight text-balance'

export function LandingPage() {
  const { t } = useTranslation()
  const { available } = useSync()
  useThemeSync()

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:px-8 display:max-w-7xl">
          <Link
            to="/"
            className="flex items-center gap-2 text-reading font-semibold tracking-tight"
          >
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            Gimlagun
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/routines"
              aria-label={t('landing.cta')}
              className="text-detail font-medium text-accent underline-offset-4 hover:underline"
            >
              {/* The full name does not fit beside the logo on the smallest phones. */}
              <span className="min-[375px]:hidden">{t('library.open')}</span>
              <span className="hidden min-[375px]:inline">{t('landing.cta')}</span>
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className={`${container} flex flex-col gap-8 pt-6 pb-10 sm:pt-12 sm:pb-16`}>
          <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
            <div>
              <h1 className="text-title font-semibold tracking-tight text-balance">
                {t('home.starterTitle')}
              </h1>
              <p className="mt-3 text-reading text-ink-muted">{t('landing.subtitle')}</p>
              <p className="mt-2 text-detail font-medium">
                {t(available ? 'landing.ctaHintSync' : 'landing.ctaHint')}
              </p>
            </div>
            <WorkoutPreview />
          </div>
          <StarterPicker />
        </section>

        <section
          aria-labelledby="landing-promises"
          className="border-y border-line bg-surface-raised"
        >
          <div className={`${container} py-10 sm:py-16`}>
            <h2 id="landing-promises" className={sectionTitle}>
              {t('landing.promises.title')}
            </h2>
            <ul className="mt-6 flex flex-col gap-10 sm:mt-10 sm:gap-14">
              {promises.map(({ key, Piece }) => (
                <li key={key} className="grid items-center gap-4 md:grid-cols-2 md:gap-10">
                  <div>
                    <h3 className="text-heading font-semibold tracking-tight">
                      {t(`landing.promises.${key}.title`)}
                    </h3>
                    <p className="mt-1.5 max-w-xl text-reading text-ink-muted">
                      {t(`landing.promises.${key}.body`)}
                    </p>
                  </div>
                  <Piece />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="landing-audience" className={`${container} py-10 sm:py-16`}>
          <h2 id="landing-audience" className={sectionTitle}>
            {t('landing.audience.title')}
          </h2>
          <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
            {audienceGroups.map(({ key, links }) => (
              <div key={key}>
                <h3 id={`landing-audience-${key}`} className="text-reading font-semibold">
                  {t(`landing.audience.groups.${key}`)}
                </h3>
                <ul
                  aria-labelledby={`landing-audience-${key}`}
                  className="flex flex-wrap gap-x-5 lg:flex-col"
                >
                  {links.map(({ labelKey, search }) => (
                    <li key={labelKey}>
                      <Link to={`/library?${search}`} className={textLink}>
                        {t(labelKey)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="landing-own" className="border-t border-line">
          <div className={`${container} py-10 sm:py-16`}>
            <h2 id="landing-own" className={sectionTitle}>
              {t('landing.own.title')}
            </h2>
            <p className="mt-3 max-w-2xl text-reading text-ink-muted">{t('landing.own.body')}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/routines/new" className={secondaryButton}>
                {t('landing.own.create')}
              </Link>
              <Link to="/plans/import" className={secondaryButton}>
                {t('landing.own.importPlan')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-5 text-detail text-ink-muted sm:px-6 lg:px-8 display:max-w-7xl">
          <Link
            to="/about"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.about')}
          </Link>
          <Link
            to="/install"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.install')}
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

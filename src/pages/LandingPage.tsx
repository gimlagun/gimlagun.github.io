import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { StarterPicker } from '@/components/home/StarterPicker'
import { WorkoutPreview } from '@/components/landing/WorkoutPreview'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { equipmentPresets } from '@/data/planTemplates'
import { useSync } from '@/hooks/useSync'
import { useThemeSync } from '@/hooks/useThemeSync'
import { primaryButton, secondaryButton } from '@/lib/styles'

const promiseKeys = ['start', 'repeat', 'progress'] as const

/** Ways a visitor recognizes themselves, each one a filtered library. */
const audiences = [
  { labelKey: 'landing.audience.beginner', search: 'level=beginner' },
  {
    labelKey: 'landing.audience.noEquipment',
    search: `equipment=${equipmentPresets.none.join(',')}`,
  },
  { labelKey: 'landing.audience.quick', search: 'duration=quick' },
  { labelKey: 'catalog.sports.running', search: 'sport=running' },
  { labelKey: 'catalog.sports.cycling', search: 'sport=cycling' },
  { labelKey: 'catalog.sports.swimming', search: 'sport=swimming' },
  { labelKey: 'catalog.sports.hiking', search: 'sport=hiking' },
  { labelKey: 'catalog.sports.padel', search: 'sport=padel' },
  { labelKey: 'catalog.sports.tennis', search: 'sport=tennis' },
  { labelKey: 'catalog.sports.skiing', search: 'sport=skiing' },
  { labelKey: 'catalog.sports.surfing', search: 'sport=surfing' },
  { labelKey: 'catalog.sports.yoga', search: 'sport=yoga' },
] as const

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
          <div className="flex items-center gap-3">
            <Link
              to="/routines"
              aria-label={t('landing.cta')}
              className="text-sm font-medium text-accent underline-offset-4 hover:underline"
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
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-8 pb-14 sm:px-6 sm:pt-14 sm:pb-20 lg:px-8 display:max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.18em] text-accent uppercase">
              {t('landing.eyebrow')}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              {t('home.starterTitle')}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">
              {t('landing.subtitle')}
            </p>
            <p className="mt-3 text-sm font-medium">
              {t(available ? 'landing.ctaHintSync' : 'landing.ctaHint')}
            </p>
          </div>
          <StarterPicker />
        </section>

        <section aria-labelledby="landing-preview" className="border-t border-line">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-2 lg:px-8 display:max-w-7xl">
            <div>
              <h2
                id="landing-preview"
                className="text-2xl font-semibold tracking-tight text-balance sm:text-4xl"
              >
                {t('landing.preview.title')}
              </h2>
              <p className="mt-4 text-ink-muted sm:text-lg">{t('landing.preview.body')}</p>
            </div>
            <WorkoutPreview />
          </div>
        </section>

        <section
          aria-labelledby="landing-promises"
          className="border-y border-line bg-surface-raised"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 display:max-w-7xl">
            <h2 id="landing-promises" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('landing.promises.title')}
            </h2>
            <ul className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              {promiseKeys.map((key) => (
                <li key={key} className="border-t-2 border-accent pt-4">
                  <h3 className="text-lg font-semibold">{t(`landing.promises.${key}.title`)}</h3>
                  <p className="mt-1.5 text-ink-muted">{t(`landing.promises.${key}.body`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="landing-audience"
          className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 display:max-w-7xl"
        >
          <h2 id="landing-audience" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t('landing.audience.title')}
          </h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {audiences.map(({ labelKey, search }) => (
              <li key={labelKey}>
                <Link to={`/library?${search}`} className={secondaryButton}>
                  {t(labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="landing-own" className="border-t border-line">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 display:max-w-7xl">
            <h2 id="landing-own" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('landing.own.title')}
            </h2>
            <p className="mt-4 max-w-2xl text-ink-muted sm:text-lg">{t('landing.own.body')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/routines/new" className={secondaryButton}>
                {t('landing.own.create')}
              </Link>
              <Link to="/plans/import" className={secondaryButton}>
                {t('landing.own.importPlan')}
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8 display:max-w-7xl">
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

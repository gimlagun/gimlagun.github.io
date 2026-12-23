import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import { applyTheme, readThemePreference } from '@/lib/theme'

const navItems = [
  { to: '/', labelKey: 'nav.routines', end: true, iconOnly: false },
  { to: '/plans', labelKey: 'nav.plans', end: false, iconOnly: false },
  { to: '/history', labelKey: 'nav.activity', end: false, iconOnly: false },
  { to: '/progress', labelKey: 'nav.progress', end: false, iconOnly: false },
  { to: '/settings', labelKey: 'nav.settings', end: false, iconOnly: true },
] as const

function SettingsIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-lg px-2.5 py-2 text-sm font-medium transition-colors sm:px-3',
    isActive
      ? 'bg-accent-soft text-accent'
      : 'text-ink-muted hover:bg-surface-raised hover:text-ink',
  ].join(' ')

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()

  useEffect(() => {
    applyTheme(readThemePreference())

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme(readThemePreference())
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:px-8 display:max-w-7xl">
          <NavLink
            to="/"
            className="flex items-center gap-2 text-base font-semibold tracking-tight"
          >
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            <span className="hidden min-[360px]:inline">Gimlagun</span>
          </NavLink>
          <div className="ml-auto flex items-center gap-2">
            <nav aria-label={t('nav.label')} className="flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                  {item.iconOnly ? (
                    <>
                      <SettingsIcon />
                      <span className="sr-only">{t(item.labelKey)}</span>
                    </>
                  ) : (
                    t(item.labelKey)
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-10 lg:px-8 display:max-w-7xl">
        {children}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-5 text-sm text-ink-muted sm:px-6 lg:px-8 display:max-w-7xl">
          <p>{t('footer.tagline')}</p>
          <Link
            to="/about"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            {t('nav.about')}
          </Link>
        </div>
      </footer>
    </div>
  )
}

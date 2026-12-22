import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import { applyTheme, readThemePreference } from '../lib/theme'

const navItems = [
  { to: '/', labelKey: 'nav.routines', end: true },
  { to: '/about', labelKey: 'nav.about', end: false },
  { to: '/settings', labelKey: 'nav.settings', end: false },
] as const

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
                  {t(item.labelKey)}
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
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 display:max-w-7xl">
          <p>{t('footer.tagline')}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>{t('footer.targets')}</p>
            <Link
              to="/data"
              className="underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {t('footer.data')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

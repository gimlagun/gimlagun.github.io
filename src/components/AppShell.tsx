import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { SyncCloud } from '@/components/sync/SyncCloud'
import { TrainingBar } from '@/components/workout/TrainingBar'
import { useSyncAttention } from '@/hooks/useSync'
import { useThemeSync } from '@/hooks/useThemeSync'

// `sections` are the paths that light up an item: sub-pages live outside its own path.
const navItems = [
  {
    to: '/routines',
    sections: ['/routines', '/library', '/sports', '/shared', '/workout'],
    labelKey: 'nav.train',
    Icon: RoutinesIcon,
    iconOnly: false,
  },
  {
    to: '/plans',
    sections: ['/plans'],
    labelKey: 'nav.plans',
    Icon: PlansIcon,
    iconOnly: false,
  },
  {
    to: '/history',
    sections: ['/history'],
    labelKey: 'nav.activity',
    Icon: ActivityIcon,
    iconOnly: false,
  },
  {
    to: '/progress',
    sections: ['/progress', '/log'],
    labelKey: 'nav.progress',
    Icon: ProgressIcon,
    iconOnly: false,
  },
  {
    to: '/settings',
    sections: ['/settings', '/profile', '/data', '/install'],
    labelKey: 'nav.settings',
    Icon: SettingsIcon,
    iconOnly: true,
  },
] as const

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0"
    >
      {children}
    </svg>
  )
}

function RoutinesIcon() {
  return (
    <NavIcon>
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </NavIcon>
  )
}

function PlansIcon() {
  return (
    <NavIcon>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </NavIcon>
  )
}

function ActivityIcon() {
  return (
    <NavIcon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </NavIcon>
  )
}

function ProgressIcon() {
  return (
    <NavIcon>
      <path d="M3 17l6-6 4 4 7-7" />
      <path d="M14 8h6v6" />
    </NavIcon>
  )
}

function SettingsIcon() {
  return (
    <NavIcon>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </NavIcon>
  )
}

function isInSection(pathname: string, sections: readonly string[]): boolean {
  return sections.some((section) => pathname === section || pathname.startsWith(`${section}/`))
}

// The phone labels scale with the viewport too, so five columns always fit.
const navLinkClass = (isActive: boolean) =>
  [
    'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[min(0.6875rem,3.1vw)] font-medium tracking-tight transition-colors sm:tracking-normal sm:flex-none sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm',
    isActive
      ? 'bg-accent-soft text-accent'
      : 'text-ink-muted hover:bg-surface-raised hover:text-ink',
  ].join(' ')

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  useThemeSync()
  const { pathname } = useLocation()
  const syncAttention = useSyncAttention()
  // The workout page has its own bottom bar, so phones keep only the logo link there, and
  // the training bar, which shows the same workout, stays away.
  const inWorkout = isInSection(pathname, ['/workout'])

  return (
    <div className="flex min-h-dvh flex-col bg-surface pb-[calc(var(--bottom-nav)+var(--training-bar))] text-ink">
      <a
        href="#content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="sr-only z-30 rounded-xl bg-accent px-5 py-3 text-detail font-semibold text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3"
      >
        {t('nav.skipToContent')}
      </a>
      {/* No backdrop filter on phones: it would anchor the fixed navigation to the header. */}
      <header className="staged:hidden top-0 z-10 border-b border-line bg-surface sm:bg-surface/80 sm:backdrop-blur tall:sticky">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:px-8 display:max-w-7xl">
          <NavLink
            to="/routines"
            className="flex items-center gap-2 text-reading font-semibold tracking-tight"
          >
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            <span className="sr-only min-[360px]:not-sr-only">Gimlagun</span>
          </NavLink>
          <SyncCloud />
          <nav
            aria-label={t('nav.label')}
            data-bottom-nav={inWorkout ? undefined : true}
            className={`-mx-3 w-[calc(100%+1.5rem)] items-stretch gap-px sm:mr-0 sm:ml-auto sm:flex sm:w-auto sm:items-center sm:gap-1 ${
              inWorkout
                ? 'hidden'
                : 'flex max-sm:tall:fixed max-sm:tall:inset-x-0 max-sm:tall:mx-0 max-sm:tall:w-full max-sm:tall:bottom-0 max-sm:tall:h-(--bottom-nav) max-sm:tall:border-t max-sm:tall:border-line max-sm:tall:bg-surface-raised max-sm:tall:px-1 max-sm:tall:pb-[env(safe-area-inset-bottom)]'
            }`}
          >
            {navItems.map(({ to, sections, labelKey, Icon, iconOnly }) => {
              const active = isInSection(pathname, sections)
              const attention = to === '/settings' ? syncAttention : null

              return (
                <Link
                  key={to}
                  to={to}
                  aria-label={attention ? `${t(labelKey)}. ${t(`sync.${attention}`)}` : t(labelKey)}
                  aria-current={pathname === to ? 'page' : active ? 'true' : undefined}
                  className={navLinkClass(active)}
                >
                  <span className="relative">
                    <Icon />
                    {/* Phones have the cloud in the header instead. */}
                    {attention ? (
                      <span
                        aria-hidden="true"
                        className={`absolute -top-1 -right-1 hidden size-2.5 rounded-full border-2 border-surface sm:block ${
                          attention === 'error' ? 'bg-danger' : 'bg-accent'
                        }`}
                      />
                    ) : null}
                  </span>
                  <span className={`max-w-full truncate ${iconOnly ? 'sm:hidden' : ''}`}>
                    {t(labelKey)}
                  </span>
                </Link>
              )
            })}
          </nav>
        </div>
      </header>

      <main
        id="content"
        tabIndex={-1}
        className="staged:max-w-none staged:p-0 mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-10 lg:px-8 display:max-w-7xl outline-none"
      >
        {children}
      </main>

      <footer className="staged:hidden border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-5 text-detail text-ink-muted sm:px-6 lg:px-8 display:max-w-7xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link
              to="/feedback"
              className="underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              {t('nav.feedback')}
            </Link>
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
        </div>
      </footer>

      {inWorkout ? null : <TrainingBar />}
    </div>
  )
}

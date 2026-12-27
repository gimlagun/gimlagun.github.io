import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { isStandalone } from '@/lib/installPrompt'

const links = [
  {
    to: '/library',
    labelKey: 'routines.library',
    // Books on a shelf.
    path: 'M5 4v16M9.5 4v16M14 4.5l5 15M3 20h18',
  },
  {
    to: '/routines/generate',
    labelKey: 'routineGenerator.page.title',
    // Sparkles.
    path: 'M10 5l1.8 5.2L17 12l-5.2 1.8L10 19l-1.8-5.2L3 12l5.2-1.8zM18.5 3v4M16.5 5h4',
  },
  {
    to: '/routines/new',
    labelKey: 'routines.new',
    path: 'M12 5v14M5 12h14',
  },
] as const

/** Only in the installed app: a browser opens links by itself. */
const pasteLink = {
  to: '/shared',
  labelKey: 'sharedRoutine.pasteLink',
  // Two links of a chain.
  path: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17',
} as const

/** The ways to get another routine: equal tiles on a phone, a row of buttons from `sm`. */
export function AddRoutineLinks() {
  const { t } = useTranslation()
  const shown = isStandalone() ? [...links, pasteLink] : links

  return (
    <div
      className={`grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap ${shown.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}
    >
      {shown.map(({ to, labelKey, path }) => (
        <Link
          key={to}
          to={to}
          className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-2 py-3 text-center text-xs leading-tight font-semibold transition-colors hover:border-accent sm:min-h-11 sm:flex-row sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0 text-accent"
          >
            <path d={path} />
          </svg>
          {t(labelKey)}
        </Link>
      ))}
    </div>
  )
}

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
    // Sliders: it goes by the answers.
    path: 'M4 8h8M16 8h4M4 16h4M12 16h8M14 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  },
  {
    to: '/routines/import?create',
    labelKey: 'planImport.title',
    // Sparkles, as everywhere for AI.
    path: 'M10 4l1.8 5.2L17 11l-5.2 1.8L10 18l-1.8-5.2L3 11l5.2-1.8zM18.5 3v4M16.5 5h4M19 16v4M17 18h4',
  },
  {
    to: '/routines/new',
    labelKey: 'plans.newOptions.manual.title',
    // A pencil.
    path: 'M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5zM14 6.5l3 3',
  },
] as const

/** Only in the installed app: a browser opens links by itself. */
const pasteLink = {
  to: '/shared',
  labelKey: 'sharedRoutine.pasteLink',
  // Two links of a chain.
  path: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17',
} as const

/**
 * The ways to get another routine: on a phone four equal tiles, with the link to paste as a slim
 * button below them, and a row of buttons from `sm`.
 */
export function AddRoutineLinks() {
  const { t } = useTranslation()

  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
      {links.map((link) => (
        <AddLink
          key={link.to}
          to={link.to}
          label={t(link.labelKey)}
          path={link.path}
          className="min-h-16 px-3"
        />
      ))}
      {isStandalone() ? (
        <AddLink
          to={pasteLink.to}
          label={t(pasteLink.labelKey)}
          path={pasteLink.path}
          className="col-span-2 min-h-11 justify-center px-3"
        />
      ) : null}
    </div>
  )
}

function AddLink({
  to,
  label,
  path,
  className,
}: {
  to: string
  label: string
  path: string
  /** Its size on a phone. */
  className: string
}) {
  return (
    <Link
      to={to}
      className={`flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-surface-raised py-2 text-detail leading-tight font-semibold transition-colors hover:border-accent active:bg-accent-soft sm:min-h-11 sm:gap-2 sm:px-4 ${className}`}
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
      <span className="min-w-0 break-words">{label}</span>
    </Link>
  )
}

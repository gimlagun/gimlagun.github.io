import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import type { RoutineInput } from '@/lib/routines'
import { secondaryButton } from '@/lib/styles'

/**
 * Copies a routine, the library's or the user's, into a new one of the user, and opens it. Made for the bottom bar, like
 * `ShareLibraryRoutine`: on a phone only the icon shows.
 */
export function CopyRoutine({ routine }: { routine: RoutineInput }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const copyRoutine = useCopyRoutine()

  function handleCopy() {
    const copy = copyRoutine(routine)
    void navigate(`/routines/${copy.id}`, { state: { added: true } })
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`${secondaryButton} gap-2 max-sm:w-11 max-sm:px-0`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0"
      >
        <rect x="9" y="9" width="12" height="12" rx="2" />
        <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
      </svg>
      <span className="max-sm:sr-only">{t('library.makeCopy')}</span>
    </button>
  )
}

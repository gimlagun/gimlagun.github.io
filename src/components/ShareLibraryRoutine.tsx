import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { libraryRoutineUrl, shareLink } from '@/lib/shareLink'
import { inputField, secondaryButton } from '@/lib/styles'

/**
 * Shares the link of a library routine and says what happened to it. Made for the bottom bar: on a
 * phone only the icon shows, and messages wait for the press and take a line of their own.
 */
export function ShareLibraryRoutine({
  libraryId,
  name,
  changed,
}: {
  libraryId: string
  name: string
  /** The user has their own version, which the link does not carry. */
  changed: boolean
}) {
  const { t } = useTranslation()
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const [pressed, setPressed] = useState(false)
  const url = libraryRoutineUrl(libraryId)

  async function handleShare() {
    setResult(null)
    setPressed(true)
    const outcome = await shareLink(name, url)
    setResult(outcome === 'copied' || outcome === 'failed' ? outcome : null)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleShare()}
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
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        <span className="max-sm:sr-only">{t('library.share')}</span>
      </button>
      <p
        role="status"
        className={
          result
            ? `text-sm font-medium ${result === 'failed' ? 'text-danger' : 'text-accent'}`
            : 'sr-only'
        }
      >
        {result === 'copied' ? t('library.linkCopied') : null}
        {result === 'failed' ? t('library.shareFailed') : null}
      </p>
      {result === 'failed' ? (
        <input
          readOnly
          value={url}
          aria-label={t('library.shareLink')}
          onFocus={(event) => event.target.select()}
          className={inputField}
        />
      ) : null}
      {changed && pressed ? (
        <p className="basis-full text-sm text-ink-muted">{t('library.shareOriginal')}</p>
      ) : null}
    </>
  )
}

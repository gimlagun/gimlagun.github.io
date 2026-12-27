import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { libraryRoutineUrl, shareLink } from '@/lib/shareLink'
import { secondaryButton } from '@/lib/styles'
import { ShareIcon, ShareResult } from './ShareParts'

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
        <ShareIcon />
        <span className="max-sm:sr-only">{t('library.share')}</span>
      </button>
      <ShareResult result={result} url={url} />
      {changed && pressed ? (
        <p className="basis-full text-sm text-ink-muted">{t('library.shareOriginal')}</p>
      ) : null}
    </>
  )
}

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { libraryRoutineUrl, shareLink } from '@/lib/shareLink'
import { secondaryButton } from '@/lib/styles'
import { ShareIcon, ShareResult } from './ShareParts'

/**
 * Shares the link of a library routine and says what happened to it. Made for the bottom bar: on a
 * phone only the icon shows, and messages wait for the press and take a line of their own.
 */
export function ShareLibraryRoutine({ libraryId, name }: { libraryId: string; name: string }) {
  const { t } = useTranslation()
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)

  async function handleShare() {
    setResult(null)
    const outcome = await shareLink(name, libraryRoutineUrl(libraryId))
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
      <ShareResult result={result} url={result ? libraryRoutineUrl(libraryId) : ''} />
    </>
  )
}

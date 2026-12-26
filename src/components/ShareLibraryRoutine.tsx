import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { libraryRoutineUrl, shareLink } from '@/lib/shareLink'
import { inputField, secondaryButton } from '@/lib/styles'

/** Shares the link of a library routine and says what happened to it. */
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
  const url = libraryRoutineUrl(libraryId)

  async function handleShare() {
    setResult(null)
    const outcome = await shareLink(name, url)
    setResult(outcome === 'copied' || outcome === 'failed' ? outcome : null)
  }

  return (
    <>
      <button type="button" onClick={() => void handleShare()} className={secondaryButton}>
        {t('library.share')}
      </button>
      <p
        role="status"
        className={`text-sm font-medium ${result === 'failed' ? 'text-danger' : 'text-accent'}`}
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
      {changed ? (
        <p className="basis-full text-sm text-ink-muted">{t('library.shareOriginal')}</p>
      ) : null}
    </>
  )
}

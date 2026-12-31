import { useTranslation } from 'react-i18next'
import { inputField } from '@/lib/styles'

export function ShareIcon() {
  return (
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
  )
}

/** Says what happened to a link, and shows it when it could be neither shared nor copied. */
export function ShareResult({ result, url }: { result: 'copied' | 'failed' | null; url: string }) {
  const { t } = useTranslation()

  return (
    <>
      <p
        role="status"
        className={
          result
            ? `text-detail font-medium ${result === 'failed' ? 'text-danger' : 'text-ink'}`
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
    </>
  )
}

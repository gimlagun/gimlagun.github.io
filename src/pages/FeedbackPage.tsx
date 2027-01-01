import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { buildIssueUrl, feedbackContext, type FeedbackKind } from '@/lib/feedback'
import { inputField, primaryButton } from '@/lib/styles'

const kinds: FeedbackKind[] = ['bug', 'idea', 'other']

export function FeedbackPage() {
  const { t } = useTranslation()
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [includeContext, setIncludeContext] = useState(true)
  const [lastUrl, setLastUrl] = useState<string | null>(null)

  const ready = title.trim() !== '' && details.trim() !== ''

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready) {
      return
    }

    const url = buildIssueUrl({
      kind,
      title,
      details,
      context: includeContext ? feedbackContext() : [],
    })

    window.open(url, '_blank', 'noopener,noreferrer')
    setLastUrl(url)
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <h1 className="text-title font-semibold tracking-tight">{t('feedback.title')}</h1>
        <p className="mt-3 text-ink-muted">{t('feedback.account')}</p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <fieldset>
          <legend className="text-detail font-medium">{t('feedback.kind')}</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {kinds.map((option) => (
              <label key={option} className="flex items-center gap-2 text-detail">
                <input
                  type="radio"
                  name="kind"
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="size-4 accent-accent"
                />
                {t(`feedback.kinds.${option}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="feedback-title" className="text-detail font-medium">
            {t('feedback.titleLabel')}
          </label>
          <input
            id="feedback-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('feedback.titlePlaceholder')}
            maxLength={120}
            required
            className={inputField}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="feedback-details" className="text-detail font-medium">
            {t('feedback.detailsLabel')}
          </label>
          <textarea
            id="feedback-details"
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder={t('feedback.detailsPlaceholder')}
            rows={6}
            maxLength={2000}
            required
            className={`${inputField} resize-y py-2.5`}
          />
        </div>

        <label className="flex items-start gap-3 text-detail">
          <input
            type="checkbox"
            checked={includeContext}
            onChange={(event) => setIncludeContext(event.target.checked)}
            className="mt-0.5 size-5 accent-accent"
          />
          {t('feedback.includeContext')}
        </label>

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            disabled={!ready}
            className={`${primaryButton} self-start disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {t('feedback.submit')}
          </button>
          <p className="text-detail text-ink-muted">{t('feedback.hint')}</p>
        </div>

        {lastUrl ? (
          <p role="status" className="text-reading text-ink-muted">
            {t('feedback.opened')}{' '}
            <a
              href={lastUrl}
              target="_blank"
              rel="noreferrer"
              className="text-accent underline-offset-4 hover:underline"
            >
              {t('feedback.fallback')}
            </a>
          </p>
        ) : null}
      </form>
    </div>
  )
}

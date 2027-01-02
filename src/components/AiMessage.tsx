import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '@/components/Disclosure'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'

type Outcome = { text: string; result: 'copied' | 'shared' | 'failed' }

/**
 * A message for the user's own AI: copy it, or hand it to an app where the browser can, and then
 * say what comes next. When neither works the text opens, ready to select.
 */
export function AiMessage({
  text,
  copyLabel,
  showLabel,
  primary = false,
  disabled = false,
  onHandedOver,
}: {
  text: string
  copyLabel: string
  /** Names the collapsed text. */
  showLabel: string
  primary?: boolean
  /** The message still lacks what the user has to say. */
  disabled?: boolean
  /** The message was copied or shared: the next step is to bring the answer. */
  onHandedOver?: () => void
}) {
  const { t } = useTranslation()
  const missingId = useId()
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState<Outcome | null>(null)
  // What was copied is out of date once an answer changes the text.
  const result = last?.text === text ? last.result : null
  // The DOM types promise both, but some browsers and webviews lack them.
  const { share, clipboard } = navigator as Partial<Pick<Navigator, 'share' | 'clipboard'>>

  function finish(next: Outcome['result']) {
    setLast({ text, result: next })
    if (next === 'failed') {
      setOpen(true)
    } else {
      onHandedOver?.()
    }
  }

  async function copy() {
    try {
      if (!clipboard) {
        throw new Error('No clipboard')
      }
      await clipboard.writeText(text)
      finish('copied')
    } catch {
      finish('failed')
    }
  }

  async function handOver() {
    try {
      await share?.call(navigator, { text })
      finish('shared')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        finish('failed')
      }
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          disabled={disabled}
          aria-describedby={disabled ? missingId : undefined}
          className={`${primary ? primaryButton : secondaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {copyLabel}
        </button>
        {share ? (
          <button
            type="button"
            onClick={handOver}
            disabled={disabled}
            aria-describedby={disabled ? missingId : undefined}
            className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {t('planImport.share')}
          </button>
        ) : null}
      </div>
      {disabled ? (
        <p id={missingId} className="text-detail text-ink-muted">
          {t('planImport.writeFirst')}
        </p>
      ) : null}
      <p
        role="status"
        className={`text-detail font-medium empty:hidden ${result === 'failed' ? 'text-danger' : 'text-ink'}`}
      >
        {result ? t(`planImport.handoff.${result}`) : null}
      </p>
      <Disclosure boxed open={open} onToggle={setOpen} summary={<>{showLabel}</>}>
        <textarea
          readOnly
          rows={10}
          value={text}
          aria-label={showLabel}
          onFocus={(event) => event.target.select()}
          className={`${inputField} mt-3 py-3 font-mono text-xs`}
        />
      </Disclosure>
    </div>
  )
}

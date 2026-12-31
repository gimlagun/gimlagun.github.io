import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { AiMessage } from './AiMessage'

export type AiAnswerProblem = {
  /** Said alone, when nothing in the text could be read. */
  whole: string | null
  title: string
  details: string[]
  /** The message that asks the AI for a correction; null when that would not help. */
  repair: string | null
}

/**
 * The step that brings the AI's answer back: with one tap where the browser lets the app read the
 * clipboard, else by hand or from a file. The page reads the text and says what is wrong with it.
 */
export function AiAnswerForm({
  answer,
  onChange,
  onReceive,
  problem,
  previewLabel,
  startOpen,
}: {
  answer: string
  onChange: (answer: string) => void
  /** A whole answer, to review at once. */
  onReceive: (answer: string) => void
  problem: AiAnswerProblem | null
  previewLabel: string
  /** Shows the text at first, because it is being fixed. */
  startOpen: boolean
}) {
  const { t } = useTranslation()
  // jsdom and some webviews have no clipboard even though the DOM type says otherwise.
  const clipboard = (typeof navigator === 'undefined' ? undefined : navigator.clipboard) as
    Clipboard | undefined
  // The text only matters when pasting with one tap is not possible, or something is being fixed.
  const [byHand, setByHand] = useState(!clipboard?.readText || startOpen)
  const [pasteBlocked, setPasteBlocked] = useState(false)
  const answerRef = useRef<HTMLTextAreaElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onReceive(answer)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      const text = await file.text()
      setPasteBlocked(false)
      onReceive(text)
    }
  }

  async function pasteAnswer() {
    const text = await clipboard?.readText().catch(() => '')
    setPasteBlocked(!text?.trim())
    if (text?.trim()) {
      onReceive(text)
    } else {
      setByHand(true)
      // The field appears with this change.
      requestAnimationFrame(() => answerRef.current?.focus())
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <h2 className="text-heading font-semibold tracking-tight">{t('planImport.answerTitle')}</h2>

      {clipboard?.readText ? (
        <button type="button" onClick={pasteAnswer} className={`${primaryButton} self-start`}>
          {t('planImport.pasteAnswer')}
        </button>
      ) : null}
      {pasteBlocked ? (
        <p role="alert" className="text-detail font-medium text-danger">
          {t('planImport.pasteBlocked')}
        </p>
      ) : null}

      {problem ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-danger/40 bg-surface p-4 text-detail"
        >
          {problem.whole ? (
            <p className="font-medium text-danger">{problem.whole}</p>
          ) : (
            <>
              <p className="font-semibold text-danger">{problem.title}</p>
              <p>{t('planImport.errorsBody')}</p>
              <details className="w-full">
                <summary className="cursor-pointer font-medium">
                  {t('planImport.errorsDetail')}
                </summary>
                <ul className="mt-2 flex flex-col gap-1">
                  {problem.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              </details>
            </>
          )}
          {problem.repair === null ? null : (
            <AiMessage
              text={problem.repair}
              copyLabel={t('planImport.copyRepair')}
              showLabel={t('planImport.showRepair')}
            />
          )}
        </div>
      ) : null}

      <details
        open={byHand}
        onToggle={(event) => setByHand(event.currentTarget.open)}
        className="rounded-xl border border-line p-3"
      >
        <summary className="cursor-pointer text-detail font-medium">
          {t('planImport.byHand')}
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ai-answer" className="text-detail font-medium">
              {t('planImport.answerLabel')}
            </label>
            <textarea
              id="ai-answer"
              ref={answerRef}
              rows={8}
              value={answer}
              onChange={(event) => {
                setPasteBlocked(false)
                onChange(event.target.value)
              }}
              className={`${inputField} min-h-40 py-3 font-mono text-xs`}
            />
          </div>
          <button
            type="submit"
            disabled={answer.trim() === ''}
            className={`${secondaryButton} self-start disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {previewLabel}
          </button>
          <label className="flex max-w-full min-w-0 flex-col gap-1.5 text-detail font-medium">
            {t('planImport.fileLabel')}
            <input
              type="file"
              accept=".json,.txt,.md,application/json,text/plain"
              onChange={handleFile}
              className="w-full min-w-0 text-detail text-ink-muted"
            />
          </label>
        </div>
      </details>
    </form>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { inputField } from '@/lib/styles'
import { SaveError } from './SaveError'

const SAVE_DELAY_MS = 800

/**
 * The note of one session. Typing only updates this field; the history is
 * written after a pause, on blur, and when the page or the field goes away.
 */
export function NoteField({
  note,
  onSave,
}: {
  note: string
  /** Returns false when the note could not be stored. */
  onSave: (note: string) => boolean
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(note)
  const [failed, setFailed] = useState(false)
  const latest = useRef(value)
  const saved = useRef(note)
  const save = useRef(onSave)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    save.current = onSave
  }, [onSave])

  const flush = useRef(() => {
    window.clearTimeout(timer.current)
    if (latest.current === saved.current) {
      return
    }

    const stored = save.current(latest.current)
    if (stored) {
      saved.current = latest.current
    }
    setFailed(!stored)
  })

  useEffect(() => {
    const run = flush.current
    window.addEventListener('pagehide', run)
    return () => {
      window.removeEventListener('pagehide', run)
      run()
    }
  }, [])

  return (
    <div className="mt-3 flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <span className="text-detail font-medium text-ink-muted">{t('history.sessionNotes')}</span>
        <textarea
          rows={2}
          value={value}
          onChange={(event) => {
            latest.current = event.target.value
            setValue(event.target.value)
            window.clearTimeout(timer.current)
            timer.current = window.setTimeout(flush.current, SAVE_DELAY_MS)
          }}
          onBlur={() => flush.current()}
          placeholder={t('history.sessionNotesPlaceholder')}
          className={`${inputField} text-detail`}
        />
      </label>
      {failed ? <SaveError /> : null}
    </div>
  )
}

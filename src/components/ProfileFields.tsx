import { useEffect, useId, useRef, useState } from 'react'
import { inputField } from '@/lib/styles'

/**
 * A number of the profile. It is saved on blur or Enter, never while typing, and only when what was
 * typed is not what is already shown.
 */
export function ProfileNumberField({
  label,
  hint,
  shown,
  inputMode,
  onCommit,
}: {
  label: string
  hint: string
  /** The stored value as text, empty when there is none. */
  shown: string
  inputMode: 'numeric' | 'decimal'
  /** Stores the number, or null for none. Returns why it cannot, or null. */
  onCommit: (value: number | null) => string | null
}) {
  const id = useId()
  /** What the user typed; null while the field shows the stored value. */
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // A sync may replace the value; what is being typed stays.
    if (document.activeElement !== inputRef.current) {
      setDraft(null)
      setError(null)
    }
  }, [shown])

  function commit() {
    if (draft === null) {
      return
    }

    const text = draft.trim()
    if (text === shown) {
      setDraft(null)
      setError(null)
      return
    }

    const value = text === '' ? null : Number(text.replace(',', '.'))
    const problem = onCommit(value)
    setError(problem)
    if (problem === null) {
      setDraft(null)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-reading font-semibold">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="text"
        inputMode={inputMode}
        value={draft ?? shown}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commit()
          }
        }}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error ${id}-hint` : `${id}-hint`}
        className={`${inputField} w-full`}
      />
      {error ? (
        <p id={`${id}-error`} className="text-detail font-medium text-danger">
          {error}
        </p>
      ) : null}
      <p id={`${id}-hint`} className="text-detail text-ink-muted">
        {hint}
      </p>
    </div>
  )
}

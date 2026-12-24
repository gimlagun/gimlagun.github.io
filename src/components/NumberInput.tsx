import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'

type NumberInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'min' | 'max' | 'step'
> & {
  value: number | null
  onValueChange: (value: number | null) => void
  min?: number
  max?: number
  /** Rounds the reported value to a whole number. */
  integer?: boolean
}

function toDraft(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '' : String(value)
}

function clamp(value: number, min?: number, max?: number): number {
  let next = value
  if (min !== undefined) next = Math.max(min, next)
  if (max !== undefined) next = Math.min(max, next)
  return next
}

/**
 * Numeric input that keeps what the user typed while editing and only
 * normalizes it on blur, so clearing the field or typing decimals works.
 */
export function NumberInput({
  value,
  onValueChange,
  min,
  max,
  integer = false,
  inputMode = 'decimal',
  onFocus,
  onBlur,
  ...rest
}: NumberInputProps) {
  const [draft, setDraft] = useState(toDraft(value))
  const editing = useRef(false)

  useEffect(() => {
    if (!editing.current) {
      setDraft(toDraft(value))
    }
  }, [value])

  return (
    <input
      {...rest}
      type="text"
      inputMode={inputMode}
      value={draft}
      onFocus={(event) => {
        editing.current = true
        onFocus?.(event)
      }}
      onChange={(event) => {
        const raw = event.target.value
        setDraft(raw)
        const parsed = Number.parseFloat(raw.replace(',', '.'))
        onValueChange(
          Number.isFinite(parsed) ? clamp(integer ? Math.round(parsed) : parsed, min, max) : null,
        )
      }}
      onBlur={(event) => {
        editing.current = false
        setDraft(toDraft(value))
        onBlur?.(event)
      }}
    />
  )
}

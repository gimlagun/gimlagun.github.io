import type { ReactNode } from 'react'
import { choiceChip } from '@/lib/styles'

/** One question of a form: what it asks, and its answers below. The generators and the profile share it. */
export function Question({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      {/* A legend ignores the gap of its fieldset. */}
      <legend className="mb-2 text-reading font-semibold">{label}</legend>
      <div className="flex flex-col gap-3">{children}</div>
    </fieldset>
  )
}

/** Answers of which one is chosen. Pressing it again does nothing, or unsets it with `onUnset`. */
export function Choices<T extends string | number>({
  options,
  value,
  onChange,
  onUnset,
}: {
  options: readonly { id: T; label: string }[]
  /** Null while not answered. */
  value: T | null
  onChange: (value: T) => void
  onUnset?: () => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => (value === id ? onUnset?.() : onChange(id))}
          className={choiceChip(value === id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

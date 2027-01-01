import { useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** A card of settings, one per row. */
export function SettingsSection({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId()

  return (
    <section aria-labelledby={title ? id : undefined}>
      {title ? (
        <h2 id={id} className="mb-2 px-1 text-detail font-semibold text-ink-muted">
          {title}
        </h2>
      ) : null}
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface-raised">
        {children}
      </div>
    </section>
  )
}

const rowClass = 'flex min-h-14 items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5'

function RowText({ label, hint }: { label: string; hint?: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-detail font-medium">{label}</span>
      {hint ? (
        <span className="text-detail text-ink-muted first-letter:uppercase">{hint}</span>
      ) : null}
    </span>
  )
}

/** Opens a page of its own. The hint says what is there now. */
export function SettingsLink({ to, label, hint }: { to: string; label: string; hint: string }) {
  return (
    <Link
      to={to}
      className={`${rowClass} transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-surface`}
    >
      <RowText label={label} hint={hint} />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0 text-ink-muted"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  )
}

/** Text with a button at its side. */
export function SettingsAction({
  label,
  hint,
  children,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={rowClass}>
      <RowText label={label} hint={hint} />
      <span className="shrink-0">{children}</span>
    </div>
  )
}

/** On or off: the whole row can be pressed. */
export function SettingsToggle({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()

  return (
    <label className={`${rowClass} ${disabled ? '' : 'cursor-pointer'}`}>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={id} className="text-detail font-medium">
          {label}
        </span>
        <span id={`${id}-hint`} className="text-detail text-ink-muted">
          {hint}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-labelledby={id}
        aria-describedby={`${id}-hint`}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-7 w-12 shrink-0 cursor-[inherit] appearance-none rounded-full border border-transparent bg-line-strong transition-colors before:absolute before:top-[3px] before:left-[3px] before:size-5 before:rounded-full before:border before:border-transparent before:bg-surface-raised before:transition-transform checked:bg-accent checked:before:translate-x-5 disabled:opacity-40"
      />
    </label>
  )
}

/** One of a few short options, all of them in sight. */
export function SettingsChoice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  const id = useId()

  return (
    <div role="radiogroup" aria-labelledby={id} className={`${rowClass} flex-wrap`}>
      <span id={id} className="text-detail font-medium">
        {label}
      </span>
      <div className="flex rounded-xl border border-line-strong p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-10 min-w-11 cursor-pointer items-center justify-center rounded-[0.625rem] px-3 text-detail font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
              value === option.value ? 'bg-accent text-accent-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  )
}

/** One of several values in a select, with a line of help under the label. */
export function SettingsSelect({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string
  hint?: string
  options: readonly { value: number; label: string }[]
  value: number
  onChange: (value: number) => void
}) {
  const id = useId()

  return (
    <div className={rowClass}>
      <label htmlFor={id} className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-detail font-medium">{label}</span>
        {hint ? <span className="text-detail text-ink-muted">{hint}</span> : null}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 shrink-0 rounded-xl border border-line-strong bg-surface px-3 text-detail font-medium"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

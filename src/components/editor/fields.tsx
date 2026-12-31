import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Chevron } from '@/components/Chevron'
import { NumberInput } from '@/components/NumberInput'
import { inputField } from '@/lib/styles'
import { useEditor, useFieldErrorProps } from './editorContext'

/** Text button with a full-height touch target that keeps its row compact. */
export function LinkButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mt-2 -mb-1.5 inline-flex min-h-11 items-center text-detail font-semibold text-accent underline-offset-4 hover:underline"
    >
      {children}
    </button>
  )
}

/** The message of the control that stopped the save, next to that control. */
export function FieldError({ fieldId }: { fieldId: string }) {
  const { t } = useTranslation()
  const { error } = useEditor()

  return error?.fieldId === fieldId ? (
    <p id={`${fieldId}-error`} className="text-detail font-medium text-danger">
      {t(error.messageKey)}
    </p>
  ) : null
}

export function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
  ariaLabel,
}: {
  id: string
  label: string
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
  /** A name that tells it from the same field of another row. */
  ariaLabel?: string
}) {
  const errorProps = useFieldErrorProps(id)

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-detail font-medium">
        {label}
      </label>
      <NumberInput
        id={id}
        aria-label={ariaLabel}
        {...errorProps}
        inputMode="numeric"
        min={min}
        max={max}
        integer
        value={Number.isFinite(value) ? value : null}
        onValueChange={(next) => onChange(next ?? min ?? 0)}
        className={inputField}
      />
    </div>
  )
}

/** A number that may be left empty. */
export function OptionalNumberField({
  id,
  label,
  value,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number | null
  max: number
  onChange: (value: number | null) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-detail font-medium">
        {label}
      </label>
      <NumberInput
        id={id}
        inputMode="numeric"
        min={0}
        max={max}
        integer
        value={value}
        onValueChange={onChange}
        className={inputField}
      />
    </div>
  )
}

/** A value the form cannot edit as a number, as read-only text with the way to make it one. */
export function ReadOnlyAmount({
  id,
  label,
  text,
  action,
  onAction,
}: {
  id: string
  label: string
  text: string
  action: string
  onAction: () => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-detail font-medium">
        {label}
      </span>
      <p
        id={id}
        aria-labelledby={`${id}-label`}
        className="flex min-h-11 items-center text-detail text-ink-muted"
      >
        {text}
      </p>
      <LinkButton onClick={onAction}>{action}</LinkButton>
    </div>
  )
}

/** Rarely used fields. They show from the start when any of them holds a value. */
export function MoreOptions({ inUse, children }: { inUse: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  const [choice, setChoice] = useState<boolean | null>(null)
  // Stays true once used, so emptying a field does not close the section mid-edit.
  const [used, setUsed] = useState(inUse)
  if (inUse && !used) {
    setUsed(true)
  }

  const open = choice ?? used

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setChoice(!open)}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-detail font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        {t('editor.moreOptions')}
        <Chevron open={open} />
      </button>
      {open ? children : null}
    </div>
  )
}

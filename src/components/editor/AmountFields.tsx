import { useTranslation } from 'react-i18next'
import type { Amount, Exercise } from '@/lib/blockModel'
import { amountKind, withAmountKind, type AmountKind } from '@/lib/editorBlock'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import type { Metric } from '@/lib/routines'
import { inputField } from '@/lib/styles'
import { useEditor } from './editorContext'
import { FieldError, NumberField } from './fields'

const kinds: readonly AmountKind[] = ['exact', 'range', 'atLeast', 'open']

/** The way an amount is asked for: exactly, between two numbers, from a number up, or as many as can be. */
export function AmountKindSelect({
  id,
  exercise,
  metric,
  value,
  onChange,
  ariaLabel,
  label,
}: {
  id: string
  exercise: Pick<Exercise, 'ref'>
  metric: Metric
  value: Amount
  onChange: (value: Amount) => void
  ariaLabel?: string
  /** Shown above it; defaults to "Amount". */
  label?: string
}) {
  const { t } = useTranslation()

  return (
    <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
      <label htmlFor={id} className="text-detail font-medium">
        {label ?? t('editor.amountKind')}
      </label>
      <select
        id={id}
        aria-label={ariaLabel}
        value={amountKind(value)}
        onChange={(event) =>
          onChange(
            withAmountKind(
              exercise,
              metric,
              value,
              kinds.find((kind) => kind === event.target.value) ?? 'exact',
            ),
          )
        }
        className={inputField}
      >
        {kinds.map((kind) => (
          <option key={kind} value={kind}>
            {t(`editor.amountKinds.${kind}`)}
          </option>
        ))}
      </select>
    </div>
  )
}

/**
 * The fields of an amount, as grid cells: one number, two for a range, one for "at least", or the
 * word for an open one. The first number has `id`, which is where an error points.
 */
export function AmountFields(props: {
  id: string
  label: string
  ariaPrefix?: string
  metric: Metric
  value: Amount
  onChange: (value: Amount) => void
}) {
  const { error } = useEditor()

  return (
    <>
      <AmountBody {...props} />
      {error?.fieldId === props.id ? (
        <div className="col-span-full">
          <FieldError fieldId={props.id} />
        </div>
      ) : null}
    </>
  )
}

function AmountBody({
  id,
  label,
  ariaPrefix,
  metric,
  value,
  onChange,
}: {
  id: string
  /** The name of the amount, such as "Reps". */
  label: string
  /** Put before the name of every field of a row, so rows can be told apart. */
  ariaPrefix?: string
  metric: Metric
  value: Amount
  onChange: (value: Amount) => void
}) {
  const { t } = useTranslation()
  const min = metric === 'reps' ? 1 : 0
  const aria = (text: string) => (ariaPrefix ? `${ariaPrefix} · ${text}` : undefined)
  const kind = amountKind(value)

  if (value === null) {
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
          {t('workout.openTarget')}
        </p>
      </div>
    )
  }

  if (typeof value === 'number') {
    return (
      <NumberField
        id={id}
        label={label}
        ariaLabel={aria(label)}
        value={value}
        min={min}
        max={MAX_TARGET_VALUE}
        onChange={onChange}
      />
    )
  }

  if (kind === 'atLeast') {
    const text = t('editor.amountAtLeast', { what: label })
    return (
      <NumberField
        id={id}
        label={text}
        ariaLabel={aria(text)}
        value={value.min}
        min={min}
        max={MAX_TARGET_VALUE}
        onChange={(next) => onChange({ min: next, max: null })}
      />
    )
  }

  // Each field changes only itself: a range may be backwards for a moment while it is typed.
  const from = t('editor.amountFrom', { what: label })
  const to = t('editor.amountTo', { what: label })
  return (
    <>
      <NumberField
        id={id}
        label={from}
        ariaLabel={aria(from)}
        value={value.min}
        min={min}
        max={MAX_TARGET_VALUE}
        onChange={(next) => onChange({ min: next, max: value.max })}
      />
      <NumberField
        id={`${id}-to`}
        label={to}
        ariaLabel={aria(to)}
        value={value.max ?? value.min}
        min={min}
        max={MAX_TARGET_VALUE}
        onChange={(next) => onChange({ min: value.min, max: next })}
      />
    </>
  )
}

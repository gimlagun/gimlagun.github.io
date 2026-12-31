import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { formatPace } from '@/lib/format'
import { formatMetricValue } from '@/lib/metrics'
import type { Actual, PerformedItem } from '@/lib/routines'
import { formatWeight, toDisplayWeight, toKilograms, type WeightUnit } from '@/lib/units'
import { SaveError } from './SaveError'

const chipButton =
  'inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-detail text-ink transition-colors hover:border-accent hover:text-accent pointer-coarse:min-h-11'
const compactInput =
  'h-9 w-20 rounded-md border border-line-strong bg-surface-raised px-2 text-detail text-ink pointer-coarse:h-11'
const primary =
  'inline-flex min-h-9 items-center justify-center rounded-md bg-accent px-3 text-detail font-semibold text-accent-ink transition-opacity hover:opacity-90 pointer-coarse:min-h-11'
const secondary =
  'inline-flex min-h-9 items-center justify-center rounded-md border border-line px-3 text-detail font-semibold transition-colors hover:bg-surface pointer-coarse:min-h-11'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-0.5">
      <span className="text-detail text-ink-muted">{label}</span>
      {children}
    </label>
  )
}

/** One performed set, shown as a chip that can be corrected in place. */
export function SetChip({
  item,
  unit,
  onSave,
}: {
  item: PerformedItem
  unit: WeightUnit
  /** Returns false when the correction could not be stored. */
  onSave: (actual: Actual) => boolean
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [weight, setWeight] = useState('')
  const [rpe, setRpe] = useState('')
  const [failed, setFailed] = useState(false)
  const chipRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  // Closing the editor hands focus back to the chip that opened it.
  useEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false
      chipRef.current?.focus()
    }
  }, [editing])

  const metricLabel = t(`metrics.${item.target.metric}`)
  const showWeight = item.actual.weightKg !== null || item.target.weightKg !== null
  const weightLabel = t('workout.weightLabel', { unit })
  const pace =
    item.target.metric === 'distance' && item.actual.durationSeconds !== null
      ? formatPace(item.actual.durationSeconds, item.actual.value ?? 0)
      : null
  const summary = [
    formatMetricValue(item.target.metric, item.actual.value) +
      (item.actual.weightKg !== null
        ? ` × ${formatWeight(item.actual.weightKg, unit)} ${unit}`
        : ''),
    item.actual.rpe !== null ? `${t('history.rpe')} ${item.actual.rpe}` : '',
    pace ?? '',
  ]
    .filter(Boolean)
    .join(' · ')

  function open() {
    setValue(item.actual.value === null ? '' : String(item.actual.value))
    const displayWeight = toDisplayWeight(item.actual.weightKg, unit)
    setWeight(displayWeight === null ? '' : String(displayWeight))
    setRpe(item.actual.rpe === null ? '' : String(item.actual.rpe))
    setFailed(false)
    setEditing(true)
  }

  function close() {
    restoreFocus.current = true
    setEditing(false)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedValue = Number.parseFloat(value)
    const parsedWeight = Number.parseFloat(weight)
    const parsedRpe = Number.parseFloat(rpe)

    const stored = onSave({
      value: Number.isNaN(parsedValue) ? null : Math.max(0, parsedValue),
      weightKg: showWeight
        ? Number.isNaN(parsedWeight)
          ? null
          : Math.max(0, toKilograms(parsedWeight, unit) ?? 0)
        : null,
      rpe: Number.isNaN(parsedRpe) ? null : Math.min(10, Math.max(1, parsedRpe)),
      durationSeconds: item.actual.durationSeconds,
    })

    if (stored) {
      close()
    } else {
      setFailed(true)
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={save}
        className="flex flex-wrap items-end gap-1.5 rounded-md border border-accent bg-surface p-2"
      >
        <Field label={metricLabel}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            autoFocus
            value={value}
            placeholder={String(item.target.value)}
            onChange={(event) => setValue(event.target.value)}
            aria-label={`${item.exerciseName} · ${metricLabel}`}
            className={compactInput}
          />
        </Field>
        {showWeight ? (
          <Field label={weightLabel}>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={unit === 'kg' ? 0.5 : 1}
              value={weight}
              placeholder={toDisplayWeight(item.target.weightKg, unit)?.toString() ?? ''}
              onChange={(event) => setWeight(event.target.value)}
              aria-label={`${item.exerciseName} · ${weightLabel}`}
              className={compactInput}
            />
          </Field>
        ) : null}
        <Field label={t('history.rpe')}>
          <input
            type="number"
            inputMode="decimal"
            min={1}
            max={10}
            step={0.5}
            value={rpe}
            onChange={(event) => setRpe(event.target.value)}
            aria-label={`${item.exerciseName} · ${t('history.rpe')}`}
            className={compactInput}
          />
        </Field>
        <button type="submit" className={primary}>
          {t('common.save')}
        </button>
        <button type="button" onClick={close} className={secondary}>
          {t('common.cancel')}
        </button>
        {failed ? (
          <div className="w-full">
            <SaveError />
          </div>
        ) : null}
      </form>
    )
  }

  return (
    <button
      ref={chipRef}
      type="button"
      onClick={open}
      aria-label={`${item.exerciseName} · ${summary} · ${t('history.editSet')}`}
      className={chipButton}
    >
      <span>{summary}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-3 shrink-0 text-ink-muted"
      >
        <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
      </svg>
    </button>
  )
}

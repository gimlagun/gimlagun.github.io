import { useTranslation } from 'react-i18next'
import type { Metric } from '@/lib/routines'
import { inputField } from '@/lib/styles'

/** Efforts a prescription can ask for: below 5 is a warm-up, not training. */
const EFFORTS = [5, 6, 7, 8, 9, 10] as const

/** The target effort of a set (RPE), told in reps in reserve when the work is counted in reps. */
export function EffortSelect({
  id,
  label,
  ariaLabel,
  metric,
  value,
  onChange,
}: {
  id: string
  label: string
  ariaLabel?: string
  metric: Metric
  value: number | null
  onChange: (value: number | null) => void
}) {
  const { t } = useTranslation()
  // A value from elsewhere that is not on the list is shown, never changed silently.
  const options: number[] =
    value !== null && !(EFFORTS as readonly number[]).includes(value)
      ? [value, ...EFFORTS]
      : [...EFFORTS]

  const text = (effort: number): string => {
    if (!(EFFORTS as readonly number[]).includes(effort)) {
      return String(effort)
    }

    if (metric === 'reps' && effort === 10) {
      return `10 · ${t('editor.effortNothingLeft')}`
    }

    if (metric === 'reps' && effort >= 6) {
      return `${effort} · ${t('editor.effortReserve', { count: 10 - effort })}`
    }

    return `${effort} · ${t(`editor.effortLevels.${effort}`)}`
  }

  return (
    <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
      <label htmlFor={id} className="text-detail font-medium">
        {label}
      </label>
      <select
        id={id}
        aria-label={ariaLabel}
        value={value === null ? '' : String(value)}
        onChange={(event) =>
          onChange(event.target.value === '' ? null : Number(event.target.value))
        }
        className={inputField}
      >
        <option value="">{t('editor.effortNone')}</option>
        {options.map((effort) => (
          <option key={effort} value={effort}>
            {text(effort)}
          </option>
        ))}
      </select>
    </div>
  )
}

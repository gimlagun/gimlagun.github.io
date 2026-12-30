import { useTranslation } from 'react-i18next'
import { choiceChip } from '@/lib/styles'

/** How many times a week to train. Its fieldset names it. */
export function TimesPerWeekPicker({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-wrap gap-2">
      {[1, 2, 3, 4, 5, 6, 7].map((times) => (
        <button
          key={times}
          type="button"
          aria-pressed={value === times}
          aria-label={t('plans.timesPerWeek', { count: times })}
          onClick={() => onChange(times)}
          className={choiceChip(value === times)}
        >
          {times}
        </button>
      ))}
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { readPeriod, type ProgressPeriod } from '@/lib/progressPeriod'
import { inputField } from '@/lib/styles'

/** How far back Progress looks. */
export function PeriodSelect({
  period,
  onChange,
}: {
  period: ProgressPeriod
  onChange: (period: ProgressPeriod) => void
}) {
  const { t } = useTranslation()

  return (
    <label className="flex items-center gap-2 text-detail">
      <span className="font-medium">{t('progress.period')}</span>
      <select
        value={period}
        onChange={(event) => onChange(readPeriod(event.target.value))}
        className={`${inputField} w-auto`}
      >
        <option value="all">{t('progress.periods.all')}</option>
        <option value="1y">{t('progress.periods.year')}</option>
        <option value="3m">{t('progress.periods.quarter')}</option>
      </select>
    </label>
  )
}

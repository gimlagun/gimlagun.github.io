import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import type { LastPerformance } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import { formatWeight } from '@/lib/units'

export function LastPerformanceHint({
  performance,
  name = null,
}: {
  performance: LastPerformance | null
  /** Whose it is, where several exercises are listed. */
  name?: string | null
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()

  if (!performance) {
    return null
  }

  const shown = performance.sets.slice(0, 4)

  return (
    <p className="text-sm text-ink-muted roomy:text-base display:text-xl">
      <span className="font-medium">
        {name ? `${name} · ` : ''}
        {t('workout.lastTime')}:
      </span>{' '}
      {shown.map((item, index) => (
        <span key={`${item.roundIndex}-${item.setIndex}-${item.side ?? 'both'}`}>
          {index > 0 ? ' · ' : ''}
          {formatMetricValue(item.target.metric, item.actual.value)}
          {item.side ? ` (${t(`workout.sides.${item.side}`)})` : ''}
          {item.actual.weightKg !== null
            ? ` × ${formatWeight(item.actual.weightKg, unit)} ${unit}`
            : ''}
        </span>
      ))}
      {performance.sets.length > shown.length ? ` +${performance.sets.length - shown.length}` : ''}
    </p>
  )
}

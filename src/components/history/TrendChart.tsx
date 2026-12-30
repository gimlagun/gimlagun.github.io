import { useTranslation } from 'react-i18next'
import { formatDate } from '@/lib/locale'

export type TrendPoint = { at: string; value: number }

const WIDTH = 240
const HEIGHT = 48
const PADDING = 4
/** Least height of the scale, as a part of the highest value, so that one rep looks like one rep. */
const MIN_SCALE = 0.2

/**
 * Trend of one exercise: points spaced by date, with the plotted metric, the
 * first and latest values and the change written out. The same sentence names
 * the graphic for screen readers.
 */
export function TrendChart({
  name,
  metricLabel,
  points,
  format,
}: {
  name: string
  metricLabel: string
  /** Oldest first, at least two. */
  points: TrendPoint[]
  format: (value: number) => string
}) {
  const { t } = useTranslation()
  const first = points[0]
  const latest = points.at(-1)
  if (!first || !latest) {
    return null
  }

  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const scale = Math.max(max - min, max * MIN_SCALE)
  const bottom = (min + max - scale) / 2
  const start = Date.parse(first.at)
  const period = Date.parse(latest.at) - start

  const coordinates = points.map((point, index) => {
    const along =
      period > 0 ? (Date.parse(point.at) - start) / period : index / Math.max(1, points.length - 1)
    const up = scale > 0 ? (point.value - bottom) / scale : 0.5
    const x = PADDING + along * (WIDTH - PADDING * 2)
    const y = PADDING + (1 - up) * (HEIGHT - PADDING * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const delta = latest.value - first.value
  // Back where it began: the line says it, without a change to write.
  const change =
    format(first.value) === format(latest.value)
      ? null
      : `${delta > 0 ? '+' : '−'}${format(Math.abs(delta))}`
  const date = (at: string) => formatDate(at, { dateStyle: 'medium' })
  const summary = t(change === null ? 'progress.trendSummarySame' : 'progress.trendSummary', {
    name,
    metric: metricLabel,
    first: format(first.value),
    firstDate: date(first.at),
    latest: format(latest.value),
    latestDate: date(latest.at),
    change: change ?? '',
    low: format(min),
    high: format(max),
  })

  return (
    <figure className="flex w-full max-w-72 flex-col gap-1.5 md:max-w-none">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-ink-muted">
        <span className="font-medium">{metricLabel}</span>
        <span>{t('progress.range', { low: format(min), high: format(max) })}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={summary}
        className="h-16 w-full text-accent"
      >
        <polyline
          points={coordinates.join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="flex justify-between gap-3 text-xs tabular-nums">
        <p>
          <span className="block font-semibold">{format(first.value)}</span>
          <span className="text-ink-muted">{date(first.at)}</span>
        </p>
        {change === null ? null : <p className="self-center font-semibold">{change}</p>}
        <p className="text-right">
          <span className="block font-semibold">{format(latest.value)}</span>
          <span className="text-ink-muted">{date(latest.at)}</span>
        </p>
      </div>
    </figure>
  )
}

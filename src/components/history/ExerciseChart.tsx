import { useTranslation } from 'react-i18next'
import { formatDate } from '@/lib/locale'
import type { ShownSeries } from '@/lib/progressText'
import { trendShape } from '@/lib/trendShape'
import { TrendLine } from './TrendLine'

/** With more points than this they are drawn smaller, or they would hide the line. */
const MANY_POINTS = 40

function Dot({ confirmed, small }: { confirmed: boolean; small: boolean }) {
  return (
    <span
      className={`block rounded-full border-2 border-effort-strong ${small ? 'size-2' : 'size-2.5'} ${
        confirmed ? 'bg-effort-strong' : 'bg-surface-raised'
      }`}
    />
  )
}

/**
 * The line of one exercise with a point per session, its highest and lowest value and the change
 * written out. The same sentence names the graphic for screen readers; the sessions under it are
 * its table.
 */
export function ExerciseChart({
  name,
  metricLabel,
  series: { points, format, change },
}: {
  name: string
  metricLabel: string
  /** At least two points. */
  series: ShownSeries
}) {
  const { t } = useTranslation()
  const first = points[0]
  const latest = points.at(-1)
  if (!first || !latest) {
    return null
  }

  const shape = trendShape(points)
  const small = points.length > MANY_POINTS
  const date = (at: string) => formatDate(at, { dateStyle: 'medium' })
  const summary = t(change === null ? 'progress.trendSummarySame' : 'progress.trendSummary', {
    name,
    metric: metricLabel,
    first: format(first.value),
    firstDate: date(first.at),
    latest: format(latest.value),
    latestDate: date(latest.at),
    change: change ?? '',
    low: format(shape.min),
    high: format(shape.max),
  })

  return (
    <figure className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 sm:p-6">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 text-detail">
        <span className="font-medium text-ink-muted">{metricLabel}</span>
        {change === null ? null : <span className="font-semibold tabular-nums">{change}</span>}
      </figcaption>
      {/* The highest value is written above its line and the lowest below, clear of the points. */}
      <div role="img" aria-label={summary} className="px-1.5 py-7">
        <div className="relative h-36 sm:h-48 display:h-72">
          {[
            { value: shape.max, y: shape.maxY, place: 'bottom-full mb-1.5' },
            { value: shape.min, y: shape.minY, place: 'top-full mt-1.5' },
          ].map(({ value, y, place }) => (
            <div
              key={place}
              className="absolute inset-x-0 border-t border-dashed border-line"
              style={{ top: `${y * 100}%` }}
            >
              <span className={`absolute left-0 text-xs text-ink-muted tabular-nums ${place}`}>
                {format(value)}
              </span>
            </div>
          ))}
          <TrendLine points={shape.points} className="absolute inset-0 size-full" />
          {shape.points.map(({ x, y }, index) => (
            <span
              key={index}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            >
              <Dot confirmed={points[index]?.confirmed ?? true} small={small} />
            </span>
          ))}
        </div>
      </div>
      <div className="flex justify-between gap-3 text-xs text-ink-muted">
        <span>{date(first.at)}</span>
        <span className="text-right">{date(latest.at)}</span>
      </div>
      {points.some(({ confirmed }) => !confirmed) ? (
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <Dot confirmed={false} small={false} />
          {t('progress.notConfirmed')}
        </p>
      ) : null}
    </figure>
  )
}

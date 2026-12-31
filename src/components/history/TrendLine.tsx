import type { TrendShape } from '@/lib/trendShape'

/** The line alone, stretched to its box. Whoever draws it writes what it says. */
export function TrendLine({
  points,
  className,
}: {
  points: TrendShape['points']
  className: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`overflow-visible text-effort-strong ${className}`}
    >
      <polyline
        points={points
          .map(({ x, y }) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`)
          .join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

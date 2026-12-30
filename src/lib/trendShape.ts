/** Least height of the scale, as a part of the highest value, so that one rep looks like one rep. */
const MIN_SCALE = 0.2

export type TrendShape = {
  /** Each point from 0 to 1: `x` from the oldest to the newest, `y` from the top down. */
  points: { x: number; y: number }[]
  min: number
  max: number
  /** Where the lowest and the highest value fall, as `y`. */
  minY: number
  maxY: number
}

/** Places points, oldest first, by date and value. Shared by the small line and the chart. */
export function trendShape(points: readonly { at: string; value: number }[]): TrendShape {
  const values = points.map(({ value }) => value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const scale = Math.max(max - min, max * MIN_SCALE)
  const bottom = (min + max - scale) / 2
  const yOf = (value: number) => (scale > 0 ? 1 - (value - bottom) / scale : 0.5)
  const start = Date.parse(points[0]?.at ?? '')
  const span = Date.parse(points.at(-1)?.at ?? '') - start

  return {
    points: points.map(({ at, value }, index) => ({
      x: span > 0 ? (Date.parse(at) - start) / span : index / Math.max(1, points.length - 1),
      y: yOf(value),
    })),
    min,
    max,
    minY: yOf(min),
    maxY: yOf(max),
  }
}

import { formatTimeSpan } from './format'
import { formatNumber } from './locale'
import type { Metric } from './routines'

export const metricOptions = [
  'reps',
  'time',
  'distance',
  'calories',
] as const satisfies readonly Metric[]

export function isMetric(value: unknown): value is Metric {
  return typeof value === 'string' && (metricOptions as readonly string[]).includes(value)
}

export function formatMetricValue(metric: Metric, value: number | null): string {
  if (value === null) {
    return '–'
  }

  switch (metric) {
    case 'reps':
      return formatNumber(value)
    case 'time':
      // Nobody reads a long effort in seconds.
      return value >= 120 ? formatTimeSpan(value) : `${formatNumber(value)} s`
    case 'distance':
      return `${formatNumber(value)} m`
    case 'calories':
      return `${formatNumber(value)} kcal`
  }
}

export const progressPeriods = ['all', '1y', '3m'] as const

export type ProgressPeriod = (typeof progressPeriods)[number]

const PERIOD_MONTHS: Record<Exclude<ProgressPeriod, 'all'>, number> = { '3m': 3, '1y': 12 }

/** Reads the period of an address. Anything unknown is all of it. */
export function readPeriod(value: string | null): ProgressPeriod {
  return progressPeriods.find((period) => period === value) ?? 'all'
}

/** Oldest instant a period includes, as an ISO string that sorts before any later one. */
export function periodStart(period: ProgressPeriod): string {
  if (period === 'all') {
    return ''
  }

  const date = new Date()
  date.setMonth(date.getMonth() - PERIOD_MONTHS[period])
  return date.toISOString()
}

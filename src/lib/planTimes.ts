import type { TFunction } from 'i18next'

/** "2 to 4" only when every number between them suits the plan: 3 and 6 is "3 or 6". */
export function timesAWeek(dayCounts: readonly number[], t: TFunction): string {
  const days = [...dayCounts].sort((a, b) => a - b)
  const min = days[0] ?? 0
  const max = days.at(-1) ?? min

  if (days.length === 1) {
    return t('plans.readyMadeDays', { days: min })
  }
  return days.length > 2 && max - min === days.length - 1
    ? t('plans.readyMadeRange', { min, max })
    : t('plans.readyMadeEither', { days: days.slice(0, -1).join(', '), last: max })
}

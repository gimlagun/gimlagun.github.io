import { formatNumber } from './locale'

export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const seconds = String(safeSeconds % 60).padStart(2, '0')

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
  }

  return `${minutes}:${seconds}`
}

/**
 * Human-friendly fixed duration: hours, minutes and seconds with empty parts
 * dropped, so a whole number of minutes reads as "2 min" instead of "120 s".
 */
export function formatTimeSpan(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const seconds = safeSeconds % 60

  if (hours === 0 && minutes === 0) {
    return `${seconds} s`
  }

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours} h`)
  if (minutes > 0) parts.push(`${minutes} min`)
  if (seconds > 0) parts.push(`${seconds} s`)
  return parts.join(' ')
}

/** A sum of many workouts: whole minutes, because nobody needs the seconds of "14 h 20 min". */
export function formatTotalTime(totalSeconds: number): string {
  return formatTimeSpan(totalSeconds < 60 ? totalSeconds : Math.round(totalSeconds / 60) * 60)
}

/** Estimates are rounded up to this many minutes, so they stay on the safe side. */
const estimateStepMinutes = 5

/** Estimated seconds as whole minutes, rounded up to the next five-minute step. */
export function estimatedMinutes(totalSeconds: number): number {
  const minutes = Math.max(0, totalSeconds) / 60
  return Math.ceil(minutes / estimateStepMinutes) * estimateStepMinutes
}

/**
 * A change of an estimate, in minutes: the rounded figures the screens show, unless they are the
 * same and would hide it.
 */
export function estimateChange(before: number, after: number): { from: number; to: number } {
  const rounded = estimatedMinutes(before) !== estimatedMinutes(after)
  const minutes = (seconds: number) =>
    rounded ? estimatedMinutes(seconds) : Math.round(seconds / 60)
  return { from: minutes(before), to: minutes(after) }
}

/** Approximate duration for routine estimates: five-minute steps. */
export function formatEstimate(totalSeconds: number): string {
  return formatTimeSpan(estimatedMinutes(totalSeconds) * 60)
}

export function formatDistance(meters: number): string {
  const rounded = Math.round(meters)
  if (rounded >= 1000) {
    return `${formatNumber(rounded / 1000, { maximumFractionDigits: 1 })} km`
  }

  return `${formatNumber(rounded)} m`
}

/** Pace per kilometre for a timed distance, e.g. "5:24 /km". */
export function formatPace(durationSeconds: number, meters: number): string | null {
  if (durationSeconds <= 0 || meters <= 0) {
    return null
  }

  return `${formatDuration(Math.round((durationSeconds / meters) * 1000))} /km`
}

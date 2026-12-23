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

/** Approximate duration for plan estimates: whole minutes, prefixed with "≈". */
export function formatEstimate(totalSeconds: number): string {
  const minutes = Math.round(Math.max(0, totalSeconds) / 60)
  return `≈ ${formatDuration(minutes * 60)}`
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${formatNumber(meters / 1000, { maximumFractionDigits: 1 })} km`
  }

  return `${formatNumber(Math.round(meters))} m`
}

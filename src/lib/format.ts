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

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    const kilometers = Math.round((meters / 1000) * 10) / 10
    return `${kilometers} km`
  }

  return `${Math.round(meters)} m`
}

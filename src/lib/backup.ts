import { clearActiveWorkout } from './activeWorkout'
import { readAllRaw, restoreAllRaw } from './storage'
import { clearBackupStatus, recordBackup } from './backupStatus'
import { loadFavoriteExerciseKeys, saveFavoriteExerciseKeys } from './favorites'
import { clearFormDrafts } from './formDrafts'
import {
  clearLoggedResults,
  loadLoggedResults,
  saveLoggedResults,
  type LoggedResult,
} from './loggedResults'
import { clearPlans, loadPlans, savePlans, type TrainingPlan } from './plans'
import {
  clearRoutines,
  clearSessions,
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  type Routine,
  type WorkoutSession,
} from './routines'
import { isLoggedResult, isRecord, isRoutine, isTrainingPlan, isWorkoutSession } from './validators'

export type Backup = {
  app: 'gimlagun'
  version: number
  exportedAt: string
  routines: Routine[]
  sessions: WorkoutSession[]
  plans: TrainingPlan[]
  loggedResults: LoggedResult[]
  /** Starred exercise keys. Missing on backups made before they were included. */
  favorites?: string[]
}

export function createBackup(): Backup {
  return {
    app: 'gimlagun',
    version: 5,
    exportedAt: new Date().toISOString(),
    routines: loadRoutines(),
    sessions: loadSessions(),
    plans: loadPlans(),
    loggedResults: loadLoggedResults(),
    favorites: loadFavoriteExerciseKeys(),
  }
}

export function backupFilename(date = new Date()): string {
  return `gimlagun-backup-${date.toISOString().slice(0, 10)}.json`
}

export function downloadBackup(backup: Backup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = backupFilename()
  anchor.click()

  URL.revokeObjectURL(url)
  recordBackup()
}

export function parseBackup(raw: string): Backup | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  if (!isRecord(parsed)) {
    return null
  }

  const candidate = parsed as Record<string, unknown>
  if (
    candidate.app !== 'gimlagun' ||
    !Array.isArray(candidate.routines) ||
    !candidate.routines.every(isRoutine) ||
    !Array.isArray(candidate.sessions) ||
    !candidate.sessions.every(isWorkoutSession) ||
    !Array.isArray(candidate.plans) ||
    !candidate.plans.every(isTrainingPlan) ||
    !Array.isArray(candidate.loggedResults) ||
    !candidate.loggedResults.every(isLoggedResult)
  ) {
    return null
  }

  return {
    app: 'gimlagun',
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt:
      typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    routines: candidate.routines,
    sessions: candidate.sessions,
    plans: candidate.plans,
    loggedResults: candidate.loggedResults,
    ...(Array.isArray(candidate.favorites)
      ? { favorites: candidate.favorites.filter((key): key is string => typeof key === 'string') }
      : {}),
  }
}

/** Replaces the data with the backup's. Returns false, changing nothing, when it does not fit. */
export function applyBackup(backup: Backup): boolean {
  const previous = readAllRaw()
  const stored =
    saveRoutines(backup.routines) &&
    saveSessions(backup.sessions) &&
    savePlans(backup.plans) &&
    saveLoggedResults(backup.loggedResults) &&
    (!backup.favorites || saveFavoriteExerciseKeys(backup.favorites))

  if (!stored) {
    restoreAllRaw(previous)
    return false
  }

  clearActiveWorkout()
  clearFormDrafts()
  return true
}

export function deleteAllData(): void {
  clearRoutines()
  clearSessions()
  clearPlans()
  clearLoggedResults()
  saveFavoriteExerciseKeys([])
  clearBackupStatus()
  clearActiveWorkout()
  clearFormDrafts()
}

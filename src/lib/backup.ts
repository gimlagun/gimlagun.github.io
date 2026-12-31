import { clearActiveWorkout } from './activeWorkout'
import { readAllRaw, restoreAllRaw } from './storage'
import { clearBackupStatus, recordBackup } from './backupStatus'
import { clearInstallInvitation } from './installInvitation'
import { downloadFile } from './downloadFile'
import { clearSyncState } from './syncState'
import {
  clearFavoriteExerciseKeys,
  loadFavoriteExerciseKeys,
  saveFavoriteExerciseKeys,
} from './favorites'
import { clearFormDrafts } from './formDrafts'
import {
  clearLoggedResults,
  loadLoggedResults,
  saveLoggedResults,
  type LoggedResult,
} from './loggedResults'
import { clearQuarantine } from './persistence'
import { upgradeBackupValue } from './upgrade/upgradeBackup'
import { clearGeneratorOptions } from './planGeneratorOptions'
import { clearProfile, loadProfile, readProfile, storeProfile, type Profile } from './profile'
import { clearPlans, loadPlans, savePlans, type TrainingPlan } from './plans'
import { clearRoutineGeneratorOptions } from './routineGeneratorOptions'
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
import { clearStarterAnswers } from './starter'
import { clearVisitReason } from './visitReason'
import {
  isLoggedResult,
  isRecord,
  isRoutine,
  isTimestamp,
  isTrainingPlan,
  isWorkoutSession,
} from './validators'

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
  /** Null when there is no profile. Missing on backups made before it was included. */
  profile?: Profile | null
}

/** 7 holds the blocks of `docs/workout-model.md`, "Existing data"; older backups are read through the upgrade. */
export const BACKUP_VERSION = 7

export function createBackup(): Backup {
  return {
    app: 'gimlagun',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    routines: loadRoutines(),
    sessions: loadSessions(),
    plans: loadPlans(),
    loggedResults: loadLoggedResults(),
    favorites: loadFavoriteExerciseKeys(),
    profile: loadProfile(),
  }
}

export function backupFilename(date = new Date()): string {
  return `gimlagun-backup-${date.toISOString().slice(0, 10)}.json`
}

export function downloadBackup(backup: Backup): void {
  downloadFile(backupFilename(), JSON.stringify(backup, null, 2), 'application/json')
  recordBackup()
}

export function parseBackup(raw: string): Backup | null {
  try {
    return readBackup(JSON.parse(raw))
  } catch {
    return null
  }
}

/**
 * Validates an already parsed value as a backup. One written with an older model of blocks is
 * converted first.
 */
export function readBackup(parsed: unknown): Backup | null {
  const value = upgradeBackupValue(parsed)
  if (!isRecord(value)) {
    return null
  }

  const candidate = value
  if (
    candidate.app !== 'gimlagun' ||
    !Array.isArray(candidate.routines) ||
    !candidate.routines.every(isRoutine) ||
    !Array.isArray(candidate.sessions) ||
    !candidate.sessions.every(isWorkoutSession) ||
    !Array.isArray(candidate.plans) ||
    !Array.isArray(candidate.loggedResults) ||
    !candidate.loggedResults.every(isLoggedResult)
  ) {
    return null
  }

  return {
    app: 'gimlagun',
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt: isTimestamp(candidate.exportedAt) ? candidate.exportedAt : new Date().toISOString(),
    routines: candidate.routines,
    sessions: candidate.sessions,
    // A plan of an older version, with weekdays, is left out: it must not cost the rest of the data.
    plans: candidate.plans.filter(isTrainingPlan),
    loggedResults: candidate.loggedResults,
    ...(Array.isArray(candidate.favorites)
      ? { favorites: candidate.favorites.filter((key): key is string => typeof key === 'string') }
      : {}),
    ...(candidate.profile !== undefined ? { profile: readProfile(candidate.profile) } : {}),
  }
}

/**
 * Stores the backup's data, leaving the active workout and drafts alone. Returns false, changing
 * nothing, when it does not fit.
 */
export function storeBackup(backup: Backup): boolean {
  const previous = readAllRaw()
  const stored =
    saveRoutines(backup.routines) &&
    saveSessions(backup.sessions) &&
    savePlans(backup.plans) &&
    saveLoggedResults(backup.loggedResults) &&
    (!backup.favorites || saveFavoriteExerciseKeys(backup.favorites)) &&
    (backup.profile === undefined || storeProfile(backup.profile))

  if (!stored) {
    restoreAllRaw(previous)
  }

  return stored
}

/** Replaces the data with the backup's. Returns false, changing nothing, when it does not fit. */
export function applyBackup(backup: Backup): boolean {
  if (!storeBackup(backup)) {
    return false
  }

  clearActiveWorkout()
  clearFormDrafts()
  return true
}

function backupFile(backup: Backup, asText: boolean): File {
  const json = JSON.stringify(backup, null, 2)
  return asText
    ? new File([json], `${backupFilename()}.txt`, { type: 'text/plain' })
    : new File([json], backupFilename(), { type: 'application/json' })
}

function shareableFile(backup: Backup): File | null {
  if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) {
    return null
  }

  for (const asText of [false, true]) {
    const file = backupFile(backup, asText)
    if (navigator.canShare({ files: [file] })) {
      return file
    }
  }

  return null
}

/** Whether this browser can hand a backup file to the share sheet. */
export function canShareBackup(): boolean {
  const probe: Backup = {
    app: 'gimlagun',
    version: BACKUP_VERSION,
    exportedAt: '',
    routines: [],
    sessions: [],
    plans: [],
    loggedResults: [],
  }
  return shareableFile(probe) !== null
}

/** Chrome refuses application/json files, so a text copy is the fallback. */
export async function shareBackup(backup: Backup): Promise<'shared' | 'cancelled' | 'failed'> {
  const file = shareableFile(backup)
  if (!file) {
    return 'failed'
  }

  try {
    await navigator.share({ files: [file], title: file.name })
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed'
  }

  recordBackup()
  return 'shared'
}

/**
 * Clears everything about the user and keeps the device settings (`storedKeys.test.ts` lists both).
 * Sync goes first, so the empty data is never uploaded.
 */
export function deleteAllData(): void {
  clearSyncState()
  clearRoutines()
  clearSessions()
  clearPlans()
  clearLoggedResults()
  clearFavoriteExerciseKeys()
  clearProfile()
  clearGeneratorOptions()
  clearRoutineGeneratorOptions()
  clearStarterAnswers()
  clearVisitReason()
  clearInstallInvitation()
  clearBackupStatus()
  clearActiveWorkout()
  clearFormDrafts()
  // Last: reading unreadable data that is still stored would set a copy aside again.
  clearQuarantine()
}

import { readJson, removeStored, writeJson } from './storage'
import { isRecord } from './validators'

const BACKUP_STATUS_KEY = 'backup-status'

/** Workouts without a backup before the reminder shows up. */
export const BACKUP_REMINDER_WORKOUTS = 5

export type BackupStatus = {
  lastBackupAt: string | null
  dismissedAt: string | null
}

export function loadBackupStatus(): BackupStatus {
  const stored = readJson<unknown>(BACKUP_STATUS_KEY, null)
  const read = (value: unknown) => (typeof value === 'string' ? value : null)

  return isRecord(stored)
    ? { lastBackupAt: read(stored.lastBackupAt), dismissedAt: read(stored.dismissedAt) }
    : { lastBackupAt: null, dismissedAt: null }
}

export function recordBackup(at = new Date().toISOString()): void {
  writeJson(BACKUP_STATUS_KEY, { ...loadBackupStatus(), lastBackupAt: at })
}

export function dismissBackupReminder(at = new Date().toISOString()): void {
  writeJson(BACKUP_STATUS_KEY, { ...loadBackupStatus(), dismissedAt: at })
}

export function clearBackupStatus(): void {
  removeStored(BACKUP_STATUS_KEY)
}

/** True after several workouts since the last backup or the last dismissal. */
export function backupReminderDue(
  sessions: readonly { finishedAt: string }[],
  status: BackupStatus = loadBackupStatus(),
): boolean {
  const since = [status.lastBackupAt ?? '', status.dismissedAt ?? ''].sort()[1] ?? ''
  return sessions.filter((session) => session.finishedAt > since).length >= BACKUP_REMINDER_WORKOUTS
}

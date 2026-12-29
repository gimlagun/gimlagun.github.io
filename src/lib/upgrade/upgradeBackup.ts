import { readSyncMeta } from '../syncMerge'
import { isRecord } from '../validators'
import { convertedItems, upgradeMeta, type UpgradedItem } from './upgradeMeta'
import { upgradeList, upgradeRoutine, upgradeSession } from './upgradeRecords'

/**
 * A backup, or a sync file, written with the old block model, read through the conversion
 * (`docs/workout-model-v2.md`, Existing data). Works on the parsed value, before the reader checks
 * it. Items nothing can read stay as they are, so the reader refuses the file as it does today.
 */

/** The version of a backup that holds the new block model. */
export const UPGRADED_BACKUP_VERSION = 7

type Converted = {
  backup: Record<string, unknown>
  routines: UpgradedItem[]
  sessions: UpgradedItem[]
}

function upgradeBackupData(backup: Record<string, unknown>): Converted | null {
  if (
    backup.app !== 'gimlagun' ||
    !Array.isArray(backup.routines) ||
    !Array.isArray(backup.sessions)
  ) {
    return null
  }

  const routines = upgradeList(backup.routines as unknown[], upgradeRoutine)
  const sessions = upgradeList(backup.sessions as unknown[], upgradeSession)
  const current = typeof backup.version === 'number' && backup.version >= UPGRADED_BACKUP_VERSION

  if (current && !routines.changed && !sessions.changed) {
    return { backup, routines: [], sessions: [] }
  }

  return {
    backup: {
      ...backup,
      version: UPGRADED_BACKUP_VERSION,
      routines: routines.merged,
      sessions: sessions.merged,
    },
    routines: convertedItems(backup.routines as unknown[], routines.merged),
    sessions: convertedItems(backup.sessions as unknown[], sessions.merged),
  }
}

export function upgradeBackupValue(value: unknown): unknown {
  if (!isRecord(value) || Array.isArray(value)) {
    return value
  }

  if (value.kind !== 'sync') {
    return upgradeBackupData(value)?.backup ?? value
  }

  // A sync file: the meta holds the hash of every item, which the conversion changes.
  if (!isRecord(value.data) || Array.isArray(value.data)) {
    return value
  }

  const converted = upgradeBackupData(value.data)
  if (!converted || converted.backup === value.data) {
    return value
  }

  const meta = readSyncMeta(value.meta)
  const upgraded = meta ? upgradeMeta(meta, converted) : null
  return {
    ...value,
    // Written as it came when no hash changed, so the file stays as the other devices wrote it.
    ...(meta && upgraded !== meta ? { meta: upgraded } : {}),
    data: converted.backup,
  }
}

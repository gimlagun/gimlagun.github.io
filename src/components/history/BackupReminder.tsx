import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useSync } from '@/hooks/useSync'
import { backupReminderDue, dismissBackupReminder } from '@/lib/backupStatus'
import { compactButton } from '@/lib/styles'
import { syncNow } from '@/lib/sync'

/** A quiet, dismissible nudge after several workouts that exist only in this browser. */
export function BackupReminder({ sessions }: { sessions: readonly { finishedAt: string }[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { available, status, lastSyncedAt } = useSync()
  const syncOn = status !== 'off'
  const [dismissed, setDismissed] = useState(false)

  const unsynced = sessions.filter((session) => session.finishedAt > (lastSyncedAt ?? ''))

  if (dismissed || !backupReminderDue(unsynced)) {
    return null
  }

  function handleSync() {
    // Straight from the tap, or the browser blocks Google's popup.
    void syncNow()
    // Sync cannot finish on this screen, which holds its own copy of the data.
    void navigate('/data')
  }

  return (
    <aside
      aria-label={t('history.backupTitle')}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail"
    >
      <p>
        {syncOn
          ? t('history.backupReminderUnsynced')
          : t(available ? 'history.backupReminderSync' : 'history.backupReminder')}
      </p>
      <div className="flex items-center gap-2">
        {syncOn ? (
          <button type="button" onClick={handleSync} className={compactButton}>
            {t('sync.syncNow')}
          </button>
        ) : (
          <Link to="/data" className={compactButton}>
            {t('history.backupAction')}
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            dismissBackupReminder()
            setDismissed(true)
          }}
          className={compactButton}
        >
          {t('history.dismiss')}
        </button>
      </div>
    </aside>
  )
}

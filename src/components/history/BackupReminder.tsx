import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSync } from '@/hooks/useSync'
import { backupReminderDue, dismissBackupReminder } from '@/lib/backupStatus'
import { compactButton } from '@/lib/styles'

/** A quiet, dismissible nudge after several workouts that exist only in this browser. */
export function BackupReminder({ sessions }: { sessions: readonly { finishedAt: string }[] }) {
  const { t } = useTranslation()
  const { available, lastSyncedAt } = useSync()
  const [dismissed, setDismissed] = useState(false)

  const unsynced = sessions.filter((session) => session.finishedAt > (lastSyncedAt ?? ''))

  if (dismissed || !backupReminderDue(unsynced)) {
    return null
  }

  return (
    <aside
      aria-label={t('history.backupTitle')}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm"
    >
      <p>{t(available ? 'history.backupReminderSync' : 'history.backupReminder')}</p>
      <div className="flex items-center gap-2">
        <Link to="/data" className={compactButton}>
          {t('history.backupAction')}
        </Link>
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

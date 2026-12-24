import { useTranslation } from 'react-i18next'
import { useSync } from '@/hooks/useSync'
import { compactPrimaryButton } from '@/lib/styles'
import { syncNow } from '@/lib/sync'

/** Shown only when sync needs a tap to go on. */
export function SyncNotice() {
  const { t } = useTranslation()
  const { status } = useSync()

  if (status !== 'needs-access' && status !== 'error') {
    return null
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-raised px-4 py-2 text-sm"
    >
      <p>{status === 'error' ? t('sync.noticeError') : t('sync.noticeAccess')}</p>
      <button type="button" onClick={() => void syncNow()} className={compactPrimaryButton}>
        {t('sync.syncNow')}
      </button>
    </div>
  )
}

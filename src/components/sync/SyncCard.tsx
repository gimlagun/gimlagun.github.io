import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useSync } from '@/hooks/useSync'
import { formatDate } from '@/lib/locale'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'
import { connectSync, deleteCloudCopy, disconnectSync, prepareConnect, syncNow } from '@/lib/sync'

export function SyncCard() {
  const { t } = useTranslation()
  const sync = useSync()
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const connectRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  if (!sync.available) {
    return null
  }

  const connected = sync.status !== 'off'
  const showPanel = open && !connected
  const busy = sync.status === 'syncing'

  let message: string | null = null
  if (sync.error) {
    message = t(`sync.errors.${sync.error}`)
  } else if (sync.status === 'needs-access') {
    message = t('sync.needsAccess')
  } else if (sync.status === 'syncing') {
    message = t('sync.syncing')
  } else if (connected) {
    message = sync.pending ? t('sync.pending') : t('sync.upToDate')
  }

  /** The pressed button goes away, so focus moves to what replaced it. */
  function togglePanel(next: boolean) {
    if (next) {
      prepareConnect()
    }
    setNotice(null)
    flushSync(() => setOpen(next))
    ;(next ? panelRef : connectRef).current?.focus()
  }

  function handleConnect() {
    setNotice(null)
    void connectSync()
  }

  async function handleDeleteCloud() {
    if (!window.confirm(t('sync.deleteConfirm'))) {
      return
    }

    const deleted = await deleteCloudCopy()
    setNotice(deleted ? t('sync.deleted') : t('sync.deleteFailed'))
  }

  return (
    <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{t('sync.title')}</h2>

      {connected ? (
        <>
          <p className="mt-1 text-sm text-ink-muted">{t('sync.connectedBody')}</p>
          <p className="mt-3 text-xs text-ink-muted">
            {sync.lastSyncedAt
              ? t('sync.lastSync', {
                  date: formatDate(sync.lastSyncedAt, { dateStyle: 'medium', timeStyle: 'short' }),
                })
              : t('sync.neverSynced')}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void syncNow()}
              className={`${primaryButton} disabled:opacity-60`}
            >
              {t('sync.syncNow')}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setNotice(null)
                disconnectSync()
              }}
              className={secondaryButton}
            >
              {t('sync.disconnect')}
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteCloud()}
              className={`${dangerButton} border border-line`}
            >
              {t('sync.deleteCloud')}
            </button>
          </div>
          <p className="mt-3 text-xs text-ink-muted">{t('sync.disconnectNote')}</p>
        </>
      ) : showPanel ? (
        <div
          ref={panelRef}
          tabIndex={-1}
          role="group"
          aria-labelledby="sync-panel-title"
          className="mt-3 rounded-xl border border-line bg-surface p-4"
        >
          <h3 id="sync-panel-title" className="font-semibold">
            {t('sync.panelTitle')}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-muted">
            <li>{t('sync.panelWhat')}</li>
            <li>{t('sync.panelWhere')}</li>
            <li>{t('sync.panelMerge')}</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={handleConnect} className={primaryButton}>
              {t('sync.continue')}
            </button>
            <button type="button" onClick={() => togglePanel(false)} className={secondaryButton}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-muted">{t('sync.offBody')}</p>
          <button
            type="button"
            ref={connectRef}
            onClick={() => togglePanel(true)}
            className={`${secondaryButton} mt-4`}
          >
            {t('sync.connect')}
          </button>
        </>
      )}

      <p
        role="status"
        className={`mt-3 text-sm font-medium ${sync.error ? 'text-danger' : 'text-ink-muted'}`}
      >
        {notice ?? message}
      </p>
    </section>
  )
}

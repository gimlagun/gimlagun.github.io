import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BackLink } from '@/components/BackLink'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { SyncCard } from '@/components/sync/SyncCard'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useSync } from '@/hooks/useSync'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import {
  applyBackup,
  canShareBackup,
  createBackup,
  deleteAllData,
  downloadBackup,
  parseBackup,
  shareBackup,
  type Backup,
} from '@/lib/backup'
import { loadBackupStatus } from '@/lib/backupStatus'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { downloadHistoryCsv } from '@/lib/historyCsv'
import { formatDate } from '@/lib/locale'
import { loadLoggedResults } from '@/lib/loggedResults'
import { clearQuarantine, downloadQuarantinedData, readQuarantine } from '@/lib/persistence'
import { loadPlans } from '@/lib/plans'
import { listedRoutines, loadRoutines, loadSessions } from '@/lib/routines'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

type Status = {
  kind: 'success' | 'error'
  message: string
  /** The card that triggered it, so the message shows up there. */
  where: 'import' | 'quarantine' | 'danger'
}

/** Shows a result next to what caused it, scrolled into view and announced. */
function StatusMessage({ status }: { status: Status }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [status])

  return (
    <p
      ref={ref}
      role="status"
      tabIndex={-1}
      className={`mt-3 text-sm font-medium ${
        status.kind === 'error' ? 'text-danger' : 'text-accent'
      }`}
    >
      {status.message}
    </p>
  )
}

/** What the chosen file holds next to what it would replace. */
function ImportReview({
  backup,
  onReplace,
  onCancel,
}: {
  backup: Backup
  onReplace: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  const current = createBackup()
  const workoutInProgress = useActiveWorkout()?.startedAt != null
  const synced = useSync().status !== 'off'
  const rows = [
    ['routines', listedRoutines(current.routines).length, listedRoutines(backup.routines).length],
    ['plans', current.plans.length, backup.plans.length],
    ['sessions', current.sessions.length, backup.sessions.length],
    ['results', current.loggedResults.length, backup.loggedResults.length],
  ] as const

  useEffect(() => {
    ref.current?.focus()
  }, [backup])

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby="import-review-title"
      className="mt-4 rounded-xl border border-line bg-surface p-4"
    >
      <h3 id="import-review-title" className="font-semibold">
        {t('data.importConfirm')}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        {t('data.fileDate', {
          date: formatDate(backup.exportedAt, { dateStyle: 'medium', timeStyle: 'short' }),
        })}
      </p>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead>
          <tr className="text-ink-muted">
            <th scope="col" className="text-left font-medium">
              <span className="sr-only">{t('data.compareKind')}</span>
            </th>
            <th scope="col" className="text-right font-medium">
              {t('data.compareCurrent')}
            </th>
            <th scope="col" className="text-right font-medium">
              {t('data.compareFile')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([kind, now, file]) => (
            <tr key={kind}>
              <th scope="row" className="py-1 text-left font-medium">
                {t(`data.kinds.${kind}`)}
              </th>
              <td className="text-right">{now}</td>
              <td className="text-right">{file}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {workoutInProgress ? (
        <p className="mt-3 text-sm font-medium text-danger">{t('data.importLosesWorkout')}</p>
      ) : null}
      {synced ? (
        <p className="mt-3 text-sm font-medium text-danger">{t('data.importSynced')}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => downloadBackup(current)} className={secondaryButton}>
          {t('data.downloadCurrent')}
        </button>
        <button type="button" onClick={onReplace} className={primaryButton}>
          {t('data.replaceData')}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          {t('common.cancel')}
        </button>
      </div>
    </div>
  )
}

export function DataPage() {
  const { t } = useTranslation()
  const { reloadRoutines } = useRoutines()
  const { reloadPlans } = usePlans()
  const [counts, setCounts] = useState(() => ({
    routines: listedRoutines(loadRoutines()).length,
    sessions: loadSessions().length,
    plans: loadPlans().length,
    results: loadLoggedResults().length,
  }))
  const { available, status: syncStatus } = useSync()
  const unit = useWeightUnit()
  const [shareFailed, setShareFailed] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)
  const [quarantine, setQuarantine] = useState(() => readQuarantine())
  const [pending, setPending] = useState<Backup | null>(null)
  const [lastBackupAt, setLastBackupAt] = useState(() => loadBackupStatus().lastBackupAt)

  /** The stored data was replaced: refresh this page and the shared state. */
  function refreshData() {
    reloadRoutines()
    reloadPlans()
    setCounts({
      routines: listedRoutines(loadRoutines()).length,
      sessions: loadSessions().length,
      plans: loadPlans().length,
      results: loadLoggedResults().length,
    })
    setQuarantine(readQuarantine())
    setLastBackupAt(loadBackupStatus().lastBackupAt)
  }

  useEffect(() => subscribeDataReplaced(refreshData))

  async function handleShare() {
    setShareFailed(false)
    const result = await shareBackup(createBackup())
    setShareFailed(result === 'failed')
    setLastBackupAt(loadBackupStatus().lastBackupAt)
  }

  function handleExport() {
    downloadBackup(createBackup())
    setLastBackupAt(loadBackupStatus().lastBackupAt)
  }

  async function handleImport(file: File | undefined) {
    if (!file) {
      return
    }

    const backup = parseBackup(await file.text())
    setPending(backup)
    setStatus(backup ? null : { kind: 'error', message: t('data.importError'), where: 'import' })
  }

  function handleReplace() {
    if (!pending) {
      return
    }

    if (!applyBackup(pending)) {
      setStatus({ kind: 'error', message: t('data.importFailed'), where: 'import' })
      return
    }

    setPending(null)
    refreshData()
    setStatus({ kind: 'success', message: t('data.importSuccess'), where: 'import' })
  }

  function handleDeleteAll() {
    if (!window.confirm(t('data.dangerConfirm'))) {
      return
    }

    deleteAllData()
    setPending(null)
    refreshData()
    setStatus({ kind: 'success', message: t('data.deleted'), where: 'danger' })
  }

  function handleClearQuarantine() {
    if (!window.confirm(t('data.quarantineClearConfirm'))) {
      return
    }

    clearQuarantine()
    setQuarantine([])
    setStatus({ kind: 'success', message: t('data.quarantineCleared'), where: 'quarantine' })
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <BackLink to="/settings">{t('data.backToSettings')}</BackLink>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('data.title')}</h1>
        <p className="mt-3 text-ink-muted">{t(available ? 'data.introSync' : 'data.intro')}</p>
      </header>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('data.exportTitle')}</h2>
        <p className="mt-3 text-xs font-medium text-ink-muted">
          {t('data.counts', {
            routines: counts.routines,
            sessions: counts.sessions,
            plans: counts.plans,
            results: counts.results,
          })}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          {lastBackupAt
            ? t('data.lastBackup', {
                date: formatDate(lastBackupAt, { dateStyle: 'medium', timeStyle: 'short' }),
              })
            : t('data.neverBackedUp')}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={handleExport} className={primaryButton}>
            {t('data.exportAction')}
          </button>
          {canShareBackup() ? (
            <button type="button" onClick={() => void handleShare()} className={secondaryButton}>
              {t('data.shareAction')}
            </button>
          ) : null}
        </div>
        {shareFailed ? (
          <p role="status" className="mt-3 text-sm font-medium text-danger">
            {t('data.shareFailed')}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('data.importTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('data.importBody')}</p>
        <label className={`${secondaryButton} mt-4 cursor-pointer`}>
          {t('data.importAction')}
          <input
            type="file"
            accept="application/json,.json,.txt,text/plain"
            className="sr-only"
            onChange={(event) => {
              void handleImport(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
        {pending ? (
          <ImportReview
            backup={pending}
            onReplace={handleReplace}
            onCancel={() => setPending(null)}
          />
        ) : null}
        {status?.where === 'import' ? <StatusMessage status={status} /> : null}
      </section>

      <SyncCard />

      {counts.sessions + counts.results > 0 ? (
        <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t('data.csv.title')}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t('data.csv.body')}</p>
          <button
            type="button"
            onClick={() => downloadHistoryCsv(loadSessions(), loadLoggedResults(), unit)}
            className={`${secondaryButton} mt-4`}
          >
            {t('data.csv.action')}
          </button>
        </section>
      ) : null}

      {status?.where === 'quarantine' ? <StatusMessage status={status} /> : null}

      {quarantine.length > 0 ? (
        <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
          <h2 className="text-lg font-semibold">{t('data.quarantineTitle')}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t('data.quarantineBody')}</p>
          <ul className="mt-4 flex flex-col gap-2">
            {quarantine.map((entry) => (
              <li
                key={`${entry.key}-${entry.at}-${entry.reason}`}
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2"
              >
                <span className="font-mono text-xs">{entry.key}</span>
                <span className="text-xs text-ink-muted">
                  {formatDate(entry.at, { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                  {t(`data.quarantineReasons.${entry.reason}`)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadQuarantinedData()}
              className={secondaryButton}
            >
              {t('data.quarantineDownload')}
            </button>
            <button
              type="button"
              onClick={handleClearQuarantine}
              className={`${dangerButton} border border-line`}
            >
              {t('data.quarantineClear')}
            </button>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('data.dangerTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('data.dangerBody')}</p>
        {syncStatus !== 'off' ? (
          <p className="mt-2 text-sm text-ink-muted">{t('data.dangerSynced')}</p>
        ) : null}
        <button
          type="button"
          onClick={handleDeleteAll}
          className={`${dangerButton} mt-4 border border-line`}
        >
          {t('data.dangerAction')}
        </button>
        {status?.where === 'danger' ? <StatusMessage status={status} /> : null}
      </section>
    </div>
  )
}

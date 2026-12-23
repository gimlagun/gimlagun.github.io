import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { applyBackup, createBackup, deleteAllData, downloadBackup, parseBackup } from '@/lib/backup'
import { formatDate } from '@/lib/locale'
import { loadLoggedResults } from '@/lib/loggedResults'
import { clearQuarantine, downloadQuarantinedData, readQuarantine } from '@/lib/persistence'
import { loadPlans } from '@/lib/plans'
import { loadRoutines, loadSessions } from '@/lib/routines'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

type Status = { kind: 'success' | 'error'; message: string }

export function DataPage() {
  const { t } = useTranslation()
  const { reloadRoutines } = useRoutines()
  const { reloadPlans } = usePlans()
  const [counts, setCounts] = useState(() => ({
    routines: loadRoutines().length,
    sessions: loadSessions().length,
    plans: loadPlans().length,
    results: loadLoggedResults().length,
  }))
  const [status, setStatus] = useState<Status | null>(null)
  const [quarantine, setQuarantine] = useState(() => readQuarantine())

  /** The stored data was replaced: refresh this page and the shared state. */
  function refreshData() {
    reloadRoutines()
    reloadPlans()
    setCounts({
      routines: loadRoutines().length,
      sessions: loadSessions().length,
      plans: loadPlans().length,
      results: loadLoggedResults().length,
    })
    setQuarantine(readQuarantine())
  }

  async function handleImport(file: File | undefined) {
    if (!file) {
      return
    }

    const backup = parseBackup(await file.text())
    if (!backup) {
      setStatus({ kind: 'error', message: t('data.importError') })
      return
    }

    if (!window.confirm(t('data.importConfirm'))) {
      return
    }

    applyBackup(backup)
    refreshData()
    setStatus({ kind: 'success', message: t('data.importSuccess') })
  }

  function handleDeleteAll() {
    if (!window.confirm(t('data.dangerConfirm'))) {
      return
    }

    deleteAllData()
    refreshData()
    setStatus({ kind: 'success', message: t('data.deleted') })
  }

  function handleClearQuarantine() {
    if (!window.confirm(t('data.quarantineClearConfirm'))) {
      return
    }

    clearQuarantine()
    setQuarantine([])
    setStatus({ kind: 'success', message: t('data.quarantineCleared') })
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <Link
          to="/settings"
          className="mb-2 inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          {t('data.backToSettings')}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('data.title')}</h1>
        <p className="mt-3 text-ink-muted">{t('data.intro')}</p>
      </header>

      {status ? (
        <p
          role="status"
          className={`text-sm font-medium ${
            status.kind === 'error' ? 'text-danger' : 'text-accent'
          }`}
        >
          {status.message}
        </p>
      ) : null}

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
        <button
          type="button"
          onClick={() => downloadBackup(createBackup())}
          className={`${primaryButton} mt-4`}
        >
          {t('data.exportAction')}
        </button>
      </section>

      <section className="rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{t('data.importTitle')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('data.importBody')}</p>
        <label className={`${secondaryButton} mt-4 cursor-pointer`}>
          {t('data.importAction')}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              void handleImport(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
      </section>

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
        <button
          type="button"
          onClick={handleDeleteAll}
          className={`${dangerButton} mt-4 border border-line`}
        >
          {t('data.dangerAction')}
        </button>
      </section>
    </div>
  )
}

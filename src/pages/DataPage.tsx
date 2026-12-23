import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyBackup, createBackup, deleteAllData, downloadBackup, parseBackup } from '@/lib/backup'
import { loadLoggedResults } from '@/lib/loggedResults'
import { loadPlans } from '@/lib/plans'
import { loadRoutines, loadSessions } from '@/lib/routines'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

type Status = { kind: 'success' | 'error'; message: string }

export function DataPage() {
  const { t } = useTranslation()
  const [counts, setCounts] = useState(() => ({
    routines: loadRoutines().length,
    sessions: loadSessions().length,
    plans: loadPlans().length,
    results: loadLoggedResults().length,
  }))
  const [status, setStatus] = useState<Status | null>(null)

  function refreshCounts() {
    setCounts({
      routines: loadRoutines().length,
      sessions: loadSessions().length,
      plans: loadPlans().length,
      results: loadLoggedResults().length,
    })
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
    refreshCounts()
    setStatus({ kind: 'success', message: t('data.importSuccess') })
  }

  function handleDeleteAll() {
    if (!window.confirm(t('data.dangerConfirm'))) {
      return
    }

    deleteAllData()
    refreshCounts()
    setStatus({ kind: 'success', message: t('data.deleted') })
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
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
        <p className="mt-1 text-sm text-ink-muted">{t('data.exportBody')}</p>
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

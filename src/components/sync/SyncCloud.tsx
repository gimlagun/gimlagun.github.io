import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useSync, useSyncAttention } from '@/hooks/useSync'
import { syncNow } from '@/lib/sync'

const DONE_MS = 2000

const cloud = 'M7 18.5a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.02A4 4 0 0 1 17.5 18.5z'
const marks = {
  pending: 'M12 16v-5M9.8 13l2.2-2.2 2.2 2.2',
  error: 'M12 10.5v3M12 16v.01',
  done: 'M9.5 13.3l1.8 1.8 3.4-3.6',
}

/**
 * The header's sync button on phones, there only while sync is on: soft when nothing on this device
 * is waiting, colorful when something is.
 */
export function SyncCloud() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { status, error, lastSyncedAt } = useSync()
  const attention = useSyncAttention()
  // Set from a tap until its sync finishes: syncs nobody asked for are not news.
  const [tapped, setTapped] = useState<{ lastSyncedAt: string | null } | null>(null)

  const syncing = status === 'syncing'
  const done = tapped !== null && status === 'idle' && lastSyncedAt !== tapped.lastSyncedAt

  useEffect(() => {
    if (!done) {
      return
    }

    const timer = setTimeout(() => setTapped(null), DONE_MS)
    return () => clearTimeout(timer)
  }, [done])

  if (status === 'off') {
    return null
  }

  let label = t('sync.syncNow')
  if (syncing) {
    label = t('sync.syncing')
  } else if (attention === 'error') {
    label = t('sync.errorDetails')
  } else if (attention === 'pending') {
    label = `${t('sync.syncNow')}. ${t('sync.pending')}`
  }

  let result = ''
  if (tapped) {
    if (error) {
      result = t(`sync.errors.${error}`)
    } else if (syncing) {
      result = t('sync.syncing')
    } else if (done) {
      result = t('sync.upToDate')
    } else if (status === 'idle') {
      // Some screens hold their own copy of the data, so the engine waits until they are left.
      result = t('sync.postponed')
    }
  }

  function handleClick() {
    if (attention === 'error') {
      void navigate('/data')
      return
    }

    setTapped({ lastSyncedAt })
    // Straight from the tap, or the browser blocks Google's popup.
    void syncNow()
  }

  const mark = done ? 'done' : attention
  const look = done
    ? 'text-accent'
    : attention === 'error'
      ? 'text-danger'
      : attention === 'pending'
        ? 'bg-accent text-accent-ink'
        : 'text-ink-muted'

  return (
    // The negative margins keep the full tap area without making the header taller.
    <div className="-my-2 -mr-2 ml-auto sm:hidden">
      <button
        type="button"
        aria-label={label}
        onClick={handleClick}
        className="flex size-11 items-center justify-center rounded-full"
      >
        <span
          className={`flex size-8 items-center justify-center rounded-full transition-colors ${look}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-5 ${syncing ? 'motion-safe:animate-pulse' : ''}`}
          >
            <path d={cloud} />
            {mark ? <path d={marks[mark]} /> : null}
          </svg>
        </span>
      </button>
      <p role="status" className="sr-only">
        {result}
      </p>
    </div>
  )
}

import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/components/AppShell'
import { BackupReminder } from '@/components/history/BackupReminder'
import { SettingsPage } from '@/pages/SettingsPage'
import { SyncCloud } from './SyncCloud'
import type { createSyncMock } from './syncTestMock'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSyncMock> | null }))

vi.mock('@/lib/sync', async () => {
  const { createSyncMock } = await import('./syncTestMock')
  mock.current = createSyncMock()
  return { ...mock.current }
})

function sync() {
  if (!mock.current) {
    throw new Error('mock missing')
  }
  return mock.current
}

function Path() {
  return <p data-testid="path">{useLocation().pathname}</p>
}

function renderIn(ui: ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/routines']}>
      {ui}
      <Path />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  sync().setState({
    available: true,
    status: 'needs-access',
    error: null,
    lastSyncedAt: '2026-01-02T10:00:00.000Z',
    pending: false,
  })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SyncCloud', () => {
  it('is not there while sync is off', () => {
    sync().setState({ status: 'off' })
    renderIn(<SyncCloud />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('is a plain sync button when nothing is waiting', () => {
    renderIn(<SyncCloud />)

    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(sync().syncNow).toHaveBeenCalledTimes(1)
  })

  it('says when changes are waiting', () => {
    sync().setState({ pending: true })
    renderIn(<SyncCloud />)

    fireEvent.click(screen.getByRole('button', { name: /Changes on this device are waiting/ }))
    expect(sync().syncNow).toHaveBeenCalledTimes(1)
  })

  it('announces a sync that was tapped for, then goes quiet', () => {
    vi.useFakeTimers()
    renderIn(<SyncCloud />)
    fireEvent.click(screen.getByRole('button'))

    act(() => sync().setState({ status: 'syncing' }))
    expect(screen.getByRole('status')).toHaveTextContent('Syncing')

    act(() => sync().setState({ status: 'idle', lastSyncedAt: '2026-01-02T11:00:00.000Z' }))
    expect(screen.getByRole('status')).toHaveTextContent('Everything is synced.')

    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('does not announce syncs nobody tapped for', () => {
    renderIn(<SyncCloud />)

    act(() => sync().setState({ status: 'syncing' }))
    act(() => sync().setState({ status: 'idle', lastSyncedAt: '2026-01-02T11:00:00.000Z' }))

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('does not claim success when the sync was postponed', () => {
    sync().setState({ pending: true })
    renderIn(<SyncCloud />)
    fireEvent.click(screen.getByRole('button'))

    act(() => sync().setState({ status: 'syncing' }))
    act(() => sync().setState({ status: 'idle' }))

    expect(screen.getByRole('status')).toHaveTextContent('when you go back to your routines')
    expect(screen.getByRole('button', { name: /waiting to sync/ })).toBeInTheDocument()
  })

  it('opens the page that explains a failure', () => {
    sync().setState({ status: 'error', error: 'network', pending: true })
    renderIn(<SyncCloud />)

    fireEvent.click(screen.getByRole('button', { name: /did not finish/ }))

    expect(sync().syncNow).not.toHaveBeenCalled()
    expect(screen.getByTestId('path')).toHaveTextContent('/data')
  })

  it('tries again after the Google window was closed', () => {
    sync().setState({ status: 'error', error: 'cancelled' })
    renderIn(<SyncCloud />)

    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(sync().syncNow).toHaveBeenCalledTimes(1)
  })
})

describe('sync elsewhere', () => {
  const settingsLink = () =>
    within(screen.getByRole('navigation')).getByRole('link', { name: /^Settings/ })

  it('marks Settings in the navigation only when something needs attention', () => {
    renderIn(<AppShell>page</AppShell>)
    expect(settingsLink()).toHaveAccessibleName('Settings')

    act(() => sync().setState({ pending: true }))
    expect(settingsLink()).toHaveAccessibleName(/waiting to sync/)

    act(() => sync().setState({ status: 'error', error: 'network' }))
    expect(settingsLink()).toHaveAccessibleName(/did not finish/)
  })

  it('shows the state and Sync now in Settings only while sync is on', () => {
    sync().setState({ pending: true })
    renderIn(<SettingsPage />)

    expect(screen.getByText('Changes on this device are waiting to sync.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(sync().syncNow).toHaveBeenCalledTimes(1)

    act(() => sync().setState({ status: 'off', pending: false }))
    expect(screen.queryByRole('button', { name: 'Sync now' })).not.toBeInTheDocument()
  })

  it('reminds of unsynced workouts and syncs where that can finish', () => {
    const sessions = Array.from({ length: 5 }, (_, day) => ({
      finishedAt: `2026-01-0${day + 3}T10:00:00.000Z`,
    }))
    renderIn(<BackupReminder sessions={sessions} />)

    expect(screen.getByText(/aren't synced yet/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))

    expect(sync().syncNow).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('path')).toHaveTextContent('/data')
  })
})

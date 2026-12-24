import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SyncCard } from './SyncCard'
import { SyncNotice } from './SyncNotice'
import { createSyncMock } from './syncTestMock'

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

describe('SyncCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sync().setState({
      available: true,
      status: 'off',
      error: null,
      lastSyncedAt: null,
      pending: false,
    })
  })

  it('renders nothing when sync is not available', () => {
    sync().setState({ available: false })
    const { container } = render(<SyncCard />)

    expect(container).toBeEmptyDOMElement()
  })

  it('explains what is stored before asking for access', () => {
    render(<SyncCard />)

    fireEvent.click(screen.getByRole('button', { name: 'Connect Google Drive' }))

    expect(sync().prepareConnect).toHaveBeenCalled()
    expect(screen.getByText(/hidden folder in your own Google Drive/)).toBeInTheDocument()
    expect(sync().connectSync).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect(sync().connectSync).toHaveBeenCalledTimes(1)
  })

  it('closes the panel on Cancel', () => {
    render(<SyncCard />)

    fireEvent.click(screen.getByRole('button', { name: 'Connect Google Drive' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getByRole('button', { name: 'Connect Google Drive' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument()
  })

  it('shows a cancelled connection in plain words', () => {
    render(<SyncCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Connect Google Drive' }))

    act(() => sync().setState({ error: 'cancelled' }))

    expect(screen.getByRole('status')).toHaveTextContent('Google access was not granted')
  })

  it('shows the connected state and its actions', () => {
    sync().setState({ status: 'idle', pending: true, lastSyncedAt: '2026-01-02T10:00:00.000Z' })
    render(<SyncCard />)

    expect(screen.getByText(/Last sync:/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('waiting to sync')

    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(sync().syncNow).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }))
    expect(sync().disconnectSync).toHaveBeenCalled()
  })

  it('announces status changes', () => {
    sync().setState({ status: 'idle' })
    render(<SyncCard />)

    act(() => sync().setState({ status: 'syncing' }))

    expect(screen.getByRole('status')).toHaveTextContent('Syncing')
  })

  it('tells what to do when the cloud copy cannot be read', () => {
    sync().setState({ status: 'error', error: 'unreadable' })
    render(<SyncCard />)

    expect(screen.getByRole('status')).toHaveTextContent('Update the app')
  })

  it('deletes the cloud copy only after confirming', async () => {
    sync().setState({ status: 'idle' })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<SyncCard />)

    fireEvent.click(screen.getByRole('button', { name: 'Delete cloud copy' }))
    expect(sync().deleteCloudCopy).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    fireEvent.click(screen.getByRole('button', { name: 'Delete cloud copy' }))
    expect(sync().deleteCloudCopy).toHaveBeenCalled()
    expect(await screen.findByText(/Cloud copy deleted/)).toBeInTheDocument()
    confirm.mockRestore()
  })

  it('says when the cloud copy could not be deleted', async () => {
    sync().setState({ status: 'idle' })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    sync().deleteCloudCopy.mockResolvedValueOnce(false)
    render(<SyncCard />)

    fireEvent.click(screen.getByRole('button', { name: 'Delete cloud copy' }))

    expect(await screen.findByText(/could not be deleted/)).toBeInTheDocument()
  })
})

describe('SyncNotice', () => {
  it.each(['off', 'idle', 'syncing'] as const)('shows nothing while %s', (status) => {
    sync().setState({ status })
    const { container } = render(<SyncNotice />)

    expect(container).toBeEmptyDOMElement()
  })

  it.each(['needs-access', 'error'] as const)('offers Sync now when %s', (status) => {
    sync().setState({ status })
    render(<SyncNotice />)

    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))

    expect(sync().syncNow).toHaveBeenCalled()
  })
})

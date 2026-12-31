import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import App from '@/App'
import { quarantine } from '@/lib/persistence'
import { saveRoutines, type Routine } from '@/lib/routines'
import { readAllRaw, writeJson } from '@/lib/storage'
import { DataPage } from './DataPage'

const backup = vi.hoisted(() => ({ canShare: true, result: 'shared' as string }))

vi.mock('@/lib/sync', async () => {
  const { createSyncMock } = await import('@/components/sync/syncTestMock')
  return createSyncMock({ available: false })
})

vi.mock('@/lib/backup', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/backup')>()),
  canShareBackup: () => backup.canShare,
  shareBackup: vi.fn(async () => backup.result),
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <DataPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('DataPage share button', () => {
  beforeEach(() => {
    backup.canShare = true
    backup.result = 'shared'
  })

  it('is hidden when the browser cannot share files', () => {
    backup.canShare = false
    renderPage()

    expect(screen.queryByRole('button', { name: 'Share backup' })).not.toBeInTheDocument()
  })

  it('stays silent after sharing or cancelling', async () => {
    renderPage()

    for (const result of ['shared', 'cancelled']) {
      backup.result = result
      fireEvent.click(screen.getByRole('button', { name: 'Share backup' }))
      await waitFor(() => expect(screen.queryByText(/could not be shared/)).not.toBeInTheDocument())
    }
  })

  it('shows a failure next to the button', async () => {
    backup.result = 'failed'
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Share backup' }))

    expect(await screen.findByText(/could not be shared/)).toBeInTheDocument()
  })
})

describe('DataPage counts', () => {
  it('leaves out the routines kept only for a plan', () => {
    const routine: Routine = {
      id: 'a',
      name: 'A',
      description: '',
      blocks: [],
      libraryRoutineId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    saveRoutines([routine, { ...routine, id: 'b', planOnly: true }])
    renderPage()

    expect(screen.getByText(/^1 routine · 0 plans ·/)).toBeInTheDocument()
  })
})

describe('DataPage delete everything', () => {
  it('leaves only the settings, with the whole app open and after leaving the page', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    writeJson('theme', 'dark')
    writeJson('routines', [{ id: 'old', name: 'Unreadable routine' }])
    writeJson('plans', 'unreadable')
    writeJson('starter', { equipment: 'home', minutes: 20 })
    quarantine('sessions', '[{"notes":"private"}]', 'invalid-items')

    render(
      <MemoryRouter initialEntries={['/data']}>
        <App />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('heading', { name: 'Unreadable data' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete everything' }))
    confirm.mockRestore()

    expect(await screen.findByText('All data deleted.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Unreadable data' })).not.toBeInTheDocument()
    expect(Object.keys(readAllRaw())).toEqual(['theme'])

    fireEvent.click(screen.getAllByRole('link', { name: 'Train' })[0] as HTMLElement)
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('Data & backup'),
    )
    expect(Object.keys(readAllRaw())).toEqual(['theme'])
  })
})

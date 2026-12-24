import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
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

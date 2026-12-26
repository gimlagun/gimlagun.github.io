import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { loadSessions, saveSessions, type WorkoutSession } from '@/lib/routines'
import { HistoryPage } from './HistoryPage'

vi.mock('@/lib/sync', async () => {
  const { createSyncMock } = await import('@/components/sync/syncTestMock')
  return createSyncMock({ available: false })
})

function session(id: string, routineName: string): WorkoutSession {
  return {
    id,
    routineId: id,
    routineName,
    startedAt: '2026-01-01T10:00:00.000Z',
    finishedAt: '2026-01-01T11:00:00.000Z',
    durationSeconds: 3600,
    prescription: [],
    items: [],
    plan: null,
    notes: '',
  }
}

describe('HistoryPage and replaced data', () => {
  it('shows sessions that arrived after it mounted and keeps them when deleting', () => {
    saveSessions([session('a', 'Legs')])
    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    )
    expect(screen.queryByText('Pull day')).not.toBeInTheDocument()

    act(() => {
      saveSessions([session('a', 'Legs'), session('b', 'Pull day')])
      notifyDataReplaced()
    })
    expect(screen.getAllByText('Pull day').length).toBeGreaterThan(0)

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    act(() => {
      screen.getByRole('button', { name: /^Delete workout: Legs/ }).click()
    })

    expect(loadSessions().map((entry) => entry.id)).toEqual(['b'])
  })

  it('links home while empty', () => {
    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Start a workout' })).toHaveAttribute(
      'href',
      '/routines',
    )
  })
})

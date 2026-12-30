import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { loadLoggedResults } from '@/lib/loggedResults'
import { loadPlans, savePlans } from '@/lib/plans'
import { updateProfile } from '@/lib/profile'
import { saveSessions } from '@/lib/routines'
import { testPlan } from '@/test/plans'

async function renderAt(path: string) {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1 }, { timeout: 15_000 })
  return view
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 3, 12))
  savePlans([testPlan()])
  updateProfile({ experience: 'intermediate' })
})

afterEach(() => {
  vi.useRealTimers()
})

function save(value: string) {
  fireEvent.change(screen.getByLabelText('Best jump (cm)'), { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
}

describe('the check of a plan', { timeout: 20_000 }, () => {
  it('logs a jump, and shows both together four weeks later', async () => {
    const view = await renderAt('/plans/plan-1')
    fireEvent.click(screen.getByRole('button', { name: 'Longest jump' }))

    save('18')
    expect(screen.getByRole('alert')).toHaveTextContent('between 30 and 400')
    expect(loadLoggedResults()).toHaveLength(0)

    save('180')
    expect(screen.getByText('180 cm')).toBeInTheDocument()
    expect(screen.queryByLabelText('Best jump (cm)')).not.toBeInTheDocument()
    expect(loadLoggedResults()[0]).toMatchObject({ metric: 'distance', sets: [{ value: 1.8 }] })
    view.unmount()

    vi.setSystemTime(new Date(2026, 0, 31, 12))
    await renderAt('/plans/plan-1')
    save('175')
    expect(screen.getByText('About the same as the first time.')).toBeInTheDocument()
    expect(loadPlans()[0]?.check?.resultIds).toHaveLength(2)
  })

  it('goes away for good after a no', async () => {
    const view = await renderAt('/plans/plan-1')
    fireEvent.click(screen.getByRole('button', { name: 'No, thanks' }))
    expect(screen.queryByText('See if you improve?')).not.toBeInTheDocument()
    view.unmount()

    await renderAt('/plans/plan-1')
    expect(screen.queryByText('See if you improve?')).not.toBeInTheDocument()
    expect(loadPlans()[0]?.check).toBeNull()
  })

  it('is a line at home after the first workout, until a no', async () => {
    const view = await renderAt('/routines')
    expect(screen.queryByText(/See if you improve|Want to see/)).not.toBeInTheDocument()
    view.unmount()

    saveSessions([
      {
        id: 's',
        routineId: 'routine-1',
        routineName: 'Legs',
        startedAt: '2026-01-02T10:00:00.000Z',
        finishedAt: '2026-01-02T10:30:00.000Z',
        durationSeconds: 1800,
        prescription: [],
        items: [],
        notes: '',
      },
    ])
    await renderAt('/routines')
    expect(screen.getByRole('link', { name: 'See how' })).toHaveAttribute('href', '/plans/plan-1')
    fireEvent.click(screen.getByRole('button', { name: 'No, thanks' }))
    expect(screen.queryByRole('link', { name: 'See how' })).not.toBeInTheDocument()
    expect(loadPlans()[0]?.check).toBeNull()
  })
})

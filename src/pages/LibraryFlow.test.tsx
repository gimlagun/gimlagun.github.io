import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { saveStarterAnswers } from '@/lib/starter'
import { loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { LibraryPage } from './LibraryPage'
import { LibraryRoutinePage } from './LibraryRoutinePage'
import { RoutineDetailPage } from './RoutineDetailPage'
import { RoutinesPage } from './RoutinesPage'

function Address() {
  const { pathname, search } = useLocation()
  return <output data-testid="address">{pathname + search}</output>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Address />
          <Routes>
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/library/:routineId" element={<LibraryRoutinePage />} />
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function savedCopies(count: number): Routine[] {
  return defaultRoutines.slice(0, count).map((routine, index) => ({
    ...createRoutineFromDefault(routine, 'en'),
    id: `copy-${index}`,
    libraryRoutineId: routine.id,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }))
}

const search = () => screen.getByRole('searchbox', { name: /search routines/i })
const card = () => {
  const article = screen.getByRole('link', { name: 'Push day' }).closest('article')
  if (!article) {
    throw new Error('Expected the Push day card')
  }
  return within(article)
}
const address = () => screen.getByTestId('address').textContent

describe('library flow', () => {
  it('keeps the filters when coming back from a routine', async () => {
    renderAt('/library')
    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    fireEvent.change(search(), { target: { value: 'core' } })
    await waitFor(() => expect(address()).toBe('/library?q=core&level=beginner'))

    fireEvent.click(screen.getByRole('link', { name: 'Core basics' }))
    fireEvent.click(await screen.findByRole('link', { name: 'Back to library' }))

    await waitFor(() => expect(address()).toBe('/library?q=core&level=beginner'))
    expect(search()).toHaveValue('core')
    expect(screen.getByRole('button', { name: 'Beginner' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('goes on to a similar routine, and back to the same filters', async () => {
    renderAt('/library?level=beginner')
    fireEvent.click(screen.getByRole('link', { name: 'Full body A' }))
    const similar = within(await screen.findByRole('region', { name: 'Similar routines' }))
    fireEvent.click(similar.getByRole('link', { name: 'Full body B' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Full body B' })).toBeVisible()
    const plans = within(screen.getByRole('region', { name: 'Plans with this routine' }))
    expect(plans.getByRole('link', { name: 'Beginner full body' })).toHaveAttribute(
      'href',
      '/plans/library/beginner-full-body',
    )
    fireEvent.click(screen.getByRole('link', { name: 'Back to library' }))
    await waitFor(() => expect(address()).toBe('/library?level=beginner'))
  })

  it(
    'keeps the equipment filter switched off when coming back from a routine',
    { timeout: 15_000 },
    async () => {
      saveStarterAnswers({ equipment: 'none', minutes: 30 })
      renderAt('/library')
      const chip = () => screen.getByRole('button', { name: 'Only with my equipment' })
      fireEvent.click(chip())
      await waitFor(() => expect(address()).toBe('/library?equipment=any'))

      fireEvent.click(screen.getByRole('link', { name: 'Push day' }))
      fireEvent.click(await screen.findByRole('link', { name: 'Back to library' }))

      await waitFor(() => expect(address()).toBe('/library?equipment=any'))
      expect(chip()).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()
    },
  )

  it('ignores unknown filter values in the address', () => {
    renderAt('/library?level=expert&equipment=barbell,spoon')

    expect(screen.getByRole('button', { name: 'All levels' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Barbell' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('lists only routines the chosen equipment is enough for', () => {
    renderAt('/library?equipment=bodyweight')

    const feasible = defaultRoutines.filter((routine) =>
      routine.equipment.every((id) => id === 'bodyweight'),
    )
    expect(feasible.length).toBeGreaterThan(0)
    expect(screen.getAllByRole('article')).toHaveLength(feasible.length)
    expect(screen.queryByRole('link', { name: 'Full body B' })).not.toBeInTheDocument()
  })

  it('starts from a card: saves the routine once and opens the workout', async () => {
    renderAt('/library')
    fireEvent.click(card().getByRole('button', { name: 'Start Push day' }))

    await waitFor(() => expect(loadRoutines()).toHaveLength(1))
    const saved = loadRoutines()[0]
    expect(address()).toBe(`/workout/${saved?.id}`)
  })

  it('reuses the saved copy when starting a saved routine', async () => {
    const [copy] = savedCopies(1)
    saveRoutines(copy ? [copy] : [])
    renderAt('/library')
    const name = copy?.name ?? ''
    const article = screen.getByRole('link', { name }).closest('article')
    if (!article) {
      throw new Error('Expected the card')
    }
    expect(within(article).getByText('Added')).toBeInTheDocument()
    fireEvent.click(within(article).getByRole('button', { name: `Start ${name}` }))

    await waitFor(() => expect(address()).toBe('/workout/copy-0'))
    expect(loadRoutines()).toHaveLength(1)
  })

  it('adds from the routine page and marks it in the library', async () => {
    const { unmount } = renderAt('/library/push-day')
    fireEvent.click(screen.getByRole('button', { name: 'Save for later' }))

    expect(await screen.findByText('Added to your routines.')).toBeInTheDocument()
    const saved = loadRoutines()[0]
    expect(address()).toBe(`/routines/${saved?.id}`)

    unmount()
    renderAt('/library')
    expect(card().getByText('Added')).toBeInTheDocument()
  })

  it('only says that a second day alternates with the first when the first is in the list', () => {
    const { unmount } = renderAt('/library')
    expect(screen.getByText(/alternates with Full body A/)).toBeInTheDocument()
    unmount()

    renderAt('/library?equipment=machine,cable,dumbbell')
    expect(screen.getByRole('link', { name: 'Full body B' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Full body A' })).not.toBeInTheDocument()
    expect(screen.queryByText(/alternates with Full body A/)).not.toBeInTheDocument()
  })

  it('shows the exercises of a routine before its long text', () => {
    renderAt('/library/push-day')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent)
    expect(headings).toEqual([
      'Blocks',
      'About this routine',
      'Plans with this routine',
      'Similar routines',
    ])
  })

  it('offers a search only on a long routine list', () => {
    saveRoutines(savedCopies(9))
    const { unmount } = renderAt('/routines')
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    unmount()

    const copies = savedCopies(10)
    saveRoutines(copies)
    renderAt('/routines')
    fireEvent.change(search(), { target: { value: copies[3]?.name } })
    expect(screen.getByRole('link', { name: copies[3]?.name })).toBeInTheDocument()
    expect(screen.getAllByRole('article').length).toBeLessThan(10)

    fireEvent.change(search(), { target: { value: 'zzz' } })
    expect(screen.getByText('No routines match your search.')).toBeInTheDocument()
  })
})

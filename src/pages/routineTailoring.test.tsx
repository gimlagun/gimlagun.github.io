import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogById } from '@/data/exercises'
import { catalogExercise, exerciseCatalogId } from '@/lib/exerciseRef'
import { loadLibraryDrafts } from '@/lib/libraryVersion'
import { savePlans, type TrainingPlan } from '@/lib/plans'
import { loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { LibraryPage } from './LibraryPage'
import { LibraryRoutinePage } from './LibraryRoutinePage'
import { RoutineDetailPage } from './RoutineDetailPage'

function Address() {
  const { pathname } = useLocation()
  return <output data-testid="address">{pathname}</output>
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
            <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
            <Route path="/workout/:routineId" element={<p>Workout</p>} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const address = () => screen.getByTestId('address').textContent
const library = libraryRoutine('push-day')

function savedPushDay(): Routine {
  if (!library) {
    throw new Error('push-day is in the library')
  }
  return {
    ...createRoutineFromDefault(library, 'en'),
    id: 'mine',
    libraryId: 'push-day',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

function catalogIds(routine: Pick<Routine, 'blocks'> | undefined): (string | null)[] {
  return (routine?.blocks.flatMap(blockExercises) ?? []).map((exercise) =>
    exerciseCatalogId(exercise.ref),
  )
}

function swapBenchPressForPushUp() {
  fireEvent.click(screen.getByRole('button', { name: 'Swap Bench press' }))
  const dialog = screen.getByRole('dialog')
  fireEvent.click(within(dialog).getAllByRole('button', { name: /Push-up/ })[0] as HTMLElement)
}

beforeEach(() => localStorage.clear())

describe('tailoring a library routine', () => {
  it('starts the swapped version: one routine, with the push-up and no weight', async () => {
    renderAt('/library/push-day')
    swapBenchPressForPushUp()
    expect(await screen.findByText('Push-up replaces Bench press.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))

    await waitFor(() => expect(address()).toMatch(/^\/workout\//))
    const routines = loadRoutines()
    expect(routines).toHaveLength(1)
    expect(routines[0]?.libraryId).toBe('push-day')
    expect(catalogIds(routines[0])).toContain('push-up')
    expect(catalogIds(routines[0])).not.toContain('bench-press')
    expect(routines[0]?.blocks[0]).toMatchObject({ exercise: { target: { weightKg: null } } })
    expect(loadLibraryDrafts().size).toBe(0)
  })

  it('keeps what was left unsaved, and the library card starts it', async () => {
    const first = renderAt('/library/push-day')
    swapBenchPressForPushUp()
    first.unmount()
    expect(loadRoutines()).toHaveLength(0)

    const second = renderAt('/library/push-day')
    expect(screen.getByText('Your version')).toBeInTheDocument()
    expect(screen.getByText('Push-up')).toBeInTheDocument()
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()
    second.unmount()

    renderAt('/library')
    const card = screen.getByRole('link', { name: 'Push day' }).closest('article')
    expect(within(card as HTMLElement).getByText('Your version')).toBeInTheDocument()
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: 'Start Push day' }))

    await waitFor(() => expect(address()).toMatch(/^\/workout\//))
    expect(loadRoutines()).toHaveLength(1)
    expect(catalogIds(loadRoutines()[0])).toContain('push-up')
  })

  it('saves for later and opens the routine', async () => {
    renderAt('/library/push-day')
    swapBenchPressForPushUp()
    fireEvent.click(screen.getByRole('button', { name: 'Save for later' }))

    expect(await screen.findByText('Added to your routines.')).toBeInTheDocument()
    expect(address()).toBe(`/routines/${loadRoutines()[0]?.id}`)
    expect(catalogIds(loadRoutines()[0])).toContain('push-up')
  })

  it('shows a saved, edited copy on the library page', () => {
    const copy = savedPushDay()
    const first = copy.blocks[0]
    saveRoutines([
      {
        ...copy,
        blocks: first?.kind === 'sets' ? [{ ...first, sets: 2 }, ...copy.blocks.slice(1)] : [],
      },
    ])
    renderAt('/library')

    const card = screen.getByRole('link', { name: copy.name }).closest('article')
    expect(within(card as HTMLElement).getByText('Your version')).toBeInTheDocument()
    expect(within(card as HTMLElement).queryByText('Added')).not.toBeInTheDocument()
  })

  it('goes back to the original and undoes it', () => {
    renderAt('/library/push-day')
    swapBenchPressForPushUp()

    fireEvent.click(screen.getByRole('button', { name: 'Back to the original' }))
    expect(screen.getByText('The original is back.')).toBeInTheDocument()
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(loadLibraryDrafts().size).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByText('Push-up')).toBeInTheDocument()
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()
    expect(loadLibraryDrafts().size).toBe(1)
  })

  it('writes a saved routine at once and undoes a removal exactly', () => {
    const copy = savedPushDay()
    const plan: TrainingPlan = {
      id: 'plan',
      name: 'My plan',
      description: '',
      startDate: '2026-12-01',
      days: [{ weekday: 1, routineId: copy.id }],
      status: 'active',
      generator: null,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    }
    saveRoutines([copy])
    savePlans([plan])
    renderAt('/routines/mine')
    expect(screen.getByText(/1 active plan uses this routine/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Bench press/ }))
    fireEvent.click(screen.getByRole('button', { name: /^More: Sets/ }))
    const block = loadRoutines()[0]?.blocks[0]
    expect(block?.kind === 'sets' ? block.sets : 0).toBe(5)

    const before = loadRoutines()[0]?.blocks
    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise' }))
    expect(catalogIds(loadRoutines()[0])).not.toContain('bench-press')
    expect(screen.getByText('Bench press removed from Push day.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(loadRoutines()[0]?.blocks).toEqual(before)
  })

  describe('without a piece of equipment', () => {
    const needs = (routine: Pick<Routine, 'blocks'> | undefined, id: string) =>
      (routine?.blocks.flatMap(blockExercises) ?? []).some((exercise) =>
        catalogExercise(exercise.ref)?.equipment.includes(id as never),
      )
    const shownIds = () =>
      screen
        .getAllByRole('button', { name: /^Swap / })
        .map((button) => button.getAttribute('aria-label'))

    it('replaces what needs it, says so, takes focus and undoes exactly', () => {
      renderAt('/library/push-day')
      const before = shownIds()
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))

      expect(screen.queryByRole('button', { name: "I don't have: Barbell" })).toBeNull()
      const line = screen.getByText(/^Without barbell: .*→/)
      expect(line.closest('[role="status"]')).toHaveFocus()
      expect(line.textContent).toContain('Bench press →')
      expect(shownIds()).not.toEqual(before)
      const stored = [...loadLibraryDrafts().values()][0]
      expect(needs({ blocks: stored ?? [] }, 'barbell')).toBe(false)

      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      expect(shownIds()).toEqual(before)
      expect(screen.getByRole('button', { name: "I don't have: Barbell" })).toBeInTheDocument()
      expect(loadLibraryDrafts().size).toBe(0)
    })

    it('does not bring back what was ruled out earlier', () => {
      renderAt('/library/push-day')
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Bench" }))

      const drafted = [...loadLibraryDrafts().values()][0]
      expect(needs({ blocks: drafted ?? [] }, 'barbell')).toBe(false)
      expect(needs({ blocks: drafted ?? [] }, 'bench')).toBe(false)
    })

    it('forgets what was ruled out when going back to the original', () => {
      renderAt('/library/push-day')
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Dumbbell" }))
      fireEvent.click(screen.getByRole('button', { name: 'Back to the original' }))
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Cable" }))

      // Its replacement uses a dumbbell, which the original has again.
      expect(
        screen.getByText(/Without cable: Triceps pushdown → Overhead triceps extension/),
      ).toBeInTheDocument()
    })

    it('says so without Undo when nothing replaces it', () => {
      renderAt('/library/squat-day')
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Ab wheel" }))

      expect(screen.getByText(/^No close replacement for: Ab wheel rollout\./)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    })

    it('writes a saved routine at once', () => {
      saveRoutines([savedPushDay()])
      renderAt('/routines/mine')
      expect(needs(loadRoutines()[0], 'barbell')).toBe(true)

      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))
      expect(needs(loadRoutines()[0], 'barbell')).toBe(false)
      expect(exerciseCatalogById.has('push-up')).toBe(true)
    })
  })
})

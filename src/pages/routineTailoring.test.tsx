import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { blockSets } from '@/lib/swapExercise'
import { exerciseCatalogById } from '@/data/exercises'
import { catalogExercise, exerciseCatalogId } from '@/lib/exerciseRef'
import { savePlans, type TrainingPlan } from '@/lib/plans'
import { loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { LibraryPage } from './LibraryPage'
import { LibraryRoutinePage } from './LibraryRoutinePage'
import { RoutineDetailPage } from './RoutineDetailPage'
import { RoutineEditorPage } from './RoutineEditorPage'
import { RoutinesPage } from './RoutinesPage'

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
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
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
    libraryRoutineId: 'push-day',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

function catalogIds(routine: Pick<Routine, 'blocks'> | undefined): (string | null)[] {
  return (routine?.blocks.flatMap((block) => block.exercises) ?? []).map((exercise) =>
    exerciseCatalogId(exercise.ref),
  )
}

/** The user's own version, which is theirs to change. */
const ownPushDay = (): Routine => ({ ...savedPushDay(), libraryRoutineId: null })

beforeEach(() => localStorage.clear())

const cannotChange = () => {
  expect(screen.getByRole('button', { name: 'Make a copy' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Swap / })).not.toBeInTheDocument()
  expect(screen.queryByText('Customize')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
}

describe('a library routine', () => {
  it('can only be read, on its page and in the list of the user', () => {
    const first = renderAt('/library/push-day')
    cannotChange()
    first.unmount()

    saveRoutines([savedPushDay()])
    const second = renderAt('/routines/mine')
    cannotChange()
    second.unmount()

    const third = renderAt('/routines')
    fireEvent.click(screen.getByRole('button', { name: 'More options · Push day' }))
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    third.unmount()

    renderAt('/routines/mine/edit')
    expect(address()).toBe('/routines/mine')
    cannotChange()
  })

  it('is copied into one the user can change, and stays as it was', async () => {
    renderAt('/library/push-day')
    fireEvent.click(screen.getByRole('button', { name: 'Make a copy' }))

    await waitFor(() => expect(address()).toMatch(/^\/routines\//))
    expect(screen.getByRole('heading', { level: 1, name: 'Push day 2' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Swap Bench press' }))
    fireEvent.click(
      within(screen.getByRole('dialog')).getAllByRole('button', {
        name: /Push-up/,
      })[0] as HTMLElement,
    )

    const [copy, ...others] = loadRoutines()
    expect(others).toHaveLength(0)
    expect(copy?.libraryRoutineId).toBeNull()
    expect(catalogIds(copy)).toContain('push-up')
    expect(library && catalogIds(createRoutineFromDefault(library, 'en'))).toContain('bench-press')
  })

  it('follows the library when it changes, with the weights of the user', () => {
    const stored = savedPushDay()
    const first = stored.blocks[0]
    const [exercise] = first?.exercises ?? []
    if (!first || !exercise || first.format.kind === 'amrap' || first.format.kind === 'forTime') {
      throw new Error('Expected the bench press')
    }
    // As if the library had only had this block, with one set, when it was added.
    const targets = exercise.targets.map((target) => ({ ...target, weightKg: 62.5 }))
    const old = {
      ...stored,
      name: 'Old name',
      blocks: [
        { ...first, format: { ...first.format, rounds: 1 }, exercises: [{ ...exercise, targets }] },
      ],
    }
    saveRoutines([old])
    renderAt('/routines/mine')

    expect(screen.getByRole('heading', { level: 1, name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('Overhead press')).toBeInTheDocument()
    expect(screen.getAllByText(/62\.5/).length).toBeGreaterThan(0)
    expect(loadRoutines()).toEqual([old])
  })
})

describe('a copy of a saved routine', () => {
  it('opens from its page, on its own and without what was undoable in the original', async () => {
    saveRoutines([ownPushDay()])
    renderAt('/routines/mine')
    fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    const original = loadRoutines()[0]

    fireEvent.click(screen.getByRole('button', { name: 'Make a copy' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Push day 2' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
    expect(loadRoutines()[1]?.blocks).toEqual(original?.blocks)

    fireEvent.click(screen.getByRole('button', { name: "I don't have: Bench" }))
    expect(loadRoutines()[0]).toEqual(original)
    expect(loadRoutines()[1]?.blocks).not.toEqual(original?.blocks)
  })

  it.each([
    ['their own', ownPushDay],
    ['from the library', savedPushDay],
  ])('is made from the menu of the card of a routine %s', async (_, routine) => {
    saveRoutines([routine()])
    renderAt('/routines')
    fireEvent.click(screen.getByRole('button', { name: 'More options · Push day' }))
    fireEvent.click(screen.getByRole('button', { name: 'Make a copy' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Push day 2' })).toBeInTheDocument()
    expect(loadRoutines()).toHaveLength(2)
    expect(loadRoutines()[1]?.libraryRoutineId).toBeNull()
  })
})

describe("tailoring the user's routine", () => {
  it('writes a saved routine at once and undoes a removal exactly', () => {
    const copy = ownPushDay()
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
    expect(block ? blockSets(block) : 0).toBe(5)

    const before = loadRoutines()[0]?.blocks
    fireEvent.click(screen.getByRole('button', { name: 'Remove exercise' }))
    expect(catalogIds(loadRoutines()[0])).not.toContain('bench-press')
    expect(screen.getByText('Bench press removed from Push day.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(loadRoutines()[0]?.blocks).toEqual(before)
  })

  describe('without a piece of equipment', () => {
    const needs = (routine: Pick<Routine, 'blocks'> | undefined, id: string) =>
      (routine?.blocks.flatMap((block) => block.exercises) ?? []).some((exercise) =>
        catalogExercise(exercise.ref)?.equipment.includes(id as never),
      )
    const shownIds = () =>
      screen
        .getAllByRole('button', { name: /^Swap / })
        .map((button) => button.getAttribute('aria-label'))

    it('replaces what needs it, says so, takes focus and undoes exactly', () => {
      saveRoutines([ownPushDay()])
      renderAt('/routines/mine')
      const before = shownIds()
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))

      expect(screen.queryByRole('button', { name: "I don't have: Barbell" })).toBeNull()
      const line = screen.getByText(/^Without barbell: .*→/)
      expect(line.closest('[role="status"]')).toHaveFocus()
      expect(line.textContent).toContain('Bench press →')
      expect(shownIds()).not.toEqual(before)
      expect(needs(loadRoutines()[0], 'barbell')).toBe(false)

      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
      expect(shownIds()).toEqual(before)
      expect(screen.getByRole('button', { name: "I don't have: Barbell" })).toBeInTheDocument()
      expect(needs(loadRoutines()[0], 'barbell')).toBe(true)
    })

    it('does not bring back what was ruled out earlier', () => {
      saveRoutines([ownPushDay()])
      renderAt('/routines/mine')
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Bench" }))

      expect(needs(loadRoutines()[0], 'barbell')).toBe(false)
      expect(needs(loadRoutines()[0], 'bench')).toBe(false)
    })

    it('says so without Undo when nothing replaces it', () => {
      const squatDay = libraryRoutine('squat-day')
      if (!squatDay) {
        throw new Error('squat-day is in the library')
      }
      saveRoutines([
        { ...ownPushDay(), ...createRoutineFromDefault(squatDay, 'en'), libraryRoutineId: null },
      ])
      renderAt('/routines/mine')
      fireEvent.click(screen.getByRole('button', { name: "I don't have: Ab wheel" }))

      expect(screen.getByText(/^No close replacement for: Ab wheel rollout\./)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    })

    it('writes a saved routine at once', () => {
      saveRoutines([ownPushDay()])
      renderAt('/routines/mine')
      expect(needs(loadRoutines()[0], 'barbell')).toBe(true)

      fireEvent.click(screen.getByRole('button', { name: "I don't have: Barbell" }))
      expect(needs(loadRoutines()[0], 'barbell')).toBe(false)
      expect(exerciseCatalogById.has('push-up')).toBe(true)
    })
  })
})

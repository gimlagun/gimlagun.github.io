import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AddRoutineLinks } from '@/components/home/AddRoutineLinks'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { decodeRoutine, encodeRoutine, hasWeights, sharedRoutinePath } from '@/lib/routineLink'
import { customExerciseRef, loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { RoutineDetailPage } from './RoutineDetailPage'
import { SharedRoutinePage } from './SharedRoutinePage'

function routineWith(weightKg: number | null): Routine {
  return {
    id: 'mine',
    name: 'Garage day',
    description: 'Quick one',
    libraryRoutineId: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    blocks: [
      createBlock(
        { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
        {
          exercises: [
            createExercise({
              ref: customExerciseRef('Sled push'),
              targets: [createTarget({ value: 8, weightKg })],
            }),
          ],
        },
      ),
    ],
  }
}

async function pathOf(routine: Routine): Promise<string> {
  const code = await encodeRoutine(routine, { includeWeights: false })
  return sharedRoutinePath(code ?? '')
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/shared" element={<SharedRoutinePage />} />
            <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
            <Route path="/workout/:routineId" element={<p>Workout screen</p>} />
            <Route path="/library/:routineId" element={<p>Library page</p>} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function stubNavigator(key: 'share' | 'clipboard' | 'standalone', value: unknown) {
  Object.defineProperty(navigator, key, { configurable: true, value })
}

afterEach(() => {
  for (const key of ['share', 'clipboard', 'standalone']) {
    Reflect.deleteProperty(navigator, key)
  }
})

describe('opening a shared routine', () => {
  it('stores nothing until it is saved, as a separate copy', async () => {
    renderAt(await pathOf(routineWith(null)))

    expect(await screen.findByRole('heading', { name: 'Garage day' })).toBeInTheDocument()
    expect(screen.getByText('Sled push')).toBeInTheDocument()
    expect(loadRoutines()).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: 'Save to my routines' }))
    expect(await screen.findByText('Added to your routines.')).toBeInTheDocument()
    expect(loadRoutines()).toHaveLength(1)
    expect(loadRoutines()[0]).toMatchObject({ name: 'Garage day', libraryRoutineId: null })
    expect(loadRoutines()[0]?.id).not.toBe('mine')
  })

  it('starts it', async () => {
    renderAt(await pathOf(routineWith(null)))
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))

    expect(await screen.findByText('Workout screen')).toBeInTheDocument()
    expect(loadRoutines()).toHaveLength(1)
  })

  it('does not add a second copy of a routine the user has', async () => {
    saveRoutines([routineWith(60)])
    renderAt(await pathOf(routineWith(null)))

    expect(await screen.findByText('You already have this routine.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/routines/mine')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(await screen.findByText('Workout screen')).toBeInTheDocument()
    expect(loadRoutines()).toHaveLength(1)
  })

  it('explains a link that cannot be opened', async () => {
    renderAt('/shared#r=3abc')
    expect(await screen.findByRole('alert')).toHaveTextContent(/Update the app/)
  })
})

describe('the installed app', () => {
  it('is the only place that offers to paste a link', () => {
    const home = (
      <MemoryRouter>
        <AddRoutineLinks />
      </MemoryRouter>
    )
    const { unmount } = render(home)
    expect(screen.queryByRole('link', { name: 'Paste a link' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create with AI' })).toHaveAttribute(
      'href',
      '/routines/import?create',
    )
    unmount()

    stubNavigator('standalone', true)
    render(home)
    expect(screen.getByRole('link', { name: 'Paste a link' })).toHaveAttribute('href', '/shared')
  })

  it('shows no form in a browser', () => {
    renderAt('/shared')
    expect(screen.getByRole('alert')).toHaveTextContent(/incomplete or damaged/)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('opens a pasted link and moves the focus to the routine', async () => {
    stubNavigator('standalone', true)
    renderAt('/shared')
    const field = screen.getByRole('textbox', { name: 'Link to the routine' })
    fireEvent.change(field, { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('alert')).toHaveTextContent('not a link to a Gimlagun routine')

    const path = await pathOf(routineWith(null))
    fireEvent.change(field, { target: { value: `Try this https://gimlagun.github.io${path}` } })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    const heading = await screen.findByRole('heading', { name: 'Garage day' })
    // The focus comes just after the heading.
    await waitFor(() => expect(heading).toHaveFocus())
    expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument()
  })

  it('is pointed to from Safari, which keeps its data apart', async () => {
    stubNavigator('standalone', false)
    renderAt(await pathOf(routineWith(null)))
    expect(await screen.findByRole('button', { name: 'Copy link' })).toBeInTheDocument()
  })
})

describe('sharing a routine', () => {
  const sharedCode = (share: ReturnType<typeof vi.fn>, call: number) =>
    decodeRoutine(String(share.mock.calls[call]?.[0].url).split('#r=')[1] ?? '')

  it('shares at once when there are no weights', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    stubNavigator('share', share)
    saveRoutines([routineWith(null)])
    renderAt('/routines/mine')

    // The link is ready a moment after the page.
    await waitFor(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
      expect(share).toHaveBeenCalled()
    })
    expect(await sharedCode(share, 0)).toMatchObject({ routine: { name: 'Garage day' } })
  })

  it('asks about weights and leaves them out by default', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    stubNavigator('share', share)
    saveRoutines([routineWith(60)])
    renderAt('/routines/mine')
    fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    expect(share).not.toHaveBeenCalled()

    const pressAndRead = async () => {
      share.mockClear()
      await waitFor(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Share link' }))
        expect(share).toHaveBeenCalled()
      })
      const read = await sharedCode(share, 0)
      return read.kind === 'routine' && hasWeights(read.routine.blocks)
    }
    expect(await pressAndRead()).toBe(false)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Include my weights' }))
    expect(await pressAndRead()).toBe(true)
  })
})

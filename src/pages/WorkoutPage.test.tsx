import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import App from '@/App'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { loadActiveWorkoutDraft } from '@/lib/activeWorkout'
import { createIntervalBlock } from '@/lib/blocks'
import { isoWeekday, localDateKey } from '@/lib/planProgress'
import { savePlans } from '@/lib/plans'
import { loadSessions, saveRoutines, type IntervalWork, type Routine } from '@/lib/routines'

await import('@/pages/WorkoutPage')

function setsRoutine(id: string, name: string, setDurationSeconds: number | null = null): Routine {
  return {
    id,
    name,
    description: '',
    blocks: [
      {
        id: `${id}-block`,
        kind: 'sets',
        warmup: [],
        exercise: {
          id: `${id}-exercise`,
          ref: { source: 'custom', name: `${name} lift`, description: '' },
          perSide: false,
          target: { metric: 'reps', value: 5, weightKg: 60 },
        },
        sets: 3,
        restSeconds: 60,
        setDurationSeconds,
      },
    ],
    libraryId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const first = setsRoutine('a', 'Alpha')
const second = setsRoutine('b', 'Beta')
const timed = setsRoutine('c', 'Timed', 40)

async function open(path: string) {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await act(async () => {})
  return result
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

function draftDone(): number {
  return Object.values(loadActiveWorkoutDraft()?.entries ?? {})
    .flat()
    .filter((entry) => entry.done).length
}

let confirm: MockInstance<typeof window.confirm>

beforeEach(() => {
  vi.useFakeTimers()
  confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  saveRoutines([first, second, timed])
})

afterEach(() => {
  confirm.mockRestore()
  vi.useRealTimers()
})

/** Starts the workout from the main button, past the guard against a double tap. */
function start() {
  fireEvent.click(screen.getByRole('button', { name: 'Start workout' }))
  act(() => vi.advanceTimersByTime(600))
}

describe('a workout already in progress', () => {
  async function runAlphaThenOpen(path: string) {
    const page = await open('/workout/a')
    start()
    click('Done')
    page.unmount()
    return open(path)
  }

  it('survives opening another routine and can be resumed', async () => {
    await runAlphaThenOpen('/workout/b')

    expect(screen.getByRole('heading', { name: 'Alpha is in progress' })).toBeInTheDocument()
    expect(loadActiveWorkoutDraft()?.routineId).toBe('a')

    fireEvent.click(screen.getByRole('link', { name: 'Resume Alpha' }))
    await act(async () => {})
    expect(screen.getByText('1 / 3 sets')).toBeInTheDocument()
  })

  it('survives opening a routine that begins with a timed set', async () => {
    await runAlphaThenOpen('/workout/c')
    advance(130_000)

    expect(loadActiveWorkoutDraft()?.routineId).toBe('a')
    expect(draftDone()).toBe(1)
  })

  it('can be finished or discarded before starting the other routine', async () => {
    const page = await runAlphaThenOpen('/workout/b')
    click('Finish Alpha')
    expect(loadSessions()).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Beta' })).toBeInTheDocument()
    click('Start workout')
    page.unmount()

    await open('/workout/a')
    expect(screen.queryByRole('button', { name: 'Finish Beta' })).not.toBeInTheDocument()
    click('Discard Beta and continue')
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeInTheDocument()
    expect(loadSessions()).toHaveLength(1)
  })

  it('does not get in the way when it never started', async () => {
    const page = await open('/workout/a')
    page.unmount()

    await open('/workout/b')
    expect(screen.getByRole('heading', { level: 1, name: 'Beta' })).toBeInTheDocument()
  })

  it('shows on the routine list even with no sets done', async () => {
    const page = await open('/workout/a')
    click('Start workout')
    page.unmount()

    await open('/routines')
    expect(screen.getByText('Workout in progress')).toBeInTheDocument()
  })
})

describe('plan day', () => {
  it('comes from the link when the draft has not started', async () => {
    const today = localDateKey(new Date())
    const weekday = isoWeekday(today)
    savePlans([
      {
        id: 'plan-1',
        name: 'Plan',
        description: '',
        startDate: today,
        days: [{ weekday, routineId: 'a' }],
        status: 'active',
        generator: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])

    const page = await open('/workout/a')
    expect(loadActiveWorkoutDraft()?.plan).toBeNull()
    page.unmount()

    await open(`/workout/a?plan=plan-1&week=1&weekday=${weekday}`)
    expect(loadActiveWorkoutDraft()?.plan).toMatchObject({ planId: 'plan-1', weekday })
  })
})

describe('timed sets', () => {
  it('wait for Start, then follow each other after the rest', async () => {
    await open('/workout/c')
    advance(130_000)
    expect(loadActiveWorkoutDraft()?.startedAt).toBeNull()
    expect(draftDone()).toBe(0)

    click('Now · Start')
    advance(40_000)
    expect(draftDone()).toBe(1)

    advance(60_000)
    advance(40_250)
    expect(draftDone()).toBe(2)
  })

  it('can be paused, kept across a reload and restarted', async () => {
    const page = await open('/workout/c')
    click('Now · Start')
    advance(10_000)
    click('Now · Pause')
    advance(100_000)
    expect(screen.getByText('0:30')).toBeInTheDocument()
    page.unmount()

    await open('/workout/c')
    expect(screen.getByText('0:30')).toBeInTheDocument()

    click('Restart')
    expect(screen.getByText('0:40')).toBeInTheDocument()
    advance(40_000)
    expect(draftDone()).toBe(1)
  })
})

describe('a library routine', () => {
  it('runs a whole block after one Start, also across a reload', async () => {
    const library = libraryRoutine('full-body-a')
    if (!library) {
      throw new Error('Missing library routine')
    }
    saveRoutines([
      {
        ...first,
        ...createRoutineFromDefault(library, 'en'),
        id: 'library',
        libraryId: library.id,
      },
    ])

    const page = await open('/workout/library')
    click('Now · Start')
    expect(screen.getByText(/rest for whatever time is left/i)).toBeInTheDocument()
    advance(100_000)
    page.unmount()

    await open('/workout/library')
    advance(35_000)
    expect(draftDone()).toBe(1)
    expect(screen.queryByRole('button', { name: 'Skip rest' })).not.toBeInTheDocument()

    advance(135_250)
    advance(135_250)
    expect(draftDone()).toBe(3)

    // The next exercise waits, so there is time to set it up.
    advance(300_000)
    expect(draftDone()).toBe(3)
  })
})

describe('intervals', () => {
  function saveIntervals(work: IntervalWork) {
    const interval = (id: string, name: string) =>
      createIntervalBlock({ id, name, rounds: 3, work, restSeconds: 10 })
    saveRoutines([
      { ...first, id: 'intervals', blocks: [interval('i1', 'Squats'), interval('i2', 'Burpees')] },
    ])
  }

  it('run every timed round and rest after one Start per block', async () => {
    saveIntervals({ metric: 'time', value: 20 })
    await open('/workout/intervals')
    expect(screen.getByText('Squats · Round 1 / 3')).toBeInTheDocument()

    click('Now · Start')
    advance(20_000)
    expect(draftDone()).toBe(1)
    expect(screen.getByRole('button', { name: 'Skip rest' })).toBeInTheDocument()

    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(2)
    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(3)

    // The next block waits for its own Start.
    expect(screen.getByText('Burpees · Round 1 / 3')).toBeInTheDocument()
    advance(120_000)
    expect(draftDone()).toBe(3)
    click('Now · Start')
    advance(20_000)
    expect(draftDone()).toBe(4)
  })

  it('can end a timed round early and carry on', async () => {
    saveIntervals({ metric: 'time', value: 20 })
    await open('/workout/intervals')
    click('Now · Start')
    advance(12_000)
    click('Done')
    expect(draftDone()).toBe(1)
    expect(loadActiveWorkoutDraft()?.entries.i1?.[0]?.durationSeconds).toBe(12)

    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(2)
  })

  it('leave it to the user to end a distance round', async () => {
    saveIntervals({ metric: 'distance', value: 400 })
    await open('/workout/intervals')
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0] as HTMLElement)
    advance(300_000)
    expect(draftDone()).toBe(0)

    click('Done')
    expect(draftDone()).toBe(1)
    expect(loadActiveWorkoutDraft()?.entries.i1?.[0]?.durationSeconds).toBe(300)
  })
})

describe('rest', () => {
  it('starts again when a set is done before the last rest ends', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(50_000)
    expect(screen.getByText('0:10')).toBeInTheDocument()

    click('Done')
    expect(screen.getByText('1:00')).toBeInTheDocument()
  })

  it('stops when the set that started it is undone', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(1000)
    click('Done')

    fireEvent.click(screen.getByRole('checkbox', { name: /alpha lift.*set 1/i }))
    expect(screen.getByRole('button', { name: 'Skip rest' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('checkbox', { name: /alpha lift.*set 2/i }))
    expect(screen.queryByRole('button', { name: 'Skip rest' })).not.toBeInTheDocument()
  })
})

describe('finishing', () => {
  it('never saves a workout with nothing done', async () => {
    await open('/workout/a')
    click('Finish workout')

    expect(screen.getByRole('alert')).toHaveTextContent(/log at least one set/i)
    expect(loadSessions()).toHaveLength(0)
  })

  it('asks when sets are missing', async () => {
    confirm.mockReturnValue(false)
    await open('/workout/a')
    start()
    click('Done')
    click('Finish workout')

    expect(confirm).toHaveBeenCalledWith('2 of 3 sets are not done. Finish anyway?')
    expect(loadSessions()).toHaveLength(0)
    expect(draftDone()).toBe(1)
  })

  it('goes back to the workout and saves it only once', async () => {
    await open('/workout/a')
    start()
    click('Done')
    click('Finish workout')
    fireEvent.change(screen.getByLabelText(/how did it go/i), { target: { value: 'Good' } })

    click('Back to workout')
    expect(loadSessions()).toHaveLength(0)
    expect(draftDone()).toBe(1)

    advance(600)
    click('Done')
    click('Finish workout')
    expect(loadSessions()).toHaveLength(1)
    expect(loadSessions()[0]?.items).toHaveLength(2)
    expect(loadSessions()[0]?.notes).toBe('Good')
  })

  it('keeps the workout when it cannot be saved', async () => {
    await open('/workout/a')
    start()
    click('Done')

    const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    click('Finish workout')
    setItem.mockRestore()

    expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/i)
    expect(draftDone()).toBe(1)
  })
})

describe('routine list', () => {
  it('scrolls without animation when reduced motion is on', async () => {
    const matchMedia = window.matchMedia
    window.matchMedia = (query) => ({ ...matchMedia(query), matches: /reduce/.test(query) })
    const scrollTo = vi.spyOn(Element.prototype, 'scrollTo')

    try {
      await open('/workout/a')
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'auto' }))
    } finally {
      scrollTo.mockRestore()
      window.matchMedia = matchMedia
    }
  })
})

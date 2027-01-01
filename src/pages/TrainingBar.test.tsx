import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { clearActiveWorkout, getActiveWorkout, setActiveWorkout } from '@/lib/activeWorkout'
import { announce } from '@/lib/announcements'
import { applyBackup, createBackup } from '@/lib/backup'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block } from '@/lib/blockModel'
import { convertBlocks } from '@/lib/convertBlocks'
import { setReadySeconds } from '@/lib/readySeconds'
import { catalogExerciseRef, saveRoutines, type Routine } from '@/lib/routines'
import { createRun, finishWork, pause, start, toggleEntry } from '@/lib/runClock'
import type { Run } from '@/lib/runState'
import { currentSegment } from '@/lib/runTimeline'
import { toRunRoutine } from '@/lib/activeWorkout'
import { createCircuitBlock, createExercise as createOldExercise } from '@/lib/upgrade/oldFactories'
import { answerQuestion } from '@/test/question'

await import('@/pages/WorkoutPage')
await import('@/pages/HistoryPage')
await import('@/pages/DataPage')
await import('@/pages/RoutineEditorPage')

const T0 = Date.UTC(2026, 5, 1, 10, 0, 0)

function routineOf(id: string, blocks: Block[]): Routine {
  return {
    id,
    name: id,
    description: '',
    readySeconds: null,
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const lift = (id: string, name: string, metric: 'reps' | 'time' = 'reps', value = 5) =>
  createExercise({
    id,
    ref: { source: 'custom', name, description: '' },
    targets: [createTarget({ metric, value })],
  })

const setsBlock = (id: string, name: string, metric: 'reps' | 'time' = 'reps'): Block =>
  createBlock(
    { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 60 },
    { id: `${id}-block`, exercises: [lift(id, name, metric, metric === 'time' ? 20 : 5)] },
  )

const alpha = routineOf('alpha', [setsBlock('alpha-lift', 'Alpha lift')])
const holds = routineOf('holds', [setsBlock('hold-lift', 'Hold lift', 'time')])
const emom = routineOf('emom', [
  createBlock(
    { kind: 'every', rounds: 8, seconds: 60, per: 'round', restBetweenRounds: 0 },
    { id: 'em', exercises: [lift('em-x', 'Swing')] },
  ),
])
const amrap = routineOf('amrap', [
  createBlock({ kind: 'amrap', seconds: 300 }, { id: 'am', exercises: [lift('am-x', 'Burpee')] }),
])
const [circuit] = convertBlocks([
  createCircuitBlock({
    id: 'circuit',
    exercises: [createOldExercise({ id: 'ca', ref: catalogExerciseRef('push-up') })],
    rounds: 2,
    roundDurationSeconds: 30,
    restBetweenRoundsSeconds: 10,
    restBetweenExercisesSeconds: 0,
  }),
])
// A timed block, then a set of reps that waits for the user.
const mixed = routineOf('mixed', [
  ...(circuit ? [circuit] : []),
  setsBlock('mixed-lift', 'Mixed lift'),
])

/** The workout started at T0 with no countdown, then changed by `build`. */
function install(routine: Routine, build: (workout: Run) => Run = (w) => w) {
  const run = createRun(toRunRoutine(routine), { readySeconds: 0 })
  setActiveWorkout(build(start(run, T0)))
}

/** The first set done at T0: a rest of 60 s begins. */
const resting = (workout: Run) => finishWork(workout, T0)

async function open(path: string) {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await act(async () => {})
  return result
}

const bar = () => screen.queryByRole('region', { name: 'Workout in progress' })
const inBar = () => within(screen.getByRole('region', { name: 'Workout in progress' }))
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))
/** Everything the live regions say; there may be one more besides the app's own. */
const live = () =>
  screen
    .getAllByRole('status')
    .map((node) => node.textContent)
    .join('')

beforeEach(() => {
  announce(null)
  vi.useFakeTimers()
  vi.setSystemTime(T0)
  saveRoutines([alpha, holds, emom, amrap, mixed])
  // The countdown into work only gets in the way of the clock these tests watch.
  setReadySeconds(0)
})

afterEach(() => {
  clearActiveWorkout()
  vi.restoreAllMocks()
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'locks')
})

describe('where the training bar shows', () => {
  it.each(['/routines', '/history', '/data', '/routines/alpha/edit'])('is on %s', async (path) => {
    install(alpha)
    await open(path)

    expect(bar()).toBeInTheDocument()
    expect(inBar().getByRole('link')).toHaveAttribute('href', '/workout/alpha')
  })

  it('is not on the workout page, which has its own bar', async () => {
    install(alpha)
    await open('/workout/alpha')

    expect(bar()).not.toBeInTheDocument()
  })

  it('is not on the landing page, though the clock still runs there', async () => {
    install(alpha, resting)
    await open('/')
    expect(bar()).not.toBeInTheDocument()

    advance(61_000)
    const run = getActiveWorkout()
    expect(run && currentSegment(run)?.role).toBe('work')
  })

  it('waits for the workout to start', async () => {
    setActiveWorkout(createRun(toRunRoutine(alpha), { readySeconds: 0 }))
    await open('/routines')

    expect(bar()).not.toBeInTheDocument()
  })

  it('goes with the workout when everything is deleted on the data screen', async () => {
    install(alpha)
    await open('/data')
    expect(bar()).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete everything' }))
    answerQuestion('Delete everything')
    expect(bar()).not.toBeInTheDocument()
  })

  it('goes with the workout when a backup is restored', async () => {
    const backup = createBackup()
    install(alpha)
    await open('/history')
    expect(bar()).toBeInTheDocument()

    act(() => {
      applyBackup(backup)
    })
    expect(bar()).not.toBeInTheDocument()
  })
})

describe('what the training bar says', () => {
  // The main line says the state and its time (or the exercise); the detail line under it
  // says what comes next, so a long name is never cut by the time.
  const cases: [string, Routine, (workout: Run) => Run, number, string, string | null][] = [
    ['a rest', alpha, resting, 18, 'Rest 0:42', 'Next: Alpha lift · Set 2'],
    [
      'a countdown into work',
      holds,
      () => start(createRun(toRunRoutine(holds), { readySeconds: 10 }), T0),
      2,
      'Get ready 0:08',
      'Hold lift · Set 1',
    ],
    ['a hold', holds, (workout) => workout, 5, '0:15 · Hold lift · Set 1', null],
    ['an EMOM', emom, (workout) => workout, 185, '0:55 · Swing · Set 4', null],
    ['an AMRAP', amrap, (workout) => workout, 50, 'AMRAP 4:10', null],
    ['a round of a timed block', mixed, (workout) => workout, 12, '0:18 · Push-up · Set 1', null],
    ['a set of reps', alpha, (workout) => workout, 0, 'Alpha lift · Set 1 / 3', null],
    [
      'a block that waits for Start',
      emom,
      () => ({ ...createRun(toRunRoutine(emom), { readySeconds: 0 }), startedAt: T0 }),
      0,
      'Ready: Swing · Set 1',
      null,
    ],
    ['a pause', alpha, (workout) => pause(workout, T0 + 5000), 5, 'Paused', 'Alpha lift · Set 1'],
  ]

  it.each(cases)('says it for %s', async (_name, routine, build, seconds, main, detail) => {
    install(routine, build)
    vi.setSystemTime(T0 + seconds * 1000)
    await open('/history')

    expect(inBar().getByText(main)).toBeInTheDocument()
    if (detail) {
      expect(inBar().getByText(detail)).toBeInTheDocument()
    }
  })

  // A circuit called out station by station: squat 20 s, 10 s to change, lunge 20 s, rest.
  const [stationBlock] = convertBlocks([
    createCircuitBlock({
      id: 'st',
      exercises: [
        createOldExercise({
          id: 'sq',
          ref: { source: 'custom', name: 'Squat', description: '' },
          target: { metric: 'time', value: 20, weightKg: null },
        }),
        createOldExercise({
          id: 'lu',
          ref: { source: 'custom', name: 'Lunge', description: '' },
          target: { metric: 'time', value: 20, weightKg: null },
        }),
      ],
      rounds: 2,
      roundDurationSeconds: 60,
      restBetweenRoundsSeconds: 10,
      restBetweenExercisesSeconds: 10,
    }),
  ])
  const stations = routineOf('stations', stationBlock ? [stationBlock] : [])

  // The change of station is a rest of its own now, not a countdown.
  it.each([
    ['working the first station', 5, '0:15 · Squat · Round 1', 'Next: Lunge · Round 1'],
    ['changing over to the second', 25, 'Rest 0:05', 'Next: Lunge · Round 1'],
    ['working the last station', 40, '0:10 · Lunge · Round 1', null],
    // The rest left of the round and the one between rounds are a single rest now: 20 s from 50.
    ['resting after the last', 55, 'Rest 0:15', null],
  ])('follows the call-outs of a circuit while %s', async (_name, seconds, main, detail) => {
    saveRoutines([stations])
    install(stations)
    vi.setSystemTime(T0 + seconds * 1000)
    await open('/history')

    expect(inBar().getByText(main)).toBeInTheDocument()
    if (detail) {
      expect(inBar().getByText(detail)).toBeInTheDocument()
    }
  })

  it('shows the same station as the round countdown on the workout page', async () => {
    saveRoutines([stations])
    install(stations)
    vi.setSystemTime(T0 + 25_000)
    await open('/workout/stations')

    const now = screen.getByRole('region', { name: 'Now' })
    expect(now).toHaveTextContent(/^Next\s*Lunge/)
    expect(screen.getByText('0:05')).toBeInTheDocument()
  })

  it('counts the sets done', async () => {
    install(alpha, (workout) => toggleEntry(workout, T0, 'alpha-lift', 0))
    vi.setSystemTime(T0 + 500_000)
    await open('/history')

    expect(inBar().getByRole('link')).toHaveTextContent('1/3')
  })

  it('does not announce the ticking number', async () => {
    install(alpha, resting)
    await open('/history')
    advance(10_000)

    expect(live()).toBe('')
    expect(bar()?.closest('[aria-live]')).toBeNull()
  })
})

describe('pausing from another screen', () => {
  it('freezes the rest, says so, and carries on from the same time after Resume', async () => {
    install(alpha, resting)
    vi.setSystemTime(T0 + 18_000)
    await open('/history')

    fireEvent.click(inBar().getByRole('button', { name: 'Pause' }))
    expect(getActiveWorkout()?.pausedAt).not.toBeNull()
    expect(live()).toContain('Paused')
    expect(inBar().getByText('Paused')).toBeInTheDocument()
    expect(inBar().getByText('Alpha lift · Set 2')).toBeInTheDocument()

    advance(15 * 60_000)
    const frozen = getActiveWorkout()
    expect(frozen && currentSegment(frozen)?.role).toBe('rest')

    fireEvent.click(inBar().getByRole('button', { name: 'Resume' }))
    expect(getActiveWorkout()?.pausedAt).toBeNull()
    expect(inBar().getByRole('link')).toHaveTextContent('Rest 0:42')
  })

  it('has no Resume card on the routine list any more', async () => {
    install(alpha)
    await open('/routines')

    expect(screen.queryByRole('link', { name: 'Resume' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Discard' })).not.toBeInTheDocument()
  })
})

describe('leaving the workout page', () => {
  async function startRound() {
    const page = await open('/workout/mixed')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    return page
  }

  const done = (key: string) => getActiveWorkout()?.entries[key]?.filter((entry) => entry.done)

  it('lets the block run to its end and makes the next one wait, then takes it back with Undo', async () => {
    await startRound()
    fireEvent.click(screen.getByRole('link', { name: 'Back to routines' }))
    expect(inBar().getByRole('link')).toHaveTextContent('Push-up')

    // Two rounds of 30 s with 10 s between them.
    advance(71_000)
    expect(done('ca')).toHaveLength(2)
    expect(live()).toContain('Block finished')

    advance(300_000)
    const waiting = getActiveWorkout()
    expect(waiting && currentSegment(waiting)?.role).toBe('work')
    expect(done('mixed-lift')).toHaveLength(0)
    expect(inBar().getByRole('link')).toHaveTextContent('Sets logged while you were away: 2')
    expect(inBar().getByRole('link')).toHaveTextContent('Mixed lift · Set 1 / 3')

    fireEvent.click(inBar().getByRole('link'))
    await act(async () => {})
    expect(screen.getByText('Sets logged while you were away: 2')).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Sets logged while you were away: 2 · Undo' }),
    )
    expect(done('ca')).toHaveLength(0)
    expect(getActiveWorkout()?.loggedAway).toBeNull()
    expect(screen.queryByText(/Sets logged while you were away/)).not.toBeInTheDocument()
  })

  it('leaves the sets logged when the notice is closed', async () => {
    await startRound()
    fireEvent.click(screen.getByRole('link', { name: 'Back to routines' }))
    advance(371_000)
    fireEvent.click(inBar().getByRole('link'))
    await act(async () => {})

    const close = screen.getByRole('button', { name: 'Sets logged while you were away: 2 · Close' })
    close.focus()
    fireEvent.click(close)
    expect(screen.queryByText(/Sets logged while you were away/)).not.toBeInTheDocument()
    expect(getActiveWorkout()?.loggedAway).toBeNull()
    expect(done('ca')).toHaveLength(2)
    expect(document.body).not.toHaveFocus()
  })

  it('does the same through a reload, with the saved times in the past', async () => {
    const page = await startRound()
    page.unmount()

    vi.setSystemTime(Date.now() + 400_000)
    await open('/history')

    expect(done('ca')).toHaveLength(2)
    expect(done('mixed-lift')).toHaveLength(0)
    expect(inBar().getByRole('link')).toHaveTextContent('Sets logged while you were away: 2')
    expect(live()).toBe('')
  })

  it('is not left unattended by a laptop that slept with the page visible', async () => {
    await startRound()

    // One tick after a long gap: nobody saw the first round end.
    vi.setSystemTime(Date.now() + 35_000)
    advance(250)

    expect(done('ca')).toHaveLength(1)
    expect(screen.getByText('Sets logged while you were away: 1')).toBeInTheDocument()
  })

  it('shows a visible way back to the routines', async () => {
    install(alpha)
    await open('/workout/alpha')

    expect(screen.getByRole('link', { name: 'Back to routines' })).toHaveAttribute(
      'href',
      '/routines',
    )
  })
})

describe('several tabs', () => {
  function mockLocks(grant: boolean) {
    const request = vi.fn(
      (_name: string, options: { steal?: boolean }, callback: () => Promise<void>) =>
        grant || options.steal ? callback() : new Promise<void>(() => {}),
    )
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true })
    return request
  }

  it('does not tick in a tab that does not hold the lock, but its actions still work', async () => {
    mockLocks(false)
    install(alpha, resting)
    await open('/history')

    advance(120_000)
    const idle = getActiveWorkout()
    expect(idle && currentSegment(idle)?.role).toBe('rest')

    fireEvent.click(inBar().getByRole('button', { name: 'Pause' }))
    expect(getActiveWorkout()?.pausedAt).not.toBeNull()
  })

  it('ticks in the tab that holds the lock', async () => {
    mockLocks(true)
    install(alpha, resting)
    await open('/history')

    advance(61_000)
    const ticked = getActiveWorkout()
    expect(ticked && currentSegment(ticked)?.role).toBe('work')
  })

  it('takes the lock for an attended tab, and not for one away from the workout page', async () => {
    const request = mockLocks(false)
    install(alpha)
    const page = await open('/history')
    expect(request.mock.calls.some(([, options]) => options.steal)).toBe(false)

    page.unmount()

    await open('/workout/alpha')
    expect(request.mock.calls.some(([, options]) => options.steal)).toBe(true)
  })
})

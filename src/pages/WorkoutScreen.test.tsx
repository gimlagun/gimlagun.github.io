import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { openRoutine, pressFinish } from '@/test/routineMap'
import App from '@/App'
import { setReadySeconds } from '@/lib/readySeconds'
import { getActiveWorkout } from '@/lib/activeWorkout'
import { toRunRoutine } from '@/lib/activeWorkout'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Block } from '@/lib/blockModel'
import { convertBlocks } from '@/lib/convertBlocks'
import {
  appendSession,
  loadRoutines,
  loadSessions,
  saveRoutines,
  type Routine,
} from '@/lib/routines'
import { createRun } from '@/lib/runClock'
import type { RoutineBlock } from '@/lib/upgrade/oldModel'
import { buildSession } from '@/lib/workout'

await import('@/pages/WorkoutPage')

/** Routines are written in the shapes of the old block kinds and converted to the new model. */
function routine(id: string, blocks: RoutineBlock[]): Routine {
  return {
    id,
    name: id,
    description: '',
    readySeconds: null,
    blocks: convertBlocks(blocks),
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

/** A routine written with the blocks of the new model. */
function routineWith(id: string, blocks: Block[]): Routine {
  return { ...routine(id, []), blocks }
}

const exercise = (id: string, name: string, weightKg: number | null = null) => ({
  id,
  ref: { source: 'custom' as const, name, description: '' },
  perSide: false,
  target: { metric: 'reps' as const, value: 5, weightKg },
})

const squat: RoutineBlock = {
  id: 'squat-block',
  kind: 'sets',
  warmup: [],
  exercise: exercise('squat', 'Squat', 60),
  sets: 3,
  restSeconds: 120,
  setDurationSeconds: null,
}

const strength = routine('strength', [squat])
const timed = routine('timed', [
  {
    ...squat,
    exercise: { ...squat.exercise, perSide: true },
    restSeconds: 0,
    setDurationSeconds: 60,
  },
])
const window2 = routine('window', [
  {
    ...squat,
    sets: 2,
    restSeconds: 0,
    setDurationSeconds: 120,
  },
])
const superset = routine('superset', [
  {
    id: 'ss',
    kind: 'circuit',
    exercises: [exercise('pull', 'Pull', 20), exercise('push', 'Push')],
    rounds: 2,
    restBetweenExercisesSeconds: 0,
    restBetweenRoundsSeconds: 0,
    roundDurationSeconds: 90,
  },
])
const conditioning = routine('conditioning', [
  { ...squat, sets: 1 },
  { id: 'amrap', kind: 'amrap', durationSeconds: 300, exercises: [exercise('burpee', 'Burpee')] },
])

async function open(path: string) {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await act(async () => {})
  return result
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const entry = (index: number) => getActiveWorkout()?.entries.squat?.[index]
const now = () => within(screen.getByRole('region', { name: 'Now' }))

const progress = () => screen.getByRole('progressbar').getAttribute('aria-valuenow')

let confirm: MockInstance<typeof window.confirm>

beforeEach(() => {
  vi.useFakeTimers()
  confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  // The countdown into work only gets in the way of the clock these tests watch.
  setReadySeconds(0)
  saveRoutines([strength, conditioning, timed, window2, superset])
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

describe('logging from the main button', () => {
  it('logs the reps and weight shown, as edited there', async () => {
    await open('/workout/strength')

    start()
    click('Now · Reps · Less')
    click('Now · Weight (kg) · More')
    expect(screen.getByLabelText('Now · Weight (kg)')).toHaveValue('62.5')
    click('Done')

    expect(entry(0)).toMatchObject({ done: true, value: 4, weightKg: 62.5 })
  })

  it('keeps a new weight for the sets still to come, but not the reps', async () => {
    await open('/workout/strength')

    start()
    click('Done')
    advance(121_000)
    click('Now · Reps · Less')
    click('Now · Weight (kg) · More')

    expect(entry(0)).toMatchObject({ value: 5, weightKg: 60 })
    expect(entry(1)).toMatchObject({ value: 4, weightKg: 62.5 })
    expect(entry(2)).toMatchObject({ value: 5, weightKg: 62.5 })
  })

  it('edits a set the clock logs from its target, on both sides', async () => {
    await open('/workout/timed')

    click('Start')
    advance(600)
    click('5 reps · per side · 60 kg · Edit')
    click('Now · Reps · Less')
    click('Now · Weight (kg) · More')
    expect(now().getByText('4 reps · per side · 62.5 kg')).toBeInTheDocument()
    const field = screen.getByLabelText('Now · Reps')
    act(() => field.focus())

    // The next set starts by itself: its fields are closed and the focus is not lost.
    for (let second = 0; second < 75 && !entry(0)?.done; second += 1) {
      advance(1000)
    }
    expect(entry(0)).toMatchObject({ done: true, value: 4, weightKg: 62.5 })
    expect(entry(1)).toMatchObject({ done: true, value: 4, weightKg: 62.5 })
    expect(entry(2)).toMatchObject({ done: false, value: 5, weightKg: 62.5 })
    expect(field).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '5 reps · per side · 62.5 kg · Edit' })).toHaveFocus()
  })

  it('takes a double tap as one set and offers to undo or correct it', async () => {
    await open('/workout/strength')

    start()
    click('Done')
    // The button has already changed under the finger: the rest must not be skipped either.
    click('Skip rest')
    expect(entry(1)?.done).toBe(false)
    expect(screen.getByRole('region', { name: 'Rest' })).toBeInTheDocument()

    click('Last set · Edit')
    fireEvent.change(screen.getByLabelText('Last set · Reps'), { target: { value: '3' } })
    expect(entry(0)?.value).toBe(3)

    click('Set logged · Undo')
    expect(entry(0)?.done).toBe(false)
    expect(screen.queryByRole('region', { name: 'Rest' })).not.toBeInTheDocument()
  })

  it('announces the rest once and keeps focus when it is skipped', async () => {
    await open('/workout/strength')
    start()
    click('Done')

    expect(screen.getByRole('status')).toHaveTextContent('Rest, 2 min')
    advance(600)
    const skip = screen.getByRole('button', { name: 'Skip rest' })
    skip.focus()
    fireEvent.click(skip)

    expect(screen.getByRole('status')).toHaveTextContent('Rest over, Squat · Set 2')
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
  })
})

describe('an AMRAP block', () => {
  it('has its own step, and is not reported as done until it has run', async () => {
    await open('/workout/conditioning')
    start()
    click('Done')

    expect(now().getByText(/AMRAP/)).toBeInTheDocument()
    expect(progress()).toBe('50')
    pressFinish()
    expect(confirm).toHaveBeenCalledWith('The AMRAP has not been run. Finish anyway?')
  })

  it('logs rounds from the main button and ends with its clock', async () => {
    await open('/workout/conditioning')
    start()
    click('Done')

    advance(600)
    click('Skip rest')
    click('Start')
    click('Complete round')
    expect(now().getByText('Rounds: 1')).toBeInTheDocument()
    advance(300_000)

    expect(now().getByText('All sets done')).toBeInTheDocument()
    expect(progress()).toBe('100')
  })
})

describe('loads', () => {
  it('opens with last time, brings it back on request and can save it to the routine', async () => {
    const run = createRun(toRunRoutine(strength), { readySeconds: 0 })
    const entries = {
      ...run.entries,
      squat: (run.entries.squat ?? []).map((set) => ({ ...set, done: true, weightKg: 80 })),
    }
    appendSession(buildSession({ run: { ...run, entries }, now: Date.now(), language: 'en' }))
    await open('/workout/strength')
    const load = () => screen.getByRole('textbox', { name: /^Squat · Weights for today/ })
    click(/^Weights for today/)

    expect(load()).toHaveValue('80')
    expect(screen.queryByRole('button', { name: 'Use last time · Squat' })).toBeNull()
    fireEvent.change(load(), { target: { value: '70' } })
    click('Use last time · Squat')
    expect(load()).toHaveValue('80')

    start()
    click('Done')
    advance(600)
    pressFinish()
    expect(loadSessions()).toHaveLength(2)
    click('Save new loads to the routine')

    const block = loadRoutines()[0]?.blocks[0]
    expect(block?.exercises[0]?.targets[0]?.weightKg).toBe(80)
  })
})

describe('before the workout starts', () => {
  it('offers to start, not to log a set that is still out of sight', async () => {
    saveRoutines([strength])
    await open('/workout/strength')

    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Start workout' })).toHaveLength(1)

    click('Start workout')
    click('Done')

    expect(entry(0)?.done).toBe(false)
    advance(600)
    click('Done')
    expect(entry(0)?.done).toBe(true)
  })
})

describe('Done in a timed window', () => {
  it('logs the set, then rests for what is left of the window with the fields and chips', async () => {
    await open('/workout/window')
    click('Start')
    advance(600)
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()

    advance(30_000)
    click('Done')

    expect(entry(0)).toMatchObject({ done: true, confirmed: true })
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip rest' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Next')
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Squat · Set 2')
    expect(screen.getByRole('button', { name: 'Easy' })).toBeInTheDocument()
    click('Last set · Edit')
    expect(screen.getByLabelText('Last set · Reps')).toBeInTheDocument()
    click('Solid')
    expect(entry(0)?.rpe).toBe(8)

    advance(95_000)
    expect(entry(1)?.done).toBe(false)
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })

  it('logs a superset round together, to rate, correct or take back', async () => {
    await open('/workout/superset')
    click('Start')
    advance(600)
    click('Done')

    expect(getActiveWorkout()?.entries.pull?.[0]).toMatchObject({ done: true, confirmed: true })
    expect(getActiveWorkout()?.entries.push?.[0]).toMatchObject({ done: true, confirmed: true })
    // One row for the round, so the clock and Pause stay in sight.
    click('Easy')
    expect(getActiveWorkout()?.entries.pull?.[0]?.rpe).toBe(6)
    expect(getActiveWorkout()?.entries.push?.[0]?.rpe).toBe(6)
    click('Round logged · Edit')
    expect(screen.getByLabelText(/^Pull · Round 1.* · Reps$/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Push · Round 1.* · Reps$/)).toBeInTheDocument()

    click('Round logged · Undo')
    expect(getActiveWorkout()?.entries.pull?.[0]).toMatchObject({ done: false, confirmed: false })
    expect(getActiveWorkout()?.entries.push?.[0]).toMatchObject({ done: false, confirmed: false })
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })

  it('asks on the finish screen about sets the clock logged as planned', async () => {
    await open('/workout/window')
    click('Start')
    advance(600)
    advance(125_000)
    advance(125_000)
    expect(entry(1)).toMatchObject({ done: true, confirmed: false })
    pressFinish()

    expect(screen.getByRole('heading', { name: 'Did it go as planned?' })).toBeInTheDocument()
    expect(screen.getByText(/5 · 5 reps, 60 kg/)).toBeInTheDocument()

    click('Squat · Edit')
    fireEvent.change(screen.getByLabelText('Squat 2 · Reps'), { target: { value: '4' } })
    expect(loadSessions()[0]?.items.map((item) => [item.actual.value, item.confirmed])).toEqual([
      [5, true],
      [4, true],
    ])
    click('Squat · Close')
    expect(screen.getByText('Results confirmed')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'All as planned' })).not.toBeInTheDocument()
  })

  it('confirms everything with All as planned', async () => {
    await open('/workout/window')
    click('Start')
    advance(600)
    advance(250_000)
    pressFinish()
    click('All as planned')

    expect(screen.getByText('Results confirmed')).toHaveFocus()
    expect(loadSessions()[0]?.items.map((item) => item.confirmed)).toEqual([true, true])
  })

  it('says what improved, and follows the results as they are corrected', async () => {
    const lastWeek = '2026-01-02T10:00:00.000Z'
    appendSession({
      id: 'last-week',
      routineId: 'window',
      routineName: 'window',
      startedAt: lastWeek,
      finishedAt: lastWeek,
      durationSeconds: 240,
      prescription: window2.blocks,
      items: [0, 1].map((setIndex) => ({
        blockId: 'squat-block',
        exerciseName: 'Squat',
        catalogId: null,
        roundIndex: setIndex,
        setIndex,
        side: null,
        target: createTarget({ metric: 'reps', value: 5, weightKg: 57.5 }),
        actual: { value: 5, weightKg: 57.5, rpe: null, durationSeconds: null },
        completedAt: lastWeek,
        confirmed: true,
      })),
      plan: null,
      notes: '',
    })
    await open('/workout/window')
    click('Start')
    advance(600)
    advance(250_000)
    pressFinish()

    const improved = () => screen.queryByRole('region', { name: 'What improved' })
    const correct = (value: string) =>
      fireEvent.change(screen.getByLabelText('Squat 2 · Reps'), { target: { value } })

    click('Squat · Edit')
    correct('8')
    expect(improved()).toHaveTextContent('Squat · 3 reps more than last time (57.5 kg)')
    // The same as the last time, or worse: no box and no comment.
    correct('5')
    expect(improved()).not.toBeInTheDocument()
    correct('4')
    expect(improved()).not.toBeInTheDocument()
  })

  it('shows nothing to confirm when the user confirmed the sets', async () => {
    await open('/workout/strength')
    start()
    click('Done')
    advance(121_000)
    click('Done')
    advance(121_000)
    click('Done')
    pressFinish()

    expect(screen.queryByText('Did it go as planned?')).not.toBeInTheDocument()
  })
})

describe('sets on a clock', () => {
  it('says which set comes next, not only the exercise', async () => {
    saveRoutines([
      routineWith('clocked', [
        createBlock(
          { kind: 'every', rounds: 4, seconds: 90, per: 'round', restBetweenRounds: 0 },
          {
            exercises: [
              createExercise({ ref: { source: 'custom', name: 'Press', description: '' } }),
            ],
          },
        ),
      ]),
    ])
    await open('/workout/clocked')
    click('Start')
    advance(60_000)

    expect(screen.getByText(/Next: Press · Set 2/)).toBeInTheDocument()
  })
})

describe('what the new model allows', () => {
  const planned = routineWith('planned', [
    createBlock(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
      {
        id: 'planned-block',
        repeat: { times: 2, restSeconds: 30 },
        exercises: [
          createExercise({
            id: 'press',
            ref: { source: 'custom', name: 'Press', description: '' },
            note: '3 s down, pause at the bottom',
            targets: [createTarget({ value: { min: 8, max: 12 } }), createTarget({ value: null })],
          }),
        ],
      },
    ),
  ])

  beforeEach(() => {
    saveRoutines([planned])
  })

  it('shows a range, then an open target, with the note of the exercise under its name', async () => {
    await open('/workout/planned')
    start()

    expect(now().getByText('8–12 reps')).toBeInTheDocument()
    expect(now().getByText('3 s down, pause at the bottom')).toHaveAttribute(
      'title',
      '3 s down, pause at the bottom',
    )

    click('Done')
    advance(600)
    click('Skip rest')
    expect(now().getByText('Max')).toBeInTheDocument()
  })

  it('counts the sets through the repeats', async () => {
    await open('/workout/planned')
    start()

    expect(now().getByText(/Set 1 \/ 4/)).toBeInTheDocument()
  })

  it('asks for the number of an open set, which Done still logs', async () => {
    await open('/workout/planned')
    start()
    click('Done')
    advance(600)
    click('Skip rest')
    advance(600)

    const field = screen.getByLabelText('Now · Reps')
    expect(field).toHaveValue('')
    fireEvent.change(field, { target: { value: '15' } })
    click('Done')
    expect(getActiveWorkout()?.entries.press?.[1]).toMatchObject({ done: true, value: 15 })
  })
})

describe('changes during a workout', () => {
  const openBlock = (name: RegExp) => {
    openRoutine()
    const row = [...document.querySelectorAll<HTMLElement>('#full-routine h2 button')].find(
      (item) => name.test(item.textContent ?? ''),
    )
    if (row?.getAttribute('aria-expanded') === 'false') {
      fireEvent.click(row)
    }
  }

  it('adds a set for this workout only, and takes it away', async () => {
    await open('/workout/strength')
    openBlock(/Squat/)
    expect(screen.queryByRole('button', { name: 'Squat · Sets · More' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Hide full routine' }))

    start()
    openBlock(/Squat/)
    click('Squat · Sets · More')
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
    expect(entry(3)).toMatchObject({ value: 5, weightKg: 60, done: false })
    expect(loadRoutines()[0]?.blocks).toEqual(strength.blocks)

    click('Squat · Sets · Less')
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  })

  it('goes on when a set is added after the last one', async () => {
    await open('/workout/strength')
    start()
    for (let index = 0; index < 3; index += 1) {
      openBlock(/Squat/)
      fireEvent.click(screen.getAllByRole('checkbox')[index] as HTMLElement)
    }
    expect(getActiveWorkout()?.position).toBeNull()
    click('Squat · Sets · More')
    click('Hide full routine')
    expect(now().getByText('Squat')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument()
  })

  it('swaps what is left of an exercise, survives a reload and can be undone', async () => {
    const page = await open('/workout/strength')
    start()
    click('Done')
    advance(600)
    click('Swap')
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByRole('searchbox'), { target: { value: 'goblet squat' } })
    fireEvent.click(dialog.getAllByRole('button', { name: /^Goblet squat/ })[0] as HTMLElement)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(now().getByText(/Exercise swapped/)).toBeInTheDocument()
    expect(getActiveWorkout()?.routine.blocks).toHaveLength(2)
    expect(loadRoutines()[0]?.blocks).toEqual(strength.blocks)

    click('Undo')
    expect(getActiveWorkout()?.routine.blocks).toEqual(strength.blocks)
    expect(entry(0)?.done).toBe(true)

    click('Swap')
    const again = within(screen.getByRole('dialog'))
    fireEvent.change(again.getByRole('searchbox'), { target: { value: 'goblet squat' } })
    fireEvent.click(again.getAllByRole('button', { name: /^Goblet squat/ })[0] as HTMLElement)
    page.unmount()
    await open('/workout/strength')
    expect(getActiveWorkout()?.routine.blocks).toHaveLength(2)
    pressFinish()
    expect(loadSessions()[0]?.items.map((item) => item.exerciseName)).toEqual(['Squat'])
  })
})

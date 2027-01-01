import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askToFinish, closeRoutine, openRoutine, pressFinish, tickSet } from '@/test/routineMap'
import App from '@/App'
import { setReadySeconds } from '@/lib/readySeconds'
import { currentSegment, runPhase } from '@/lib/runTimeline'
import {
  createRoutineFromDefault,
  libraryRoutine,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { clearActiveWorkout, getActiveWorkout } from '@/lib/activeWorkout'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import type { Exercise } from '@/lib/blockModel'
import { convertBlocks } from '@/lib/convertBlocks'
import {
  createAmrapBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
} from '@/lib/upgrade/oldFactories'
import type { IntervalWork, RoutineBlock } from '@/lib/upgrade/oldModel'
import { setVoiceEnabled } from '@/lib/voice'
import { loadPlans, savePlans } from '@/lib/plans'
import { testPlan } from '@/test/plans'
import {
  catalogExerciseRef,
  loadRoutines,
  loadSessions,
  saveRoutines,
  type ExerciseRef,
  type Routine,
} from '@/lib/routines'
import { answerQuestion, askedQuestion, confirmIfAsked } from '@/test/question'

await import('@/pages/WorkoutPage')

/** Routines are written in the shapes of the old block kinds and converted to the new model. */
type OldRoutine = Omit<Routine, 'blocks'> & { blocks: RoutineBlock[] }

/** Saves routines, converting the ones written with the old kinds of block. */
function save(routines: (OldRoutine | Routine)[]) {
  saveRoutines(
    routines.map((item) => ({
      ...item,
      readySeconds: item.readySeconds ?? null,
      blocks: item.blocks.some((block) => 'kind' in block)
        ? convertBlocks(item.blocks as RoutineBlock[])
        : (item.blocks as Routine['blocks']),
    })),
  )
}

function setsRoutine(
  id: string,
  name: string,
  setDurationSeconds: number | null = null,
): OldRoutine {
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
    libraryRoutineId: null,
    readySeconds: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const first = setsRoutine('a', 'Alpha')
const second = setsRoutine('b', 'Beta')
const timed = setsRoutine('c', 'Timed', 40)

/** Two sets of a 20 s hold with a 30 s rest between them. */
const holds: OldRoutine = {
  ...setsRoutine('h', 'Holds'),
  blocks: [
    {
      id: 'h-block',
      kind: 'sets',
      warmup: [],
      exercise: {
        id: 'h-exercise',
        ref: { source: 'custom', name: 'Hold lift', description: '' },
        perSide: false,
        target: { metric: 'time', value: 20, weightKg: null },
      },
      sets: 2,
      restSeconds: 30,
      setDurationSeconds: null,
    },
  ],
}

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

/** The big button at the bottom of the screen: the last one with its name on the page. */
function press(name: string) {
  fireEvent.click(screen.getAllByRole('button', { name }).at(-1) as HTMLElement)
}

/** What the screen says is being done, or comes next. */
const heading = () => document.querySelector('section[aria-label="Now"] p[tabindex="-1"]')

/** The exercises with a moving figure on screen. */
const shown = () => screen.getAllByRole('img').map((figure) => figure.getAttribute('aria-label'))

const progress = () => screen.getByRole('progressbar').getAttribute('aria-valuenow')

/** Ends the rest from the main button, past the guard against a double tap. */
function skipRest() {
  advance(600)
  press('Skip rest')
  advance(600)
}

function draftDone(): number {
  return Object.values(getActiveWorkout()?.entries ?? {})
    .flat()
    .filter((entry) => entry.done).length
}

/** What the clock is doing now: the phase of the workout, or null when there is none. */
function phase() {
  const run = getActiveWorkout()
  return run ? runPhase(run, Date.now()) : null
}

/** Nothing runs on its own: the workout waits for Start, or for the user's reps and Done. */
function idle(): boolean {
  const run = getActiveWorkout()
  const segment = run ? currentSegment(run) : null
  return (
    run !== null &&
    segment !== null &&
    (phase() === 'waiting' ||
      (segment.role === 'work' && segment.ends.by === 'user' && !segment.stopwatch))
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  // The countdown into work only gets in the way of the clock these tests watch.
  setReadySeconds(0)
  save([first, second, timed, holds])
})

afterEach(() => {
  vi.useRealTimers()
})

/** Starts the workout from the main button, past the guard against a double tap. */
function start() {
  const button = screen.queryByRole('button', { name: 'Start workout' })
  // A block with its own clock starts with it, so there is nothing to press before.
  if (button) {
    fireEvent.click(button)
  }
  act(() => vi.advanceTimersByTime(600))
}

/** Starts the workout and then the clock of its first block, both from the main button. */
function begin() {
  start()
  press('Start')
}

it('says the exercise when the workout starts and resumes with the voice on', async () => {
  // Cancelled speech is never heard, so only what is still queued at the end counts.
  let queue: string[] = []
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    },
  )
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [{ lang: 'en-US', localService: true, default: true }],
    speak: (utterance: { text: string }) => queue.push(utterance.text),
    cancel: () => {
      queue = []
    },
  })
  setVoiceEnabled(true)

  try {
    const page = await open('/workout/a')
    start()
    expect(queue).toEqual(['First: Alpha lift, 5 reps, set 1 of 3'])

    click('Pause')
    expect(queue).toEqual([])
    advance(600)
    press('Resume')
    expect(queue).toEqual(['Alpha lift, 5 reps, set 1 of 3'])
    page.unmount()
  } finally {
    setVoiceEnabled(false)
    vi.unstubAllGlobals()
  }
})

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
    expect(getActiveWorkout()?.routine.id).toBe('a')

    fireEvent.click(screen.getByRole('link', { name: 'Resume Alpha' }))
    await act(async () => {})
    expect(screen.getByText('1 / 3 sets')).toBeInTheDocument()
  })

  it('survives opening a routine that begins with a timed set', async () => {
    await runAlphaThenOpen('/workout/c')
    advance(130_000)

    expect(getActiveWorkout()?.routine.id).toBe('a')
    expect(draftDone()).toBe(1)
  })

  it('can be finished or discarded before starting the other routine', async () => {
    const page = await runAlphaThenOpen('/workout/b')
    click('Finish Alpha')
    confirmIfAsked()
    expect(loadSessions()).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Beta' })).toBeInTheDocument()
    click('Start workout')
    page.unmount()

    await open('/workout/a')
    expect(screen.queryByRole('button', { name: 'Finish Beta' })).not.toBeInTheDocument()
    click('Discard Beta and continue')
    answerQuestion('Discard workout')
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
    expect(screen.getByRole('region', { name: 'Workout in progress' })).toBeInTheDocument()
  })

  it('shows on the routine list from its copy, and goes when it is cleared anywhere', async () => {
    const page = await open('/workout/a')
    click('Start workout')
    page.unmount()
    save([second])

    await open('/routines')
    const bar = within(screen.getByRole('region', { name: 'Workout in progress' }))
    expect(bar.getByRole('link')).toHaveAttribute('href', '/workout/a')
    expect(bar.getByText(/Alpha lift/)).toBeInTheDocument()

    act(() => clearActiveWorkout())
    expect(screen.queryByRole('region', { name: 'Workout in progress' })).not.toBeInTheDocument()
  })
})

describe('starting weights', () => {
  const weights = () => screen.queryAllByRole('textbox', { name: / · Weights for today · / })

  it('opens with the weight used last time', async () => {
    const page = await open('/workout/a')
    click(/^Weights for today/)
    fireEvent.change(weights()[0] as HTMLElement, { target: { value: '72.5' } })
    start()
    click('Done')
    pressFinish()
    page.unmount()

    await open('/workout/a')
    click(/^Weights for today/)
    expect(weights()[0]).toHaveValue('72.5')
    expect(screen.queryByRole('button', { name: /^Use last time/ })).toBeNull()
    expect(loadRoutines()[0]?.blocks).toEqual(convertBlocks(first.blocks))
    // The session keeps the weight it was set up with as its prescription.
    expect(loadSessions()[0]?.items[0]?.target.weightKg).toBe(72.5)
  })

  it('asks for no weight where there is none', async () => {
    const exercise = (id: string, catalogId: string) => ({
      id,
      ref: catalogExerciseRef(catalogId),
      perSide: false,
      target: { metric: 'reps' as const, value: 10, weightKg: null },
    })
    save([
      {
        ...first,
        blocks: [
          createForTimeBlock({
            exercises: [exercise('band', 'pallof-press'), exercise('squat', 'goblet-squat')],
          }),
        ],
      },
    ])
    await open('/workout/a')

    click(/^Weights for today/)
    expect(weights()).toHaveLength(1)
    expect(weights()[0]).toHaveAccessibleName(/^Goblet squat/)
  })

  const lift = (id: string, catalogId: string, weights: (number | null)[]) =>
    createExercise({
      id,
      ref: catalogExerciseRef(catalogId),
      targets: weights.map((weightKg) => createTarget({ value: 10, weightKg })),
    })
  const saveLifts = (...exercises: Exercise[]) =>
    saveRoutines([
      {
        ...first,
        blocks: [
          createBlock(
            { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 60 },
            { id: 'lifts', exercises },
          ),
        ],
      },
    ])

  it('says every weight that is set before the start, and leaves the empty ones out', async () => {
    saveLifts(
      lift('push', 'push-up', [null]),
      lift('squat', 'goblet-squat', [16, 20, 20]),
      lift('bench', 'bench-press', [40]),
    )
    await open('/workout/a')

    expect(
      screen.getByRole('button', {
        name: 'Weights for today Goblet squat 16 / 20 kg · Bench press 40 kg',
      }),
    ).toBeInTheDocument()
  })

  it('closes bodyweight exercises below, and keeps a field in place while it is typed', async () => {
    saveLifts(lift('push', 'push-up', [null]), lift('squat', 'goblet-squat', [16]))
    await open('/workout/a')
    click(/^Weights for today/)

    const group = screen.getByText('Add weight to bodyweight exercises').closest('details')
    expect(group).not.toHaveAttribute('open')
    const added = within(group as HTMLElement).getByRole('textbox', { hidden: true })
    fireEvent.change(added, { target: { value: '5' } })
    expect(group).toContainElement(added)
    expect(added).toHaveValue('5')

    click('Done')
    expect(
      screen.getByRole('button', { name: /Push-up 5 kg · Goblet squat 16 kg$/ }),
    ).toBeInTheDocument()
  })

  it('opens the bodyweight exercises when there is nothing else', async () => {
    saveLifts(lift('push', 'push-up', [null]))
    await open('/workout/a')
    click('Weights for today Add weight if you need it')

    expect(
      screen.getByText('Add weight to bodyweight exercises').closest('details'),
    ).toHaveAttribute('open')
  })
})

describe('shorter today', () => {
  const lifts = ['back-squat', 'bench-press', 'seated-cable-row', 'plank'].map((id) =>
    createBlock(
      { kind: 'untilDone', rounds: 4, restBetweenExercises: 0, restBetweenRounds: 120 },
      {
        id: `${id}-block`,
        exercises: [
          createExercise({
            id,
            ref: catalogExerciseRef(id),
            targets: [createTarget({ value: 10, weightKg: null })],
          }),
        ],
      },
    ),
  )

  it('takes time off this workout only, says what, and gives it back', async () => {
    saveRoutines([{ ...first, blocks: lifts }])
    const page = await open('/workout/a')
    expect(screen.queryByRole('button', { name: 'Even shorter' })).toBeNull()

    click('Shorter today')
    expect(screen.getByText(/→ \d+ min, only today$/)).toBeInTheDocument()
    expect(screen.getByText('Left out: Plank.')).toBeInTheDocument()
    expect(loadRoutines()[0]?.blocks).toEqual(lifts)

    // Still so after a reload.
    page.unmount()
    await open('/workout/a')
    expect(screen.getByText(/^Left out: Plank/)).toBeInTheDocument()

    click('Undo')
    expect(screen.queryByText(/^Left out/)).toBeNull()
    expect(getActiveWorkout()?.routine.blocks).toEqual(lifts)

    click('Shorter today')
    start()
    expect(screen.queryByRole('button', { name: 'Even shorter' })).toBeNull()
    expect(getActiveWorkout()?.routine.blocks).toHaveLength(3)
  })

  it('is not offered for a workout that cannot get much shorter', async () => {
    await open('/workout/a')
    expect(screen.queryByRole('button', { name: 'Shorter today' })).toBeNull()
  })
})

describe('what comes after a workout', () => {
  async function finishAlpha() {
    await open('/workout/a')
    start()
    click('Done')
    pressFinish()
  }

  it('is the next session of the plan', async () => {
    savePlans([testPlan({ routineIds: ['a', 'b'] })])
    await finishAlpha()

    expect(screen.getByRole('region', { name: 'Next' })).toHaveTextContent('Beta')
    expect(screen.getByRole('link', { name: 'My plan' })).toBeInTheDocument()
  })

  it('is nothing when the workout is not in the plan', async () => {
    savePlans([testPlan({ routineIds: ['b'] })])
    await finishAlpha()

    expect(screen.queryByRole('link', { name: 'My plan' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Follow/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Make a plan' })).not.toBeInTheDocument()
  })

  it('offers to follow a plan that waits and has the routine', async () => {
    savePlans([testPlan({ routineIds: ['a', 'b'], currentSince: null })])
    await finishAlpha()

    expect(screen.getByRole('heading', { name: 'Next time: Beta?' })).toBeInTheDocument()
    click('Follow My plan')

    expect(loadPlans()[0]?.currentSince).not.toBeNull()
    expect(screen.getByRole('region', { name: 'Next' })).toHaveTextContent('Beta')
  })

  it('offers to make a plan when none has the routine', async () => {
    await finishAlpha()

    expect(screen.getByRole('link', { name: 'Make a plan' })).toHaveAttribute(
      'href',
      '/plans/generate',
    )
  })
})

describe('timed sets', () => {
  it('wait for Start, then follow each other after the rest', async () => {
    await open('/workout/c')
    advance(130_000)
    expect(getActiveWorkout()?.startedAt).toBeNull()
    expect(draftDone()).toBe(0)

    begin()
    advance(40_000)
    expect(draftDone()).toBe(1)

    advance(60_000)
    advance(40_250)
    expect(draftDone()).toBe(2)
  })

  it('keep their time across a reload, and can be restarted', async () => {
    const page = await open('/workout/c')
    begin()
    advance(10_000)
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

function saveLibraryRoutine(id: string, blocks?: DefaultRoutine['blocks']) {
  const found = libraryRoutine(id)
  if (!found) {
    throw new Error('Missing library routine')
  }
  // With blocks of its own it is no longer the library's, so it must not follow it.
  const library = blocks ? { ...found, id: 'not-in-the-library', blocks } : found
  save([
    {
      ...first,
      ...createRoutineFromDefault(library, 'en'),
      id: 'library',
      libraryRoutineId: library.id,
    },
  ])
}

/**
 * Jumps ahead without ticking every 250 ms, which would take far too long. A gap of more than
 * a few seconds between two ticks looks like a sleeping laptop, so the jump goes in short steps.
 */
function jump(seconds: number) {
  for (let left = seconds; left > 0; left -= 4) {
    vi.setSystemTime(Date.now() + Math.min(left, 4) * 1000)
    advance(250)
  }
}

const now = () => within(screen.getByRole('region', { name: 'Now' }))

describe('a library routine', () => {
  it('calls out every station of a circuit', async () => {
    saveLibraryRoutine('core-basics')
    await open('/workout/library')
    begin()

    // The figure on screen is always the station to do, or the one to change to.
    expect(screen.getByText('Next: Plank')).toBeInTheDocument()

    // Dead bugs for 40 s, 10 s to change, then a plank with its own 30 s.
    expect(heading()).toHaveTextContent('Dead bug · Round 1 / 3')
    expect(shown()).toEqual(['Dead bug'])
    jump(42)
    expect(now().getByText('Next')).toBeInTheDocument()
    expect(heading()).toHaveTextContent('Plank · Round 1 / 3')
    expect(shown()).toEqual(['Plank'])
    jump(10)
    expect(now().queryByText('Next')).not.toBeInTheDocument()
    expect(now().getByText('30 s')).toBeInTheDocument()
    jump(40)
    expect(heading()).toHaveTextContent('Side plank · L · Round 1 / 3')
    jump(20)
    expect(heading()).toHaveTextContent('Side plank · R · Round 1 / 3')
    // Each exercise is logged when its own window ends, not when the round does.
    expect(draftDone()).toBe(3)
  })

  it.each(['walk-run', 'bodyweight-basics', 'rowing-500s', 'run-intervals', 'bike-intervals'])(
    'runs %s from start to end with one tap',
    async (id) => {
      saveLibraryRoutine(id)
      await open('/workout/library')
      begin()
      for (let step = 0; step < 150 && !screen.queryByText('All sets done'); step += 1) {
        jump(60)
      }

      expect(screen.getByText('All sets done')).toBeInTheDocument()
      expect(progress()).toBe('100')
    },
    // Whole sessions render many times, which takes a while on a busy machine.
    20_000,
  )

  it('says what to set up while a block waits', async () => {
    saveLibraryRoutine('full-body-a')
    await open('/workout/library')

    const setUp = now().getByText('Set up: Dumbbell. Press Start to begin.')
    expect(setUp.closest('details')).not.toHaveAttribute('open')
    begin()
    expect(now().queryByText(/^Set up/)).not.toBeInTheDocument()
  })

  it('takes one tap to finish a ladder, and gives it back after a slip', async () => {
    saveLibraryRoutine('sprint-and-row', [
      {
        kind: 'ladder',
        exercises: [{ catalogId: 'burpee' }, { catalogId: 'air-squat' }],
        scheme: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
      },
    ])
    await open('/workout/library')
    begin()
    advance(600)
    click('Finish block')
    expect(draftDone()).toBe(20)

    click('Block finished · Undo')
    expect(draftDone()).toBe(0)
    advance(600)
    click('Finish block')
    pressFinish()
    expect(loadSessions()[0]?.items).toHaveLength(20)
    expect(loadSessions()[0]?.items[0]?.actual.value).toBe(10)
  })

  it('runs a whole block after one Start, also across a reload', async () => {
    saveLibraryRoutine('full-body-a')

    const page = await open('/workout/library')
    begin()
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
    // Catalog exercises with nothing to set up, so the next block follows by itself.
    const interval = (id: string, name: string, catalogId: string) =>
      createIntervalBlock({ id, name, catalogId, rounds: 3, work, restSeconds: 10 })
    save([
      {
        ...first,
        id: 'intervals',
        blocks: [interval('i1', 'Squats', 'air-squat'), interval('i2', 'Burpees', 'burpee')],
      },
    ])
  }

  it('run every timed round, rest and block after one Start', async () => {
    setReadySeconds(10)
    saveIntervals({ metric: 'time', value: 20 })
    await open('/workout/intervals')
    // Nothing runs yet: what the block asks for, and no clock.
    expect(heading()).toHaveTextContent('Squats · 3 × 20 s')
    expect(now().queryByText('Remaining')).not.toBeInTheDocument()

    begin()
    advance(10_250)
    expect(heading()).toHaveTextContent('Squats · Set 1 / 3')
    advance(20_000)
    expect(draftDone()).toBe(1)
    expect(screen.getByRole('region', { name: 'Rest' })).toBeInTheDocument()

    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(2)
    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(3)

    // Nothing to set up for the next block, so it follows after a minute.
    expect(heading()).toHaveTextContent('Burpees · Set 1 / 3')
    expect(screen.getByRole('region', { name: 'Get ready' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start now' })).toBeInTheDocument()
    advance(60_250)
    advance(20_250)
    expect(draftDone()).toBe(4)
  })

  it('can end a timed round early and carry on', async () => {
    setReadySeconds(10)
    saveIntervals({ metric: 'time', value: 20 })
    await open('/workout/intervals')
    begin()
    advance(10_000)
    advance(12_000)
    click('Done')
    expect(draftDone()).toBe(1)
    expect(getActiveWorkout()?.entries['i1-exercise']?.[0]?.durationSeconds).toBe(12)

    advance(10_250)
    advance(20_250)
    expect(draftDone()).toBe(2)
  })

  it('leave it to the user to end a distance round', async () => {
    saveIntervals({ metric: 'distance', value: 400 })
    await open('/workout/intervals')
    begin()
    advance(300_000)
    expect(draftDone()).toBe(0)

    click('Done')
    expect(draftDone()).toBe(1)
    expect(getActiveWorkout()?.entries['i1-exercise']?.[0]?.durationSeconds).toBe(300)
  })
})

describe('rest', () => {
  it('is what the main button ends: Done only comes back once it is over', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(50_000)
    expect(screen.getByText('0:10')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeInTheDocument()

    click('Skip rest')
    // The second half of a double tap must not log a set nobody has done.
    click('Done')
    expect(draftDone()).toBe(1)

    advance(600)
    click('Done')
    expect(draftDone()).toBe(2)
    expect(screen.getByText('1:00')).toBeInTheDocument()
  })

  it('does not turn a late tap on Skip rest into a logged set', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(60_000)

    click('Done')
    expect(draftDone()).toBe(1)
  })

  it('stops when the set that started it is undone', async () => {
    await open('/workout/a')
    start()
    click('Done')
    skipRest()
    click('Done')

    tickSet(/alpha lift.*set 1/i)
    expect(screen.getByRole('button', { name: 'Skip rest' })).toBeInTheDocument()

    tickSet(/alpha lift.*set 2/i)
    expect(screen.queryByRole('button', { name: 'Skip rest' })).not.toBeInTheDocument()
  })
})

describe('finishing', () => {
  it('never saves a workout with nothing done', async () => {
    await open('/workout/a')
    pressFinish()

    expect(screen.getByRole('alert')).toHaveTextContent(/log at least one set/i)
    expect(loadSessions()).toHaveLength(0)
  })

  it('asks when sets are missing', async () => {
    await open('/workout/a')
    start()
    click('Done')
    askToFinish()

    expect(askedQuestion()).toBe('2 of 3 sets are not done. Finish anyway?')
    answerQuestion('Keep training')
    expect(askedQuestion()).toBeNull()
    expect(loadSessions()).toHaveLength(0)
    expect(draftDone()).toBe(1)
  })

  it('goes on behind the question, and saves what the workout is when it is answered', async () => {
    await open('/workout/a')
    start()
    click('Done')
    askToFinish()

    act(() => vi.advanceTimersByTime(60_000))
    answerQuestion('Finish workout')

    const [session] = loadSessions()
    expect(session?.durationSeconds).toBeGreaterThanOrEqual(60)
    expect(getActiveWorkout()).toBeNull()
  })

  it('goes back to the workout and saves it only once', async () => {
    await open('/workout/a')
    start()
    click('Done')
    pressFinish()
    fireEvent.change(screen.getByLabelText(/how did it go/i), { target: { value: 'Good' } })

    click('Back to workout')
    expect(loadSessions()).toHaveLength(0)
    expect(draftDone()).toBe(1)

    skipRest()
    click('Done')
    pressFinish()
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
    pressFinish()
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
      openRoutine()
      expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'auto' }))
    } finally {
      scrollTo.mockRestore()
      window.matchMedia = matchMedia
    }
  })
})

describe('a hold', () => {
  it('logs the set when it ends, and rests', async () => {
    await open('/workout/h')
    press('Start')
    advance(19_000)
    expect(draftDone()).toBe(0)
    expect(screen.getByText('0:01')).toBeInTheDocument()

    advance(1000)
    expect(draftDone()).toBe(1)
    expect(screen.getByRole('region', { name: 'Rest' })).toBeInTheDocument()
  })

  it('goes on across a reload', async () => {
    const page = await open('/workout/h')
    press('Start')
    advance(8000)
    page.unmount()

    await open('/workout/h')
    expect(screen.getByText('0:12')).toBeInTheDocument()
    advance(12_000)
    expect(draftDone()).toBe(1)
  })

  it('can be stopped without logging it', async () => {
    await open('/workout/h')
    press('Start')
    advance(5000)
    click('Stop')

    expect(idle()).toBe(true)
    advance(60_000)
    expect(draftDone()).toBe(0)
  })
})

describe('a distance interval', () => {
  it('times each round on its own: the rest never counts toward the next pace', async () => {
    save([
      {
        ...first,
        id: 'run',
        blocks: [
          createIntervalBlock({
            id: 'run-block',
            name: 'Run',
            rounds: 3,
            work: { metric: 'distance', value: 400 },
            restSeconds: 10,
          }),
        ],
      },
    ])
    await open('/workout/run')
    click('Start')
    advance(300_000)
    click('Done')
    advance(10_000)
    advance(200_000)
    click('Done')

    const entries = getActiveWorkout()?.entries['run-block-exercise']
    expect(entries?.map((item) => item.durationSeconds)).toEqual([300, 200, null])
  })
})

describe('the clock keeps its time', () => {
  it('while the page is closed: a reload finds what came due, and the next block waits', async () => {
    save([
      {
        ...first,
        id: 'intervals',
        blocks: [
          createIntervalBlock({
            id: 'i1',
            name: 'Squats',
            rounds: 2,
            work: { metric: 'time', value: 20 },
            restSeconds: 10,
          }),
          createIntervalBlock({
            id: 'i2',
            name: 'Burpees',
            rounds: 2,
            work: { metric: 'time', value: 20 },
            restSeconds: 10,
          }),
        ],
      },
    ])
    const page = await open('/workout/intervals')
    begin()
    advance(10_000)
    page.unmount()

    // Away for four minutes: the first block ended, and so did the countdown into the second.
    vi.setSystemTime(Date.now() + 240_000)
    await open('/workout/intervals')

    expect(draftDone()).toBe(2)
    expect(idle()).toBe(true)
    expect(heading()).toHaveTextContent('Burpees · Set 1 / 2')
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('goes on from a saved rest that ended in the past', async () => {
    const page = await open('/workout/a')
    start()
    click('Done')
    page.unmount()

    vi.setSystemTime(Date.now() + 300_000)
    await open('/workout/a')

    expect(idle()).toBe(true)
    expect(screen.queryByRole('region', { name: 'Rest' })).not.toBeInTheDocument()
    expect(heading()).toHaveTextContent('Alpha lift · Set 2')
  })

  it('does not write to storage on a tick, only when something changes', async () => {
    await open('/workout/a')
    start()
    click('Done')
    const setItem = vi.spyOn(window.localStorage, 'setItem')

    advance(30_000)
    advance(25_000)
    expect(setItem).not.toHaveBeenCalled()

    // The rest ends at 60 s: that one is a change.
    advance(5000)
    expect(setItem).toHaveBeenCalledTimes(1)
    setItem.mockRestore()
  })

  it('runs once under StrictMode, which mounts every effect twice', async () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={['/workout/c']}>
          <App />
        </MemoryRouter>
      </StrictMode>,
    )
    await act(async () => {})
    begin()
    advance(40_000)

    expect(draftDone()).toBe(1)
    expect(getActiveWorkout()?.loggedAway).toBeNull()
    expect(screen.getAllByRole('region', { name: 'Rest' })).toHaveLength(1)
  })
})

describe('cues', () => {
  let vibrate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  const ticks = () => vibrate.mock.calls.filter(([pattern]) => pattern[0] === 40).length

  it('count out the last three seconds of a rest, once each', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(56_000)
    expect(ticks()).toBe(0)

    advance(4000)
    expect(ticks()).toBe(3)
  })

  it('stay silent for what ended while the page was closed', async () => {
    const page = await open('/workout/h')
    press('Start')
    // Starting the hold sounds its own start; only what comes after is the question.
    vibrate.mockClear()
    page.unmount()

    vi.setSystemTime(Date.now() + 100_000)
    await open('/workout/h')
    advance(1000)

    // The rest ends on its own and the next hold begins by itself, so both are over by now.
    expect(draftDone()).toBe(2)
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('sound the end of a hold that just ended', async () => {
    await open('/workout/h')
    press('Start')
    advance(20_000)

    expect(vibrate).toHaveBeenCalledWith([220])
  })
})

describe('the routine copy', () => {
  async function startAlpha() {
    const page = await open('/workout/a')
    start()
    click('Done')
    page.unmount()
  }

  it('follows the saved routine until Start', async () => {
    const page = await open('/workout/a')
    page.unmount()
    save([{ ...first, name: 'Alpha 2', updatedAt: '2026-03-01T00:00:00.000Z' }])

    await open('/workout/a')
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha 2' })).toBeInTheDocument()
  })

  it('is all that counts after Start: editing the routine leaves the workout alone', async () => {
    await startAlpha()
    const [alpha] = [first]
    save([
      {
        ...alpha,
        name: 'Alpha edited',
        updatedAt: '2026-03-01T00:00:00.000Z',
        blocks: alpha.blocks.map((block) =>
          block.kind === 'sets' ? { ...block, sets: 5 } : block,
        ),
      },
    ])

    await open('/workout/a')
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeInTheDocument()
    expect(screen.getByText('1 / 3 sets')).toBeInTheDocument()
  })

  it('also works when the routine was deleted, and cannot save loads to it', async () => {
    await startAlpha()
    save([second])

    await open('/workout/a')
    expect(screen.getByRole('heading', { level: 1, name: 'Alpha' })).toBeInTheDocument()

    skipRest()
    fireEvent.change(screen.getByLabelText('Now · Weight (kg)'), { target: { value: '70' } })
    click('Done')
    pressFinish()
    expect(loadSessions()).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Save new loads to the routine' })).toBeNull()
  })

  it('patches only the weights of the current routine when the loads are saved', async () => {
    await startAlpha()
    save([
      {
        ...first,
        name: 'Alpha edited',
        updatedAt: '2026-03-01T00:00:00.000Z',
        blocks: first.blocks.map((block) =>
          block.kind === 'sets' ? { ...block, sets: 5, restSeconds: 45 } : block,
        ),
      },
    ])

    await open('/workout/a')
    skipRest()
    fireEvent.change(screen.getByLabelText('Now · Weight (kg)'), { target: { value: '72.5' } })
    click('Done')
    pressFinish()
    click('Save new loads to the routine')

    const saved = loadRoutines().find((routine) => routine.id === 'a')
    const block = saved?.blocks[0]
    expect(saved?.name).toBe('Alpha edited')
    expect(block?.format).toMatchObject({ kind: 'untilDone', rounds: 5, restBetweenRounds: 45 })
    expect(block?.exercises[0]?.targets[0]?.weightKg).toBe(72.5)
  })
})

describe('pause', () => {
  const pauseButtons = () => screen.queryAllByRole('button', { name: /^pause$/i })
  const resumeButton = () => screen.getByRole('button', { name: 'Resume' })
  const elapsedShown = (text: string) => screen.getAllByText(text).length > 0

  it('is not offered before the workout starts, and then sits in the bar', async () => {
    await open('/workout/a')
    expect(pauseButtons()).toHaveLength(0)

    start()
    expect(pauseButtons()).toHaveLength(1)
  })

  it('stops a timed set: same time left after fifteen minutes, nothing logged', async () => {
    await open('/workout/c')
    begin()
    advance(10_000)
    expect(screen.getByText('0:30')).toBeInTheDocument()

    click('Pause')
    advance(15 * 60_000)
    expect(screen.getByText('0:30')).toBeInTheDocument()
    expect(draftDone()).toBe(0)

    fireEvent.click(resumeButton())
    advance(29_000)
    expect(draftDone()).toBe(0)
    advance(1000)
    expect(draftDone()).toBe(1)
  })

  it('stops a rest, and the call does not count as training', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(20_000)
    expect(screen.getByText('0:40')).toBeInTheDocument()

    click('Pause')
    advance(15 * 60_000)
    fireEvent.click(resumeButton())
    expect(screen.getByText('0:40')).toBeInTheDocument()

    pressFinish()
    expect(loadSessions()[0]?.durationSeconds).toBe(20)
  })

  it('says it is paused, hides the rest controls and Done, and turns the main action into Resume', async () => {
    await open('/workout/a')
    start()
    click('Done')
    expect(screen.getByRole('button', { name: 'Skip rest' })).toBeInTheDocument()

    click('Pause')
    expect(screen.getByRole('status')).toHaveTextContent('Paused')
    expect(within(screen.getByRole('region', { name: 'Now' })).getByText('Paused')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Skip rest' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+15 s' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Resume' })).toHaveLength(1)
    expect(resumeButton()).toHaveTextContent('Resume')
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument()
  })

  it('shows the frozen time left of a rest while paused', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(20_000)
    click('Pause')
    advance(60_000)

    expect(now().getByText('Rest')).toBeInTheDocument()
    expect(now().getByText('0:40')).toBeInTheDocument()
  })

  it('moves the focus from Pause to Resume and back', async () => {
    await open('/workout/a')
    start()

    const pauseButton = screen.getByRole('button', { name: 'Pause' })
    pauseButton.focus()
    fireEvent.click(pauseButton)
    expect(resumeButton()).toHaveFocus()

    fireEvent.click(resumeButton())
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveFocus()
  })

  it('does not strand the focus when the main Resume button turns into something else', async () => {
    await open('/workout/a')
    start()
    click('Done')
    click('Pause')

    const main = resumeButton()
    main.focus()
    fireEvent.click(main)

    expect(document.body).not.toHaveFocus()
    expect(document.activeElement).toBeInstanceOf(HTMLButtonElement)
  })

  it('lets a set be ticked in the full routine without resting or resuming', async () => {
    await open('/workout/a')
    start()
    click('Pause')

    tickSet(/alpha lift.*set 1/i)
    expect(draftDone()).toBe(1)
    expect(idle()).toBe(true)
    expect(getActiveWorkout()?.pausedAt).not.toBeNull()
  })

  it('ends the training time at the pause when the workout is finished while paused', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(100_000)
    click('Pause')
    advance(900_000)

    pressFinish()
    expect(loadSessions()[0]?.durationSeconds).toBe(100)
  })

  it('does not credit the time spent on the summary when going back to the workout', async () => {
    await open('/workout/a')
    start()
    click('Done')
    advance(60_000)
    pressFinish()
    advance(300_000)
    click('Back to workout')

    expect(getActiveWorkout()?.pausedAt).toBeNull()
    expect(elapsedShown('1:00')).toBe(true)
  })

  it('stays paused after going back, if it was paused when finished', async () => {
    await open('/workout/a')
    start()
    click('Done')
    click('Pause')
    pressFinish()
    click('Back to workout')

    expect(getActiveWorkout()?.pausedAt).not.toBeNull()
    expect(screen.getAllByRole('button', { name: 'Resume' })).toHaveLength(1)
  })

  it('releases the screen while paused and takes it again on Resume', async () => {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({ release, addEventListener: vi.fn() }))
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })

    try {
      await open('/workout/a')
      await act(async () => {})
      expect(request).not.toHaveBeenCalled()

      start()
      await act(async () => {})
      expect(request).toHaveBeenCalledTimes(1)

      click('Pause')
      await act(async () => {})
      expect(release).toHaveBeenCalledTimes(1)

      fireEvent.click(resumeButton())
      await act(async () => {})
      expect(request).toHaveBeenCalledTimes(2)
    } finally {
      Reflect.deleteProperty(navigator, 'wakeLock')
    }
  })

  const blocks = {
    'a time circuit': () => save([{ ...first, id: 'x', blocks: timed.blocks }]),
    'an AMRAP': () =>
      save([{ ...first, id: 'x', blocks: [createAmrapBlock({ id: 'am', durationSeconds: 300 })] }]),
    'an EMOM': () =>
      save([{ ...first, id: 'x', blocks: [createEmomBlock({ id: 'em', rounds: 3 })] }]),
    'a for time': () => save([{ ...first, id: 'x', blocks: [createForTimeBlock({ id: 'ft' })] }]),
    'a ladder': () => save([{ ...first, id: 'x', blocks: [createLadderBlock({ id: 'la' })] }]),
    'time intervals': () =>
      save([
        {
          ...first,
          id: 'x',
          blocks: [
            createIntervalBlock({ id: 'ti', rounds: 2, work: { metric: 'time', value: 20 } }),
          ],
        },
      ]),
    'distance intervals': () =>
      save([
        {
          ...first,
          id: 'x',
          blocks: [
            createIntervalBlock({ id: 'di', rounds: 2, work: { metric: 'distance', value: 400 } }),
          ],
        },
      ]),
    'holds in the full routine': () => save([{ ...holds, id: 'x' }]),
  }

  it.each(Object.keys(blocks))('is the only Pause button, also with %s', async (name) => {
    blocks[name as keyof typeof blocks]()
    await open('/workout/x')
    start()
    const begin = screen
      .queryAllByRole('button', { name: /^(Now · )?Start$/ })
      .concat(screen.queryAllByRole('button', { name: /start 0:/i }))[0]
    if (begin) {
      fireEvent.click(begin)
    }

    expect(pauseButtons()).toHaveLength(1)
    expect(screen.queryAllByRole('button', { name: /pause/i })).toHaveLength(1)
  })
})

describe('do later', () => {
  // Two blocks of three sets: Alpha first, then Beta.
  const both: OldRoutine = {
    ...setsRoutine('t', 'Both'),
    blocks: [...first.blocks, ...second.blocks],
  }
  const doLater = () => screen.queryByRole('button', { name: 'Do later' })

  function order(): string[] {
    return getActiveWorkout()?.blockOrder ?? []
  }

  beforeEach(() => {
    save([first, second, timed, holds, both])
  })

  it('is not offered when the routine has one block', async () => {
    await open('/workout/a')
    start()

    expect(doLater()).not.toBeInTheDocument()
  })

  it('moves a block with some sets done to the end, then finishes it: items follow the session order', async () => {
    await open('/workout/t')
    start()
    click('Done')
    expect(phase()).toBe('rest')

    fireEvent.click(doLater() as HTMLElement)

    expect(order()).toEqual(['b-block', 'a-block'])
    expect(heading()).toHaveTextContent('Beta lift · Set 1')
    expect(heading()).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Moved to the end')
    expect(screen.getByText(/Moved to the end ·/)).toBeInTheDocument()
    // The rest that led to the block is gone; the done set stays done.
    expect(idle()).toBe(true)
    expect(draftDone()).toBe(1)
    // The full routine lists Beta first.
    openRoutine()
    const names = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)
    expect(names).toEqual([
      expect.stringContaining('Beta lift'),
      expect.stringContaining('Alpha lift'),
    ])
    closeRoutine()

    advance(600)
    for (let set = 0; set < 3; set += 1) {
      click('Done')
      advance(61_000)
      advance(600)
    }
    expect(heading()).toHaveTextContent('Alpha lift · Set 2')
    expect(screen.queryByText(/Moved to the end ·/)).not.toBeInTheDocument()

    click('Done')
    advance(61_000)
    advance(600)
    click('Done')
    advance(61_000)
    advance(600)
    pressFinish()

    const session = loadSessions()[0]
    expect(session?.items.map((item) => item.blockId)).toEqual([
      'b-block',
      'b-block',
      'b-block',
      'a-block',
      'a-block',
      'a-block',
    ])
    // The saved routine keeps its own order.
    expect(
      loadRoutines()
        .find((item) => item.id === 't')
        ?.blocks.map((block) => block.id),
    ).toEqual(['a-block', 'b-block'])
  })

  it('takes it back with Undo, keeping the sets done meanwhile', async () => {
    await open('/workout/t')
    start()
    fireEvent.click(doLater() as HTMLElement)
    expect(order()).toEqual(['b-block', 'a-block'])

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

    expect(order()).toEqual(['a-block', 'b-block'])
    expect(heading()).toHaveTextContent('Alpha lift · Set 1')
    expect(screen.queryByText(/Moved to the end ·/)).not.toBeInTheDocument()
  })

  it('offers no Undo any more once a set is logged', async () => {
    await open('/workout/t')
    start()
    fireEvent.click(doLater() as HTMLElement)
    expect(screen.getByText(/Moved to the end ·/)).toBeInTheDocument()

    click('Done')
    expect(screen.queryByText(/Moved to the end ·/)).not.toBeInTheDocument()
    expect(order()).toEqual(['b-block', 'a-block'])
  })

  it('does another block now from the full routine, and takes it back', async () => {
    await open('/workout/t')
    start()
    click('Done')
    openRoutine()
    // Neither for the block under way nor without opening the row.
    expect(screen.queryByRole('button', { name: 'Do now' })).not.toBeInTheDocument()
    click(/^Alpha lift/)
    expect(screen.queryByRole('button', { name: 'Do now' })).not.toBeInTheDocument()

    click(/^Beta lift/)
    click('Do now')

    expect(order()).toEqual(['b-block', 'a-block'])
    expect(screen.getByRole('button', { name: 'Show full routine' })).toBeInTheDocument()
    expect(heading()).toHaveTextContent('Beta lift · Set 1')
    expect(heading()).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Moved up')
    expect(idle()).toBe(true)
    expect(draftDone()).toBe(1)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(order()).toEqual(['a-block', 'b-block'])
    expect(heading()).toHaveTextContent('Alpha lift · Set 2')
  })

  it('cycles when every block is moved in turn', async () => {
    await open('/workout/t')
    start()

    fireEvent.click(doLater() as HTMLElement)
    expect(heading()).toHaveTextContent('Beta lift · Set 1')
    fireEvent.click(doLater() as HTMLElement)
    expect(heading()).toHaveTextContent('Alpha lift · Set 1')
    expect(order()).toEqual(['a-block', 'b-block'])
  })

  it('is not offered while a block clock runs', async () => {
    const lift = first.blocks[0]?.kind === 'sets' ? first.blocks[0].exercise : undefined
    const clocked: OldRoutine = {
      ...both,
      id: 'k',
      blocks: [
        createEmomBlock({
          id: 'k-emom',
          rounds: 4,
          everySeconds: 60,
          exercises: lift ? [lift] : [],
        }),
        ...second.blocks,
      ],
    }
    save([clocked])
    await open('/workout/k')
    start()
    expect(doLater()).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /^(Now · )?Start$/ })[0] as HTMLElement)
    expect(phase()).toBe('work')
    expect(doLater()).not.toBeInTheDocument()
  })

  it('survives a reload and does not touch the saved routine', async () => {
    const page = await open('/workout/t')
    start()
    fireEvent.click(doLater() as HTMLElement)
    page.unmount()

    await open('/workout/t')
    expect(heading()).toHaveTextContent('Beta lift · Set 1')
    expect(order()).toEqual(['b-block', 'a-block'])
    expect(loadRoutines().find((item) => item.id === 't')?.blocks[0]?.id).toBe('a-block')
  })

  it('can be used while paused, and the pause stays', async () => {
    await open('/workout/t')
    start()
    click('Done')
    click('Pause')
    fireEvent.click(doLater() as HTMLElement)

    expect(getActiveWorkout()?.pausedAt).not.toBeNull()
    expect(idle()).toBe(true)
    expect(order()).toEqual(['b-block', 'a-block'])
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(getActiveWorkout()?.pausedAt).toBeNull()
  })

  it('shows on the training bar the exercise that now comes first', async () => {
    const page = await open('/workout/t')
    start()
    fireEvent.click(doLater() as HTMLElement)
    page.unmount()

    await open('/history')
    expect(
      within(screen.getByRole('region', { name: 'Workout in progress' })).getByText(
        'Beta lift · Set 1 / 3',
      ),
    ).toBeInTheDocument()
  })
})

describe('block times', () => {
  const timedRoutine: OldRoutine = {
    ...first,
    id: 'x',
    name: 'Chipper',
    blocks: [createForTimeBlock({ id: 'ft', rounds: 2 })],
  }

  async function runForTime(seconds: number) {
    const page = await open('/workout/x')
    begin()
    jump(seconds)
    click('Finish block')
    pressFinish()
    return page
  }

  it('shows the time of a for-time block on the summary, then as last time', async () => {
    save([timedRoutine])

    const page = await runForTime(65)
    const [time] = loadSessions()[0]?.blockTimes?.ft ?? []
    expect(time).toBeGreaterThanOrEqual(65)
    expect(time).toBeLessThan(75)
    const line = screen.getByText('For time', { selector: 'li span' }).closest('li')
    expect(line).toHaveTextContent(/^For time · 1:[0-1]\d$/)
    expect(screen.queryByText(/Last time/)).not.toBeInTheDocument()
    page.unmount()
    clearActiveWorkout()

    await open('/workout/x')
    expect(now().getByText(/^Last time/, { selector: 'p' })).toHaveTextContent(
      /^Last time 1:[0-1]\d$/,
    )
    begin()
    jump(50)
    click('Finish block')
    pressFinish()

    expect(loadSessions()).toHaveLength(2)
    const summaryLine = screen.getByText('For time', { selector: 'li span' }).closest('li')
    expect(summaryLine).toHaveTextContent(/^For time · 0:5\d · Last time 1:[0-1]\d$/)
  })
})

describe('time to get into position', () => {
  it('leads into a hold started from the screen, which Start now begins at once', async () => {
    setReadySeconds(10)
    await open('/workout/h')
    begin()

    expect(screen.getByRole('region', { name: 'Get ready' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start now' })).toBeInTheDocument()
    expect(phase()).toBe('ready')

    advance(3000)
    press('Start now')
    expect(phase()).toBe('work')
    expect(getActiveWorkout()?.position?.seconds).toBe(20)
    expect(screen.queryByRole('region', { name: 'Get ready' })).not.toBeInTheDocument()
  })

  it('starts the hold by itself when the countdown ends', async () => {
    setReadySeconds(10)
    await open('/workout/h')
    begin()
    advance(10_500)
    expect(phase()).toBe('work')
  })

  it('explains a catalog exercise in steps, and one of the user in their own words', async () => {
    const own = setsRoutine('own', 'Own')
    const withRef = (id: string, ref: ExerciseRef): OldRoutine => ({
      ...own,
      id,
      blocks: own.blocks.map((block) =>
        block.kind === 'sets' ? { ...block, exercise: { ...block.exercise, ref } } : block,
      ),
    })
    save([
      withRef('catalog', { source: 'catalog', catalogId: 'bench-press', name: null }),
      withRef('custom', { source: 'custom', name: 'Sled', description: 'Push it to the wall.' }),
    ])

    const { unmount } = await open('/workout/catalog')
    click('How to do it')
    expect(screen.getByText(/^Lie with the eyes under the bar/).closest('ol')).toBeVisible()
    expect(screen.getByRole('list', { name: 'Common mistakes' })).toBeVisible()
    expect(screen.queryByText(/lower a barbell to the chest/i)).not.toBeInTheDocument()
    unmount()

    await open('/workout/custom')
    click('How to do it')
    expect(screen.getByText('Push it to the wall.')).toBeVisible()
    expect(screen.queryByRole('list', { name: 'Common mistakes' })).not.toBeInTheDocument()
  })
})

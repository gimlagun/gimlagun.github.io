import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { openRoutine, pressFinish, setTick, tickSet } from '@/test/routineMap'
import App from './App'
import i18n from './i18n'
import { convertBlocks } from '@/lib/convertBlocks'
import { blockPreset } from '@/lib/blockPreset'
import { setReadySeconds } from '@/lib/readySeconds'
import type { Routine as OldRoutine } from '@/lib/upgrade/oldModel'
import { setWeightUnit } from '@/lib/units'
import { readSoundEnabled } from '@/lib/sounds'
import { getActiveWorkout } from '@/lib/activeWorkout'
import { readQuarantine } from '@/lib/persistence'
import { loadPlans, savePlans } from '@/lib/plans'
import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  routineDurationId,
} from '@/data/defaultRoutines'
import { testPlan } from '@/test/plans'
import {
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  type Routine,
} from '@/lib/routines'
import { answerQuestion, askedQuestion } from '@/test/question'

// Warm every lazily loaded route once so renders resolve on a microtask,
// even in tests that switch on fake timers before rendering.
await Promise.all([
  import('@/pages/AboutPage'),
  import('@/pages/DataPage'),
  import('@/pages/HistoryPage'),
  import('@/pages/LibraryPage'),
  import('@/pages/LibraryRoutinePage'),
  import('@/pages/LogPage'),
  import('@/pages/NotFoundPage'),
  import('@/pages/PlanDetailPage'),
  import('@/pages/PlanEditorPage'),
  import('@/pages/PlanImportPage'),
  import('@/pages/PlansPage'),
  import('@/pages/ExerciseProgressPage'),
  import('@/pages/ProgressPage'),
  import('@/pages/RoutineDetailPage'),
  import('@/pages/RoutineEditorPage'),
  import('@/pages/SettingsPage'),
  import('@/pages/ProfilePage'),
  import('@/pages/SportPage'),
  import('@/pages/WorkoutPage'),
])

async function renderAt(path = '/') {
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

  await act(async () => {})
  return result
}

function at<T>(items: T[], index: number): T {
  const item = items[index]
  if (item === undefined) {
    throw new Error(`Expected an item at index ${index}`)
  }
  return item
}

type BlockKind = 'sets' | 'circuit' | 'interval' | 'amrap' | 'emom' | 'ladder' | 'forTime'

function addBlock(kind: BlockKind) {
  fireEvent.click(screen.getByRole('button', { name: /add block/i }))
  const types = within(screen.getByRole('list', { name: 'Block type' }))
  fireEvent.click(types.getByText(i18n.t(`editor.blockKinds.${kind}`)))
}

const fromOld = (old: OldRoutine): Routine => ({ ...old, blocks: convertBlocks(old.blocks) })

const pushDay = fromOld({
  id: 'routine-1',
  name: 'Push day',
  description: '',
  blocks: [
    {
      id: 'block-1',
      kind: 'sets',
      warmup: [],
      exercise: {
        id: 'exercise-1',
        ref: { source: 'catalog', catalogId: 'bench-press', name: 'Bench press' },
        perSide: false,
        target: { metric: 'reps', value: 10, weightKg: 40 },
      },
      sets: 2,
      restSeconds: 0,
      setDurationSeconds: null,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

const circuitDay = fromOld({
  id: 'routine-2',
  name: 'Circuit day',
  description: '',
  blocks: [
    {
      id: 'circuit-1',
      kind: 'circuit',
      exercises: [
        {
          id: 'exercise-2',
          ref: { source: 'custom', name: 'Kettlebell swing', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 15, weightKg: 16 },
        },
        {
          id: 'exercise-3',
          ref: { source: 'custom', name: 'Plank', description: '' },
          perSide: false,
          target: { metric: 'time', value: 30, weightKg: null },
        },
      ],
      rounds: 2,
      restBetweenExercisesSeconds: 0,
      restBetweenRoundsSeconds: 0,
      roundDurationSeconds: 180,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
})

const intervalDay = fromOld({
  id: 'routine-3',
  name: 'Track day',
  description: '',
  blocks: [
    {
      id: 'interval-1',
      kind: 'interval',
      name: '400 m repeats',
      rounds: 2,
      work: { metric: 'time', value: 60 },
      restSeconds: 0,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-03T00:00:00.000Z',
  updatedAt: '2026-01-03T00:00:00.000Z',
})

const amrapDay = fromOld({
  id: 'routine-4',
  name: 'AMRAP day',
  description: '',
  blocks: [
    {
      id: 'amrap-1',
      kind: 'amrap',
      exercises: [
        {
          id: 'amrap-exercise-1',
          ref: { source: 'custom', name: 'Burpee', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 10, weightKg: null },
        },
      ],
      durationSeconds: 600,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-04T00:00:00.000Z',
  updatedAt: '2026-01-04T00:00:00.000Z',
})

const emomDay = fromOld({
  id: 'routine-5',
  name: 'EMOM day',
  description: '',
  blocks: [
    {
      id: 'emom-1',
      kind: 'emom',
      exercises: [
        {
          id: 'emom-exercise-1',
          ref: { source: 'custom', name: 'Burpee', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 10, weightKg: null },
        },
        {
          id: 'emom-exercise-2',
          ref: { source: 'custom', name: 'Squat', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 15, weightKg: 20 },
        },
      ],
      rounds: 2,
      everySeconds: 60,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-05T00:00:00.000Z',
  updatedAt: '2026-01-05T00:00:00.000Z',
})

const ladderDay = fromOld({
  id: 'routine-6',
  name: 'Ladder day',
  description: '',
  blocks: [
    {
      id: 'ladder-1',
      kind: 'ladder',
      exercises: [
        {
          id: 'ladder-exercise-1',
          ref: { source: 'custom', name: 'Thruster', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 10, weightKg: 20 },
        },
      ],
      scheme: [2, 1],
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-06T00:00:00.000Z',
  updatedAt: '2026-01-06T00:00:00.000Z',
})

const forTimeDay = fromOld({
  id: 'routine-7',
  name: 'For time day',
  description: '',
  blocks: [
    {
      id: 'fortime-1',
      kind: 'forTime',
      exercises: [
        {
          id: 'fortime-exercise-1',
          ref: { source: 'custom', name: 'Burpee', description: '' },
          perSide: false,
          target: { metric: 'reps', value: 10, weightKg: null },
        },
      ],
      rounds: 2,
      timeCapSeconds: 600,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-07T00:00:00.000Z',
  updatedAt: '2026-01-07T00:00:00.000Z',
})

const restDay = fromOld({
  id: 'routine-8',
  name: 'Rest day',
  description: '',
  blocks: [
    {
      id: 'block-8',
      kind: 'sets',
      warmup: [],
      exercise: {
        id: 'exercise-8',
        ref: { source: 'custom', name: 'Bench press', description: '' },
        perSide: false,
        target: { metric: 'reps', value: 10, weightKg: 40 },
      },
      sets: 2,
      restSeconds: 60,
      setDurationSeconds: null,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-08T00:00:00.000Z',
  updatedAt: '2026-01-08T00:00:00.000Z',
})

const timeDay = fromOld({
  id: 'routine-9',
  name: 'Time day',
  description: '',
  blocks: [
    {
      id: 'block-9',
      kind: 'sets',
      warmup: [],
      exercise: {
        id: 'exercise-9',
        ref: { source: 'custom', name: 'Plank', description: '' },
        perSide: false,
        target: { metric: 'time', value: 45, weightKg: null },
      },
      sets: 1,
      restSeconds: 0,
      setDurationSeconds: null,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-09T00:00:00.000Z',
  updatedAt: '2026-01-09T00:00:00.000Z',
})

const timedSetDay = fromOld({
  id: 'routine-10',
  name: 'Timed set day',
  description: '',
  blocks: [
    {
      id: 'block-10',
      kind: 'sets',
      warmup: [],
      exercise: {
        id: 'exercise-10',
        ref: { source: 'custom', name: 'Plank', description: '' },
        perSide: false,
        target: { metric: 'reps', value: 10, weightKg: null },
      },
      sets: 2,
      restSeconds: 30,
      setDurationSeconds: 40,
    },
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-10T00:00:00.000Z',
  updatedAt: '2026-01-10T00:00:00.000Z',
})

const activePlan = () =>
  testPlan({ name: 'Upper / Lower', routineIds: [pushDay.id], timesPerWeek: 4 })

/** The big button of the workout: Start workout where there is one to press first, then Start. */
function pressStart() {
  const begin = screen.queryByRole('button', { name: 'Start workout' })
  if (begin) {
    fireEvent.click(begin)
  }
  fireEvent.click(screen.getAllByRole('button', { name: 'Start' }).at(-1) as HTMLElement)
}

describe('App', () => {
  // The countdown into work only gets in the way of the clocks these tests watch.
  beforeEach(() => setReadySeconds(0))

  it('presents the app on the public landing page', async () => {
    await renderAt('/')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /what do you want to train today/i,
    )
    expect(screen.getByRole('link', { name: /open gimlagun/i })).toHaveAttribute(
      'href',
      '/routines',
    )
    expect(screen.getByRole('heading', { name: /see yourself improve/i })).toBeInTheDocument()
  })

  it('starts a workout from the landing page in one tap', async () => {
    await renderAt('/')

    fireEvent.click(screen.getByRole('button', { name: 'No equipment' }))
    fireEvent.click(at(screen.getAllByRole('button', { name: /^start /i }), 0))
    await act(async () => {})

    const [routine] = loadRoutines()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(routine?.name ?? 'none')
  })

  it.each(['New to training', 'No equipment', '20 minutes or less', 'Rowing', 'Yoga'])(
    'opens a filtered library from "%s" on the landing page',
    async (name) => {
      await renderAt('/')

      fireEvent.click(screen.getByRole('link', { name }))
      await act(async () => {})

      const shown = screen.getAllByRole('article').length
      expect(shown).toBeGreaterThan(0)
      expect(shown).toBeLessThan(defaultRoutines.length)
    },
  )

  it.each([
    ['Running', 'Strength training for runners'],
    ['Tennis', 'Strength training for padel and tennis'],
  ])('opens the page of the sport from "%s" on the landing page', async (name, heading) => {
    await renderAt('/')

    fireEvent.click(screen.getByRole('link', { name }))
    await act(async () => {})

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(heading)
    fireEvent.click(screen.getByRole('link', { name: 'Filter these routines in the library' }))
    await act(async () => {})
    expect(screen.getAllByRole('article').length).toBeLessThan(defaultRoutines.length)
  })

  it('translates the landing page into the three languages', async () => {
    await renderAt('/')

    const switcher = screen.getByRole('combobox', { name: /language/i })

    fireEvent.change(switcher, { target: { value: 'es' } })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/qué quieres entrenar hoy/i)

    fireEvent.change(switcher, { target: { value: 'eu' } })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /zer entrenatu nahi duzu gaur/i,
    )
  })

  it('renders the routines home with an empty state', async () => {
    await renderAt('/routines')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/train today/i)
    expect(screen.getByRole('heading', { name: /good to start with/i })).toBeInTheDocument()
  })

  it('keeps the valid routines when stored data is stale', async () => {
    window.localStorage.setItem(
      'gimlagun:routines',
      JSON.stringify([{ id: 'old', name: 'Old routine' }, pushDay]),
    )

    await renderAt('/routines')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^train$/i)
    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.queryByText('Old routine')).not.toBeInTheDocument()
    expect(readQuarantine()).toHaveLength(1)
  })

  it('renders the routines home when stored data is not even a list', async () => {
    window.localStorage.setItem('gimlagun:routines', 'null')

    await renderAt('/routines')

    expect(screen.getByRole('heading', { name: /good to start with/i })).toBeInTheDocument()
  })

  it('keeps the routine tools collapsed and starts from one button', async () => {
    saveRoutines([pushDay])
    await renderAt('/routines')

    expect(screen.queryByRole('link', { name: /adjust loads/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^edit$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^delete$/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /more options/i }))

    expect(screen.getByRole('link', { name: /^edit$/i })).toHaveAttribute(
      'href',
      '/routines/routine-1/edit',
    )
    expect(screen.getByRole('button', { name: /^delete$/i })).toBeInTheDocument()
  })

  it('renders a not-found page for unknown routes', async () => {
    await renderAt('/missing')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/screen not found/i)
  })

  it('switches the interface language', async () => {
    await renderAt('/settings')

    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), {
      target: { value: 'es' },
    })

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/ajustes/i)
  })

  it('overrides the theme from settings', async () => {
    await renderAt('/settings')

    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(document.documentElement).toHaveClass('dark')

    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('creates a routine from the editor', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Leg day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(screen.getByRole('heading', { name: 'Leg day' })).toBeInTheDocument()

    const firstBlock = loadRoutines()[0]?.blocks[0]
    expect(
      firstBlock?.exercises[0]?.ref.source === 'custom' ? firstBlock.exercises[0].ref.name : null,
    ).toBe('Squat')
  })

  it('shows the translated validation message on save', async () => {
    await renderAt('/routines/new')

    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(screen.getByRole('alert')).toHaveTextContent('Give the routine a name.')
  })

  it('reorders exercises in the editor', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Leg day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    addBlock('sets')

    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Bench' } })

    fireEvent.click(at(screen.getAllByRole('button', { name: /move up/i }), 1))
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(
      loadRoutines()[0]?.blocks.map((block) =>
        block.exercises[0]?.ref.source === 'custom' ? block.exercises[0].ref.name : '',
      ),
    ).toEqual(['Bench', 'Squat'])
  })

  it('creates a circuit block', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Full body' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Swing' } })
    addBlock('circuit')
    // A new circuit starts with two blank exercises.
    fireEvent.change(at(screen.getAllByLabelText('Exercise name'), 0), {
      target: { value: 'Burpee' },
    })
    fireEvent.change(at(screen.getAllByLabelText('Exercise name'), 1), {
      target: { value: 'Lunge' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    const saved = loadRoutines()[0]
    expect(saved?.blocks.map(blockPreset)).toEqual(['sets', 'circuit'])

    const circuit = saved?.blocks[1]
    expect(
      circuit?.exercises[0]?.ref.source === 'custom' ? circuit.exercises[0].ref.name : null,
    ).toBe('Burpee')
  })

  it('runs a circuit workout', async () => {
    vi.useFakeTimers()
    const scrollTo = vi.spyOn(Element.prototype, 'scrollTo')

    try {
      saveRoutines([circuitDay])
      await renderAt('/workout/routine-2')

      openRoutine()
      expect(scrollTo.mock.contexts.at(-1)).toBe(document.querySelector('#full-routine'))
      expect(screen.getByRole('heading', { level: 2, name: /^Circuit/ })).toHaveTextContent('0 / 2')
      expect(screen.getByText('3:00')).toBeInTheDocument()

      tickSet(/kettlebell swing.*round 1/i)
      expect(screen.getByText('1 / 4 sets')).toBeInTheDocument()

      pressFinish()

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]).toMatchObject({
        exerciseName: 'Kettlebell swing',
        roundIndex: 0,
      })
    } finally {
      scrollTo.mockRestore()
      vi.useRealTimers()
    }
  })

  it('creates an interval block', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Track day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    addBlock('interval')
    fireEvent.change(screen.getByLabelText('Exercise name'), {
      target: { value: '400 m repeats' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(loadRoutines()[0]?.blocks.map(blockPreset)).toEqual(['sets', 'interval'])
  })

  it('runs an interval workout with a work timer', async () => {
    setReadySeconds(10)
    vi.useFakeTimers()

    try {
      saveRoutines([intervalDay])
      await renderAt('/workout/routine-3')

      expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('400 m repeats')

      pressStart()
      expect(screen.getByRole('region', { name: 'Get ready' })).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(10_000))
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:59')).toBeInTheDocument()

      act(() => vi.advanceTimersByTime(59_000))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      pressFinish()

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]).toMatchObject({
        exerciseName: '400 m repeats',
        roundIndex: 0,
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('creates an AMRAP block', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Conditioning' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    addBlock('amrap')

    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Burpee' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(loadRoutines()[0]?.blocks.map(blockPreset)).toEqual(['sets', 'amrap'])
  })

  it('counts AMRAP rounds', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([amrapDay])
      await renderAt('/workout/routine-4')

      expect(screen.queryByText('Rounds: 0')).not.toBeInTheDocument()
      pressStart()
      expect(screen.getByText('Rounds: 0')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      expect(screen.getByText('Rounds: 2')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /undo/i }))
      expect(screen.getByText('Rounds: 1')).toBeInTheDocument()

      pressFinish()
      expect(loadSessions()[0]?.items).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('sets the AMRAP rounds after the clock runs out', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([amrapDay])
      await renderAt('/workout/routine-4')

      pressStart()
      act(() => vi.advanceTimersByTime(600_000))

      expect(screen.getByText('How many rounds did you complete?')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · More' }))
      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · More' }))
      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · Less' }))
      pressFinish()
      expect(loadSessions()[0]?.items).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('tracks EMOM rounds automatically', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([emomDay])
      await renderAt('/workout/routine-5')

      const emom = () => screen.getByRole('heading', { level: 2, name: /^EMOM/ })
      openRoutine()
      expect(emom()).toHaveTextContent('0 / 2')

      pressStart()
      act(() => vi.advanceTimersByTime(60_000))
      openRoutine()
      expect(emom()).toHaveTextContent('1 / 2')

      act(() => vi.advanceTimersByTime(60_000))
      expect(emom()).toHaveTextContent('Done')

      pressFinish()
      expect(loadSessions()[0]?.items).toHaveLength(4)
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs a ladder workout with per-round targets', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([ladderDay])
      await renderAt('/workout/routine-6')

      expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('2 · 1 rep')
      setTick(/thruster.*round 1/i)
      expect(
        screen.getByRole('button', { name: /thruster · round 1 · 2 × 20 kg/i }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: /thruster · round 2 · 1 × 20 kg/i }),
      ).toBeInTheDocument()

      tickSet(/thruster.*round 1/i)
      pressFinish()

      expect(loadSessions()[0]?.items[0]?.target.value).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs a for-time workout with a time cap', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([forTimeDay])
      await renderAt('/workout/routine-7')

      expect(screen.getAllByText(/time cap/i).length).toBeGreaterThan(0)
      tickSet(/burpee.*round 1/i)
      pressFinish()

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]?.roundIndex).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('picks an exercise from the catalog', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Push day' } })
    const trigger = screen.getByRole('button', { name: /choose from catalog/i })
    trigger.focus()
    fireEvent.click(trigger)
    fireEvent.change(screen.getByRole('searchbox', { name: /search exercises/i }), {
      target: { value: 'bench' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^bench press/i }))

    expect(screen.getByRole('button', { name: /choose from catalog/i })).toHaveFocus()
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Bench press')
    expect(screen.getByLabelText('Reps')).toHaveValue('10')

    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    const block = loadRoutines()[0]?.blocks[0]
    expect(block?.exercises[0]?.ref).toEqual({
      source: 'catalog',
      catalogId: 'bench-press',
      name: null,
    })
  })

  it('shows catalog content in the selected language', async () => {
    await i18n.changeLanguage('es')
    await renderAt('/routines/new')

    fireEvent.click(screen.getByRole('button', { name: /elegir del catálogo/i }))

    expect(screen.getByText('Press de banca')).toBeInTheDocument()
  })

  it('reveals exercise details on demand', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1')

    const focus = screen.getByRole('region', { name: 'Now' })
    const step = within(focus).getByText(
      'Lie with the eyes under the bar and the feet flat on the floor.',
    )
    expect(step.closest('#how-to')).toHaveClass('hidden')

    const toggle = within(focus).getByRole('button', { name: /how to do it/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(step.closest('#how-to')).not.toHaveClass('hidden')
  })

  it('keeps the figure on screen before, during and after a set, and next to the routine', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([
        {
          ...pushDay,
          blocks: pushDay.blocks.map((block) => ({
            ...block,
            format: {
              kind: 'untilDone',
              rounds: 2,
              restBetweenExercises: 0,
              restBetweenRounds: 60,
            },
          })),
        },
      ])
      await renderAt('/workout/routine-1')
      const figure = () => screen.getByRole('img', { name: 'Bench press' })
      expect(figure()).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Start workout' }))
      act(() => vi.advanceTimersByTime(600))
      expect(figure()).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Done' }))
      expect(screen.getByRole('button', { name: 'Skip rest' })).toBeInTheDocument()
      expect(figure()).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /show full routine/i }))
      expect(figure()).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('expands the full routine on demand', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1')

    const toggle = screen.getByRole('button', { name: /show full routine/i })
    const blocks = document.getElementById('full-routine')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', 'full-routine')
    expect(blocks).toHaveClass('hidden')

    fireEvent.click(toggle)

    expect(screen.getByRole('button', { name: /hide full routine/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(blocks).not.toHaveClass('hidden')
  })

  it('adjusts the rest timer', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([restDay])
      await renderAt('/workout/routine-8')

      tickSet(/bench press.*set 1/i)
      expect(screen.getByText('1:00')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /\+15/i }))
      expect(screen.getByText('1:15')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /−15/i }))
      expect(screen.getByText('1:00')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('adjusts the session load before starting', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1')

    fireEvent.click(screen.getByRole('button', { name: 'Weights for today Bench press 40 kg' }))
    expect(screen.getByRole('heading', { name: 'Weights for today' })).toHaveFocus()
    const load = screen.getByRole('textbox', { name: /bench press · weights for today · weight/i })
    expect(load).toHaveValue('40')

    fireEvent.change(load, { target: { value: '50' } })

    expect(getActiveWorkout()?.loads).toEqual({ 'exercise-1': [50, 50] })
    // Setting loads up does not start the workout clock.
    expect(getActiveWorkout()?.startedAt).toBeNull()
    expect(screen.queryByText('0:00')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    // The row says the weight the workout will use.
    expect(
      screen.getByRole('button', { name: 'Weights for today Bench press 50 kg' }),
    ).toHaveFocus()
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('50 kg')
    setTick(/bench press.*set 1/i)
    expect(
      screen.getAllByRole('button', { name: /bench press · set \d · 10 × 50 kg/i }),
    ).toHaveLength(2)
  })

  it('offers the next load with its reason, and changes nothing until it is taken', async () => {
    saveRoutines([pushDay])
    const yesterday = new Date(Date.now() - 86_400_000).toISOString()
    saveSessions([
      {
        id: 'session-next',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: yesterday,
        finishedAt: yesterday,
        durationSeconds: 600,
        prescription: pushDay.blocks,
        items: [0, 1].map((setIndex) => ({
          blockId: 'block-1',
          exerciseName: 'Bench press',
          catalogId: 'bench-press',
          roundIndex: setIndex,
          setIndex,
          side: null,
          target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
          actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
          completedAt: yesterday,
          confirmed: true,
        })),
        notes: '',
      },
    ])
    await renderAt('/workout/routine-1')

    fireEvent.click(
      screen.getByRole('button', { name: 'Weights for today 1 suggestion Bench press 40 kg' }),
    )
    expect(screen.getByText(/all 2 sets of 10 last time/i)).toHaveTextContent('try 42.5 kg')
    const weights = () => getActiveWorkout()?.entries['exercise-1']?.map((entry) => entry.weightKg)
    expect(weights()).toEqual([40, 40])

    fireEvent.click(screen.getByRole('button', { name: 'Use the suggestion · Bench press' }))
    expect(weights()).toEqual([42.5, 42.5])
    fireEvent.click(screen.getByRole('button', { name: 'Undo the suggestion · Bench press' }))
    expect(weights()).toEqual([40, 40])
  })

  it('offers the next load of an exercise done in another routine, and says so', async () => {
    saveRoutines([pushDay])
    const yesterday = new Date(Date.now() - 86_400_000).toISOString()
    saveSessions([
      {
        id: 'session-other',
        routineId: 'routine-2',
        routineName: 'Push day',
        startedAt: yesterday,
        finishedAt: yesterday,
        durationSeconds: 600,
        prescription: pushDay.blocks.map((block) => ({ ...block, id: 'block-2' })),
        items: [0, 1].map((setIndex) => ({
          blockId: 'block-2',
          exerciseName: 'Bench press',
          catalogId: 'bench-press',
          roundIndex: setIndex,
          setIndex,
          side: null,
          target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
          actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
          completedAt: yesterday,
          confirmed: true,
        })),
        notes: '',
      },
    ])
    await renderAt('/workout/routine-1')

    fireEvent.click(
      screen.getByRole('button', { name: 'Weights for today 1 suggestion Bench press 40 kg' }),
    )
    expect(screen.getByText(/all 2 sets of 10 last time, in another routine/i)).toHaveTextContent(
      'try 42.5 kg',
    )
    const weights = () => getActiveWorkout()?.entries['exercise-1']?.map((entry) => entry.weightKg)
    expect(weights()).toEqual([40, 40])

    fireEvent.click(screen.getByRole('button', { name: 'Use the suggestion · Bench press' }))
    expect(weights()).toEqual([42.5, 42.5])
    fireEvent.click(screen.getByRole('button', { name: 'Undo the suggestion · Bench press' }))
    expect(weights()).toEqual([40, 40])
  })

  it('starts the workout clock on demand or with the first set', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])
      await renderAt('/workout/routine-1')

      act(() => vi.advanceTimersByTime(90_000))
      expect(screen.queryByText('0:00')).not.toBeInTheDocument()
      expect(getActiveWorkout()?.startedAt).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: /start workout/i }))
      act(() => vi.advanceTimersByTime(5_000))

      expect(screen.getAllByText('0:05').length).toBeGreaterThan(0)
      expect(getActiveWorkout()?.startedAt).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('leaves the session loads for the figure when the workout starts', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1')
    fireEvent.click(screen.getByRole('button', { name: /^Weights for today/ }))

    // While the loads have the screen, the workout goes on in one row above them.
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Bench press · Set 1 / 2')

    fireEvent.click(screen.getByRole('button', { name: 'Start workout' }))

    expect(screen.queryByRole('heading', { name: 'Weights for today' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Weights for today/ })).not.toBeInTheDocument()
    // Single sets can still be adjusted during the workout.
    expect(screen.getByRole('textbox', { name: 'Now · Weight (kg)' })).toBeInTheDocument()
  })

  it('records effort during rest and the session note at the end', async () => {
    saveRoutines([restDay])
    await renderAt('/workout/routine-8')

    tickSet(/bench press.*set 1/i)
    fireEvent.click(screen.getByRole('button', { name: 'Solid' }))
    pressFinish()

    expect(loadSessions()[0]?.items[0]?.actual.rpe).toBe(8)

    fireEvent.change(screen.getByLabelText(/how did it go/i), {
      target: { value: 'Felt strong.' },
    })

    expect(loadSessions()[0]?.notes).toBe('Felt strong.')
  })

  it('announces the next set when rest ends', async () => {
    vi.useFakeTimers()
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })

    try {
      saveRoutines([restDay])
      await renderAt('/workout/routine-8')

      tickSet(/bench press.*set 1/i)
      expect(vibrate).not.toHaveBeenCalled()

      act(() => vi.advanceTimersByTime(60_000))

      expect(vibrate).toHaveBeenCalled()
    } finally {
      Reflect.deleteProperty(navigator, 'vibrate')
      vi.useRealTimers()
    }
  })

  it('shows the workout in progress in the training bar, linking back to it', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])

      const first = await renderAt('/workout/routine-1')
      tickSet(/bench press.*set 1/i)
      first.unmount()

      await renderAt('/routines')

      // The training bar replaces the old Resume card on the routine list.
      const bar = screen.getByRole('region', { name: 'Workout in progress' })
      expect(within(bar).getByRole('link')).toHaveAttribute('href', '/workout/routine-1')
      expect(screen.queryByRole('link', { name: /^resume$/i })).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('undoes a removed block', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Leg day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    addBlock('circuit')

    fireEvent.change(at(screen.getAllByLabelText('Exercise name'), 0), {
      target: { value: 'Lunge' },
    })

    fireEvent.click(screen.getByRole('button', { name: /remove block/i }))
    expect(screen.getByText('Block removed')).toBeInTheDocument()
    expect(screen.queryByLabelText('Exercise name')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }))
    expect(at(screen.getAllByLabelText('Exercise name'), 0)).toHaveValue('Lunge')
  })

  it('guards unsaved editor changes', async () => {
    await renderAt('/routines/new')
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Draft' } })
    fireEvent.click(screen.getByRole('link', { name: /cancel/i }))

    answerQuestion('Keep editing')
    expect(askedQuestion()).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: /new routine/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: /cancel/i }))
    answerQuestion('Discard changes')
    expect(
      await screen.findByRole('heading', { level: 1, name: /what do you want to train/i }),
    ).toBeInTheDocument()
  })

  it('shows the last performance for an exercise', async () => {
    saveRoutines([pushDay])
    saveSessions([
      {
        id: 'session-1',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-20T18:00:00.000Z',
        finishedAt: '2026-12-20T18:42:00.000Z',
        durationSeconds: 2520,
        notes: '',
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Bench press',
            catalogId: 'bench-press',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/workout/routine-1')

    expect(screen.getByText(/last time/i)).toBeInTheDocument()
    expect(screen.getByText(/10 × 40 kg/)).toBeInTheDocument()
    setTick(/bench press.*set 1/i)
    expect(screen.getByText(/last time/i)).toBeInTheDocument()
  })

  it('shows weights in the preferred unit', async () => {
    setWeightUnit('lb')
    saveRoutines([pushDay])
    vi.useFakeTimers()

    try {
      await renderAt('/workout/routine-1')

      expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('10 reps · 88.2 lb')
    } finally {
      vi.useRealTimers()
    }
  })

  it('toggles sound cues from settings', async () => {
    await renderAt('/settings')

    fireEvent.click(screen.getByRole('switch', { name: /sound and vibration/i }))

    expect(readSoundEnabled()).toBe(false)
  })

  it('scrolls to the top on navigation', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    try {
      await renderAt('/routines')
      scrollTo.mockClear()

      fireEvent.click(screen.getByRole('link', { name: /about/i }))
      await act(async () => {})

      expect(scrollTo).toHaveBeenCalledWith(0, 0)
    } finally {
      scrollTo.mockRestore()
    }
  })

  it('adds a default routine from the library', async () => {
    await renderAt('/library')

    const card = screen.getByRole('link', { name: 'Push day' }).closest('article')
    if (!card) {
      throw new Error('Expected the Push day card')
    }
    fireEvent.click(within(card).getByRole('button', { name: /start push day/i }))

    await waitFor(() => expect(loadRoutines()).toHaveLength(1))
  })

  it('shows an estimate on every library card and filters by duration', async () => {
    await renderAt('/library')

    const estimates = () =>
      screen.getAllByText(/^(\d+ h )?\d+ min$|^\d+ h$/).map((element) => element.textContent)
    expect(estimates()).toHaveLength(defaultRoutines.length)

    // Shortest routines come first within a category section; a second day follows its first day.
    const strength = screen.getByRole('region', { name: 'Strength' })
    const minutes = within(strength)
      .getAllByRole('article')
      .filter((card) => !card.querySelector('h3 a')?.getAttribute('href')?.endsWith('-b'))
      .map((card) => Number(/(\d+) min/.exec(card.textContent ?? '')?.[1]))
    expect(minutes.length).toBeGreaterThan(10)
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b))

    const quick = defaultRoutines.filter(
      (routine) => routineDurationId(defaultRoutineEstimatedMinutes(routine)) === 'quick',
    )
    expect(quick.length).toBeGreaterThan(0)
    expect(quick.length).toBeLessThan(defaultRoutines.length)

    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Quick (up to 20 min)' }))

    expect(estimates()).toHaveLength(quick.length)
    for (const text of estimates()) {
      expect(Number(/^(\d+) min$/.exec(text ?? '')?.[1])).toBeLessThanOrEqual(20)
    }
    expect(screen.getByRole('link', { name: 'Arms express' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))
    expect(estimates()).toHaveLength(defaultRoutines.length)
  })

  it('shows the full details of a default routine before adding it', async () => {
    await renderAt('/library/push-day')

    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getAllByText('4 sets · New set every 2 min 45 s').length).toBeGreaterThan(0)
    expect(screen.getByText(/^\d+ exercises · \d+ sets · \d/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save for later' }))

    expect(loadRoutines()).toHaveLength(1)
    expect(await screen.findByRole('heading', { name: 'Push day' })).toBeInTheDocument()
  })

  it('expands the full exercise details inside a routine', async () => {
    await renderAt('/library/push-day')

    fireEvent.click(screen.getByRole('button', { name: /^bench press/i }))

    expect(screen.getByText(/lower a barbell to the chest/i)).toBeInTheDocument()
    expect(screen.getByText(/lie with the eyes under the bar/i)).toBeInTheDocument()
    expect(screen.getByText('Chest')).toBeInTheDocument()
  })

  it('guides through the workout with a work timer', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timeDay])
      await renderAt('/workout/routine-9')

      expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Plank · 1 set45 s')

      pressStart()
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:44')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /^done$/i }))
      expect(setTick(/plank.*set 1/i)).toBeChecked()
    } finally {
      vi.useRealTimers()
    }
  })

  it('completes a time-based set when its timer runs out', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timeDay])
      await renderAt('/workout/routine-9')

      pressStart()
      act(() => vi.advanceTimersByTime(45_000))

      expect(setTick(/plank.*set 1/i)).toBeChecked()
      expect(screen.getByText('1 / 1 sets')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the work timer across reloads', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timeDay])

      const first = await renderAt('/workout/routine-9')
      pressStart()
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:44')).toBeInTheDocument()
      first.unmount()

      await renderAt('/workout/routine-9')
      expect(screen.getByText('0:44')).toBeInTheDocument()

      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:43')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('reviews a routine before starting it', async () => {
    saveRoutines([pushDay])

    await renderAt('/routines/routine-1')

    expect(screen.getByRole('heading', { level: 1, name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /start/i })).toHaveAttribute(
      'href',
      '/workout/routine-1',
    )
  })

  it('summarizes a block with its duration and only the rest it has', async () => {
    saveRoutines([circuitDay])

    await renderAt('/routines/routine-2')

    expect(screen.getByText('2 rounds · New round every 3 min')).toBeInTheDocument()
    expect(screen.queryByText(/rest between/i)).not.toBeInTheDocument()
  })

  it('auto-completes a timed circuit round', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([circuitDay])
      await renderAt('/workout/routine-2')

      pressStart()
      act(() => vi.advanceTimersByTime(180_000))

      expect(setTick(/kettlebell swing.*round 1/i)).toBeChecked()
    } finally {
      vi.useRealTimers()
    }
  })

  it('auto-completes a timed set', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timedSetDay])
      await renderAt('/workout/routine-10')

      pressStart()
      act(() => vi.advanceTimersByTime(40_000))

      expect(setTick(/plank.*set 1/i)).toBeChecked()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the timed circuit round across reloads', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([circuitDay])

      const first = await renderAt('/workout/routine-2')
      pressStart()
      act(() => vi.advanceTimersByTime(30_000))
      expect(screen.getByText('2:30')).toBeInTheDocument()
      first.unmount()

      await renderAt('/workout/routine-2')
      expect(screen.getByText('2:30')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps block timers across reloads', async () => {
    setReadySeconds(10)
    vi.useFakeTimers()

    try {
      saveRoutines([intervalDay])

      const first = await renderAt('/workout/routine-3')
      pressStart()
      act(() => vi.advanceTimersByTime(10_000))
      act(() => vi.advanceTimersByTime(5000))
      expect(screen.getByText('0:55')).toBeInTheDocument()
      first.unmount()

      await renderAt('/workout/routine-3')
      expect(screen.getByText('0:55')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs a workout and saves the session', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])
      await renderAt('/workout/routine-1')

      tickSet(/bench press.*set 1/i)
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      pressFinish()

      expect(screen.getByRole('heading', { name: 'Workout saved' })).toBeInTheDocument()
      // Told kindly, with a figure that rests.
      expect(screen.getByText('What you did is saved, and it counts.')).toBeInTheDocument()
      expect(screen.getByText('1 / 2')).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'Bench press' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Done' })).toHaveAttribute('href', '/routines')

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]).toMatchObject({
        exerciseName: 'Bench press',
        catalogId: 'bench-press',
        actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('calls a workout complete only when every set was done', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])
      await renderAt('/workout/routine-1')

      tickSet(/bench press.*set 1/i)
      tickSet(/bench press.*set 2/i)
      expect(screen.getByText('2 / 2 sets')).toBeInTheDocument()
      pressFinish()

      expect(screen.getByRole('heading', { name: 'Workout complete' })).toBeInTheDocument()
      expect(screen.queryByText(/it counts/)).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps an in-progress workout across reloads', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])

      const first = await renderAt('/workout/routine-1')
      setTick(/bench press.*set 1/i)
      fireEvent.click(screen.getByRole('button', { name: /bench press.*set 1.*edit/i }))
      fireEvent.change(screen.getByRole('textbox', { name: /bench press.*set 1.*reps/i }), {
        target: { value: '8' },
      })
      fireEvent.change(screen.getByRole('textbox', { name: /bench press.*set 1.*weight/i }), {
        target: { value: '45' },
      })
      tickSet(/bench press.*set 1/i)
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
      first.unmount()

      await renderAt('/workout/routine-1')

      expect(setTick(/bench press.*set 1/i)).toBeChecked()
      expect(
        screen.getByRole('button', { name: /bench press · set 1 · 8 × 45 kg/i }),
      ).toBeInTheDocument()
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('lists past sessions with set details', async () => {
    saveSessions([
      {
        id: 'session-1',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-20T18:00:00.000Z',
        finishedAt: '2026-12-20T18:42:00.000Z',
        durationSeconds: 2520,
        notes: '',
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Bench press',
            catalogId: 'bench-press',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/history')

    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.getAllByText('10 × 40 kg')).toHaveLength(1)
    expect(screen.getByText(/1 \/ 2 sets/)).toBeInTheDocument()
    expect(screen.getAllByText('42 min')).toHaveLength(2)
    expect(screen.getByText('400 kg')).toBeInTheDocument()
  })

  it('lets you correct a past set', async () => {
    saveSessions([
      {
        id: 'session-1',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-20T18:00:00.000Z',
        finishedAt: '2026-12-20T18:42:00.000Z',
        durationSeconds: 2520,
        notes: '',
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Bench press',
            catalogId: 'bench-press',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/history')

    fireEvent.click(screen.getByRole('button', { name: /bench press.*edit set/i }))
    fireEvent.change(screen.getByLabelText(/bench press.*reps/i), { target: { value: '8' } })
    fireEvent.change(screen.getByLabelText(/bench press.*weight/i), { target: { value: '45' } })
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }))

    expect(screen.getByText('8 × 45 kg')).toBeInTheDocument()
    expect(screen.getByText('360 kg')).toBeInTheDocument()
    expect(loadSessions()[0]?.items[0]?.actual).toEqual({
      value: 8,
      weightKg: 45,
      rpe: null,
      durationSeconds: null,
    })
  })

  it('charts one exercise across sessions by catalog id', async () => {
    saveSessions([
      {
        id: 'session-1',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-18T18:00:00.000Z',
        finishedAt: '2026-12-18T18:42:00.000Z',
        durationSeconds: 2520,
        notes: '',
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Bench press',
            catalogId: 'bench-press',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 10, weightKg: 40, rpe: null },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-18T18:10:00.000Z',
          },
        ],
      },
      {
        id: 'session-2',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-21T18:00:00.000Z',
        finishedAt: '2026-12-21T18:42:00.000Z',
        durationSeconds: 2520,
        notes: '',
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Barbell bench press',
            catalogId: 'bench-press',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 8, weightKg: 45, rpe: null },
            actual: { value: 8, weightKg: 45, rpe: null, durationSeconds: null },
            completedAt: '2026-12-21T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/progress/bench-press')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Barbell bench press' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /^barbell bench press, est\. 1rm/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('45 kg', { selector: 'dd' })).toBeInTheDocument()
  })

  it('logs results for exercises done outside the app', async () => {
    await renderAt('/log')

    expect(screen.getByRole('heading', { level: 1, name: 'Log a result' })).toBeInTheDocument()
  })

  it('renders the plans page', async () => {
    await renderAt('/plans')

    expect(screen.getByRole('heading', { level: 1, name: 'Training plans' })).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', { name: 'General guidance, not professional advice' }),
    ).toBeInTheDocument()
  })

  it('shows the plan in use on the home screen', async () => {
    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt('/routines')

    expect(screen.getByRole('heading', { name: 'Next' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Upper / Lower' })).toBeInTheDocument()
  })

  it('inspects a plan down to the exercises of each session', async () => {
    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt('/plans/plan-1')

    expect(screen.getByRole('heading', { name: 'Sessions' })).toBeInTheDocument()
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^1\. push day/i }))

    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getByText('2 sets')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open routine/i })).toHaveAttribute(
      'href',
      '/routines/routine-1',
    )
  })

  it('goes on with the next session of the plan after a workout', async () => {
    saveRoutines([pushDay, { ...pushDay, id: 'pull', name: 'Pull day' }])
    savePlans([{ ...activePlan(), routineIds: [pushDay.id, 'pull'] }])

    await renderAt(`/workout/${pushDay.id}`)
    tickSet(/bench press.*set 1/i)
    pressFinish()

    expect(screen.getByRole('region', { name: 'Next' })).toHaveTextContent('Pull day')
    expect(screen.getByRole('link', { name: activePlan().name })).toHaveAttribute(
      'href',
      '/plans/plan-1',
    )
  })

  it('imports an AI plan source and saves the routines and the plan', async () => {
    const source = {
      planSourceVersion: 1,
      name: 'AI plan',
      days: [{ routine: 'Full body' }],
      routines: [
        {
          name: 'Full body',
          blocks: [{ kind: 'sets', exercise: 'bench-press', sets: 3, reps: 8 }],
        },
      ],
    }

    await renderAt('/plans/import')

    fireEvent.change(screen.getByLabelText('AI answer'), {
      target: { value: JSON.stringify(source) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))

    expect(await screen.findByRole('heading', { name: '3. Review and save' })).toBeInTheDocument()

    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^1\. full body/i }))
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getByText('New routine')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'AI plan' })).toBeInTheDocument()
    expect(loadRoutines().map((routine) => routine.name)).toEqual(['Full body'])
    expect(loadPlans()[0]?.name).toBe('AI plan')
    expect(loadPlans()[0]?.routineIds).toEqual([loadRoutines()[0]?.id])
  })
})

describe('routines list and storage failures', () => {
  function named(id: string, name: string): Routine {
    return { ...pushDay, id, name }
  }

  it('deletes at once while searching, and Undo puts the routine back in its place', async () => {
    const filler = Array.from({ length: 8 }, (_, index) => named(`f${index}`, `Filler ${index}`))
    saveRoutines([...filler, named('z1', 'Zeta one'), named('z2', 'Zeta two')])
    await renderAt('/routines')

    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'zeta' },
    })
    fireEvent.click(screen.getByRole('button', { name: /more options · zeta one/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.queryByRole('heading', { name: 'Zeta one' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(screen.getByRole('heading', { name: 'Zeta one' })).toHaveFocus()
    expect(loadRoutines().map(({ id }) => id)).toEqual([...filler.map(({ id }) => id), 'z1', 'z2'])
  })

  it('shows one alert on every page when a routine cannot be stored', async () => {
    saveRoutines([pushDay, circuitDay])
    await renderAt('/routines')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    fireEvent.click(screen.getByRole('button', { name: /more options · circuit day/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await act(async () => {})

    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i)
    vi.restoreAllMocks()
  })

  it('does not say a routine was added when it could not be stored', async () => {
    saveRoutines([pushDay])
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    render(
      <MemoryRouter initialEntries={[{ pathname: '/library/full-body-a' }]}>
        <App />
      </MemoryRouter>,
    )
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Save for later' }))
    await act(async () => {})

    expect(screen.queryByText('Added to your routines.')).not.toBeInTheDocument()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    vi.restoreAllMocks()
  })
})

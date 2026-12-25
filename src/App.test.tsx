import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import i18n from './i18n'
import { setWeightUnit } from '@/lib/units'
import { readSoundEnabled } from '@/lib/sounds'
import { getActiveWorkout } from '@/lib/activeWorkout'
import { readQuarantine } from '@/lib/persistence'
import { localDateKey, isoWeekday } from '@/lib/planProgress'
import { loadPlans, savePlans, type TrainingPlan } from '@/lib/plans'
import {
  defaultRoutineEstimatedMinutes,
  defaultRoutines,
  routineDurationId,
} from '@/data/defaultRoutines'
import {
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  type Routine,
} from '@/lib/routines'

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
  import('@/pages/ProgressPage'),
  import('@/pages/RoutineDetailPage'),
  import('@/pages/RoutineEditorPage'),
  import('@/pages/SettingsPage'),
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

/** Finishes the workout, accepting the question about sets that are not done. */
function finishWorkout() {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))
  confirm.mockRestore()
}

type BlockKind = 'sets' | 'circuit' | 'interval' | 'amrap' | 'emom' | 'ladder' | 'forTime'

function addBlock(kind: BlockKind) {
  fireEvent.click(screen.getByRole('button', { name: /add block/i }))
  const types = within(screen.getByRole('list', { name: 'Block type' }))
  fireEvent.click(types.getByText(i18n.t(`editor.blockKinds.${kind}`)))
}

const pushDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const circuitDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

const intervalDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-03T00:00:00.000Z',
  updatedAt: '2026-01-03T00:00:00.000Z',
}

const amrapDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-04T00:00:00.000Z',
  updatedAt: '2026-01-04T00:00:00.000Z',
}

const emomDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-05T00:00:00.000Z',
  updatedAt: '2026-01-05T00:00:00.000Z',
}

const ladderDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-06T00:00:00.000Z',
  updatedAt: '2026-01-06T00:00:00.000Z',
}

const forTimeDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-07T00:00:00.000Z',
  updatedAt: '2026-01-07T00:00:00.000Z',
}

const restDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-08T00:00:00.000Z',
  updatedAt: '2026-01-08T00:00:00.000Z',
}

const timeDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-09T00:00:00.000Z',
  updatedAt: '2026-01-09T00:00:00.000Z',
}

const timedSetDay: Routine = {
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
  libraryId: null,
  createdAt: '2026-01-10T00:00:00.000Z',
  updatedAt: '2026-01-10T00:00:00.000Z',
}

function activePlan(): TrainingPlan {
  const today = localDateKey(new Date())

  return {
    id: 'plan-1',
    name: 'Upper / Lower',
    description: '',
    startDate: today,
    days: [{ weekday: isoWeekday(today), routineId: pushDay.id }],
    status: 'active',
    generator: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

/** The big button of the workout: Start workout where there is one to press first, then Start. */
function pressStart() {
  const begin = screen.queryByRole('button', { name: 'Start workout' })
  if (begin) {
    fireEvent.click(begin)
  }
  fireEvent.click(screen.getAllByRole('button', { name: 'Start' }).at(-1) as HTMLElement)
}

describe('App', () => {
  it('presents the app on the public landing page', async () => {
    await renderAt('/')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /your routines, ready for every workout/i,
    )
    expect(screen.getByRole('link', { name: /open gimlagun/i })).toHaveAttribute(
      'href',
      '/routines',
    )
    expect(screen.getByRole('heading', { name: /exercise catalog/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /ready-made library/i })).toBeInTheDocument()
  })

  it('translates the landing page into the three languages', async () => {
    await renderAt('/')

    const switcher = screen.getByRole('combobox', { name: /language/i })

    fireEvent.change(switcher, { target: { value: 'es' } })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /tus rutinas, listas para cada entrenamiento/i,
    )

    fireEvent.change(switcher, { target: { value: 'eu' } })
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /zure errutinak, entrenamendu bakoitzerako prest/i,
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

  it('keeps the routine tools collapsed and links to the loads setup', async () => {
    saveRoutines([pushDay])
    await renderAt('/routines')

    expect(screen.getByRole('link', { name: /adjust loads/i })).toHaveAttribute(
      'href',
      '/workout/routine-1?adjust=1',
    )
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

    fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'dark' } })
    expect(document.documentElement).toHaveClass('dark')

    fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'light' } })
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
      firstBlock?.kind === 'sets' && firstBlock.exercise.ref.source === 'custom'
        ? firstBlock.exercise.ref.name
        : null,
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
        block.kind === 'sets' && block.exercise.ref.source === 'custom'
          ? block.exercise.ref.name
          : '',
      ),
    ).toEqual(['Bench', 'Squat'])
  })

  it('creates a circuit block', async () => {
    await renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Full body' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Swing' } })
    addBlock('circuit')
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Burpee' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    const saved = loadRoutines()[0]
    expect(saved?.blocks.map((block) => block.kind)).toEqual(['sets', 'circuit'])

    const circuit = saved?.blocks[1]
    expect(
      circuit?.kind === 'circuit' && circuit.exercises[0]?.ref.source === 'custom'
        ? circuit.exercises[0].ref.name
        : null,
    ).toBe('Burpee')
  })

  it('runs a circuit workout', async () => {
    vi.useFakeTimers()
    const scrollTo = vi.spyOn(Element.prototype, 'scrollTo')

    try {
      saveRoutines([circuitDay])
      await renderAt('/workout/routine-2')

      expect(screen.getByRole('heading', { name: 'Circuit' })).toBeInTheDocument()
      expect(screen.getAllByText('Round 1').length).toBeGreaterThan(0)
      expect(screen.getByText('3:00')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('checkbox', { name: /kettlebell swing.*round 1/i }))
      expect(screen.getByText('1 / 4 sets')).toBeInTheDocument()
      expect(scrollTo.mock.contexts.at(-1)).toBe(document.querySelector('#full-routine'))

      finishWorkout()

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
    fireEvent.change(screen.getByLabelText('Interval name'), {
      target: { value: '400 m repeats' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(loadRoutines()[0]?.blocks.map((block) => block.kind)).toEqual(['sets', 'interval'])
  })

  it('runs an interval workout with a work timer', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([intervalDay])
      await renderAt('/workout/routine-3')

      expect(screen.getByRole('heading', { name: '400 m repeats' })).toBeInTheDocument()

      pressStart()
      expect(screen.getByRole('region', { name: 'Get ready' })).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(10_000))
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:59')).toBeInTheDocument()

      act(() => vi.advanceTimersByTime(59_000))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      finishWorkout()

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

  it('runs a single interval round from its card', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([intervalDay])
      await renderAt('/workout/routine-3')

      fireEvent.click(screen.getByRole('button', { name: /400 m repeats.*round 1.*start/i }))
      act(() => vi.advanceTimersByTime(60_000))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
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

    expect(loadRoutines()[0]?.blocks.map((block) => block.kind)).toEqual(['sets', 'amrap'])
  })

  it('counts AMRAP rounds', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([amrapDay])
      await renderAt('/workout/routine-4')

      expect(screen.getByText('Rounds: 0')).toBeInTheDocument()
      pressStart()
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      expect(screen.getByText('Rounds: 2')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /undo/i }))
      expect(screen.getByText('Rounds: 1')).toBeInTheDocument()

      finishWorkout()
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

      expect(screen.getByText(/time!/i)).toBeInTheDocument()
      expect(screen.getByText('How many rounds did you complete?')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · More' }))
      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · More' }))
      fireEvent.click(screen.getByRole('button', { name: 'AMRAP · Less' }))
      finishWorkout()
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

      expect(screen.getByText('0 / 2')).toBeInTheDocument()
      expect(screen.queryByRole('checkbox', { name: /emom/i })).not.toBeInTheDocument()

      pressStart()
      act(() => vi.advanceTimersByTime(60_000))
      expect(screen.getByText('1 / 2')).toBeInTheDocument()

      act(() => vi.advanceTimersByTime(60_000))
      expect(screen.getByText('2 / 2')).toBeInTheDocument()

      finishWorkout()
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

      expect(screen.getByText('2 · 1')).toBeInTheDocument()
      expect(screen.getByLabelText(/thruster.*round 1.*reps/i)).toHaveValue('2')
      expect(screen.getByLabelText(/thruster.*round 2.*reps/i)).toHaveValue('1')

      fireEvent.click(screen.getByRole('checkbox', { name: /thruster.*round 1/i }))
      finishWorkout()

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

      expect(screen.getByText(/time cap/i)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('checkbox', { name: /burpee.*round 1/i }))
      finishWorkout()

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
    expect(block?.kind === 'sets' ? block.exercise.ref : null).toEqual({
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
    const description = within(focus).getByText(
      'Barbell press from a flat bench, targeting the chest and triceps.',
    )
    expect(description.closest('#how-to')).toHaveClass('hidden')

    const toggle = within(focus).getByRole('button', { name: /details/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)

    expect(within(focus).getByRole('button', { name: /hide details/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(description.closest('#how-to')).not.toHaveClass('hidden')
  })

  it('keeps the figure on screen before, during and after a set, and next to the routine', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([
        {
          ...pushDay,
          blocks: pushDay.blocks.map((block) =>
            block.kind === 'sets' ? { ...block, sets: 2, restSeconds: 60 } : block,
          ),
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

      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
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

    fireEvent.click(screen.getByRole('button', { name: 'Session loads' }))
    expect(screen.getByRole('heading', { name: 'Session loads' })).toHaveFocus()
    const load = screen.getByRole('textbox', { name: /bench press · session loads · weight/i })
    expect(load).toHaveValue('40')

    fireEvent.change(load, { target: { value: '50' } })

    for (const input of screen.getAllByLabelText(/bench press · set \d · weight/i)) {
      expect(input).toHaveValue('50')
    }
    expect(getActiveWorkout()?.loads).toEqual({ 'exercise-1': 50 })
    // Setting loads up does not start the workout clock.
    expect(getActiveWorkout()?.startedAt).toBeNull()
    expect(screen.getAllByText('0:00').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Hide loads' }))
    expect(screen.getByRole('button', { name: 'Session loads' })).toHaveFocus()
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('50 kg')
  })

  it('starts the workout clock on demand or with the first set', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])
      await renderAt('/workout/routine-1')

      act(() => vi.advanceTimersByTime(90_000))
      expect(screen.getAllByText('0:00').length).toBeGreaterThan(0)

      fireEvent.click(screen.getByRole('button', { name: /start workout/i }))
      act(() => vi.advanceTimersByTime(5_000))

      expect(screen.getAllByText('0:05').length).toBeGreaterThan(0)
      expect(getActiveWorkout()?.startedAt).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the loads open after the first set when adjusting', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1?adjust=1')

    fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))

    expect(screen.getByRole('button', { name: /hide loads/i })).toBeInTheDocument()
  })

  it('leaves the session loads for the figure when the workout starts', async () => {
    saveRoutines([pushDay])
    await renderAt('/workout/routine-1?adjust=1')

    // While the loads have the screen, the workout goes on in one row above them.
    expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Bench press · Set 1 / 2')

    fireEvent.click(screen.getByRole('button', { name: 'Start workout' }))

    expect(screen.queryByRole('heading', { name: 'Session loads' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Session loads' })).not.toBeInTheDocument()
    // Single sets can still be adjusted during the workout.
    expect(screen.getByLabelText(/bench press · set 2 · weight/i)).toBeInTheDocument()
  })

  it('records effort during rest and the session note at the end', async () => {
    saveRoutines([restDay])
    await renderAt('/workout/routine-8')

    fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Solid' }))
    finishWorkout()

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

      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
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
      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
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

    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Lunge' } })

    fireEvent.click(screen.getByRole('button', { name: /remove block/i }))
    expect(screen.getByText('Block removed')).toBeInTheDocument()
    expect(screen.queryByLabelText('Exercise name')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }))
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Lunge')
  })

  it('guards unsaved editor changes', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)

    try {
      await renderAt('/routines/new')
      fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Draft' } })
      fireEvent.click(screen.getByRole('link', { name: /cancel/i }))

      expect(confirmSpy).toHaveBeenCalled()
      expect(screen.getByRole('heading', { level: 1, name: /new routine/i })).toBeInTheDocument()
    } finally {
      confirmSpy.mockRestore()
    }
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
        plan: null,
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
            target: { metric: 'reps', value: 10, weightKg: 40 },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/workout/routine-1')

    // Once under the figure and once in the full routine.
    expect(screen.getAllByText(/last time/i)).toHaveLength(2)
    expect(screen.getAllByText(/10 × 40 kg/)).toHaveLength(2)
  })

  it('shows weights in the preferred unit', async () => {
    setWeightUnit('lb')
    saveRoutines([pushDay])
    vi.useFakeTimers()

    try {
      await renderAt('/workout/routine-1')

      expect(screen.getByLabelText(/bench press.*set 1.*weight/i)).toHaveValue('88.2')
    } finally {
      vi.useRealTimers()
    }
  })

  it('toggles sound cues from settings', async () => {
    await renderAt('/settings')

    fireEvent.click(screen.getByRole('checkbox', { name: /sound and vibration/i }))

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

    const estimates = () => screen.getAllByText(/^≈ /).map((element) => element.textContent)
    expect(estimates()).toHaveLength(defaultRoutines.length)

    // Shortest routines come first within a category section.
    const strength = screen.getByRole('region', { name: 'Strength' })
    const minutes = within(strength)
      .getAllByText(/^≈ /)
      .map((element) => Number(/(\d+) min/.exec(element.textContent ?? '')?.[1]))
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
      expect(Number(/^≈ (\d+) min$/.exec(text ?? '')?.[1])).toBeLessThanOrEqual(20)
    }
    expect(screen.getByRole('link', { name: 'Arms express' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))
    expect(estimates()).toHaveLength(defaultRoutines.length)
  })

  it('shows the full details of a default routine before adding it', async () => {
    await renderAt('/library/push-day')

    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getAllByText('Sets: 4 · Set duration: 2 min 45 s').length).toBeGreaterThan(0)
    expect(screen.getByText(/Est\. time: ≈ \d/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Add routine' }))

    expect(loadRoutines()).toHaveLength(1)
    expect(await screen.findByRole('heading', { name: 'Push day' })).toBeInTheDocument()
  })

  it('expands the full exercise details inside a routine', async () => {
    await renderAt('/library/push-day')

    fireEvent.click(screen.getByRole('button', { name: /^bench press/i }))

    expect(screen.getByText(/barbell press from a flat bench/i)).toBeInTheDocument()
    expect(screen.getByText(/lie with the eyes under the bar/i)).toBeInTheDocument()
    expect(screen.getByText('Chest')).toBeInTheDocument()
  })

  it('guides through the workout with a work timer', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timeDay])
      await renderAt('/workout/routine-9')

      expect(screen.getByRole('region', { name: 'Now' })).toHaveTextContent('Plank · Set 1')

      pressStart()
      act(() => vi.advanceTimersByTime(1000))
      // The hold is one: the screen and the set card in the routine both show it.
      expect(screen.getAllByText('0:44')).toHaveLength(2)

      fireEvent.click(screen.getByRole('button', { name: /^done$/i }))
      expect(screen.getByRole('button', { name: /plank.*set 1.*undo/i })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('completes a time-based set when its timer runs out', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([timeDay])
      await renderAt('/workout/routine-9')

      expect(screen.queryByRole('checkbox', { name: /plank.*set 1/i })).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /plank.*set 1.*start/i }))
      act(() => vi.advanceTimersByTime(45_000))

      expect(screen.getByRole('button', { name: /plank.*set 1.*undo/i })).toBeInTheDocument()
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
      expect(screen.getAllByText('0:44')).toHaveLength(2)
      first.unmount()

      await renderAt('/workout/routine-9')
      expect(screen.getAllByText('0:44')).toHaveLength(2)

      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getAllByText('0:43')).toHaveLength(2)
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

    expect(screen.getByText('Rounds: 2 · Round duration: 3 min')).toBeInTheDocument()
    expect(screen.queryByText(/rest between/i)).not.toBeInTheDocument()
  })

  it('auto-completes a timed circuit round', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([circuitDay])
      await renderAt('/workout/routine-2')

      pressStart()
      act(() => vi.advanceTimersByTime(180_000))

      expect(screen.getByRole('checkbox', { name: /kettlebell swing.*round 1/i })).toBeChecked()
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

      expect(screen.getByRole('checkbox', { name: /plank.*set 1/i })).toBeChecked()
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

      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      finishWorkout()

      expect(screen.getByRole('heading', { name: /workout complete/i })).toBeInTheDocument()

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

  it('keeps an in-progress workout across reloads', async () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])

      const first = await renderAt('/workout/routine-1')
      fireEvent.change(screen.getByLabelText(/bench press.*set 1.*reps/i), {
        target: { value: '8' },
      })
      fireEvent.change(screen.getByLabelText(/bench press.*set 1.*weight/i), {
        target: { value: '45' },
      })
      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
      first.unmount()

      await renderAt('/workout/routine-1')

      expect(screen.getByRole('checkbox', { name: /bench press.*set 1/i })).toBeChecked()
      expect(screen.getByLabelText(/bench press.*set 1.*reps/i)).toHaveValue('8')
      expect(screen.getByLabelText(/bench press.*set 1.*weight/i)).toHaveValue('45')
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
        plan: null,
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
            target: { metric: 'reps', value: 10, weightKg: 40 },
            actual: { value: 10, weightKg: 40, rpe: null, durationSeconds: null },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/history')

    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('View exercises')).toBeInTheDocument()
    expect(screen.getAllByText('10 × 40 kg')).toHaveLength(1)
    expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
    expect(screen.getAllByText('42:00')).toHaveLength(2)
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
        plan: null,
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
            target: { metric: 'reps', value: 10, weightKg: 40 },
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
        plan: null,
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
            target: { metric: 'reps', value: 10, weightKg: 40 },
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
        plan: null,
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
            target: { metric: 'reps', value: 8, weightKg: 45 },
            actual: { value: 8, weightKg: 45, rpe: null, durationSeconds: null },
            completedAt: '2026-12-21T18:10:00.000Z',
          },
        ],
      },
    ])

    await renderAt('/progress')

    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Barbell bench press' })).toBeInTheDocument()
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /^barbell bench press, est\. 1rm/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('760 kg')).toBeInTheDocument()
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

  it('shows today’s plan on the home screen', async () => {
    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt('/routines')

    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByText('Upper / Lower')).toBeInTheDocument()
  })

  it('inspects a plan down to the exercises of each day', async () => {
    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt('/plans/plan-1')

    expect(screen.getByRole('heading', { name: 'Weekly schedule' })).toBeInTheDocument()
    expect(screen.queryByText('Bench press')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /push day/i }))

    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getByText('Sets: 2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open routine/i })).toHaveAttribute(
      'href',
      '/routines/routine-1',
    )
  })

  it('tags a workout started from a plan and keeps it in the draft', async () => {
    const weekday = isoWeekday(localDateKey(new Date()))

    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt(`/workout/${pushDay.id}?plan=plan-1&week=1&weekday=${weekday}`)

    expect(getActiveWorkout()?.plan).toMatchObject({
      planId: 'plan-1',
      weekIndex: 1,
      weekday,
    })

    fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
    finishWorkout()

    expect(loadSessions()[0]?.plan).toMatchObject({ planId: 'plan-1', weekIndex: 1, weekday })
  })

  it('credits a workout started ahead of its planned day', async () => {
    const weekday = isoWeekday(localDateKey(new Date()))

    saveRoutines([pushDay])
    savePlans([activePlan()])

    await renderAt(`/workout/${pushDay.id}?plan=plan-1&week=2&weekday=${weekday}`)

    expect(getActiveWorkout()?.plan).toMatchObject({
      planId: 'plan-1',
      weekIndex: 2,
      weekday,
    })
  })

  it('imports an AI plan source and saves the routines and the plan', async () => {
    const source = {
      planSourceVersion: 1,
      name: 'AI plan',
      days: [{ weekday: 1, routine: 'Full body' }],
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
    fireEvent.click(screen.getByRole('button', { name: /monday.*full body/i }))
    expect(screen.getByText('Bench press')).toBeInTheDocument()
    expect(screen.getByText('New routine')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'AI plan' })).toBeInTheDocument()
    expect(loadRoutines().map((routine) => routine.name)).toEqual(['Full body'])
    expect(loadPlans()[0]?.name).toBe('AI plan')
    expect(loadPlans()[0]?.days[0]?.routineId).toBe(loadRoutines()[0]?.id)
  })
})

describe('routines list and storage failures', () => {
  function named(id: string, name: string): Routine {
    return { ...pushDay, id, name }
  }

  it('moves focus to the neighbouring visible card when deleting while searching', async () => {
    const filler = Array.from({ length: 8 }, (_, index) => named(`f${index}`, `Filler ${index}`))
    saveRoutines([...filler, named('z1', 'Zeta one'), named('z2', 'Zeta two')])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await renderAt('/routines')

    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'zeta' },
    })
    fireEvent.click(screen.getByRole('button', { name: /more options · zeta one/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    confirm.mockRestore()

    const remaining = screen.getByRole('heading', { name: 'Zeta two' }).closest('li')
    expect(remaining).toHaveFocus()
  })

  it('shows one alert on every page when a routine cannot be stored', async () => {
    saveRoutines([pushDay, circuitDay])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    await renderAt('/routines')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    fireEvent.click(screen.getByRole('button', { name: /more options · circuit day/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await act(async () => {})
    confirm.mockRestore()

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
    fireEvent.click(screen.getByRole('button', { name: 'Add routine' }))
    await act(async () => {})

    expect(screen.queryByText('Added to your routines.')).not.toBeInTheDocument()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    vi.restoreAllMocks()
  })
})

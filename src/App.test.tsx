import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  type Routine,
} from './lib/routines'

function renderAt(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

const pushDay: Routine = {
  id: 'routine-1',
  name: 'Push day',
  description: '',
  blocks: [
    {
      id: 'block-1',
      kind: 'sets',
      exercise: {
        id: 'exercise-1',
        name: 'Bench press',
        description: 'Keep elbows at 45 degrees.',
        target: { metric: 'reps', value: 10, weightKg: 40 },
      },
      sets: 2,
      restSeconds: 0,
    },
  ],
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
          name: 'Kettlebell swing',
          description: '',
          target: { metric: 'reps', value: 15, weightKg: 16 },
        },
        {
          id: 'exercise-3',
          name: 'Plank',
          description: '',
          target: { metric: 'time', value: 30, weightKg: null },
        },
      ],
      rounds: 2,
      restBetweenExercisesSeconds: 0,
      restBetweenRoundsSeconds: 0,
    },
  ],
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
          name: 'Burpee',
          description: '',
          target: { metric: 'reps', value: 10, weightKg: null },
        },
      ],
      durationSeconds: 600,
    },
  ],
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
          name: 'Burpee',
          description: '',
          target: { metric: 'reps', value: 10, weightKg: null },
        },
        {
          id: 'emom-exercise-2',
          name: 'Squat',
          description: '',
          target: { metric: 'reps', value: 15, weightKg: 20 },
        },
      ],
      rounds: 2,
      everySeconds: 60,
    },
  ],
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
          name: 'Thruster',
          description: '',
          target: { metric: 'reps', value: 10, weightKg: 20 },
        },
      ],
      scheme: [2, 1],
    },
  ],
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
          name: 'Burpee',
          description: '',
          target: { metric: 'reps', value: 10, weightKg: null },
        },
      ],
      rounds: 2,
      timeCapSeconds: 600,
    },
  ],
  createdAt: '2026-01-07T00:00:00.000Z',
  updatedAt: '2026-01-07T00:00:00.000Z',
}

describe('App', () => {
  it('renders the routines home with an empty state', () => {
    renderAt()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/your routines/i)
    expect(screen.getByRole('heading', { name: /no routines yet/i })).toBeInTheDocument()
  })

  it('renders a not-found page for unknown routes', () => {
    renderAt('/missing')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/screen not found/i)
  })

  it('switches the interface language', async () => {
    renderAt()

    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), {
      target: { value: 'es' },
    })

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/tus rutinas/i)
  })

  it('creates a routine from the editor', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Leg day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(screen.getByRole('heading', { name: 'Leg day' })).toBeInTheDocument()

    const firstBlock = loadRoutines()[0]?.blocks[0]
    expect(firstBlock?.kind === 'sets' ? firstBlock.exercise.name : null).toBe('Squat')
  })

  it('reorders exercises in the editor', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Leg day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    fireEvent.click(screen.getByRole('button', { name: /add exercise/i }))

    const nameInputs = screen.getAllByLabelText('Exercise name')
    fireEvent.change(nameInputs[1], { target: { value: 'Bench' } })

    fireEvent.click(screen.getAllByRole('button', { name: /move up/i })[1])
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(
      loadRoutines()[0]?.blocks.map((block) => (block.kind === 'sets' ? block.exercise.name : '')),
    ).toEqual(['Bench', 'Squat'])
  })

  it('creates a circuit block', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Full body' } })
    fireEvent.click(screen.getByRole('button', { name: /add circuit/i }))

    const nameInputs = screen.getAllByLabelText('Exercise name')
    expect(nameInputs).toHaveLength(2)

    fireEvent.change(nameInputs[0], { target: { value: 'Swing' } })
    fireEvent.change(nameInputs[1], { target: { value: 'Burpee' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    const saved = loadRoutines()[0]
    expect(saved?.blocks.map((block) => block.kind)).toEqual(['sets', 'circuit'])

    const circuit = saved?.blocks[1]
    expect(circuit?.kind === 'circuit' ? circuit.exercises[0]?.name : null).toBe('Burpee')
  })

  it('runs a circuit workout', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([circuitDay])
      renderAt('/workout/routine-2')

      expect(screen.getByRole('heading', { name: 'Circuit' })).toBeInTheDocument()
      expect(screen.getByText('Round 1')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('checkbox', { name: /kettlebell swing.*round 1/i }))
      expect(screen.getByText('1 / 4 sets')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]).toMatchObject({
        exerciseName: 'Kettlebell swing',
        roundIndex: 0,
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('creates an interval block', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Track day' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    fireEvent.click(screen.getByRole('button', { name: /add interval/i }))
    fireEvent.change(screen.getByLabelText('Interval name'), {
      target: { value: '400 m repeats' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(loadRoutines()[0]?.blocks.map((block) => block.kind)).toEqual(['sets', 'interval'])
  })

  it('runs an interval workout with a work timer', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([intervalDay])
      renderAt('/workout/routine-3')

      expect(screen.getByRole('heading', { name: '400 m repeats' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Start' }))
      act(() => vi.advanceTimersByTime(1000))
      expect(screen.getByText('0:59')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('checkbox', { name: /400 m repeats.*round 1/i }))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))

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

  it('creates an AMRAP block', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Conditioning' } })
    fireEvent.change(screen.getByLabelText('Exercise name'), { target: { value: 'Squat' } })
    fireEvent.click(screen.getByRole('button', { name: /add amrap/i }))

    const nameInputs = screen.getAllByLabelText('Exercise name')
    fireEvent.change(nameInputs[1], { target: { value: 'Burpee' } })
    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    expect(loadRoutines()[0]?.blocks.map((block) => block.kind)).toEqual(['sets', 'amrap'])
  })

  it('counts AMRAP rounds', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([amrapDay])
      renderAt('/workout/routine-4')

      expect(screen.getByText('Rounds: 0')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      fireEvent.click(screen.getByRole('button', { name: /complete round/i }))
      expect(screen.getByText('Rounds: 2')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /undo/i }))
      expect(screen.getByText('Rounds: 1')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))
      expect(loadSessions()[0]?.items).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('tracks EMOM rounds', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([emomDay])
      renderAt('/workout/routine-5')

      expect(screen.getByText('0 / 2')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('checkbox', { name: /emom.*round 1/i }))
      expect(screen.getByText('1 / 2')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))
      expect(loadSessions()[0]?.items).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs a ladder workout with per-round targets', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([ladderDay])
      renderAt('/workout/routine-6')

      expect(screen.getByText('2 · 1')).toBeInTheDocument()
      expect(screen.getByLabelText(/thruster.*round 1.*reps/i)).toHaveValue(2)
      expect(screen.getByLabelText(/thruster.*round 2.*reps/i)).toHaveValue(1)

      fireEvent.click(screen.getByRole('checkbox', { name: /thruster.*round 1/i }))
      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))

      expect(loadSessions()[0]?.items[0]?.target.value).toBe(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs a for-time workout with a time cap', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([forTimeDay])
      renderAt('/workout/routine-7')

      expect(screen.getByText(/time cap/i)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('checkbox', { name: /burpee.*round 1/i }))
      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]?.roundIndex).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it('picks an exercise from the catalog', () => {
    renderAt('/routines/new')

    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Push day' } })
    fireEvent.click(screen.getByRole('button', { name: /choose from catalog/i }))
    fireEvent.change(screen.getByRole('searchbox', { name: /search exercises/i }), {
      target: { value: 'bench' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^bench press/i }))

    expect(screen.getByLabelText('Exercise name')).toHaveValue('Bench press')
    expect(screen.getByLabelText('Details (optional)')).toHaveValue(
      'Barbell press from a flat bench, targeting the chest and triceps.',
    )
    expect(screen.getByLabelText('Reps')).toHaveValue(10)

    fireEvent.click(screen.getByRole('button', { name: /save routine/i }))

    const block = loadRoutines()[0]?.blocks[0]
    expect(block?.kind === 'sets' ? block.exercise.name : null).toBe('Bench press')
  })

  it('reveals exercise details on demand', () => {
    saveRoutines([pushDay])
    renderAt('/workout/routine-1')

    expect(screen.getByText('Keep elbows at 45 degrees.')).toBeInTheDocument()

    const toggle = screen.getByRole('button', { name: /details/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)

    expect(screen.getByRole('button', { name: /hide details/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('runs a workout and saves the session', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])
      renderAt('/workout/routine-1')

      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /finish workout/i }))

      expect(screen.getByRole('heading', { name: /workout complete/i })).toBeInTheDocument()

      const session = loadSessions()[0]
      expect(session?.items).toHaveLength(1)
      expect(session?.items[0]).toMatchObject({
        exerciseName: 'Bench press',
        actual: { value: 10, weightKg: 40 },
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps an in-progress workout across reloads', () => {
    vi.useFakeTimers()

    try {
      saveRoutines([pushDay])

      const first = renderAt('/workout/routine-1')
      fireEvent.change(screen.getByLabelText(/bench press.*set 1.*reps/i), {
        target: { value: '8' },
      })
      fireEvent.change(screen.getByLabelText(/bench press.*set 1.*weight/i), {
        target: { value: '45' },
      })
      fireEvent.click(screen.getByRole('checkbox', { name: /bench press.*set 1/i }))
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
      first.unmount()

      renderAt('/workout/routine-1')

      expect(screen.getByRole('checkbox', { name: /bench press.*set 1/i })).toBeChecked()
      expect(screen.getByLabelText(/bench press.*set 1.*reps/i)).toHaveValue(8)
      expect(screen.getByLabelText(/bench press.*set 1.*weight/i)).toHaveValue(45)
      expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
      expect(screen.getByText('Resumed')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('lists past sessions with set details', () => {
    saveSessions([
      {
        id: 'session-1',
        routineId: 'routine-1',
        routineName: 'Push day',
        startedAt: '2026-12-20T18:00:00.000Z',
        finishedAt: '2026-12-20T18:42:00.000Z',
        durationSeconds: 2520,
        prescription: pushDay.blocks,
        items: [
          {
            blockId: 'block-1',
            exerciseName: 'Bench press',
            roundIndex: 0,
            setIndex: 0,
            target: { metric: 'reps', value: 10, weightKg: 40 },
            actual: { value: 10, weightKg: 40 },
            completedAt: '2026-12-20T18:10:00.000Z',
          },
        ],
      },
    ])

    renderAt('/history')

    expect(screen.getByRole('heading', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.getByText('View exercises')).toBeInTheDocument()
    expect(screen.getAllByText('10 × 40 kg')).toHaveLength(1)
    expect(screen.getByText('1 / 2 sets')).toBeInTheDocument()
    expect(screen.getByText('42:00')).toBeInTheDocument()
  })
})

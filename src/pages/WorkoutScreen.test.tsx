import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import App from '@/App'
import { loadActiveWorkoutDraft } from '@/lib/activeWorkout'
import {
  appendSession,
  loadRoutines,
  loadSessions,
  saveRoutines,
  type Routine,
  type RoutineBlock,
} from '@/lib/routines'
import { buildSession, initialEntries } from '@/lib/workout'

await import('@/pages/WorkoutPage')

function routine(id: string, blocks: RoutineBlock[]): Routine {
  return {
    id,
    name: id,
    description: '',
    blocks,
    libraryId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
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
const entry = (index: number) => loadActiveWorkoutDraft()?.entries.squat?.[index]
const now = () => within(screen.getByRole('region', { name: 'Now' }))

let confirm: MockInstance<typeof window.confirm>

beforeEach(() => {
  vi.useFakeTimers()
  confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  saveRoutines([strength, conditioning])
})

afterEach(() => {
  confirm.mockRestore()
  vi.useRealTimers()
})

describe('logging from the Now card', () => {
  it('logs the reps and weight shown, as edited there', async () => {
    await open('/workout/strength')

    click('Now · Reps · Less')
    click('Now · Weight (kg) · More')
    expect(screen.getByLabelText('Now · Weight (kg)')).toHaveValue('62.5')
    click('Done')

    expect(entry(0)).toMatchObject({ done: true, value: 4, weightKg: 62.5 })
  })

  it('takes a double tap as one set and offers to undo or correct it', async () => {
    await open('/workout/strength')

    click('Done')
    click('Done')
    expect(entry(1)?.done).toBe(false)

    click('Last set · Edit')
    fireEvent.change(screen.getByLabelText('Last set · Reps'), { target: { value: '3' } })
    expect(entry(0)?.value).toBe(3)

    click('Set logged · Undo')
    expect(entry(0)?.done).toBe(false)
    expect(screen.queryByRole('region', { name: 'Rest' })).not.toBeInTheDocument()
  })

  it('announces the rest once and keeps focus when it is skipped', async () => {
    await open('/workout/strength')
    click('Done')

    expect(screen.getByRole('status')).toHaveTextContent('Rest, 2 min')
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
    click('Done')

    expect(now().getByText('AMRAP')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    click('Finish workout')
    expect(confirm).toHaveBeenCalledWith('The AMRAP has not been run. Finish anyway?')
  })

  it('logs rounds from the main button and ends with its clock', async () => {
    await open('/workout/conditioning')
    click('Done')

    click('Complete round')
    expect(now().getByText('Rounds: 1')).toBeInTheDocument()
    fireEvent.click(now().getByRole('button', { name: 'Start' }))
    advance(300_000)

    expect(now().getByText('All sets done')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
  })
})

describe('loads', () => {
  it('shows last time, applies it on request and can save it to the routine', async () => {
    const entries = initialEntries(strength)
    entries.squat = (entries.squat ?? []).map((set) => ({ ...set, done: true, weightKg: 80 }))
    appendSession(
      buildSession({
        routine: strength,
        entries,
        startedAt: Date.now(),
        plan: null,
        language: 'en',
      }),
    )
    await open('/workout/strength')

    expect(screen.getByLabelText('Now · Weight (kg)')).toHaveValue('60')
    click('Use last time · Squat')
    expect(screen.getByLabelText('Now · Weight (kg)')).toHaveValue('80')

    click('Done')
    advance(600)
    click('Finish workout')
    expect(loadSessions()).toHaveLength(2)
    click('Save new loads to the routine')

    const block = loadRoutines()[0]?.blocks[0]
    expect(block?.kind === 'sets' ? block.exercise.target.weightKg : null).toBe(80)
  })
})

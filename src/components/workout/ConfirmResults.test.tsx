import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createFormat } from '@/lib/blockHelpers'
import type { PerformedItem, WorkoutSession } from '@/lib/routines'
import { ConfirmResults } from './ConfirmResults'

const exercise = createExercise({
  id: 'e',
  ref: { source: 'custom', name: 'Squat', description: '' },
})
const block = createBlock(createFormat('timed'), { id: 'b', exercises: [exercise] })

const item = (setIndex: number, value: number | null): PerformedItem => ({
  blockId: 'b',
  exerciseName: 'Squat',
  catalogId: null,
  roundIndex: setIndex,
  setIndex,
  side: null,
  target: { metric: 'reps', value: null, weightKg: null, rpe: null },
  actual: { value, weightKg: null, rpe: null, durationSeconds: null },
  completedAt: '2026-01-01T10:00:00.000Z',
  confirmed: false,
})

const session: WorkoutSession = {
  id: 's',
  routineId: 'r',
  routineName: 'Timed',
  startedAt: '2026-01-01T10:00:00.000Z',
  finishedAt: '2026-01-01T10:10:00.000Z',
  durationSeconds: 600,
  prescription: [block],
  items: [item(0, 10), item(1, null)],
  plan: null,
  notes: '',
}

function Page() {
  const [current, setCurrent] = useState(session)
  return (
    <>
      <ConfirmResults session={current} language="en" onChange={setCurrent} />
      <p data-testid="confirmed">{current.items.map((entry) => String(entry.confirmed)).join()}</p>
    </>
  )
}

describe('ConfirmResults', () => {
  it('does not take a set without a number as confirmed until it is given', () => {
    render(<Page />)

    fireEvent.click(screen.getByRole('button', { name: 'All as planned' }))
    expect(screen.getByTestId('confirmed')).toHaveTextContent('true,false')
    expect(screen.queryByText('Results confirmed')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Squat · Edit' }))
    fireEvent.change(screen.getByLabelText('Squat 2 · Reps'), { target: { value: '8' } })
    expect(screen.getByTestId('confirmed')).toHaveTextContent('true,true')
    fireEvent.click(screen.getByRole('button', { name: 'Squat · Close' }))
    expect(screen.getByText('Results confirmed')).toBeInTheDocument()
  })
})

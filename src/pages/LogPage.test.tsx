import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_TARGET_VALUE, MAX_WEIGHT_KG } from '@/lib/limits'
import { loadLoggedResults, saveLoggedResults, type LoggedResult } from '@/lib/loggedResults'
import { LogPage } from './LogPage'
import { answerQuestion } from '@/test/question'

function renderPage() {
  return render(
    <MemoryRouter>
      <LogPage />
    </MemoryRouter>,
  )
}

const savedResult: LoggedResult = {
  id: 'result-1',
  exerciseName: 'Pull-up',
  catalogId: 'pull-up',
  metric: 'reps',
  sets: [{ value: 8, weightKg: null }],
  performedAt: '2026-01-02T10:00:00.000Z',
  createdAt: '2026-01-02T10:05:00.000Z',
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('LogPage', () => {
  it('saves a result and lists it', () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Exercise'), { target: { value: 'Pull-up' } })
    fireEvent.change(screen.getByLabelText('Set 1 · Reps'), { target: { value: '8' } })
    fireEvent.change(screen.getByLabelText('Set 1 · Weight (kg)'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save result' }))

    expect(loadLoggedResults()).toHaveLength(1)
    expect(loadLoggedResults()[0]).toMatchObject({
      exerciseName: 'Pull-up',
      catalogId: 'pull-up',
      metric: 'reps',
      sets: [{ value: 8, weightKg: 10 }],
    })
    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument()
    expect(screen.getByText('Result saved.')).toBeInTheDocument()
  })

  it('adds and removes set rows', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Add set' }))
    expect(screen.getByLabelText('Set 2 · Reps')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Remove set 1' }))
    expect(screen.queryByLabelText('Set 2 · Reps')).not.toBeInTheDocument()
  })

  it('deletes a logged result after confirming', () => {
    saveLoggedResults([savedResult])
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Delete Pull-up result' }))
    answerQuestion('Delete result')

    expect(loadLoggedResults()).toEqual([])
    expect(screen.queryByRole('heading', { name: 'Pull-up' })).not.toBeInTheDocument()
  })

  it('keeps a result when deletion is cancelled', () => {
    saveLoggedResults([savedResult])
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Delete Pull-up result' }))
    answerQuestion('Keep it')

    expect(loadLoggedResults()).toEqual([savedResult])
  })

  it('keeps a result logged with 1e999 and caps oversized values', () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Exercise'), { target: { value: 'Pull-up' } })
    fireEvent.change(screen.getByLabelText('Set 1 · Reps'), { target: { value: '1e999' } })
    fireEvent.change(screen.getByLabelText('Set 1 · Weight (kg)'), { target: { value: '1e9' } })
    fireEvent.change(screen.getByLabelText('Set 1 · Reps'), { target: { value: '99999999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save result' }))

    expect(loadLoggedResults()).toHaveLength(1)
    expect(loadLoggedResults()[0]?.sets[0]).toEqual({
      value: MAX_TARGET_VALUE,
      weightKg: MAX_WEIGHT_KG,
    })
  })
})

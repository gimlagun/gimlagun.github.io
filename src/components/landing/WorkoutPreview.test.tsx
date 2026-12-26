import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { WorkoutPreview } from './WorkoutPreview'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

function wait(seconds: number) {
  act(() => {
    vi.advanceTimersByTime(seconds * 1000)
  })
}

it('goes from work to a rest that shows what comes next, and on to it', () => {
  render(<WorkoutPreview />)
  expect(screen.getByText('0:10')).toBeInTheDocument()

  wait(10)
  expect(screen.getByText('Rest')).toBeInTheDocument()
  expect(screen.getByText('0:05')).toBeInTheDocument()
  expect(screen.getByText(/^Next: push-up/i)).toBeInTheDocument()

  wait(5)
  expect(screen.getByText('Now')).toBeInTheDocument()
  expect(screen.getByText('0:10')).toBeInTheDocument()
})

it('holds the clock while paused', () => {
  render(<WorkoutPreview />)
  wait(3)
  fireEvent.click(screen.getByRole('button', { name: 'Pause the example' }))
  wait(5)
  expect(screen.getByText('0:07')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Play the example' }))
  wait(1)
  expect(screen.getByText('0:06')).toBeInTheDocument()
})

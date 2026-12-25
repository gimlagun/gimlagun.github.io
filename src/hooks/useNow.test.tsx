import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TrainingBar } from '@/components/workout/TrainingBar'
import { subscribeNow } from '@/lib/nowClock'
import { useHoldClocks, useNow } from './useNow'

vi.mock('@/lib/nowClock', async (original) => {
  const clock = await original<typeof import('@/lib/nowClock')>()
  return { ...clock, subscribeNow: vi.fn(clock.subscribeNow) }
})

function Clock() {
  return <p data-testid="clock">{useNow()}</p>
}

function LoadingPage() {
  useHoldClocks()
  return null
}

const shown = () => Number(screen.getByTestId('clock').textContent)
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(10_000)
})

afterEach(() => vi.useRealTimers())

it('holds the clocks on screen while a page loads, and then catches up', () => {
  const { rerender } = render(<Clock />)
  wait(1000)
  expect(shown()).toBe(11_000)

  rerender(
    <>
      <Clock />
      <LoadingPage />
    </>,
  )
  const held = shown()
  wait(1000)
  expect(shown()).toBe(held)

  rerender(<Clock />)
  wait(250)
  expect(shown()).toBe(Date.now())
})

it('runs no clock for the training bar without a workout', () => {
  vi.mocked(subscribeNow).mockClear()
  render(
    <MemoryRouter>
      <TrainingBar />
    </MemoryRouter>,
  )
  expect(subscribeNow).not.toHaveBeenCalled()
})

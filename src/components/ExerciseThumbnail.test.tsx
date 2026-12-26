import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ExerciseThumbnail } from './ExerciseThumbnail'

vi.unmock('@/components/ExerciseThumbnail')

afterEach(() => {
  vi.unstubAllGlobals()
})

it(
  'draws the figure once it comes near the screen, and keeps it',
  { timeout: 15_000 },
  async () => {
    let report: (isIntersecting: boolean) => void = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          report = (isIntersecting) => callback([{ isIntersecting }])
        }
        observe() {}
        disconnect() {}
      },
    )
    const { container } = render(<ExerciseThumbnail catalogId="push-up" />)
    expect(container.querySelector('svg')).toBeNull()

    // Loaded beforehand, so that the test does not wait for a large chunk.
    await import('./ExerciseFigure')
    await act(async () => report(true))
    expect(container.querySelector('svg')).not.toBeNull()

    act(() => report(false))
    expect(container.querySelector('svg')).not.toBeNull()
    // The card already names the exercise.
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  },
)

import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AwayNotice } from './AwayNotice'

describe('AwayNotice', () => {
  const onUndo = vi.fn()
  const onDismiss = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    onUndo.mockClear()
    onDismiss.mockClear()
    render(<AwayNotice sets={2} onUndo={onUndo} onDismiss={onDismiss} />)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function drag(x: number, y = 0) {
    const message = screen.getByText('Sets logged while you were away: 2')
    // jsdom has no PointerEvent, and without it the coordinates get lost.
    const send = (type: string, share: number) =>
      fireEvent(
        message,
        new MouseEvent(type, {
          bubbles: true,
          clientX: 200 + x * share,
          clientY: 100 + y * share,
        }),
      )
    send('pointerdown', 0)
    send('pointermove', 0.5)
    send('pointermove', 1)
    send('pointerup', 1)
    act(() => vi.advanceTimersByTime(500))
  }

  it.each([120, -120])('is swept out to either side (%i px)', (x) => {
    drag(x)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onUndo).not.toHaveBeenCalled()
  })

  it('comes back after a short drag, and ignores one up or down', () => {
    drag(40)
    drag(90, 200)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('can also be closed or undone with a button', () => {
    fireEvent.click(screen.getByRole('button', { name: /· Close$/ }))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /· Undo$/ }))
    expect(onUndo).toHaveBeenCalledTimes(1)
  })
})

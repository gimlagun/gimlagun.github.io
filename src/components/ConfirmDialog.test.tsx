import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useConfirm } from '@/hooks/useConfirm'
import { answerQuestion, askedQuestion } from '@/test/question'

function Page({ onConfirm }: { onConfirm: () => void }) {
  const { ask, confirmDialog } = useConfirm()
  return (
    <>
      <button
        type="button"
        onClick={() =>
          ask({ message: 'Delete it?', confirm: 'Delete plan', keep: 'Keep it', onConfirm })
        }
      >
        Ask
      </button>
      {confirmDialog}
    </>
  )
}

function open() {
  const onConfirm = vi.fn()
  render(<Page onConfirm={onConfirm} />)
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
  return onConfirm
}

describe('useConfirm', () => {
  it('asks with the name of the action, and does it once', () => {
    const onConfirm = open()
    expect(screen.getByRole('alertdialog', { name: 'Delete it?' })).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    answerQuestion('Delete plan')
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(askedQuestion()).toBeNull()
  })

  it.each([
    ['the other button', () => answerQuestion('Keep it')],
    ['the backdrop', () => fireEvent.click(screen.getByRole('alertdialog'))],
    // What the browser sends after Escape.
    ['Escape', () => fireEvent(screen.getByRole('alertdialog'), new Event('close'))],
  ])('does nothing after %s, and can ask again', (_, leave) => {
    const onConfirm = open()
    leave()
    expect(askedQuestion()).toBeNull()
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(askedQuestion()).toBe('Delete it?')
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FeedbackPage } from './FeedbackPage'

function renderPage() {
  return render(<FeedbackPage />)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FeedbackPage', () => {
  it('opens a prefilled GitHub issue with the written feedback', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    renderPage()

    fireEvent.click(screen.getByLabelText('Idea'))
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Timer sound' } })
    fireEvent.change(screen.getByLabelText('Details'), {
      target: { value: 'A different beep for rest end.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continue on GitHub' }))

    expect(open).toHaveBeenCalledTimes(1)
    const url = String(open.mock.calls[0]?.[0])
    const params = new URL(url).searchParams
    expect(params.get('title')).toBe('Timer sound')
    expect(params.get('labels')).toBe('enhancement')
    expect(params.get('body')).toContain('A different beep for rest end.')
    expect(params.get('body')).toContain('Language: en')
    expect(screen.getByRole('link', { name: 'Open it again' })).toHaveAttribute('href', url)
  })

  it('leaves the technical context out when the checkbox is cleared', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    renderPage()

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText('Details'), { target: { value: 'B' } })
    fireEvent.click(screen.getByLabelText(/include technical details/i))
    fireEvent.click(screen.getByRole('button', { name: 'Continue on GitHub' }))

    const params = new URL(String(open.mock.calls[0]?.[0])).searchParams
    expect(params.get('body')).toBe('B')
  })

  it('keeps the submit action disabled until title and details are written', () => {
    renderPage()

    expect(screen.getByRole('button', { name: 'Continue on GitHub' })).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'A' } })
    expect(screen.getByRole('button', { name: 'Continue on GitHub' })).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Details'), { target: { value: 'B' } })
    expect(screen.getByRole('button', { name: 'Continue on GitHub' })).toBeEnabled()
  })
})

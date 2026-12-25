import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { LibraryPage } from './LibraryPage'

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <LibraryPage />
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('LibraryPage', () => {
  it('searches routines by name and by tag', () => {
    renderPage()
    const search = screen.getByRole('searchbox', { name: /search routines/i })

    fireEvent.change(search, { target: { value: 'push' } })
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Leg day' })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'kettlebell' } })
    expect(screen.getByRole('link', { name: 'Kettlebell basics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Every four minutes' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'quick' } })
    expect(screen.getByRole('link', { name: 'Arms express' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  // It draws the whole library several times.
  it('combines several filters', { timeout: 15_000 }, () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))

    // Several values of one facet widen the match...
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    expect(screen.getByRole('link', { name: 'Core basics' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Intermediate' }))
    expect(screen.getByRole('link', { name: 'Core basics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    expect(screen.queryByRole('link', { name: 'Core basics' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()

    // ...while different facets narrow it together.
    fireEvent.click(screen.getByRole('button', { name: 'Climbing' }))
    expect(screen.getByRole('link', { name: 'Pull day' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  it('clears every filter at once', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'mobility' },
    })
    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))

    expect(screen.getByRole('button', { name: 'Beginner' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('searchbox', { name: /search routines/i })).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', () => {
    renderPage()

    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'zzz' },
    })

    expect(screen.getByText(/no routines match/i)).toBeInTheDocument()
  })
})

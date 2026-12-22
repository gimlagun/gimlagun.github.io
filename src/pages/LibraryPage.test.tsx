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
    expect(screen.getByRole('link', { name: 'Functional circuit' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '3-minute superset' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  it('filters routines by level', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))

    expect(screen.getByRole('link', { name: 'Mobility flow' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', () => {
    renderPage()

    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'zzz' },
    })

    expect(screen.getByText(/no routines match/i)).toBeInTheDocument()
  })
})

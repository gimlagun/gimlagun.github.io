import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppErrorBoundary } from './AppErrorBoundary'

function Broken(): never {
  throw new Error('broken block')
}

function renderBoundary() {
  return render(
    <MemoryRouter initialEntries={['/broken']}>
      <AppErrorBoundary>
        <Routes>
          <Route path="/broken" element={<Broken />} />
          <Route path="/data" element={<p>data page</p>} />
        </Routes>
      </AppErrorBoundary>
    </MemoryRouter>,
  )
}

describe('AppErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows the recovery screen instead of a blank app', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderBoundary()

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i)
    expect(screen.getByRole('button', { name: /reload/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /download my data/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /data & backup/i })).toBeInTheDocument()
  })

  it('recovers when navigating to another route', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    renderBoundary()

    fireEvent.click(screen.getByRole('link', { name: /data & backup/i }))

    expect(screen.getByText('data page')).toBeInTheDocument()
  })
})

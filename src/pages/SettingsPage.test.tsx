import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { updateProfile } from '@/lib/profile'
import { readReadySeconds } from '@/lib/readySeconds'
import { readWeightUnit } from '@/lib/units'
import { SettingsPage } from './SettingsPage'

function renderPage() {
  return render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  )
}

describe('the install row of SettingsPage', () => {
  const row = () => screen.queryByRole('link', { name: /^Install app/ })
  afterEach(() => vi.restoreAllMocks())

  it('is there whatever the browser offers', () => {
    renderPage()
    expect(row()).toHaveAttribute('href', '/install')
  })

  it('is not in the installed app', () => {
    const matchMedia = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...matchMedia(query),
      matches: query.includes('standalone'),
    }))
    renderPage()
    expect(row()).not.toBeInTheDocument()
  })
})

describe('SettingsPage', () => {
  const profileLink = () => screen.getByRole('link', { name: /^Your profile/ })

  it('invites to fill in the profile, then says what it holds', () => {
    renderPage()
    expect(profileLink()).toHaveAttribute('href', '/profile')
    expect(profileLink()).toHaveTextContent('Optional. New routines and plans start from it.')

    updateProfile({ birthYear: 1990, bodyWeightKg: 72.5 })
    act(() => notifyDataReplaced())
    expect(profileLink()).toHaveTextContent('Birth year: 1990 · 72.5 kg')

    updateProfile({ experience: 'intermediate', balance: true })
    act(() => notifyDataReplaced())
    expect(profileLink()).toHaveTextContent('Intermediate · balance work')
  })

  it('does not name a level or equipment that was not answered', () => {
    updateProfile({ easeOn: ['knees'] })
    renderPage()

    expect(profileLink()).toHaveTextContent(/knees/)
    expect(profileLink()).not.toHaveTextContent(/Beginner|equipment/i)
  })

  it('changes the weight unit', () => {
    renderPage()
    expect(screen.getByRole('radio', { name: 'kg' })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: 'lb' }))
    expect(readWeightUnit()).toBe('lb')
    expect(screen.getByRole('radio', { name: 'lb' })).toBeChecked()
  })
})

describe('SettingsPage time to get into position', () => {
  it('shows the current value and keeps the one picked', () => {
    renderPage()
    const select = screen.getByRole('combobox', { name: /Time to get into position/ })
    expect(select).toHaveValue('10')
    expect(screen.getByText(/Counts down after you press Start/)).toBeInTheDocument()

    fireEvent.change(select, { target: { value: '0' } })
    expect(readReadySeconds()).toBe(0)
    expect(screen.getByRole('option', { name: 'Off' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '30 s' })).toBeInTheDocument()
  })
})

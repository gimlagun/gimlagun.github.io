import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

function dispatchInstallPrompt(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  }
  event.prompt = vi.fn().mockResolvedValue(undefined)
  event.userChoice = Promise.resolve({ outcome, platform: 'web' })
  window.dispatchEvent(event)
  return event
}

describe('SettingsPage install button', () => {
  beforeEach(() => {
    // Drop any prompt captured by another test, as a real install would.
    window.dispatchEvent(new Event('appinstalled'))
  })

  it('is hidden when the browser did not offer an install', () => {
    renderPage()
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument()
  })

  it('opens the browser install dialog and goes away afterwards', async () => {
    const event = dispatchInstallPrompt()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Install' }))

    expect(event.prompt).toHaveBeenCalledTimes(1)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument(),
    )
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

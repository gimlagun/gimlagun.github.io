import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { loadProfile, updateProfile } from '@/lib/profile'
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

describe('SettingsPage profile', () => {
  const button = (name: string) => screen.getByRole('button', { name })

  it('starts with nothing selected', () => {
    renderPage()

    for (const name of ['Beginner', 'None', 'Home', 'Full gym', 'Knees']) {
      expect(button(name)).toHaveAttribute('aria-pressed', 'false')
    }
    expect(screen.queryByRole('button', { name: 'Clear profile' })).not.toBeInTheDocument()
  })

  it('saves each answer at once and keeps it', () => {
    const { unmount } = renderPage()
    fireEvent.click(button('Intermediate'))
    fireEvent.click(button('Home'))
    fireEvent.click(button('Knees'))

    expect(loadProfile()).toMatchObject({ experience: 'intermediate', easeOn: ['knees'] })
    unmount()
    renderPage()
    expect(button('Intermediate')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Home')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Knees')).toHaveAttribute('aria-pressed', 'true')
  })

  it('unsets the level when pressed again', () => {
    renderPage()
    fireEvent.click(button('Home'))
    fireEvent.click(button('Advanced'))
    fireEvent.click(button('Advanced'))

    expect(button('Advanced')).toHaveAttribute('aria-pressed', 'false')
    expect(loadProfile()?.experience).toBeNull()
  })

  it('clears the profile and keeps focus on the card', () => {
    renderPage()
    fireEvent.click(button('Beginner'))
    fireEvent.click(button('Clear profile'))

    expect(loadProfile()).toBeNull()
    expect(button('Beginner')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { name: 'Your profile' })).toHaveFocus()
  })
})

describe('SettingsPage profile numbers', () => {
  const field = (name: string | RegExp) => screen.getByRole('textbox', { name })
  const type = (input: HTMLElement, value: string) => {
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value } })
  }
  const unit = (value: 'kg' | 'lb') =>
    fireEvent.change(document.getElementById('weight-unit') as HTMLElement, { target: { value } })

  it('saves the balance checkbox, also when unticked', () => {
    renderPage()
    const box = screen.getByRole('checkbox', { name: 'Include balance work' })

    fireEvent.click(box)
    expect(loadProfile()?.balance).toBe(true)
    fireEvent.click(box)
    expect(loadProfile()?.balance).toBe(false)
  })

  it('saves a number on blur or Enter, not while typing', () => {
    renderPage()
    type(field('Birth year'), '195')
    expect(loadProfile()).toBeNull()

    type(field('Birth year'), '1990')
    fireEvent.blur(field('Birth year'))
    expect(loadProfile()?.birthYear).toBe(1990)

    type(field('Body weight (kg)'), '72,5')
    fireEvent.keyDown(field('Body weight (kg)'), { key: 'Enter' })
    expect(loadProfile()?.bodyWeightKg).toBe(72.5)

    type(field('Body weight (kg)'), '')
    fireEvent.blur(field('Body weight (kg)'))
    expect(loadProfile()?.bodyWeightKg).toBeNull()
  })

  it('keeps an out of range text and stores nothing', () => {
    renderPage()
    type(field('Birth year'), '195')
    fireEvent.blur(field('Birth year'))

    expect(field('Birth year')).toHaveValue('195')
    expect(field('Birth year')).toHaveAccessibleDescription(/Enter a year from 1900/)
    expect(loadProfile()).toBeNull()
  })

  it('switches balance and no jumping on from 65, and says so', () => {
    renderPage()
    type(field('Birth year'), '1950')
    fireEvent.blur(field('Birth year'))

    expect(loadProfile()).toMatchObject({ balance: true, easeOn: ['jumping'] })
    expect(screen.getByText(/^Added balance work and no jumping/)).toHaveAttribute('role', 'status')
  })

  it('follows the unit without changing the stored weight', () => {
    updateProfile({ bodyWeightKg: 72.57 })
    renderPage()

    unit('lb')
    expect(field('Body weight (lb)')).toHaveValue('160')
    fireEvent.focus(field('Body weight (lb)'))
    fireEvent.blur(field('Body weight (lb)'))
    type(field('Body weight (lb)'), '160')
    fireEvent.blur(field('Body weight (lb)'))
    unit('kg')

    expect(field('Body weight (kg)')).toHaveValue('72.57')
    expect(loadProfile()?.bodyWeightKg).toBe(72.57)
  })

  it('refreshes after a sync and after Clear profile', () => {
    updateProfile({ birthYear: 1990 })
    renderPage()

    updateProfile({ birthYear: 1980 })
    act(() => notifyDataReplaced())
    expect(field('Birth year')).toHaveValue('1980')

    fireEvent.click(screen.getByRole('button', { name: 'Clear profile' }))
    expect(field('Birth year')).toHaveValue('')
  })
})

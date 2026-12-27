import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadProfile } from '@/lib/profile'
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

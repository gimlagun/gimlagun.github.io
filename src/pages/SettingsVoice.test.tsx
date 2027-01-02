import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { readVoiceEnabled } from '@/lib/voice'
import { SettingsPage } from './SettingsPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('has the Basque voice on, says when its download fails, and what it weighs when off', async () => {
  const fetch = vi.fn().mockRejectedValue(new TypeError('offline'))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'running'
    },
  )
  await i18n.changeLanguage('eu')
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  )

  const voice = screen.getByRole('switch', { name: 'Ahotsa' })
  expect(voice).toBeEnabled()
  expect(voice).toBeChecked()
  expect(await screen.findByText(/Ezin izan da ahotsa deskargatu/)).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/voice/eu-7.pack')

  fireEvent.click(voice)
  expect(readVoiceEnabled()).toBe(false)
  expect(voice).toHaveAccessibleDescription(/5,5 MB/)
  expect(fetch).toHaveBeenCalledTimes(1)

  fireEvent.click(voice)
  expect(readVoiceEnabled()).toBe(true)
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  expect(await screen.findByText(/Ezin izan da ahotsa deskargatu/)).toBeInTheDocument()
})

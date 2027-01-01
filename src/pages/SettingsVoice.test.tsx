import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { readVoiceEnabled } from '@/lib/voice'
import { SettingsPage } from './SettingsPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('offers the Basque voice, says what it downloads, and says when that fails', async () => {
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
  expect(voice).toHaveAccessibleDescription(/5,5 MB/)
  expect(fetch).not.toHaveBeenCalled()

  fireEvent.click(voice)
  expect(readVoiceEnabled()).toBe(true)
  expect(await screen.findByText(/Ezin izan da ahotsa deskargatu/)).toBeInTheDocument()
  expect(fetch).toHaveBeenCalledWith('/voice/eu-2.pack')
})

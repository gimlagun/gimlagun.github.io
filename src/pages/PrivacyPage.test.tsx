import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSyncMock } from '@/components/sync/syncTestMock'
import i18n from '@/i18n'
import { PrivacyPage } from './PrivacyPage'

const mock = vi.hoisted(() => ({ current: null as ReturnType<typeof createSyncMock> | null }))

vi.mock('@/lib/sync', async () => {
  const { createSyncMock } = await import('@/components/sync/syncTestMock')
  mock.current = createSyncMock()
  return mock.current
})

function renderPage() {
  return render(
    <MemoryRouter>
      <PrivacyPage />
    </MemoryRouter>,
  )
}

describe('PrivacyPage', () => {
  beforeEach(() => mock.current?.setState({ available: true }))

  it('explains Google Drive sync when the build has it', () => {
    renderPage()

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Google Drive sync' })).toBeInTheDocument()
    expect(screen.getByText(/Limited Use requirements/)).toBeInTheDocument()
  })

  it('leaves Google out when the build has no sync', () => {
    mock.current?.setState({ available: false })
    const { container } = renderPage()

    expect(container).not.toHaveTextContent('Google')
  })

  it.each(['en', 'es', 'eu'])('has every text in %s', async (language) => {
    await act(async () => {
      await i18n.changeLanguage(language)
    })
    const { container } = renderPage()

    expect(container).not.toHaveTextContent('privacy.')
    expect(container).toHaveTextContent('2026')
  })
})

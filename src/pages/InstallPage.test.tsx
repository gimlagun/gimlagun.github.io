import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadInstallInvitation } from '@/lib/installInvitation'
import { promptInstall } from '@/lib/installPrompt'
import { countEvent } from '@/lib/usage'
import { offerInstall } from '@/test/installPrompt'
import { InstallPage } from './InstallPage'

vi.mock('@/lib/usage', () => ({ countEvent: vi.fn() }))

const renderPage = () =>
  render(
    <MemoryRouter>
      <InstallPage />
    </MemoryRouter>,
  )
const button = () => screen.queryByRole('button', { name: 'Install' })
const browser = (userAgent: string) =>
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)

describe('InstallPage', () => {
  beforeEach(async () => {
    vi.mocked(countEvent).mockClear()
    // Uses up what another test left: no offer, and not installed.
    offerInstall()
    await promptInstall()
  })
  afterEach(() => vi.restoreAllMocks())

  it('gives the steps where the browser has no dialog', () => {
    browser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Safari/604.1')
    renderPage()

    expect(button()).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'iPhone and iPad' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Android' })).not.toBeInTheDocument()
    expect(screen.getByText(/The app starts empty/)).toBeInTheDocument()
  })

  it('says to leave the browser of another app', () => {
    browser('Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) Chrome/140.0 Instagram 400.0')
    renderPage()

    expect(screen.getByRole('heading', { name: /in your browser/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
  })

  it('opens the dialog of the browser, counts the install and says it is done', async () => {
    renderPage()
    const event = offerInstall()
    fireEvent.click(screen.getByRole('button', { name: 'Install' }))
    expect(event.prompt).toHaveBeenCalledTimes(1)
    await act(async () => {})
    expect(countEvent).not.toHaveBeenCalled()

    act(() => void window.dispatchEvent(new Event('appinstalled')))
    expect(screen.getByRole('status')).toHaveTextContent('Gimlagun is installed')
    expect(button()).not.toBeInTheDocument()
    expect(vi.mocked(countEvent).mock.calls).toEqual([['app-installed']])
    expect(loadInstallInvitation().ended).toBe(true)
  })

  it('takes a no in that dialog as an answer to the invitation too', async () => {
    renderPage()
    offerInstall('dismissed')
    fireEvent.click(screen.getByRole('button', { name: 'Install' }))
    await act(async () => {})

    expect(screen.getByRole('status')).toHaveTextContent('Not installed')
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(loadInstallInvitation().ended).toBe(true)
  })
})

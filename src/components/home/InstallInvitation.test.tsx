import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadInstallInvitation } from '@/lib/installInvitation'
import { promptInstall } from '@/lib/installPrompt'
import { saveSessions, type WorkoutSession } from '@/lib/routines'
import { offerInstall } from '@/test/installPrompt'
import { InstallInvitation } from './InstallInvitation'

const session = (day: number): WorkoutSession => {
  const finishedAt = new Date(2026, 11, day, 12).toISOString()
  return {
    id: `s-${day}`,
    routineId: 'a',
    routineName: 'A day',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 600,
    prescription: [],
    items: [],
    notes: '',
  }
}
const renderRow = () =>
  render(
    <MemoryRouter>
      <h1>Train</h1>
      <InstallInvitation />
    </MemoryRouter>,
  )
const row = () => screen.queryByRole('complementary', { name: 'Install Gimlagun' })

describe('InstallInvitation', () => {
  beforeEach(async () => {
    offerInstall()
    await promptInstall()
  })
  afterEach(() => vi.restoreAllMocks())

  it('does not invite a new user', () => {
    saveSessions([session(1)])
    offerInstall()
    renderRow()
    expect(row()).not.toBeInTheDocument()
    expect(loadInstallInvitation().shownOn).toEqual([])
  })

  it('waits until the browser offers it, and counts the day', () => {
    saveSessions([session(1), session(2)])
    renderRow()
    expect(row()).not.toBeInTheDocument()

    offerInstall()
    expect(row()).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See how' })).toHaveAttribute('href', '/install')
    expect(loadInstallInvitation().shownOn).toHaveLength(1)
  })

  it('goes for good with "No, thanks"', () => {
    saveSessions([session(1), session(2)])
    offerInstall()
    const { unmount } = renderRow()
    fireEvent.click(screen.getByRole('button', { name: 'No, thanks' }))
    expect(row()).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Train' })).toHaveFocus()

    unmount()
    renderRow()
    expect(row()).not.toBeInTheDocument()
  })

  it.each([
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Safari/604.1', false],
    ['Firefox on Android', 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Firefox/140.0', true],
    ['Chrome without an offer', 'Mozilla/5.0 (Linux; Android 10; K) Chrome/140.0', false],
  ])('on %s', (_, userAgent, invited) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)
    saveSessions([session(1), session(2)])
    renderRow()
    expect(row() !== null).toBe(invited)
  })

  it('stays away in the installed app, and on large displays', () => {
    saveSessions([session(1), session(2)])
    offerInstall()
    const matchMedia = window.matchMedia
    for (const matching of ['standalone', '120rem']) {
      vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
        ...matchMedia(query),
        matches: query.includes(matching),
      }))
      renderRow().unmount()
      expect(loadInstallInvitation().shownOn).toEqual([])
      localStorage.removeItem('gimlagun:install-invitation')
    }
  })
})

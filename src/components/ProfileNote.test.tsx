import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { updateProfile } from '@/lib/profile'
import { ProfileNote } from './ProfileNote'

function renderNote() {
  render(
    <MemoryRouter>
      <ProfileNote experience="beginner" equipment={[]} easeOn={[]} />
    </MemoryRouter>,
  )
}

describe('ProfileNote', () => {
  it('invites to set up a profile when there is none', () => {
    renderNote()

    expect(screen.getByText(/^Same level and equipment every time/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Set up your profile' })).toHaveAttribute(
      'href',
      '/profile',
    )
  })

  it('names the answers that come from the profile', () => {
    updateProfile({ experience: 'beginner' })
    renderNote()

    expect(screen.getByText(/^For you: Beginner/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile')
  })

  it('keeps the link when the answers differ', () => {
    updateProfile({ experience: 'advanced' })
    renderNote()

    expect(screen.queryByText(/^For you/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Your profile' })).toHaveAttribute('href', '/profile')
  })
})

import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { loadProfile, updateProfile } from '@/lib/profile'
import { setWeightUnit } from '@/lib/units'
import { ProfilePage } from './ProfilePage'

function renderPage() {
  return render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  )
}

describe('ProfilePage', () => {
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

  it('saves the cardio done elsewhere, and unsets it when pressed again', () => {
    renderPage()
    fireEvent.click(button('Plenty'))
    expect(loadProfile()?.otherCardio).toBe('plenty')
    expect(button('Plenty')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(button('Plenty'))
    expect(loadProfile()).toBeNull()
  })

  it('saves several sports, and none left is no answer', () => {
    renderPage()
    fireEvent.click(button('Tennis'))
    fireEvent.click(button('Skiing'))
    expect(loadProfile()?.sports).toEqual(['tennis', 'skiing'])
    expect(button('Tennis')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(button('Tennis'))
    fireEvent.click(button('Skiing'))
    expect(loadProfile()).toBeNull()
  })

  it('unsets the level when pressed again', () => {
    renderPage()
    fireEvent.click(button('Home'))
    fireEvent.click(button('Advanced'))
    fireEvent.click(button('Advanced'))

    expect(button('Advanced')).toHaveAttribute('aria-pressed', 'false')
    expect(loadProfile()?.experience).toBeNull()
  })

  it('clears the profile and keeps focus on the page', () => {
    renderPage()
    fireEvent.click(button('Beginner'))
    fireEvent.click(button('Clear profile'))

    expect(loadProfile()).toBeNull()
    expect(button('Beginner')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { name: 'Your profile' })).toHaveFocus()
  })
})

describe('ProfilePage numbers', () => {
  const field = (name: string | RegExp) => screen.getByRole('textbox', { name })
  const type = (input: HTMLElement, value: string) => {
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value } })
  }

  it('saves the balance answer, and goes back to the age', () => {
    updateProfile({ experience: 'beginner' })
    renderPage()
    const choice = (name: string) => screen.getByRole('button', { name })
    expect(choice('By age')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(choice('Always'))
    expect(loadProfile()?.balance).toBe(true)
    fireEvent.click(choice('Never'))
    expect(loadProfile()?.balance).toBe(false)
    fireEvent.click(choice('By age'))
    expect(loadProfile()?.balance).toBeNull()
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

  it('changes no other answer with the birth year', () => {
    updateProfile({ balance: false })
    renderPage()
    type(field('Birth year'), '1950')
    fireEvent.blur(field('Birth year'))

    expect(loadProfile()).toMatchObject({ birthYear: 1950, balance: false, easeOn: null })
  })

  it('follows the unit without changing the stored weight', () => {
    updateProfile({ bodyWeightKg: 72.57 })
    setWeightUnit('lb')
    const { unmount } = renderPage()

    expect(field('Body weight (lb)')).toHaveValue('160')
    fireEvent.focus(field('Body weight (lb)'))
    fireEvent.blur(field('Body weight (lb)'))
    type(field('Body weight (lb)'), '160')
    fireEvent.blur(field('Body weight (lb)'))
    unmount()
    setWeightUnit('kg')
    renderPage()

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

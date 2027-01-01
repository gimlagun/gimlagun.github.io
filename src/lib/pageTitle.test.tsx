import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { libraryPageTitle } from './pageTitle'

describe('titles of the public pages', () => {
  it.each([
    ['/library', 'Workout library for the gym, home and sport'],
    ['/library/push-day', 'Push day workout: chest, shoulders and triceps'],
    ['/plans/library/big-three', 'Squat, bench and deadlift plan: three days'],
    // A page without a title for search engines goes by its heading.
    ['/about', 'About Gimlagun'],
  ])(
    'titles %s in the app as in its HTML',
    async (path, title) => {
      render(
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>,
      )
      await waitFor(() => expect(document.title).toBe(`${title} - Gimlagun`), {
        // Each page loads its own code.
        timeout: 10_000,
      })
    },
    15_000,
  )

  it('follows the language, and has nothing for other screens', () => {
    expect(libraryPageTitle('/library/push-day', 'es')).toMatch(/^Rutina de empuje/)
    expect(libraryPageTitle('/history', 'en')).toBeUndefined()
  })
})

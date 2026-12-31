import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { defaultRoutines } from '@/data/defaultRoutines'
import { firstDayOf, saveStarterAnswers } from '@/lib/starter'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { LibraryPage } from './LibraryPage'

function firstCardHeading() {
  return screen.getAllByRole('article')[0]?.querySelector('h3 a')?.getAttribute('href')
}

function renderPage(path = '/library') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <LibraryPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('LibraryPage', () => {
  it('searches routines by name and by tag', () => {
    renderPage()
    const search = screen.getByRole('searchbox', { name: /search routines/i })

    fireEvent.change(search, { target: { value: 'push' } })
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Leg day' })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'kettlebell' } })
    expect(screen.getByRole('link', { name: 'Kettlebell basics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kettlebell full body' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'quick' } })
    expect(screen.getByRole('link', { name: 'Arms express' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  // It draws the whole library several times.
  it('combines several filters', { timeout: 15_000 }, () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))

    // Several values of one facet widen the match...
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    expect(screen.getByRole('link', { name: 'Core basics' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Intermediate' }))
    expect(screen.getByRole('link', { name: 'Core basics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    expect(screen.queryByRole('link', { name: 'Core basics' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()

    // ...while different facets narrow it together.
    fireEvent.click(screen.getByRole('button', { name: 'Climbing' }))
    expect(screen.getByRole('link', { name: 'Climbing strength' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Push day' })).not.toBeInTheDocument()
  })

  it('clears every filter at once', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /more filters/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Beginner' }))
    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'mobility' },
    })
    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))

    expect(screen.getByRole('button', { name: 'Beginner' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('searchbox', { name: /search routines/i })).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Push day' })).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', () => {
    renderPage()

    fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
      target: { value: 'zzz' },
    })

    expect(screen.getByText(/no routines match/i)).toBeInTheDocument()
  })

  it('puts every second day right after its first day without a query', () => {
    renderPage()
    const ids = screen
      .getAllByRole('article')
      .map((card) => card.querySelector('h3 a')?.getAttribute('href')?.replace('/library/', ''))
    const pairs = defaultRoutines.flatMap((routine) => {
      const first = firstDayOf(routine)
      return first && first.category === routine.category ? [[first.id, routine.id]] : []
    })

    expect(pairs.length).toBeGreaterThan(3)
    for (const [first, second] of pairs) {
      expect(ids.indexOf(second), second).toBe(ids.indexOf(first) + 1)
    }
  })

  it('names the exercises of a card and counts the rest', () => {
    renderPage()
    const article = screen.getByRole('link', { name: 'Push day' }).closest('article')
    expect(article).not.toBeNull()
    expect(article?.textContent).toMatch(/\+\d+ more/)
  })

  describe('equipment the user already gave', () => {
    const chip = () => screen.queryByRole('button', { name: 'Only with my equipment' })

    it('filters nothing and offers nothing without stored answers', () => {
      renderPage()

      expect(chip()).not.toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(defaultRoutines.length)
    })

    it('starts filtered, and switching it off lists everything', () => {
      saveStarterAnswers({ equipment: 'none', minutes: 30 })
      renderPage()

      expect(chip()).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getAllByRole('article').length).toBeLessThan(defaultRoutines.length)
      expect(screen.getByRole('button', { name: /more filters/i })).toHaveAttribute(
        'aria-expanded',
        'false',
      )
      expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument()

      fireEvent.click(chip() as HTMLElement)
      expect(chip()).toHaveAttribute('aria-pressed', 'false')
      expect(screen.getAllByRole('article')).toHaveLength(defaultRoutines.length)

      fireEvent.click(chip() as HTMLElement)
      expect(chip()).toHaveAttribute('aria-pressed', 'true')
    })

    it('has no chip for a full gym', () => {
      saveStarterAnswers({ equipment: 'full-gym', minutes: 30 })
      renderPage()

      expect(chip()).not.toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(defaultRoutines.length)
    })

    it('leaves the address in charge when it has filters', () => {
      saveStarterAnswers({ equipment: 'none', minutes: 30 })
      renderPage('/library?level=beginner')

      expect(chip()).toHaveAttribute('aria-pressed', 'false')
    })
  })

  describe('search ranking', () => {
    function search(query: string) {
      renderPage()
      fireEvent.change(screen.getByRole('searchbox', { name: /search routines/i }), {
        target: { value: query },
      })
    }

    it('shows the category headings without a query', () => {
      renderPage()
      expect(screen.getByRole('heading', { level: 2, name: 'Strength' })).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Best matches first' })).not.toBeInTheDocument()
    })

    it('shows one list, best first, under its own heading', () => {
      search('push')
      expect(screen.getByRole('heading', { level: 2, name: 'Best matches first' })).toBeVisible()
      expect(screen.queryByRole('heading', { level: 2, name: 'Strength' })).not.toBeInTheDocument()
    })

    it('puts the routine named in the query first, in Spanish', async () => {
      await i18n.changeLanguage('es')
      renderPage()
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'rodilla' } })
      expect(firstCardHeading()).toBe('/library/knee-friendly-strength')
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'dominada' } })
      expect(firstCardHeading()).toBe('/library/first-pull-up')
    })

    it('finds the pull-up and the muscle-up first in English', () => {
      search('muscle up')
      expect(firstCardHeading()).toBe('/library/first-muscle-up')
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'pull up' } })
      expect(firstCardHeading()).toBe('/library/first-pull-up')
    })
  })
})

import { existsSync } from 'node:fs'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { SportPage } from './SportPage'

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/sports/:sportId" element={<SportPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('SportPage', () => {
  it('leads to a plan from the moment of the season, and forgets it when pressed again', () => {
    open('/sports/skiing')
    const answer = screen.getByRole('button', { name: 'The season is over' })
    expect(screen.queryByRole('link', { name: 'Make your plan' })).toBeNull()

    fireEvent.click(answer)
    expect(screen.getByRole('link', { name: 'Make your plan' })).toHaveAttribute(
      'href',
      '/plans/generate',
    )

    fireEvent.click(answer)
    expect(screen.queryByRole('link', { name: 'Make your plan' })).toBeNull()
  })

  it('shows how to do an exercise only once it is opened', async () => {
    open('/sports/skiing')
    const [list] = screen.getAllByRole('list', { name: 'Exercises' })
    if (!list) throw new Error('No exercises')
    expect(within(list).queryByText('How to do it')).toBeNull()

    fireEvent.click(within(list).getByText('Goblet squat'))
    expect(await within(list).findByText('Equipment')).toBeInTheDocument()
  })

  it('has mobility exercises and names the easy runs of the week for runners', () => {
    open('/sports/running')
    expect(screen.getByText('Ankle rock')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mobility reset' })).toBeInTheDocument()
    expect(screen.getAllByText('Easy run').length).toBeGreaterThan(1)
    expect(screen.queryByText('Easy cardio')).toBeNull()
  })

  it('numbers the days of each week', () => {
    open('/sports/running')
    const week = screen.getByRole('heading', { name: 'If you are starting' }).parentElement
    if (!week) throw new Error('No week')
    const days = within(week).getAllByRole('listitem')
    expect(days).toHaveLength(7)
    expect(days[0]).toHaveTextContent(/Day 1.*Easy run/)
    expect(days[6]).toHaveTextContent(/Day 7.*Rest/)
  })

  it.each([
    ['running', 'running'],
    ['skiing', 'skiing'],
    ['padel-and-tennis', 'tennis'],
  ])('has a picture of %s for each theme, and both files exist', (sport, picture) => {
    open(`/sports/${sport}`)
    const sources = screen.getAllByRole('presentation').map((image) => image.getAttribute('src'))
    expect(sources).toEqual([`/pictures/${picture}.svg`, `/pictures/${picture}-dark.svg`])
    for (const source of sources) expect(existsSync(`public${source}`)).toBe(true)
  })

  it('lists the routines for anyone apart from those of the sport', () => {
    open('/sports/padel-and-tennis')
    const useful = screen.getByRole('region', { name: 'Also useful' })
    expect(within(useful).getAllByRole('listitem')).toHaveLength(5)
    const own = screen.getByRole('region', { name: 'Routines' })
    expect(within(own).getByRole('link', { name: 'Jump power' })).toBeInTheDocument()
    expect(within(own).queryByRole('link', { name: 'Power basics' })).toBeNull()
  })

  it('has no list of other routines where the sport names none', () => {
    open('/sports/skiing')
    expect(screen.queryByRole('region', { name: 'Also useful' })).toBeNull()
  })

  it('keeps the short texts of a sport without a hub', () => {
    open('/sports/cycling')
    expect(screen.getByRole('heading', { name: 'How strength helps' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Common questions' })).toBeNull()
  })
})

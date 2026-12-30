import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultRoutines } from '@/data/defaultRoutines'
import { sportsWithRoutines } from '@/data/sportsWithRoutines'
import { countEvent } from '@/lib/usage'
import { VisitReasonQuestion } from './VisitReasonQuestion'

vi.mock('@/lib/usage', () => ({ countEvent: vi.fn() }))

function Address() {
  const { pathname, search } = useLocation()
  return <output data-testid="address">{pathname + search}</output>
}

const renderQuestion = () =>
  render(
    <MemoryRouter initialEntries={['/routines']}>
      <Address />
      <VisitReasonQuestion />
    </MemoryRouter>,
  )

const title = () => screen.queryByRole('heading', { name: 'What brings you here?' })

describe('VisitReasonQuestion', () => {
  beforeEach(() => vi.mocked(countEvent).mockClear())

  it('counts nothing without an answer, and asks again', () => {
    renderQuestion().unmount()
    renderQuestion()

    expect(title()).toBeInTheDocument()
    expect(countEvent).not.toHaveBeenCalled()
  })

  it.each([
    ['Start at the gym', 'reason-gym', /^\/library\?level=beginner/],
    ['Short workouts at home', 'reason-home', /^\/library\?duration=quick/],
    ['Log my own training', 'reason-log', /^\/routines\/new$/],
    ['Something else', 'reason-other', /^\/library$/],
  ])('%s leads somewhere, is counted once and is not asked again', (name, event, path) => {
    const view = renderQuestion()
    fireEvent.click(screen.getByRole('link', { name }))
    fireEvent.click(screen.getByRole('link', { name }))

    expect(screen.getByTestId('address').textContent).toMatch(path)
    expect(vi.mocked(countEvent).mock.calls).toEqual([[event]])

    view.unmount()
    renderQuestion()
    expect(title()).not.toBeInTheDocument()
  })

  it('asks which sport, without counting the sport', () => {
    renderQuestion()
    fireEvent.click(screen.getByRole('button', { name: 'Get fit for my sports' }))

    expect(screen.getByRole('heading', { name: 'Which sport?' })).toHaveFocus()
    fireEvent.click(screen.getByRole('link', { name: 'Padel' }))

    expect(screen.getByTestId('address')).toHaveTextContent('/library?sport=padel')
    expect(vi.mocked(countEvent).mock.calls).toEqual([['reason-sport']])
  })

  it('only offers sports that have routines', () => {
    for (const sport of sportsWithRoutines) {
      expect(defaultRoutines.some(({ sports }) => sports.includes(sport))).toBe(true)
    }
  })
})

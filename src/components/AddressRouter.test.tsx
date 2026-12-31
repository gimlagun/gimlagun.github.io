import { act, fireEvent, render, screen } from '@testing-library/react'
import { BrowserRouter, Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { AddressRouter } from './AddressRouter'

let locations: unknown[] = []

function Screen() {
  const location = useLocation()
  const navigate = useNavigate()
  if (locations.at(-1) !== location) locations.push(location)
  return (
    <>
      <p data-testid="path">{location.pathname + location.search}</p>
      <Link to="/library/push-day?from=1">Push day</Link>
      <NavLink to="/library">Library</NavLink>
      <Link to="/routines">Routines</Link>
      <button onClick={() => void navigate('/plans', { state: { a: 1 } })}>Plans</button>
    </>
  )
}

function open(address: string) {
  window.history.replaceState(null, '', address)
  render(
    <BrowserRouter>
      <AddressRouter>
        <Screen />
      </AddressRouter>
    </BrowserRouter>,
  )
}

const path = () => screen.getByTestId('path').textContent
const shown = () => window.location.pathname + window.location.search
const click = (name: string) => fireEvent.click(screen.getByText(name))

describe('AddressRouter', () => {
  beforeEach(async () => {
    locations = []
    await i18n.changeLanguage('es')
  })
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('gives the app its own path and shows the address in its language', () => {
    open('/es/rutinas?sport=running')
    expect(path()).toBe('/library?sport=running')
    expect(screen.getByText('Library')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('Push day')).toHaveAttribute('href', '/es/rutinas/dia-de-empuje?from=1')
    expect(screen.getByText('Routines')).toHaveAttribute('href', '/routines')

    click('Push day')
    expect(path()).toBe('/library/push-day?from=1')
    expect(shown()).toBe('/es/rutinas/dia-de-empuje?from=1')
    click('Plans')
    expect(path()).toBe('/plans')
    expect(shown()).toBe('/es/planes')
    expect(locations.at(-1)).toMatchObject({ state: { a: 1 } })
    click('Routines')
    expect(shown()).toBe('/routines')
  })

  it('changes the address with the language, which is not a navigation', async () => {
    open('/library?sport=running')
    expect(shown()).toBe('/es/rutinas?sport=running')
    await act(() => i18n.changeLanguage('eu'))
    expect(shown()).toBe('/eu/errutinak?sport=running')
    await act(() => i18n.changeLanguage('en'))
    expect(shown()).toBe('/library?sport=running')
    expect(locations).toHaveLength(1)
  })

  it('leaves unknown addresses alone', () => {
    open('/es/nada')
    expect(path()).toBe('/es/nada')
    expect(shown()).toBe('/es/nada')
  })
})

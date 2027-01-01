import { expect, it } from 'vitest'
import { sportsWithRoutines } from '@/data/sportsWithRoutines'
import { audienceGroups } from './audienceGroups'

it('has every sport with routines once, with its page if it has one', () => {
  const links = audienceGroups
    .flatMap(({ links }) => [...links])
    .filter(({ labelKey }) => labelKey.startsWith('catalog.sports.'))

  expect(links.map(({ labelKey }) => labelKey.replace('catalog.sports.', '')).toSorted()).toEqual(
    [...sportsWithRoutines].toSorted(),
  )
  const addressOf = (sport: string) =>
    links.find(({ labelKey }) => labelKey === `catalog.sports.${sport}`)?.to
  expect(addressOf('running')).toBe('/sports/running')
  expect(addressOf('tennis')).toBe('/sports/padel-and-tennis')
  expect(addressOf('yoga')).toBe('/library?sport=yoga')
})

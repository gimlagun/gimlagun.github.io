import { expect, it } from 'vitest'
import { sportsWithRoutines } from '@/data/sportsWithRoutines'
import { audienceGroups } from './audienceGroups'

it('has every sport with routines once', () => {
  const sports = audienceGroups
    .flatMap(({ links }) => links.map(({ search }) => search))
    .filter((search) => search.startsWith('sport='))
    .map((search) => search.slice('sport='.length))

  expect(sports.toSorted()).toEqual([...sportsWithRoutines].toSorted())
})

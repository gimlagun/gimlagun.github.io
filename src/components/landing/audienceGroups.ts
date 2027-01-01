import { equipmentPresets } from '@/data/planTemplates'
import type { sportsWithRoutines } from '@/data/sportsWithRoutines'

type Sport = (typeof sportsWithRoutines)[number]

const sportLink = <S extends Sport>(sport: S) =>
  ({ labelKey: `catalog.sports.${sport}`, search: `sport=${sport}` }) as const

/** Ways a visitor recognizes themselves, each one a filtered library. Every sport with routines is in one group. */
export const audienceGroups = [
  {
    key: 'easy',
    links: [
      { labelKey: 'landing.audience.beginner', search: 'level=beginner' },
      {
        labelKey: 'landing.audience.noEquipment',
        search: `equipment=${equipmentPresets.none.join(',')}`,
      },
      { labelKey: 'landing.audience.quick', search: 'duration=quick' },
    ],
  },
  {
    key: 'endurance',
    links: [sportLink('running'), sportLink('cycling'), sportLink('swimming'), sportLink('rowing')],
  },
  {
    key: 'ball',
    links: [
      sportLink('padel'),
      sportLink('tennis'),
      sportLink('football'),
      sportLink('basketball'),
    ],
  },
  {
    key: 'outdoors',
    links: [sportLink('hiking'), sportLink('climbing'), sportLink('skiing'), sportLink('surfing')],
  },
  { key: 'mat', links: [sportLink('yoga'), sportLink('martial-arts')] },
] as const

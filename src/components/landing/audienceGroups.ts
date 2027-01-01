import { equipmentPresets } from '@/data/planTemplates'
import { sportPagePath, type sportsWithRoutines } from '@/data/sportsWithRoutines'

type Sport = (typeof sportsWithRoutines)[number]

/** The page of the sport, or its routines in the library when it has none. */
const sportLink = <S extends Sport>(sport: S) =>
  ({
    labelKey: `catalog.sports.${sport}`,
    to: sportPagePath(sport) ?? `/library?sport=${sport}`,
  }) as const

/** Ways a visitor recognizes themselves, each one a filtered library or the page of a sport. Every sport with routines is in one group. */
export const audienceGroups = [
  {
    key: 'easy',
    links: [
      { labelKey: 'landing.audience.beginner', to: '/library?level=beginner' },
      {
        labelKey: 'landing.audience.noEquipment',
        to: `/library?equipment=${equipmentPresets.none.join(',')}`,
      },
      { labelKey: 'landing.audience.quick', to: '/library?duration=quick' },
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

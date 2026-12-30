import { add, lerp, sub, unit, type V3 } from '../body'
import { BAND, pulley, taut } from '../cables'
import { CHOP_CHECKS, chopping } from '../chops'
import { palm } from '../overhead'

// A step farther from the anchor than with a cable: the band is taut from the start.
const ANCHOR: V3 = [-1.25, -0.55, 2.12]
export const scene = chopping(({ arms }) => {
  const [l, r] = [palm({ arms }, 'L'), palm({ arms }, 'R')]
  const [middle, way] = [lerp(l, r, 0.5), unit(sub(r, l))]
  return [
    ...pulley(ANCHOR),
    ...taut(ANCHOR, middle, { name: 'band', r: BAND }),
    {
      kind: 'rod',
      a: add(middle, way, -0.08),
      b: add(middle, way, 0.08),
      r: 0.016,
      name: 'handle',
    },
  ]
})

export const checks = CHOP_CHECKS

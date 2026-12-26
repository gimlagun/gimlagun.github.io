import { add, type Body, type Gear, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { BAND, pinned, taut } from '../cables'
import { CURL, inPalm } from '../curls'
import { dense, ease } from '../keys'
import { FEET, layers } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// Standing on the middle of the band. From under each foot it runs up to the palm, which faces up. The
// elbows stay at the sides.
const [LONG, CURLED] = [13, 140]
const camera = { yaw: 40, pitch: 9 }
const stand = squat({ on: FEET })

function band(body: Pick<Body, 'arms' | 'legs'>): Gear[] {
  const { inHand } = layers(camera)
  const side = (k: Side): Gear[] => {
    const out = k === 'L' ? -1 : 1
    const ankle = body.legs[k].end
    const edge: V3 = [ankle[0] - 0.05, ankle[1] + out * 0.06, 0.018]
    const grip = inPalm(body.arms[k], 'up')
    const [inner, outer] = [add(grip, [0, -out * 0.045, 0]), add(grip, [0, out * 0.045, 0])]
    const strand = taut(edge, grip, { name: 'band', r: BAND, count: 6 })
    return [
      // The fist covers the end of it.
      ...strand.map((item, i) => (i === 5 ? inHand(body, k, item) : item)),
      { ...inHand(body, k, { kind: 'rod', a: outer, b: inner, r: BAND }), name: 'band' },
    ]
  }
  const x = body.legs.L.end[0] - 0.05
  return [
    // Under the shoes.
    { kind: 'rod', a: [x, -0.17, 0.014], b: [x, 0.17, 0.014], r: BAND, back: 0.3, name: 'band' },
    ...side('L'),
    ...side('R'),
  ]
}

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(36, (t) => ({
      ...stand,
      ...pinned(LONG + (CURLED - LONG) * ease(CURL, t), { upper: 9, apart: [0.21, 0.24], lean: 0 }),
    })),
    gear: band,
  },
  { camera, still: 0.42 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'elbowL', on: 'torso' },
    { point: 'elbowR', on: 'torso' },
  ],
  // The band lies across the hand and leaves it downward: the checks see two bars.
  holds: holding('band').map((hold) => ({ ...hold, slides: true })),
}

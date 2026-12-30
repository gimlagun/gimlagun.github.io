import type { SceneChecks } from '../checks/types'
import { add, lerp, sub, unit, type Body, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import { folding, layers, palm } from '../overhead'
import { flat, onToes, spot, squat } from '../poses'
import { authored } from '../scene'

// Away from a high pulley, one foot in front and leaning against the pull. The rope starts behind the
// head and the forearms carry it forward and up over it, while the elbows stay beside the ears.
const PULLEY: V3 = [0.86, 0, 2]
const LEAN = 24
const camera = { yaw: 46, pitch: 8 }
const { inHand } = layers(camera)

const cable = (body: Pick<Body, 'arms'>): Gear[] => {
  const [l, r] = [palm(body, 'L'), palm(body, 'R')]
  const middle = lerp(l, r, 0.5)
  const knot = add(middle, unit(sub(PULLEY, middle)), 0.15)
  const rope = (k: 'L' | 'R', hand: V3): Gear[] => {
    const end = add(hand, unit(sub(hand, knot)), 0.05)
    const inside = lerp(knot, hand, 0.75)
    return [
      { kind: 'band', points: [knot, inside], r: 0.012 },
      inHand(body, k, { kind: 'band', points: [inside, end], r: 0.012 }),
      inHand(body, k, { kind: 'rod', a: end, b: end, r: 0.02 }),
    ]
  }
  const half = lerp(PULLEY, knot, 0.5)
  return [
    ...[...rope('L', l), ...rope('R', r)].map((item) => ({ ...item, name: 'rope' })),
    { kind: 'rod', a: knot, b: knot, r: 0.02, name: 'rope' },
    { kind: 'rod', a: PULLEY, b: half, r: 0.007, name: 'cable' },
    { kind: 'rod', a: half, b: knot, r: 0.007, name: 'cable' },
    { kind: 'rod', a: PULLEY, b: PULLEY, r: 0.045, tone: 'light', name: 'cable' },
    {
      kind: 'rod',
      a: [PULLEY[0] + 0.06, 0, 0],
      b: [PULLEY[0] + 0.06, 0, PULLEY[2] + 0.05],
      r: 0.03,
      name: 'column',
    },
  ]
}
const balanced = squat({
  on: { L: flat(spot('L', -0.34)), R: onToes(spot('R', 0.16), 24) },
  height: 0.875,
  lean: LEAN,
  pelvis: LEAN - 4,
})
// The cable pulls back, so the body hangs forward of where it would balance by itself.
const stand = { ...balanced, hip: add(balanced.hip, [-0.1, 0, 0.035]) }
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const folded = ease(
        [
          [0.05, 122],
          [0.4, 0],
          [0.5, 0],
          [0.97, 122],
        ],
        t,
      )
      return {
        ...stand,
        face: { pitch: 8 },
        ...folding(folded, {
          tilt: 10,
          apart: [0.165, 0.115 - (0.02 * folded) / 122],
          lean: LEAN,
        }),
      }
    }),
    gear: cable,
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'ballR' }],
  holds: [
    { hand: 'L', what: 'rope' },
    { hand: 'R', what: 'rope' },
  ],
}

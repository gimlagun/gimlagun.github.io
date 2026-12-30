import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, HIP, lerp, RAD, SHOULDER, sub, type Body, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { CURL, dumbbellAt, palmSide } from '../curls'
import { dense, ease } from '../keys'
import { squat, stance, SPINE } from '../poses'
import { authored } from '../scene'

// Leaning forward with a flat back and soft knees, the far hand on its thigh. The near upper arm lies along
// the back and stays there: only the forearm swings, from square to it to one straight line.
const LEAN = 62
const camera = { yaw: 24, pitch: 9 }
const body = squat({
  on: stance({ width: 0.26, toesOut: 6 }),
  height: 0.785,
  lean: LEAN,
  pelvis: LEAN,
})
const { f, u } = frameOf({ pitch: LEAN })
const shoulder = add(add(body.hip, u, SPINE), [0, -SHOULDER, 0])
const OUT = 0.055
/** From straight down, backward, as seen from the side. */
const toward = (degrees: number): V3 => [Math.sin(degrees * RAD), 0, -Math.cos(degrees * RAD)]
/** Along the back. */
const UPPER = LEAN + 2
const elbow = add(add(shoulder, toward(UPPER), Math.sqrt(MANNEQUIN.upperArm ** 2 - OUT ** 2)), [
  0,
  -OUT,
  0,
])
const knee = (at: Body) => at.legs.R.mid
const plain = (rest: V3) =>
  authored(
    {
      keys: dense(36, (t) => {
        const hand = add(elbow, toward(UPPER - 88 + 85 * ease(CURL, t)), MANNEQUIN.forearm)
        return {
          ...body,
          face: { pitch: LEAN * 0.7 },
          hands: { L: hand, R: rest },
          elbows: { L: sub(elbow, lerp(shoulder, hand, 0.5)), R: [1, 0.6, 0.4] },
        }
      }),
      gear: (now) =>
        dumbbellAt(camera, now, 'L', {
          grip: lerp(now.arms.L.end, now.arms.L.tip, 0.6),
          axis: palmSide(now.arms.L, 'up'),
        }),
    },
    { camera, still: 0.38, reps: 1, shows: 'left' },
  )
// The free hand rests on the front of its thigh, above the knee.
const thigh = lerp(add(body.hip, [0, HIP, 0]), knee(plain([0, 0, 0]).body(0)), 0.72)
export const scene = plain(add(add(thigh, f, 0.02), [-0.085, 0, 0.05]))

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'elbowL', on: 'torso' },
    { point: 'handR', on: 'thighR' },
  ],
  holds: [{ hand: 'L', what: 'dumbbellL' }],
}

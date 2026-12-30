import { bend, HIP, frameOf, RAD, type V3 } from '../body'
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { sides } from '../poses'
import { authored } from '../scene'

// Sitting with the hands behind and the feet wide. Both knees come up and fall to the other side, until each leg
// makes an L on the floor. The feet only roll over their edges.
const [AHEAD, WIDE] = [-0.53, 0.29]
const SEAT = 0.115
const LOW = 0.066

/** A leg whose knee has fallen so many degrees from upright, toward the viewer when positive. */
function leg(k: 1 | -1, side: number, fall: number) {
  const pole: V3 = [0, -Math.sin(fall * RAD), Math.cos(fall * RAD)]
  const height = 0.085 * Math.max(0, pole[2]) + 0.055 * Math.abs(pole[1])
  const foot: V3 = [AHEAD, k * WIDE + pole[1] * 0.05, height]
  const { l } = frameOf({ yaw: 16 * side })
  const root: V3 = [-k * l[0] * HIP, -k * l[1] * HIP, SEAT]
  return { pole, foot, knee: bend(root, foot, MANNEQUIN.thigh, MANNEQUIN.shin, pole).mid }
}
/** How far this knee falls until it lies on the floor. */
function whole(k: 1 | -1, side: 1 | -1) {
  let [low, high] = [40, 150]
  for (let i = 0; i < 24; i += 1) {
    const middle = (low + high) / 2
    if (leg(k, side, side * middle).knee[2] > LOW) low = middle
    else high = middle
  }
  return low
}
const FALLS = { near: sides((k) => whole(k, 1)), far: sides((k) => whole(k, -1)) }

export const scene = authored(
  {
    fingers: [1, 0, 0],
    keys: dense(48, (t) => {
      // 1 is to its left, toward the viewer.
      const side = ease(
        [
          [0.06, 1],
          [0.44, -1],
          [0.56, -1],
          [0.94, 1],
        ],
        t,
      )
      const legs = sides((k, name) => leg(k, side, side * FALLS[side > 0 ? 'near' : 'far'][name]))
      return {
        hip: [0, 0, SEAT],
        pelvis: { yaw: 16 * side, pitch: -16 },
        chest: { yaw: 8 * side, pitch: -14 },
        face: { yaw: 14 * side, pitch: 0 },
        feet: { L: legs.L.foot, R: legs.R.foot },
        toes: sides((k) => [-1, k * 0.25, 0]),
        instep: { L: legs.L.pole, R: legs.R.pole },
        knees: { L: legs.L.pole, R: legs.R.pole },
        hands: sides((k) => [0.25, k * 0.29, 0.045]),
        elbows: sides((k) => [1, k * 0.4, 0]),
      }
    }),
  },
  { camera: { yaw: 58, pitch: 20 }, still: 0.5, reps: 2, shows: 'both' },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'handL' },
    { point: 'handR' },
    { point: 'kneeL', from: 0.96, to: 0.04 },
    { point: 'kneeR', from: 0.96, to: 0.04 },
    { point: 'kneeL', from: 0.46, to: 0.54 },
    { point: 'kneeR', from: 0.46, to: 0.54 },
  ],
  holds: [],
}

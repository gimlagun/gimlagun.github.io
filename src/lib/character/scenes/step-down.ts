import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { flat, kneesOver, leaning, onHeel, spot, squat, swung } from '../poses'
import { authored } from '../scene'

// The left foot, nearest to the viewer, stays on the box. Its knee bends slowly over the toes until the other
// heel brushes the floor in front, and the arms reach out against the weight of the hips.
const BOX = 0.3
const EDGE = -0.13
const stand = flat(spot('L', EDGE + 0.075, { z: BOX, out: 0.06, toesOut: 4 }))
const HEEL = onHeel(spot('R', EDGE - 0.27, { out: 0.11, toesOut: 4 }), 14)
const FREE = MANNEQUIN.thigh + MANNEQUIN.shin - 0.012

const at = (lean: number, height?: number) =>
  squat({ on: { L: stand, R: stand }, height, lean, pelvis: lean * 0.7 })
/** How low the hips are when the free heel is on the floor. */
function lowest(lean: number) {
  const { hip } = at(lean, 0.85)
  const [x, y, z] = HEEL.ankle
  return z + Math.sqrt(FREE ** 2 - (hip[0] - x) ** 2 - (HIP - y) ** 2)
}
const [TOP, LOW, LEAN] = [at(0).hip[2], lowest(26), 26]

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(40, (t) => {
      const down = ease(
        [
          [0.03, 0],
          [0.52, 1],
          [0.58, 1],
          [0.94, 0],
        ],
        t,
      )
      const lean = LEAN * down
      const pose = at(lean, TOP + (LOW - TOP) * down)
      const { hip } = pose
      // The free leg stays in front of the box, almost straight, and only goes down with the hips.
      const x = EDGE - 0.11 + (HEEL.ankle[0] - EDGE + 0.11) * down
      const long = 0.79 + (FREE - 0.79) * down
      const free: V3 = [x, HEEL.ankle[1], hip[2] - Math.sqrt(long ** 2 - (hip[0] - x) ** 2)]
      return {
        ...pose,
        face: { pitch: lean * 0.6 },
        feet: { L: stand.at, R: free },
        toes: { L: stand.toes, R: HEEL.toes },
        instep: { L: stand.instep, R: HEEL.instep },
        heels: undefined,
        knees: { L: kneesOver(hip, pose.pelvis, { L: stand, R: stand }).L, R: [-1, 0, 0.2] as V3 },
        ...leaning(swung(8 + 62 * down), lean),
      }
    }),
    gear: () => [{ ...plyoBox(EDGE + 0.23, 0.46, BOX), name: 'box' }],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.54, reps: 1, shows: 'left' },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', on: 'box' },
    { point: 'heelR', from: 0.53, to: 0.57 },
  ],
  holds: [],
}

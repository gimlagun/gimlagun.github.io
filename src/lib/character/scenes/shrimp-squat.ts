import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, RAD, SHOULDER, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { flat, kneesOver, spine, spot, squat } from '../poses'
import { authored } from '../scene'

// On the right leg. The left hand, nearest to the viewer, keeps the left foot close behind the hips while that
// knee goes down to a cushion, a little behind the standing heel.
const { thigh, shin } = MANNEQUIN
const CUSHION = 0.05
const stand = flat(spot('R', -0.1, { out: 0.05, toesOut: 3 }))
const LEAN = 27
const at = (lean: number, height?: number) =>
  squat({ on: { L: stand, R: stand }, height, lean, pelvis: lean * 0.7, over: [0.02, 0] })
const BACK = 26
const LOW = CUSHION + 0.062 + thigh * Math.cos(BACK * RAD)
const TOP = at(0).hip[2]

export const scene = authored(
  {
    keys: dense(40, (t) => {
      const down = ease(
        [
          [0.03, 0],
          [0.46, 1],
          [0.54, 1],
          [0.95, 0],
        ],
        t,
      )
      const lean = 3 + (LEAN - 3) * down
      const pose = at(lean, TOP + (LOW - TOP) * down)
      const { hip } = pose
      const back = (3 + (BACK - 3) * down) * RAD
      const up = (29 - 24 * down) * RAD
      const knee = add([hip[0], -HIP, hip[2]], [Math.sin(back), 0, -Math.cos(back)], thigh)
      const along: V3 = [Math.sin(up), 0, Math.cos(up)]
      const front: V3 = [Math.cos(up), 0, -Math.sin(up)]
      const ankle = add(knee, along, shin - 0.001)
      const neck = add(hip, spine(pose.pelvis, pose.chest))
      const reach = (14 + 74 * down) * RAD
      return {
        ...pose,
        face: { pitch: lean * 0.4 },
        feet: { L: ankle, R: stand.at },
        toes: { L: add(front, along, 1.3), R: stand.toes },
        instep: { L: add(front, along, -0.6), R: stand.instep },
        heels: undefined,
        knees: {
          L: [-1, 0, -0.6] as V3,
          R: kneesOver(hip, pose.pelvis, { L: stand, R: stand }).R,
        },
        hands: {
          L: add(add(add(ankle, front, 0.04), along, -0.03), [0, -0.06, 0]),
          R: add(neck, [-0.51 * Math.sin(reach), SHOULDER + 0.03, -0.51 * Math.cos(reach)]),
        },
        elbows: { L: [1, -2, 0], R: [Math.cos(reach), 0.4, -Math.sin(reach)] },
      }
    }),
    gear: (): Gear[] => [
      {
        kind: 'box',
        min: [0.1, -HIP - 0.14, 0],
        max: [0.46, -HIP + 0.14, CUSHION],
        tone: 'light',
        back: 3,
        name: 'cushion',
      },
    ],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.5, reps: 1, shows: 'right' },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR' },
    { point: 'kneeL', on: 'cushion', from: 0.47, to: 0.53 },
    { point: 'handL', on: 'shinL' },
  ],
  holds: [],
  touching: [
    { parts: ['torso', 'upperL'], upTo: 4 },
    { parts: ['handL', 'shinL'], upTo: 5 },
    { parts: ['handL', 'shoeL'], upTo: 6 },
    { parts: ['foreL', 'shoeL'], upTo: 5 },
  ],
}

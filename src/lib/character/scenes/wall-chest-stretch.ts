import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, lerp, RAD, SHOULDER, sub, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { feet, flat, spine, spot, type Foot } from '../poses'
import { authored } from '../scene'
import { stretched } from '../stretches'

// The right forearm stays upright on a wall beside the figure, elbow at shoulder height. The left foot steps
// forward and the chest turns away from that arm.
const WALL = 0.44
const [TALL, LOW] = [0.905, 0.872]
const upright = { pitch: 1 }
const ELBOW: V3 = [0, WALL - 0.047, LOW + spine(upright, upright)[2] + 0.005]
const HAND = add(ELBOW, [0, 0, 1], MANNEQUIN.forearm)
const back = flat(spot('R', 0.02, { out: 0.11, toesOut: 4 }))

export const scene = authored(
  {
    keys: dense(48, (t) => {
      const step = ease(
        [
          [0.03, 0],
          [0.2, 1],
          [0.84, 1],
          [0.98, 0],
        ],
        t,
      )
      const turn = stretched(t, [0.42, 0.8])
      const pelvis = { yaw: 12 * turn, pitch: 1 }
      const chest = { yaw: 27 * turn, pitch: 1 }
      const z = TALL + (LOW - TALL) * step
      const along = spine(pelvis, chest)
      // The shoulder goes round the elbow, which stays on the wall.
      const rise = z + along[2] - ELBOW[2]
      const reach = Math.sqrt((MANNEQUIN.upperArm - 0.001) ** 2 - rise ** 2)
      const behind = (2 + 9 * turn) * RAD
      const shoulder: V3 = add(ELBOW, [-reach * Math.sin(behind), -reach * Math.cos(behind), rise])
      const neck = add(shoulder, frameOf(chest).l, SHOULDER)
      const hip = sub(neck, along)
      const front: Foot = flat(
        spot('L', -0.13 - 0.23 * step, {
          out: 0.1,
          toesOut: 4,
          z: 0.05 * Math.sin(Math.PI * step),
        }),
      )
      return {
        hip,
        pelvis,
        chest,
        face: { yaw: 32 * turn, pitch: 0 },
        ...feet({ L: front, R: back }),
        knees: [-1, 0, 0],
        hands: { L: add(neck, [0.02, -0.26, -0.51]), R: HAND },
        elbows: { L: [1, -0.4, 0], R: sub(ELBOW, lerp(shoulder, HAND, 0.5)) },
      }
    }),
    gear: () => [
      {
        kind: 'slab',
        a: [-0.02, WALL + 0.03, 0],
        b: [-0.02, WALL + 0.03, 1.85],
        across: [1, 0, 0],
        wide: 1,
        thick: 0.06,
        tone: 'ground',
        back: 4,
        name: 'wall',
      },
    ],
  },
  { camera: { yaw: 38, pitch: 8 }, still: 0.6 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR' },
    { point: 'footL', from: 0.21, to: 0.83 },
    { point: 'elbowR', on: 'wall' },
    { point: 'handR', on: 'wall' },
  ],
  holds: [],
}

import { add, HIP, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { sideWall } from '../equipment/furniture'
import { dense } from '../keys'
import { flat, spot } from '../poses'
import { authored } from '../scene'
import { palmsOn } from '../stretches'

// Tall on the right leg with that hand on a wall at its side. The left leg, nearest to the viewer, swings forward
// and back from the hip like a pendulum, and nothing else moves.
const WALL = 0.52
const stand = flat(spot('R', -0.1, { out: 0.08, toesOut: 3 }))
const hip: V3 = [0, 0, 0.91]
const HAND: V3 = [-0.12, WALL - 0.045, 1.2]

const swinging = authored(
  {
    keys: dense(36, (t) => {
      const angle = (13 + 43 * Math.sin(2 * Math.PI * t)) * RAD
      const [s, c] = [Math.sin(angle), Math.cos(angle)]
      return {
        hip,
        pelvis: {},
        chest: {},
        feet: { L: add([0, -HIP, hip[2]], [-s, -0.02, -c], 0.79), R: stand.at },
        toes: { L: [-c, 0, s - 0.3], R: stand.toes },
        instep: { L: [s, 0, c], R: stand.instep },
        knees: { L: [-c, 0, s], R: [-1, 0, 0] },
        hands: { L: [-0.02, -0.2, hip[2] + 0.12], R: HAND },
        elbows: { L: [0.6, -1, 0.1], R: [0.6, 0, -1] },
      }
    }),
    gear: () => [sideWall(WALL)],
  },
  { camera: { yaw: 30, pitch: 8 }, still: 0.25, reps: 1, shows: 'left' },
)
export const scene = palmsOn(swinging, ['R'])

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }, { point: 'handR', on: 'wall' }, { point: 'handL', on: 'torso' }],
  holds: [],
}

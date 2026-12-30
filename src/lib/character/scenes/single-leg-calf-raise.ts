import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { calfRaised, onStep, step, toesOnStep } from '../ankles'
import { add, HIP, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import { SPINE } from '../poses'
import { authored } from '../scene'
import { palmsOn } from '../stretches'

// All the weight on the ball of the left foot, nearest to the viewer. The other foot hangs behind and the right
// hand rests on a wall for balance only.
const WALL = -0.56
const [THIGH, SHIN] = [4 * RAD, 62 * RAD]

const raising = authored(
  {
    keys: dense(40, (t) => {
      const { hip, on, legs } = onStep(calfRaised(t), 0.05)
      const neck = hip[2] + SPINE
      const knee = add(
        [hip[0], HIP, hip[2]],
        [-Math.sin(THIGH), 0, -Math.cos(THIGH)],
        MANNEQUIN.thigh,
      )
      const free = add(knee, [Math.sin(SHIN), 0, -Math.cos(SHIN)], MANNEQUIN.shin - 0.001)
      const toes: V3 = [-Math.cos(SHIN) * 0.6 + 0.3, 0, -1]
      return {
        hip,
        pelvis: {},
        chest: {},
        feet: { L: on.L.at, R: free },
        toes: { L: legs.toes.L, R: toes },
        instep: { L: on.L.instep, R: [-1, 0, -0.1] as V3 },
        knees: { L: [-1, 0, 0], R: [-1, 0, -0.4] },
        hands: {
          L: [hip[0], -SHOULDER - 0.09, neck - 0.52],
          R: [WALL + 0.045, 0.2, 1.36],
        },
        elbows: { L: [1, -0.4, 0], R: [0.1, 0.6, -1] },
      }
    }),
    gear: () => [{ ...wallPanel(WALL, 1, 1.85), name: 'wall' }, step],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.46, reps: 1, shows: 'left' },
)
export const scene = toesOnStep(palmsOn(raising, ['R']), ['L'])

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', on: 'step' },
    { point: 'handR', on: 'wall' },
  ],
  holds: [],
}

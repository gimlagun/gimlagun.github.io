import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { dense, ease } from '../keys'
import { along, layers, standing, type Reach } from '../overhead'
import { equipped } from '../poses'
import type { CharacterScene } from '../scene'

// One bell in the rack: fist by the collarbone, elbow on the ribs, the bell on the outside of the
// forearm. It turns out on the way up to a locked elbow beside the ear.
const PATH: [number, Reach][] = [
  [0, [0.15, 0.15, 0.04]],
  [0.35, [0.13, 0.25, 0.2]],
  [0.65, [0.08, 0.29, 0.36]],
  [1, [0, 0.19, 0.538]],
]
const camera = { yaw: 50, pitch: 8 }
const pressed = equipped(
  'kettlebell-press',
  {
    handsOnChest: true,
    grips: true,
    keys: dense(36, (t) => {
      const up = ease(
        [
          [0.04, 0],
          [0.4, 1],
          [0.52, 1],
          [0.97, 0],
        ],
        t,
      )
      const loaded = along(PATH, up)
      const elbow: V3 = [-0.1 - 0.2 * up, -0.35 - 0.8 * up, -1 + 0.6 * up]
      return {
        ...standing(loaded, { share: 0.25 }),
        hands: { L: [...loaded], R: [0.06, -0.3, -0.5] },
        elbows: { L: elbow, R: [1, 0.5, 0] },
      }
    }),
  },
  { camera, still: 0.02, reps: 1, shows: 'left' },
)

const { inHand } = layers(camera)
export const scene: CharacterScene = {
  ...pressed,
  // The bell lies against the back of the forearm, so the arm covers it all loop long.
  body: (t) => {
    const body = pressed.body(t)
    return { ...body, gear: body.gear?.map((item) => inHand(body, 'L', item)) }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [{ hand: 'L', what: 'kettlebellL' }],
}

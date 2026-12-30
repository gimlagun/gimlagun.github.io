import type { SceneChecks } from '../checks/types'
import { RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import { layers } from '../overhead'
import { equipped, squat, stance } from '../poses'
import type { CharacterScene } from '../scene'

// One hand holds the end of the bar, whose other end turns on the floor: the hand can only follow that
// arc, forward and up. The chest leans into it.
const ANCHOR: V3 = [-1.535, 0, 0.03]
const BAR = 1.87
// The hips stay where they are, so that the press does not push the body back.
const stand = squat({ on: stance({ width: 0.24 }), lean: 8, pelvis: 5.6 })
const camera = { yaw: 36, pitch: 8 }
const pressed = equipped(
  'landmine-press',
  {
    grips: true,
    keys: dense(30, (t) => {
      const up = ease(
        [
          [0.04, 0],
          [0.4, 1],
          [0.5, 1],
          [0.97, 0],
        ],
        t,
      )
      const lean = 8 + 3 * up
      const angle = (43.2 + 12.7 * up) * RAD
      return {
        ...stand,
        chest: { pitch: lean },
        face: { pitch: 0 },
        hands: {
          L: [ANCHOR[0] + BAR * Math.cos(angle), -0.165, ANCHOR[2] + BAR * Math.sin(angle)],
          R: [-0.13, 0.3, 0.85],
        },
        elbows: { L: [0.1, -0.35 - 0.3 * up, -1], R: [1, 0.5, 0] },
      }
    }),
  },
  { camera, still: 0.45, reps: 1, shows: 'left' },
)

const { inHand } = layers(camera)
export const scene: CharacterScene = {
  ...pressed,
  body: (t) => {
    const body = pressed.body(t)
    // The thick end of the bar lies in the fist.
    const gear = body.gear?.map((item) => {
      if (item.kind === 'box') return { ...item, back: 0.4 }
      return item.kind === 'rod' && item.r > 0.02 ? inHand(body, 'L', item) : item
    })
    return { ...body, gear }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [{ hand: 'L', what: 'anchoredBar' }],
}

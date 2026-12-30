import type { SceneChecks } from '../checks/types'
import { RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import { PRESS, pressMachine } from '../overhead'
import { perform, type Movement } from '../perform'
import { seated, turned, type Pose } from '../poses'
import type { CharacterScene } from '../scene'

// The levers turn about an axis behind the shoulders: from the hands beside the shoulders, out a little
// and up, to just short of straight arms.
const PIVOT = [-0.31, 1.225] as const
const LEVER = 0.44
const camera = { yaw: -46, pitch: 8 }
const movement: Movement = {
  grips: true,
  keys: dense(30, (t) => {
    const up = ease(PRESS, t)
    const angle = (-22 + 67.5 * up) * RAD
    const hand = (y: number): V3 => [
      -PIVOT[0] - LEVER * Math.cos(angle),
      y,
      PIVOT[1] + LEVER * Math.sin(angle),
    ]
    // Written facing -x and turned round to the machine.
    const pose: Pose = {
      ...seated({ height: 0.44, lean: -4, width: 0.3, toesOut: 10 }),
      face: {},
      hands: { L: hand(-0.27), R: hand(0.27) },
      elbows: { L: [-0.25, -0.8, -1 + 0.6 * up], R: [-0.25, 0.8, -1 + 0.6 * up] },
    }
    return turned(pose, 180)
  }),
}
export const scene: CharacterScene = {
  camera,
  still: 0.46,
  reps: 1,
  body: (t) => {
    const body = perform(movement, t)
    return { ...body, gear: pressMachine(camera, body, { pivot: PIVOT, wide: 0.37 }) }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'hip', on: 'machine' }],
  holds: [
    { hand: 'L', what: 'leverL' },
    { hand: 'R', what: 'leverR' },
  ],
}

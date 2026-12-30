import type { SceneChecks } from '../checks/types'
import { RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import { PRESS, pressMachine } from '../overhead'
import { perform, type Movement } from '../perform'
import { seated, turned, type Pose } from '../poses'
import type { CharacterScene } from '../scene'

// The levers hang from an axis over the knees, so the handles move nearly level: from beside the chest,
// with the elbows behind the ribs, to just short of straight arms.
const PIVOT = [0.29, 1.62] as const
const LEVER = 0.72
const camera = { yaw: -55, pitch: 8 }
const movement: Movement = {
  grips: true,
  keys: dense(30, (t) => {
    const out = ease(PRESS, t)
    const angle = (-17.5 + 32.7 * out) * RAD
    const hand = (y: number): V3 => [
      -PIVOT[0] - LEVER * Math.sin(angle),
      y,
      PIVOT[1] - LEVER * Math.cos(angle),
    ]
    // Written facing -x and turned round to the machine.
    const pose: Pose = {
      ...seated({ height: 0.44, lean: -4, width: 0.3, toesOut: 10 }),
      face: {},
      hands: { L: hand(-0.29), R: hand(0.29) },
      elbows: { L: [1, -0.75, -0.35], R: [1, 0.75, -0.35] },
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
    return { ...body, gear: pressMachine(camera, body, { pivot: PIVOT, wide: 0.44 }) }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'hip', on: 'machine' }],
  holds: [
    { hand: 'L', what: 'leverL' },
    { hand: 'R', what: 'leverR' },
  ],
}

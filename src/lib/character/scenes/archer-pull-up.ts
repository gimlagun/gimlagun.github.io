import { SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { ARM, BAR, gripped, hangFrom, neckUnder, onPullUpBar, wrists } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bothSides } from '../poses'

const WIDTH = 1.08
const low = neckUnder(WIDTH)
const HIGH = 0.06
const BACK = 0.115

const movement: Movement = {
  keys: dense(
    36,
    (t) => {
      const up = ease(
        [
          [0.02, 0],
          [0.2, 1],
          [0.25, 1],
          [0.48, 0],
        ],
        t,
      )
      const z = low[2] + (BAR - HIGH - low[2]) * up
      const away = Math.min(1, up / 0.6)
      const x = low[0] + (BACK - low[0]) * away * away * (3 - 2 * away)
      const chest = -11 * Math.sin(Math.min(1, up / 0.75) * (Math.PI / 2))
      // To the left hand, just as far as the other arm reaches when it stays straight.
      const [wx, wy, wz] = wrists(WIDTH).R
      const y = wy - SHOULDER - Math.sqrt(ARM ** 2 - (x - wx) ** 2 - (z - wz) ** 2)
      const pose = hangFrom({
        neck: [x, 0, z],
        chest,
        pelvis: chest * 0.8,
        width: WIDTH,
        elbows: [-0.2, 0.5, -1],
        face: -6 * up,
        legs: { thigh: 3 - 3 * up, knee: 12 + 12 * up },
      })
      const beside = ([px, py, pz]: V3): V3 => [px, py + y, pz]
      return {
        ...pose,
        hip: beside(pose.hip),
        feet: { L: beside(pose.feet.L), R: beside(pose.feet.R) },
      }
    },
    0.5,
  ),
}

export const scene = onPullUpBar(bothSides(movement), {
  half: 0.76,
  camera: { yaw: 72, pitch: 6 },
  still: 0.225,
  reps: 2,
})

export const checks: SceneChecks = gripped

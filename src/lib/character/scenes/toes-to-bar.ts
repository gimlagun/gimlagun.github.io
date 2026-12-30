import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, neckUnder, onPullUpBar } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.56
/** At the top, for straight legs whose toes meet the front of the bar. */
const TOP = { tilt: 11.25, chest: -15, pelvis: -35, thigh: 177 }

const movement: Movement = {
  keys: dense(48, (t) => {
    const up = ease(
      [
        [0.03, 0],
        [0.4, 1],
        [0.48, 1],
        [0.96, 0],
      ],
      t,
    )
    // Half-way, with the legs level, the hips are at their farthest back.
    const level = Math.sin(Math.PI * up)
    return hangFrom({
      neck: neckUnder(WIDTH, TOP.tilt * up + 4 * level),
      chest: TOP.chest * up ** 2 + 11 * level,
      pelvis: TOP.pelvis * up,
      face: 6 * level,
      width: WIDTH,
      legs: { thigh: 2 + (TOP.thigh - 2) * up, knee: 4, point: 40 - 10 * up },
    })
  }),
}

export const scene = onPullUpBar(movement, { camera: { yaw: 24, pitch: 6 }, still: 0.44, reps: 1 })

export const checks: SceneChecks = {
  ...gripped,
  planted: [
    ...gripped.planted,
    { point: 'toeL', on: 'bar', from: 0.4, to: 0.48 },
    { point: 'toeR', on: 'bar', from: 0.4, to: 0.48 },
  ],
}

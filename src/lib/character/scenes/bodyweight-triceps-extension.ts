import { HIP, RAD } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { equipped, feet, onToes, type Pose } from '../poses'
import { both, LEG, withFingers } from './push-up'

/** Wrists on the wall at -0.68, as high as the forehead. */
const HANDS = [-0.635, 1.42] as const
const foot = both((side) => onToes({ ball: [0.46, side * HIP, 0], toward: 0 }, 38))
const [ax, , az] = foot.L.ankle

/** The body in one line, turned about the ankles. */
function pose(slope: number): Pose {
  const chest = { pitch: 90 - slope }
  return {
    hip: [ax - LEG * Math.cos(slope * RAD), 0, az + LEG * Math.sin(slope * RAD)],
    pelvis: chest,
    chest,
    ...feet(foot),
    knees: [-0.3, 0, -1],
    hands: both((side) => [HANDS[0], side * 0.18, HANDS[1]]),
    elbows: both((side) => [-0.6, side * 0.2, -1]),
  }
}
// The slope at which the arms are straight, and the one with the forearms along the wall.
const [STRAIGHT, BENT] = [61.7, 49.5]

const movement: Movement = {
  keys: dense(24, (t) =>
    pose(
      ease(
        [
          [0, STRAIGHT],
          [0.46, BENT],
          [0.55, BENT],
          [0.95, STRAIGHT],
        ],
        t,
      ),
    ),
  ),
}

export const scene = withFingers(
  equipped('bodyweight-triceps-extension', movement, {
    camera: { yaw: 14, pitch: 8 },
    still: 0.5,
    reps: 1,
  }),
  both(() => [0, 0, 1]),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', on: 'wall' },
    { point: 'handR', on: 'wall' },
    { point: 'ballL' },
    { point: 'ballR' },
  ],
  holds: [],
}

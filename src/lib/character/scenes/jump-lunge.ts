import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key } from '../perform'
import { bothSides, feet, rolling, spot } from '../poses'
import { authored } from '../scene'

// Ten frames in the air, about as high as that time allows. The feet leave and land where the lunges
// stand, so nothing slides, and the arms change over with the legs.
type Foot = [x: number, z: number, heel: number]
type Moment = { t: number; hip: number; front: Foot; back: Foot; swing: number }

/** Half a loop, from the bottom of one lunge to the bottom of the next. `front` is the foot in front
 * at its start, `swing` how far that side's arm is forward. */
const jump: Moment[] = [
  { t: 0, hip: 0.5, front: [-0.47, 0, 0], back: [0.43, 0, 60], swing: -1 },
  { t: 0.04, hip: 0.5, front: [-0.47, 0, 0], back: [0.43, 0, 60], swing: -1 },
  { t: 0.13, hip: 0.65, front: [-0.47, 0, 0], back: [0.43, 0, 60], swing: -0.9 },
  { t: 0.19, hip: 0.82, front: [-0.47, 0, 42], back: [0.43, 0, 64], swing: -0.6 },
  { t: 0.22, hip: 0.98, front: [-0.3, 0.075, 48], back: [0.27, 0.12, 58], swing: -0.3 },
  { t: 0.25, hip: 1.035, front: [-0.02, 0.18, 40], back: [-0.02, 0.18, 40], swing: 0 },
]
const arm = (forward: number, side: 1 | -1): V3 => [
  0.04 + 0.24 * forward,
  side * (0.25 - 0.03 * forward),
  -0.4 + 0.1 * forward + 0.02 * forward ** 2,
]
/** `swing` is how far the left arm is forward. */
const key = (t: number, hip: number, left: Foot, right: Foot, swing: number): Key => ({
  t,
  hip: [0, 0, hip],
  pelvis: { pitch: 3 },
  chest: { pitch: 6, twist: -8 * swing },
  hands: { L: arm(swing, 1), R: arm(-swing, -1) },
  elbows: { L: [1, -0.4, -0.2], R: [1, 0.4, -0.2] },
  ...feet({
    L: rolling(spot('L', left[0], { z: left[1] }), left[2]),
    R: rolling(spot('R', right[0], { z: right[1] }), right[2]),
  }),
  knees: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
})
const up = jump.map(({ t, hip, front, back, swing }) => key(t, hip, front, back, swing))
// The landing is the take-off backwards, with the legs changed over.
const down = jump
  .slice(1, -1)
  .reverse()
  .map(({ t, hip, front, back, swing }) => key(0.5 - t, hip, back, front, -swing))
const movement = bothSides({ handsOnChest: true, onBall: ['L', 'R'], keys: [...up, ...down] })

export const scene = authored(movement, {
  camera: { yaw: 32, pitch: 9 },
  still: 0.01,
  reps: 2,
  shows: 'both',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.81, to: 0.19 },
    { point: 'ballR', from: 0.81, to: 0.19 },
    { point: 'ballL', from: 0.31, to: 0.69 },
    { point: 'ballR', from: 0.31, to: 0.69 },
    { point: 'footL', from: 0.88, to: 0.12 },
    { point: 'footR', from: 0.38, to: 0.62 },
  ],
  holds: [],
  quick: 17,
}

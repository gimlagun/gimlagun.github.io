import type { SceneChecks } from '../checks/types'
import { eachHop, floorLine, hopping, onBothBalls, swaying } from '../hops'
import { feet, rolling, sides, turned, type Pose } from '../poses'
import { authored } from '../scene'

// Facing the viewer, with the feet together on one side of the line and then on the other: nine frames for a
// hop, four on the floor and five in the air, 5 cm high. The feet go far to the side and the trunk hardly.
const LONG = 9
const HOPS = 6
const CONTACT = 4
/** From the line to the middle between the feet, and to the centre of the weight at its farthest. */
const FEET = 0.17
const WEIGHT = 0.055

const heel = eachHop(LONG, [
  [0, 28],
  [CONTACT, 34],
  [6.5, 14],
])
const knee = eachHop(LONG, [
  [0, 18],
  [CONTACT / 2, 24],
  [CONTACT, 14],
  [6.5, 24],
])
/** Frames until the feet are on the same side again. */
const BOTH = 2 * LONG
/** Of the feet along x: they stand still until take-off. */
const place = eachHop(BOTH, [
  [0, FEET],
  [CONTACT, FEET],
  [LONG, -FEET],
  [LONG + CONTACT, -FEET],
])
// In the air the weight keeps its speed, and it turns round while the feet are down.
const weight = swaying(WEIGHT, { at: CONTACT / 2, turn: CONTACT, half: LONG })
const movement = { handsOnChest: true, grips: true, onBall: ['L', 'R'] as ('L' | 'R')[] }
const keys = hopping({
  count: HOPS,
  contact: CONTACT,
  flight: LONG - CONTACT,
  heel,
  knee,
  movement,
  // The hips follow the feet a quarter of the way.
  aside: (frame) => 0.75 * Math.abs(place(frame)) + 0.03,
  across: (frame) => weight(frame),
  pose: (frame, height, up, heels) => {
    const x = place(frame)
    const share = x / FEET
    // Before the turn toward the viewer the figure's left is -y, which becomes +x.
    const on = sides((side) => rolling({ ball: [-0.07, side * 0.056 - x, up], toward: 0 }, heels))
    const pelvis = { pitch: 9, roll: -5 * share }
    const pose: Pose = {
      hip: [0.02, 0, height],
      pelvis,
      chest: { pitch: 11, roll: 2 * share },
      face: { pitch: 4 },
      ...feet(on),
      knees: [-1, 0, 0],
      hands: sides((side) => [0.2, side * -0.27, -0.33]),
      elbows: sides((side) => [1, side * 0.9, -0.3]),
    }
    return turned(pose, 90, movement)
  },
})

export const scene = authored(
  { ...movement, keys, gear: () => [floorLine(0)] },
  { camera: { yaw: 14, pitch: 11 }, still: 0.03 },
)

export const checks: SceneChecks = {
  planted: onBothBalls(HOPS, CONTACT / LONG),
  holds: [],
  quick: 18,
}

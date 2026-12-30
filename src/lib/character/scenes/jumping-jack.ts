import type { SceneChecks } from '../checks/types'
import { HIP, RAD } from '../body'
import { eachHop, hopping, onBothBalls } from '../hops'
import { feet, kneesOver, rolling, sides, turned, type Pose } from '../poses'
import { authored } from '../scene'

// Facing the viewer: a jump that opens the legs and one that closes them, 11 frames each. Five of those are
// in the air, 5 cm high. The arms never stop and are overhead when the feet are down and wide.
const LONG = 11
const JUMPS = 6
const CONTACT = 6
const [TOGETHER, WIDE] = [0.075, 0.33]
/** Frames of a whole repetition. */
const BOTH = 2 * LONG

const heel = eachHop(LONG, [
  [0, 28],
  [CONTACT, 34],
  [8.5, 22],
])
const knee = eachHop(LONG, [
  [0, 16],
  [CONTACT / 2, 28],
  [CONTACT, 12],
  [8.5, 14],
])
const out = eachHop(BOTH, [
  [0, TOGETHER],
  [CONTACT, TOGETHER],
  [LONG, WIDE],
  [LONG + CONTACT, WIDE],
])
const arms = eachHop(BOTH, [
  [1, 9],
  [CONTACT + 1, 78],
  [LONG + 1, 170],
  [LONG + CONTACT + 1, 92],
])
const movement = { handsOnChest: true, onBall: ['L', 'R'] as ('L' | 'R')[] }
const keys = hopping({
  count: JUMPS,
  contact: CONTACT,
  flight: LONG - CONTACT,
  heel,
  knee,
  movement,
  aside: (frame) => Math.abs(out(frame) - HIP),
  pose: (frame, height, up, heels) => {
    const wide = out(frame)
    const share = (wide - TOGETHER) / (WIDE - TOGETHER)
    const on = sides((side) =>
      rolling(
        { ball: [-0.06, side * (wide + 0.02 * share), up], toward: -side * (4 + 14 * share) },
        heels,
      ),
    )
    const pelvis = { pitch: 4 }
    const angle = arms(frame) * RAD
    const pose: Pose = {
      hip: [0.015, 0, height],
      pelvis,
      chest: { pitch: 4 },
      face: { pitch: 0 },
      ...feet(on),
      knees: kneesOver([0.015, 0, height], pelvis, on),
      // A soft bend in the elbows, and a little in front of the body.
      hands: sides((side) => [
        0.06,
        side * -(0.168 + 0.53 * Math.sin(angle)),
        -0.53 * Math.cos(angle),
      ]),
      elbows: sides((side) => [1, side * (1 - Math.cos(angle)), -Math.sin(angle)]),
    }
    return turned(pose, 90, movement)
  },
})

export const scene = authored(
  { ...movement, keys },
  { camera: { yaw: 12, pitch: 7 }, still: 12.5 / 66, reps: 3 },
)

export const checks: SceneChecks = {
  planted: onBothBalls(JUMPS, CONTACT / LONG),
  holds: [],
  quick: 24,
}

import type { SceneChecks } from '../checks/types'
import { eachHop, hopping, onBothBalls } from '../hops'
import { feet, kneesOver, rolling, sides, spot } from '../poses'
import { authored } from '../scene'

// Nine frames for a hop: three on the floor and six in the air, 8 cm high. The knees keep their small bend
// and the ankles do the work, with the toes pulled up in the air.
const LONG = 9
const HOPS = 6
const CONTACT = 3
const heel = eachHop(LONG, [
  [0, 30],
  [CONTACT, 36],
  [5.6, -12],
  [6.8, -12],
])
const knee = eachHop(LONG, [
  [0, 10],
  [CONTACT / 2, 14],
  [CONTACT, 6],
  [6, 9],
])
const arms = eachHop(LONG, [
  [1.4, 0],
  [5.6, 1],
])
const movement = { handsOnChest: true, grips: true, onBall: ['L', 'R'] as ('L' | 'R')[] }
const keys = hopping({
  count: HOPS,
  contact: CONTACT,
  flight: LONG - CONTACT,
  heel,
  knee,
  movement,
  pose: (frame, height, up, heels) => {
    const on = sides((_, k) => rolling(spot(k, -0.055, { z: up, out: 0.09 }), heels))
    const pelvis = { pitch: 2 }
    const swing = arms(frame)
    return {
      hip: [0, 0, height],
      pelvis,
      chest: { pitch: 3 },
      face: { pitch: 0 },
      ...feet(on),
      knees: kneesOver([0, 0, height], pelvis, on),
      hands: sides((side) => [0.17 + 0.07 * swing, side * -0.22, -0.36 + 0.07 * swing]),
      elbows: sides((side) => [1, side * 0.5, -0.3]),
    }
  },
})

export const scene = authored(
  { ...movement, keys },
  { camera: { yaw: 32, pitch: 7 }, still: 0.13, reps: 6 },
)

export const checks: SceneChecks = {
  planted: onBothBalls(HOPS, CONTACT / LONG),
  holds: [],
  quick: 18,
}

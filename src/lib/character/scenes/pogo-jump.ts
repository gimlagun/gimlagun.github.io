import type { SceneChecks } from '../checks/types'
import { eachHop, hopping, onBothBalls } from '../hops'
import { feet, kneesOver, rolling, sides, spot } from '../poses'
import { authored } from '../scene'

// Ten frames for a hop: three on the floor and seven in the air, 10 cm high. The knees keep their small bend
// and the ankles do the work, with the toes pulled up in the air.
const LONG = 10
const HOPS = 5
const CONTACT = 3
const heel = eachHop(LONG, [
  [0, 24],
  [1.4, 3],
  [CONTACT, 40],
  [5.7, -14],
  [7.6, -14],
])
const knee = eachHop(LONG, [
  [0, 11],
  [CONTACT, 6],
  [6.5, 9],
])
const arms = eachHop(LONG, [
  [1.4, 0],
  [6, 1],
])
const movement = { handsOnChest: true, grips: true, onBall: ['L', 'R'] as ('L' | 'R')[] }
const keys = hopping({
  count: HOPS,
  contact: CONTACT,
  flight: LONG - CONTACT,
  heel,
  knee,
  movement,
  pose: (frame, height, up) => {
    const on = sides((_, k) => rolling(spot(k, -0.055, { z: up, out: 0.09 }), heel(frame)))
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

export const scene = authored({ ...movement, keys }, { camera: { yaw: 32, pitch: 7 }, still: 0.13 })

export const checks: SceneChecks = {
  planted: onBothBalls(HOPS, 0.3),
  holds: [],
  quick: 18,
}

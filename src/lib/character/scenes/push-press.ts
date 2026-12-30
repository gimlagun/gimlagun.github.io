import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, FEET, heldBarbell, pressing, standing, type Reach } from '../overhead'
import { feet, onToes, rolling } from '../poses'
import { authored } from '../scene'

// Down a quarter squat and hard up onto the toes with the bar still on the shoulders. Only then do the
// arms take over. The knees give a little when the bar comes back.
const PATH: [number, Reach][] = [
  [0, [0.135, 0.225, 0.03]],
  [0.35, [0.172, 0.235, 0.18]],
  [0.65, [0.135, 0.238, 0.34]],
  [1, [0.005, 0.228, 0.536]],
]
/** How far the hips are below standing tall: the dip, almost straight legs in the drive, and straight. */
const lower = (t: number) =>
  ease(
    [
      [0.05, 0],
      [0.17, 0.155],
      [0.275, 0.007],
      [0.42, 0],
      [0.79, 0],
      [0.87, 0.04],
      [0.98, 0],
    ],
    t,
  )
const heel = (t: number) =>
  ease(
    [
      [0.2, 0],
      [0.28, 24],
      [0.31, 24],
      [0.4, 0],
    ],
    t,
  )
const press = (t: number) =>
  ease(
    [
      [0.245, 0],
      [0.45, 1],
      [0.57, 1],
      [0.88, 0],
    ],
    t,
  )
const camera = { yaw: 56, pitch: 8 }
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    onBall: ['L', 'R'],
    keys: dense(60, (t) => {
      const [up, raised] = [press(t), heel(t)]
      const lean = -3 * (1 - up) - 4 * Math.sin(Math.PI * up)
      const hands = along(PATH, up)
      const on = { L: onToes(FEET.L, raised), R: onToes(FEET.R, raised) }
      return {
        ...standing(hands, { lean, on, lower: lower(t) }),
        ...feet({ L: rolling(FEET.L, raised), R: rolling(FEET.R, raised) }),
        ...pressing(hands, [0.4 + 0.45 * up, 0.25 + 0.7 * up, -1 + 0.4 * up], lean),
      }
    }),
    gear: heldBarbell(camera),
  },
  { camera, still: 0.17, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.41, to: 0.19 },
    { point: 'footR', from: 0.41, to: 0.19 },
  ],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}

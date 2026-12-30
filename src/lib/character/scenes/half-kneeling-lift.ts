import type { SceneChecks } from '../checks/types'
import { add, type V3 } from '../body'
import { cableTo } from '../keys'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Facing the viewer, left knee up: from the low pulley by the right hip to above the left shoulder.
const LOW: V3 = [-1, -0.2, 0.14]
const rise = (t: number, chest: number, hands: V3): Key => ({
  t,
  hip: [0, 0, 0.465],
  pelvis: { yaw: 90, pitch: 2 },
  chest: { yaw: chest, pitch: 3 },
  hands: { L: add(hands, [0.02, -0.02, 0]), R: add(hands, [-0.02, 0.02, 0]) },
  feet: { L: [0.12, -0.42, 0.085], R: [-0.09, 0.42, 0.12] },
  // The arm that crosses the body keeps its elbow up.
  elbows: { L: [0.6, -0.7, -0.18], R: [-0.4, 0.35, -0.9] },
  toes: { L: [0.1, -1, 0], R: [0, -0.1, -1] },
  instep: { L: [0, 0, 1], R: [0, -1, 0] },
  knees: { L: [0.1, -1, 1], R: [0, -1, -1] },
})
const movement: Movement = {
  grips: true,
  keys: [
    rise(0, 58, [-0.3, -0.35, 0.61]),
    rise(0.21, 90, [-0.025, -0.425, 0.92]),
    rise(0.42, 126, [0.333, -0.34, 1.305]),
    rise(0.55, 126, [0.333, -0.34, 1.305]),
    rise(0.78, 90, [-0.025, -0.425, 0.92]),
  ],
  gear: ({ arms }) => [
    { kind: 'rod', a: [LOW[0], LOW[1], 0], b: [LOW[0], LOW[1], 1.5], r: 0.03, name: 'column' },
    ...cableTo(LOW, arms),
  ],
}

export const scene = authored(movement, {
  camera: { yaw: 18, pitch: 8 },
  still: 0.48,
  reps: 1,
  shows: 'right',
})

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'kneeR' }],
  holds: [
    { hand: 'L', what: 'handle' },
    { hand: 'R', what: 'handle' },
  ],
}

import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Movement } from '../perform'
import type { Pose } from '../poses'
import { authored } from '../scene'

// Head to the left. The right foot lands in front, so that the surf stance faces the viewer. The hands
// stay beside the lower ribs until the feet are under the body.
const HAND: { L: V3; R: V3 } = { L: [-0.2, -0.27, 0.045], R: [-0.2, 0.28, 0.045] }
const FRONT: V3 = [-0.27, 0.02, 0.085]
const BACK: V3 = [0.36, 0.02, 0.085]
const UP: V3 = [0, 0, 1]
const DOWN: V3 = [0, 0, -1]

const lying: Pose = {
  hip: [0.05, 0, 0.11],
  pelvis: { pitch: 90 },
  chest: { pitch: 82 },
  face: { pitch: 50 },
  hands: HAND,
  elbows: { L: [0.5, -0.5, 1], R: [0.5, 0.5, 1] },
  feet: { L: [0.875, -0.1, 0.065], R: [0.875, 0.1, 0.065] },
  toes: { L: [1, 0, 0], R: [1, 0, 0] },
  instep: { L: DOWN, R: DOWN },
  knees: { L: [-0.05, 0, -1], R: [-0.05, 0, -1] },
}
// The chest first, then the hips, on tucked toes.
const pushing: Pose = {
  ...lying,
  hip: [0.05, 0, 0.27],
  pelvis: { pitch: 86 },
  chest: { pitch: 70 },
  elbows: { L: [1, -0.6, 0.4], R: [1, 0.6, 0.4] },
  feet: { L: [0.86, -0.1, 0.17], R: [0.86, 0.1, 0.17] },
  toes: { L: [-0.15, 0, -1], R: [-0.15, 0, -1] },
  instep: { L: [-1, 0, 0.15], R: [-1, 0, 0.15] },
}
const pushed: Pose = {
  ...pushing,
  hip: [0.06, 0, 0.46],
  pelvis: { pitch: 84 },
  chest: { pitch: 76 },
  elbows: { L: [1, -0.5, 0], R: [1, 0.5, 0] },
  feet: { L: [0.83, -0.1, 0.19], R: [0.83, 0.1, 0.19] },
}
// Both feet in the air, on their way between the hands.
const tucking: Pose = {
  ...pushed,
  hip: [0.08, 0.03, 0.575],
  pelvis: { pitch: 100, yaw: 10 },
  chest: { pitch: 98, yaw: 5 },
  feet: { L: [0.54, -0.02, 0.2], R: [0.3, 0.0, 0.17] },
  toes: { L: [-0.6, -0.3, -0.8], R: [-0.8, -0.1, -0.6] },
  instep: { L: [-0.8, 0, 0.6], R: [-0.6, 0, 0.8] },
  knees: { L: [-1, -0.3, -0.2], R: [-1, 0.1, 0] },
}
const landed: Pose = {
  ...tucking,
  hip: [0.09, 0.09, 0.58],
  pelvis: { pitch: 52, yaw: 48 },
  chest: { pitch: 66, yaw: 34 },
  face: { pitch: 30, yaw: 10 },
  hands: { L: [-0.2, -0.3, 0.12], R: [-0.36, 0.2, 0.14] },
  feet: { L: BACK, R: FRONT },
  elbows: { L: [0.5, 1, 0.2], R: [0.8, 1, -0.1] },
  toes: { L: [-0.25, -1, 0], R: [-0.7, -0.75, 0] },
  instep: { L: UP, R: UP },
  knees: { L: [-0.1, -1, 0.1], R: [-0.9, -0.6, 0.1] },
}
const surfing: Pose = {
  ...landed,
  hip: [0.07, 0.13, 0.62],
  pelvis: { pitch: 30, yaw: 66 },
  chest: { pitch: 42, yaw: 52 },
  face: { pitch: 8, yaw: 12 },
  hands: { L: [0.42, -0.42, 0.95], R: [-0.62, -0.1, 0.98] },
  elbows: { L: [0, 1, -0.5], R: [0.3, 1, -0.5] },
}
const order: [number, Pose][] = [
  [0, lying],
  [0.06, lying],
  [0.115, pushing],
  [0.16, pushed],
  [0.21, tucking],
  [0.27, landed],
  [0.38, surfing],
  [0.57, surfing],
  // Back the same way, slower.
  [0.68, landed],
  [0.74, tucking],
  [0.81, pushed],
  [0.87, pushing],
  [0.95, lying],
]
const movement: Movement = { fingers: [-1, 0, 0], keys: order.map(([t, pose]) => ({ t, ...pose })) }

export const scene = authored(movement, { camera: { yaw: 24, pitch: 12 }, still: 0.45, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: 0.95, to: 0.21 },
    { point: 'handR', from: 0.95, to: 0.21 },
    { point: 'handL', from: 0.74, to: 0.95 },
    { point: 'handR', from: 0.74, to: 0.95 },
    { point: 'footL', from: 0.27, to: 0.67 },
    { point: 'footR', from: 0.27, to: 0.67 },
  ],
  holds: [],
  quick: 20,
}

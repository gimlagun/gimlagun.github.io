import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// World's greatest stretch, facing left. The left leg, nearest to the viewer, steps forward; the right
// hand is planted, and the left arm opens toward the front leg.

const PLANTED: V3 = [-0.47, 0.13, 0.045]
const FRONT_FOOT: V3 = [-0.42, -0.2, 0.085]
const BACK_FOOT: V3 = [0.46, 0.11, 0.17]
const UP: V3 = [0, 0, 1]

type Pose = Omit<Key, 't'>
const side = (y: number): V3 => [0, y, 0.085]
const stand: Pose = {
  hip: [0, 0, 0.912],
  pelvis: {},
  chest: {},
  hands: { L: [-0.02, -0.25, 0.86], R: [-0.02, 0.25, 0.86] },
  elbows: { L: [1, -0.3, 0], R: [1, 0.3, 0] },
  feet: { L: side(-0.11), R: side(0.11) },
  toes: { L: [-1, -0.1, 0], R: [-1, 0.1, 0] },
  instep: { L: UP, R: UP },
  knees: { L: [-1, -0.2, 0], R: [-1, 0, 0] },
}
const stepping: Pose = {
  ...stand,
  hip: [-0.03, 0, 0.88],
  feet: { L: [-0.2, -0.16, 0.18], R: side(0.11) },
}
const stepped: Pose = {
  ...stand,
  hip: [-0.12, 0, 0.83],
  pelvis: { pitch: 4 },
  chest: { pitch: 6 },
  hands: { L: [-0.16, -0.26, 0.8], R: [-0.16, 0.26, 0.8] },
  feet: { L: FRONT_FOOT, R: side(0.11) },
}
const tucked = {
  toes: { L: [-1, -0.1, 0], R: [-0.4, 0, -1] },
  instep: { L: UP, R: [-1, 0, 0.3] },
} satisfies Partial<Pose>
const reaching: Pose = {
  ...stepped,
  hip: [-0.12, 0, 0.77],
  feet: { L: FRONT_FOOT, R: [0.22, 0.11, 0.2] },
  toes: { L: [-1, -0.1, 0], R: [-0.7, 0, -0.7] },
  instep: { L: UP, R: [-0.6, 0, 0.6] },
  knees: { L: [-1, -0.25, 0.2], R: [-1, 0, -0.4] },
}
const lunge: Pose = {
  ...stepped,
  ...tucked,
  hip: [-0.1, 0, 0.62],
  pelvis: { pitch: 6 },
  chest: { pitch: 12 },
  hands: { L: [-0.36, -0.22, 0.72], R: [-0.4, 0.2, 0.72] },
  feet: { L: FRONT_FOOT, R: BACK_FOOT },
  knees: { L: [-1, -0.3, 0.3], R: [-1, 0, -1] },
}
// Back knee on the floor, chest inside the front knee, both hands down.
const down: Pose = {
  ...lunge,
  hip: [-0.08, 0.03, 0.445],
  pelvis: { pitch: 52 },
  chest: { pitch: 82 },
  hands: { L: [-0.44, -0.04, 0.06], R: PLANTED },
  elbows: { L: [0.8, -0.3, 0.2], R: [0.6, 1, 0] },
  knees: { L: [-1, -0.45, 0.4], R: [-1, 0, -1] },
}
const open: Pose = {
  ...down,
  chest: { pitch: 68, twist: 62 },
  hands: { L: [-0.47, -0.17, 1.42], R: PLANTED },
  elbows: { L: [0.8, -0.3, 0], R: [0.6, 1, 0] },
}
const halfway: Pose = {
  ...down,
  chest: { pitch: 76, twist: 28 },
  hands: { L: [-0.66, -0.42, 0.62], R: PLANTED },
  elbows: { L: [0.7, -0.5, 0.5], R: [0.6, 1, 0] },
}
const order: [number, Pose][] = [
  [0, stand],
  [0.06, stepping],
  [0.12, stepped],
  [0.17, reaching],
  [0.23, lunge],
  [0.34, down],
  [0.37, down],
  [0.44, halfway],
  [0.52, open],
  [0.64, open],
  [0.71, halfway],
  [0.77, down],
  [0.84, lunge],
  [0.89, reaching],
  [0.93, stepped],
  [0.965, stepping],
]
const movement: Movement = { fingers: [-1, 0, 0], keys: order.map(([t, pose]) => ({ t, ...pose })) }

export const scene = authored(movement, { camera: { yaw: 28, pitch: 10 }, still: 0.58 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0.12, to: 0.93 },
    { point: 'footR', from: 0.93, to: 0.12 },
    { point: 'handR', from: 0.34, to: 0.77 },
    { point: 'handL', from: 0.34, to: 0.37 },
    { point: 'kneeR', from: 0.34, to: 0.77 },
  ],
  holds: [],
  accepted: [
    { rule: 'jump', parts: ['kneeL'], upTo: 8, why: 'The first step starts at once.', todo: true },
    {
      rule: 'floor',
      parts: ['shoeR'],
      upTo: 4,
      why: 'A tucked foot bends at the toes; the drawn shoe is stiff.',
    },
    {
      rule: 'through',
      parts: ['foreL-shinL', 'foreL-thighL', 'handL-thighL', 'upperL-shinL', 'upperL-thighL'],
      upTo: 12,
      why: 'The left arm passes through the front leg to get inside it and out again.',
      todo: true,
    },
    { rule: 'planted', parts: ['handL'], upTo: 4, why: 'The hand touches down for a moment only.' },
    {
      rule: 'jump',
      parts: ['elbowL'],
      upTo: 11,
      why: 'The elbow turns over quickly at the start and end of the reach.',
      todo: true,
    },
    {
      rule: 'bend',
      parts: ['spine'],
      upTo: 3,
      why: 'The full reach to the ceiling, checked with the user.',
    },
  ],
}

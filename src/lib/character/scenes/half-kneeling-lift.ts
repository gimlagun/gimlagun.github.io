import type { SceneChecks } from '../checks/types'
import { add, type V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Facing the viewer, left knee up: from the low pulley by the right hip to above the left shoulder.
const LOW: V3 = [-1, 0, 0.14]
const rise = (t: number, chest: number, hands: V3): Key => ({
  t,
  hip: [0, 0, 0.49],
  pelvis: { yaw: 90, pitch: 2 },
  chest: { yaw: chest, pitch: 3 },
  hands: { L: add(hands, [0.03, -0.03, 0]), R: add(hands, [-0.03, 0.03, 0]) },
  feet: { L: [0.12, -0.42, 0.085], R: [-0.1, 0.42, 0.1] },
  toes: { L: [0.1, -1, 0], R: [0, -0.5, -1] },
  knees: { L: [0.1, -1, 1], R: [0, -1, -1] },
})
const movement: Movement = {
  grips: true,
  keys: [
    rise(0, 52, [-0.34, -0.2, 0.56]),
    rise(0.21, 90, [-0.02, -0.44, 0.92]),
    rise(0.42, 126, [0.36, -0.28, 1.32]),
    rise(0.55, 126, [0.36, -0.28, 1.32]),
    rise(0.78, 90, [-0.02, -0.44, 0.92]),
  ],
  gear: ({ arms }) => [
    { kind: 'rod', a: [LOW[0], 0, 0], b: [LOW[0], 0, 1.5], r: 0.03, name: 'column' },
    { kind: 'rod', a: LOW, b: arms.R.end, r: 0.007, name: 'cable' },
  ],
}

export const scene = authored(movement, { camera: { yaw: 18, pitch: 8 }, still: 0.48 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'kneeR' }, { point: 'handL', on: 'handR' }],
  holds: [{ hand: 'R', what: 'cable' }],
  accepted: [
    { rule: 'planted', parts: ['kneeR'], upTo: 4, why: 'The knee floats a little.', todo: true },
    {
      rule: 'planted',
      parts: ['handL'],
      upTo: 4,
      why: 'The hands start too far apart for one handle.',
      todo: true,
    },
    {
      rule: 'floor',
      parts: ['shoeR'],
      upTo: 11,
      why: 'The toes of the back foot go deep into the floor.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperL-torso'],
      upTo: 7,
      why: 'The arm sinks into the ribs by the hip.',
      todo: true,
    },
    {
      rule: 'jump',
      parts: ['elbowR'],
      upTo: 7,
      why: 'The elbow arrives at the top abruptly.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperR-cable'],
      upTo: 4,
      why: 'The cable runs through the upper arm at the top.',
      todo: true,
    },
  ],
}

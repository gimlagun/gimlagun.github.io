import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Side-on to a high pulley: from beside the pulley to the opposite hip, hips and ribs turning.
const PULLEY: V3 = [-1, 0, 2]
const chop = (
  t: number,
  x: number,
  z: number,
  y: number,
  chest: number,
  pelvis: number,
  hipX: number,
  hipZ: number,
  pitch: number,
  pivot: number,
): Key => ({
  t,
  hip: [hipX, 0, hipZ],
  pelvis: { yaw: pelvis, pitch: pitch * 0.5 },
  chest: { yaw: chest, pitch },
  hands: { L: [x + 0.03, y - 0.03, z], R: [x - 0.03, y + 0.03, z] },
  feet: { L: [0.3, 0, 0.085], R: [-0.3, 0, 0.085 + pivot * 0.05] },
  toes: { L: [0.35 - pivot * 0.1, -1, 0], R: [-0.45 + pivot * 0.6, -1, -pivot * 0.3] },
  knees: [0, -1, 0.1],
})
const movement: Movement = {
  grips: true,
  keys: [
    chop(0, -0.36, 1.62, -0.3, 38, 68, -0.07, 0.86, -2, 0),
    chop(0.22, -0.06, 1.2, -0.52, 88, 88, 0, 0.83, 8, 0.2),
    chop(0.42, 0.4, 0.74, -0.26, 138, 112, 0.08, 0.78, 20, 1),
    chop(0.54, 0.4, 0.74, -0.26, 138, 112, 0.08, 0.78, 20, 1),
    chop(0.78, -0.06, 1.2, -0.52, 88, 88, 0, 0.83, 8, 0.2),
  ],
  gear: ({ arms }) => [
    { kind: 'rod', a: [PULLEY[0], 0, 0], b: PULLEY, r: 0.03, name: 'column' },
    { kind: 'rod', a: PULLEY, b: arms.R.end, r: 0.007, name: 'cable' },
  ],
}

export const scene = authored(movement, { camera: { yaw: 10, pitch: 8 }, still: 0 })

export const checks: SceneChecks = {
  planted: [{ point: 'ankleL' }, { point: 'toeR' }, { point: 'handL', on: 'handR' }],
  holds: [{ hand: 'R', what: 'cable' }],
  accepted: [
    {
      rule: 'planted',
      parts: ['toeR'],
      upTo: 6,
      why: 'The foot turns round its ankle instead of the ball of the foot.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperR-cable'],
      upTo: 6,
      why: 'The cable runs through the upper arm at the bottom.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperR-torso'],
      upTo: 5,
      why: 'The arm sinks into the ribs at the bottom.',
      todo: true,
    },
    {
      rule: 'jump',
      parts: ['elbowR'],
      upTo: 8,
      why: 'The elbow turns over at the bottom.',
      todo: true,
    },
  ],
}

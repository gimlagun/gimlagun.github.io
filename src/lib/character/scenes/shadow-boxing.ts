import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Left foot forward; the rear hip and heel turn into the cross.
const box = (t: number, move: 'guard' | 'jab' | 'cross'): Key => ({
  t,
  hip: [move === 'guard' ? 0 : -0.03, 0, move === 'guard' ? 0.85 : 0.83],
  pelvis: { yaw: { guard: -28, jab: -34, cross: 16 }[move], pitch: 4 },
  chest: { yaw: { guard: -34, jab: -52, cross: 34 }[move], pitch: 8 },
  face: { yaw: 0, pitch: 6 },
  hands: {
    L: move === 'jab' ? [-0.75, -0.06, 1.33] : [-0.3, -0.12, 1.36],
    R: move === 'cross' ? [-0.7, 0.0, 1.32] : [-0.22, 0.1, 1.34],
  },
  feet: { L: [-0.24, -0.1, 0.085], R: [0.24, 0.12, move === 'cross' ? 0.13 : 0.1] },
  toes: { L: [-1, 0.25, 0], R: move === 'cross' ? [-1, 0.05, -0.35] : [-1, 0.6, -0.1] },
  knees: [-1, 0, 0],
})
const movement: Movement = {
  grips: true,
  keys: [
    box(0, 'guard'),
    box(0.1, 'jab'),
    box(0.2, 'guard'),
    box(0.32, 'cross'),
    box(0.42, 'guard'),
    box(0.55, 'jab'),
    box(0.65, 'guard'),
    box(0.77, 'cross'),
    box(0.87, 'guard'),
  ],
}

export const scene = authored(movement, { camera: { yaw: 30, pitch: 8 }, still: 0.32 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'toeR' }],
  holds: [],
  quick: 16,
  accepted: [
    {
      rule: 'planted',
      parts: ['toeR'],
      upTo: 7,
      why: 'The foot turns round its ankle instead of the ball of the foot.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperR-torso'],
      upTo: 8,
      why: 'The guarding arm sinks into the ribs during the jab.',
      todo: true,
    },
    {
      rule: 'jump',
      parts: ['elbowL', 'elbowR'],
      upTo: 11,
      why: 'The elbow snaps straight at the end of the punch.',
      todo: true,
    },
  ],
}

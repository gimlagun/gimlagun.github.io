import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableTo } from '../keys'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Side-on to a high pulley: from beside the pulley to the opposite hip, hips and ribs turning.
const PULLEY: V3 = [-1, -0.2, 2]
// Where the elbows point: high by the pulley, past the chest, and at the far hip.
const HIGH: Key['elbows'] = { L: [0.31, 0, -1.02], R: [-0.385, 0.22, -1.11] }
const PAST: Key['elbows'] = { L: [0.3, -0.3, -0.89], R: [-0.48, -0.235, -0.61] }
const LOW: Key['elbows'] = { L: [0.67, -0.7, -0.61], R: [-0.33, -0.22, -0.105] }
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
  elbows: Key['elbows'],
): Key => ({
  t,
  elbows,
  hip: [hipX, 0, hipZ],
  pelvis: { yaw: pelvis, pitch: pitch * 0.5 },
  chest: { yaw: chest, pitch },
  hands: { L: [x + 0.03, y - 0.03, z], R: [x - 0.03, y + 0.03, z] },
  feet: { L: [0.3, 0, 0.085], R: [-0.34, -0.09, 0] },
  heels: { R: pivot * 45 },
  toes: { L: [0.35 - pivot * 0.1, -1, 0], R: [-0.45 + pivot * 1.1, -1, 0] },
  knees: [0, -1, 0.1],
})
const movement: Movement = {
  grips: true,
  onBall: ['R'],
  keys: [
    chop(0, -0.36, 1.62, -0.3, 38, 68, -0.07, 0.86, -2, 0, HIGH),
    chop(0.22, -0.06, 1.195, -0.49, 88, 88, 0, 0.83, 8, 0.2, PAST),
    chop(0.42, 0.43, 0.78, -0.31, 139, 112, 0.08, 0.78, 20, 1, LOW),
    chop(0.54, 0.43, 0.78, -0.31, 139, 112, 0.08, 0.78, 20, 1, LOW),
    chop(0.78, -0.06, 1.195, -0.49, 88, 88, 0, 0.83, 8, 0.2, PAST),
  ],
  gear: ({ arms }) => [
    { kind: 'rod', a: [PULLEY[0], PULLEY[1], 0], b: PULLEY, r: 0.03, name: 'column' },
    ...cableTo(PULLEY, arms),
  ],
}

export const scene = authored(movement, { camera: { yaw: 10, pitch: 8 }, still: 0 })

export const checks: SceneChecks = {
  planted: [{ point: 'ankleL' }, { point: 'ballR' }],
  holds: [
    { hand: 'L', what: 'handle' },
    { hand: 'R', what: 'handle' },
  ],
}

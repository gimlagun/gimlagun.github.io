import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Facing the viewer: a step to the left, back to the middle, and the same to the right. The mannequin
// only shows one side, but the instructions switch.
const WIDE = 0.27
const OUT = 0.7
type Moment = { t: number; hip: V3; lean: number; foot: [out: number, z: number, heel: number] }
const rep: Moment[] = [
  { t: 0, hip: [0, 0, 0.88], lean: 2, foot: [WIDE, 0, 0] },
  { t: 0.03, hip: [0.03, 0, 0.875], lean: 4, foot: [0.33, 0.04, 14] },
  { t: 0.08, hip: [0.15, 0.03, 0.82], lean: 12, foot: [0.58, 0.05, 6] },
  { t: 0.13, hip: [0.29, 0.07, 0.72], lean: 21, foot: [OUT, 0, 0] },
  { t: 0.22, hip: [0.5, 0.17, 0.5], lean: 36, foot: [OUT, 0, 0] },
  { t: 0.27, hip: [0.5, 0.17, 0.5], lean: 36, foot: [OUT, 0, 0] },
  { t: 0.36, hip: [0.31, 0.08, 0.71], lean: 22, foot: [OUT, 0, 0] },
  { t: 0.41, hip: [0.17, 0.03, 0.82], lean: 12, foot: [0.58, 0.05, 8] },
  { t: 0.455, hip: [0.05, 0, 0.87], lean: 4, foot: [0.36, 0.04, 12] },
  { t: 0.49, hip: [0, 0, 0.88], lean: 2, foot: [WIDE, 0, 0] },
]
const key = ({ t, hip, lean, foot: [out, z, heel] }: Moment, side: 'L' | 'R'): Key => {
  const left = side === 'L'
  const home: V3 = [left ? -WIDE : WIDE, -0.1, 0]
  const stepping: V3 = [left ? out : -out, -0.1, z]
  return {
    t: left ? t : t + 0.5,
    hip: [left ? hip[0] : -hip[0], hip[1], hip[2]],
    pelvis: { yaw: 90, pitch: lean * 0.8 },
    chest: { yaw: 90, pitch: lean },
    face: { yaw: 90, pitch: lean * 0.4 },
    // Together in front of the chest, against the weight of the hips behind.
    hands: { L: [0.3, 0.075, -0.12], R: [0.3, -0.075, -0.12] },
    elbows: { L: [0.7, 0, -1], R: [-0.7, 0, -1] },
    feet: left ? { L: stepping, R: home } : { L: home, R: stepping },
    toes: { L: [0.18, -1, 0], R: [-0.18, -1, 0] },
    heels: left ? { L: heel, R: 0 } : { L: 0, R: heel },
    knees: { L: [0.18, -1, 0], R: [-0.18, -1, 0] },
  }
}
const movement: Movement = {
  handsOnChest: true,
  onBall: ['L', 'R'],
  keys: [...rep.map((moment) => key(moment, 'L')), ...rep.map((moment) => key(moment, 'R'))],
}

export const scene = authored(movement, { camera: { yaw: 14, pitch: 9 }, still: 0.245 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footR', from: 0.99, to: 0.5 },
    { point: 'footL', from: 0.49, to: 0 },
    { point: 'footL', from: 0.13, to: 0.36 },
    { point: 'footR', from: 0.63, to: 0.86 },
    { point: 'handL', on: 'handR' },
  ],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}

import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { dense, prone, PRONE_NECK } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// Front crawl: an arm pulls under the body while the other comes back over it.
const DEPTH = 0.62
const stroke = (phase: number, side: 1 | -1): V3 => {
  const over = Math.max(0, -Math.sin(phase))
  const reach = 0.54 - 0.13 * over
  return [
    PRONE_NECK[0] - reach * Math.cos(phase),
    side * (0.17 + 0.14 * over),
    DEPTH + 0.04 - reach * Math.sin(phase) * (over ? 0.75 : 1),
  ]
}
const movement: Movement = {
  keys: dense(24, (t) => {
    const phase = t * 2 * Math.PI
    const kick = 0.08 * Math.sin(3 * phase)
    const roll = -32 * Math.sin(phase)
    return {
      ...prone,
      hip: [0.05, 0, DEPTH],
      pelvis: { pitch: 90, twist: roll * 0.5 },
      chest: { pitch: 88, twist: roll },
      face: { pitch: 80, twist: roll * 0.3 },
      hands: { L: stroke(phase, -1), R: stroke(phase + Math.PI, 1) },
      feet: { L: [0.86, -0.08, DEPTH + kick], R: [0.86, 0.08, DEPTH - kick] },
    }
  }),
}

export const scene = authored(movement, { camera: { yaw: 24, pitch: 14 }, still: 0.2 })

export const checks: SceneChecks = {
  planted: [],
  holds: [],
  accepted: [
    {
      rule: 'through',
      parts: ['upperL-torso', 'upperR-torso'],
      upTo: 5,
      why: 'The arm sinks into the ribs at the end of the pull.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['foreL-thighL', 'foreR-thighR', 'handL-thighL', 'handR-thighR'],
      upTo: 6,
      why: 'The hand brushes the thigh at the end of the pull.',
      todo: true,
    },
    {
      rule: 'bend',
      parts: ['elbowL', 'elbowR'],
      upTo: 25,
      why: 'The elbow turns the wrong way early in the recovery.',
      todo: true,
    },
  ],
}

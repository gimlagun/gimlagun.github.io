import type { SceneChecks } from '../checks/types'
import { lerp, RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// Sitting with straight legs: one foot turns out against the band.
const movement: Movement = {
  keys: dense(12, (t) => {
    const out =
      ease(
        [
          [0, 0],
          [0.4, 42],
          [0.55, 42],
        ],
        t,
      ) * RAD
    return {
      hip: [0.25, 0, 0.12],
      pelvis: { pitch: -10 },
      chest: { pitch: -14 },
      hands: { L: [0.56, -0.26, 0.06], R: [0.56, 0.26, 0.06] },
      elbows: [1, 0, 0.2],
      feet: { L: [-0.57, -0.11, 0.08], R: [-0.57, 0.11, 0.08] },
      toes: { L: [-0.25, -Math.sin(out), Math.cos(out)], R: [-0.25, 0, 1] },
      knees: [0, 0, 1],
      instep: [1, 0, 0],
    }
  }),
  // The band, around the balls of both feet.
  gear: ({ legs }) => {
    const ball = (k: 'L' | 'R') => lerp(legs[k].shoe[3] as V3, legs[k].shoe[8] as V3, 0.5)
    return [{ kind: 'rod', a: ball('L'), b: ball('R'), r: 0.016, name: 'band' }]
  },
}

export const scene = authored(movement, { camera: { yaw: 40, pitch: 16 }, still: 0.48 })

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'handL' },
    { point: 'handR' },
    { point: 'heelL' },
    { point: 'heelR' },
  ],
  holds: [],
  accepted: [
    {
      rule: 'planted',
      parts: ['heelL'],
      upTo: 4,
      why: 'The foot turns round its ankle, so the heel slides.',
      todo: true,
    },
    {
      rule: 'floor',
      parts: ['shoeL'],
      upTo: 2,
      why: 'The foot turns round its ankle, so the heel sinks.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['shoeL-band'],
      upTo: 4,
      why: 'The band runs through the shoe instead of round it.',
      todo: true,
    },
  ],
}

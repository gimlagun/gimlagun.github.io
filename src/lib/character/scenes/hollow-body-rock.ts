import type { SceneChecks } from '../checks/types'
import { RAD, type V3 } from '../body'
import { hollow } from '../core'
import { dense } from '../keys'
import { authored } from '../scene'

// The bowl of the hollow hold as one stiff piece, rocking between the shoulder blades and the hips. Its
// back is very nearly part of a circle, which rolls over the floor without sliding.
const RADIUS = 1.206
/** The hips from the middle of that circle, in the shape of the still hold. */
const [X, Z] = [0.0599, -1.0878]

/** Where the hips are when the bowl has rolled by `turn` degrees, toward the feet. */
const rolled = (turn: number): V3 => {
  const [s, c] = [Math.sin(turn * RAD), Math.cos(turn * RAD)]
  return [RADIUS * turn * RAD + X * c + Z * s, 0, RADIUS + Z * c - X * s]
}

export const scene = authored(
  {
    keys: dense(30, (t) => {
      const turn = -3.5 + 12.5 * Math.cos(2 * Math.PI * t)
      return hollow(rolled(turn), { turn })
    }),
  },
  { camera: { yaw: 24, pitch: 21 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'back' }],
  holds: [],
  accepted: [
    {
      rule: 'planted',
      parts: ['back'],
      upTo: 5,
      why: 'The rounded back rolls over the floor, so no point of it stays in one place.',
    },
  ],
}

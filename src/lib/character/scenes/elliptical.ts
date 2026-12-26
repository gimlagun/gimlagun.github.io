import type { Vec2 } from '@/lib/exerciseAnimation'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted } from '../scene'

const mannequin = animationOf('elliptical')
/** Nearer than the mannequin's, so that the arms never lock. */
const nearer = ([x, z]: Vec2): Vec2 => [x + 0.05, z]

export const scene = converted(
  {
    ...mannequin,
    keys: mannequin.keys.map((key) => {
      const { hands } = key
      if (!hands || !('L' in hands)) return key
      return { ...key, hands: { L: nearer(hands.L), R: nearer(hands.R) } }
    }),
  },
  { camera: { yaw: 34, pitch: 8 }, still: 0.25, hints: { handsOut: 0.27 } },
)

export const checks: SceneChecks = { planted: [], holds: holding('elliptical') }

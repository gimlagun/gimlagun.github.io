import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped } from '../poses'
import {
  both,
  CAMERA,
  flatBench,
  holding,
  lying,
  onBench,
  onItsBench,
  repetition,
  TORSO,
} from './bench-press'

// The upper arms stay upright and only the elbows bend, until the bar is just above the forehead.
const body = lying()
const [STRAIGHT, BENT] = [5, 117]
const elbow = both((side): V3 => [
  body.hip[0] - TORSO,
  side * SHOULDER,
  body.hip[2] + MANNEQUIN.upperArm,
])
const hands = (down: number) => {
  const angle = (STRAIGHT + (BENT - STRAIGHT) * down) * RAD
  const fore: V3 = [-Math.sin(angle), 0, Math.cos(angle)]
  return {
    L: add(elbow.L, fore, MANNEQUIN.forearm),
    R: add(elbow.R, fore, MANNEQUIN.forearm),
  }
}

export const scene = onBench(
  equipped(
    'skull-crusher',
    {
      elbows: [1, 0, 0],
      keys: dense(36, (t) => ({ ...body, hands: hands(repetition(t)) })),
    },
    { camera: CAMERA, still: 0.5 },
  ),
  flatBench(),
  SHOULDER,
)

export const checks: SceneChecks = {
  planted: [...onItsBench],
  holds: holding('barbell'),
}

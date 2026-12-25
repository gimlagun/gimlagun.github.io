import { lerp, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped } from '../poses'
import type { CharacterScene } from '../scene'
import {
  besideArm,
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

// Both palms under the upper end of one dumbbell. The elbows keep a soft bend, and the arms go back on
// an arc until they are just below the line of the bench.
const body = lying()
const SOFT = 0.505
const [OVER_CHEST, BEHIND_HEAD] = [-11, 97]

const pullover = onBench(
  equipped(
    'dumbbell-pullover',
    {
      keys: dense(36, (t) => {
        const angle = (OVER_CHEST + (BEHIND_HEAD - OVER_CHEST) * repetition(t)) * RAD
        const [back, up] = [Math.sin(angle), Math.cos(angle)]
        return {
          ...body,
          hands: both((side): V3 => [
            body.hip[0] - TORSO - SOFT * back,
            side * 0.06,
            body.hip[2] + SOFT * up,
          ]),
          elbows: both((side): V3 => [0.5 * up, side, 0.5 * back]),
        }
      }),
    },
    { camera: CAMERA, still: 0.4 },
  ),
  flatBench(),
)

/** The near hand stays in front of the dumbbell, also when the arms come toward the viewer. */
export const scene: CharacterScene = {
  ...pullover,
  body: (t) => {
    const body = pullover.body(t)
    const held = lerp(body.arms.L.tip, body.arms.R.tip, 0.5)
    const upper = { kind: 'rod', a: held, b: held, r: 0 } as const
    const back = Math.max(0, besideArm(upper, body.arms.R, CAMERA).back ?? 0)
    const gear = body.gear?.map((item) => (item.name === 'dumbbell' ? { ...item, back } : item))
    return { ...body, gear }
  },
}

export const checks: SceneChecks = { planted: onItsBench, holds: holding('dumbbell') }

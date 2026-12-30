import { lerp, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import type { CharacterScene } from '../scene'
import { holding, onItsBench } from '../checks/lying'
import { levelBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { SPINE, besideArm, equipped, lying, onBench, lyingSides } from '../poses'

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
          hands: lyingSides((side): V3 => [
            body.hip[0] - SPINE - SOFT * back,
            side * 0.06,
            body.hip[2] + SOFT * up,
          ]),
          elbows: lyingSides((side): V3 => [0.5 * up, side, 0.5 * back]),
        }
      }),
    },
    { camera: { yaw: 30, pitch: 18 }, still: 0.4, reps: 1 },
  ),
  levelBench(),
)

/** The near hand stays in front of the dumbbell, also when the arms come toward the viewer. */
export const scene: CharacterScene = {
  ...pullover,
  body: (t) => {
    const body = pullover.body(t)
    const held = lerp(body.arms.L.tip, body.arms.R.tip, 0.5)
    const upper = { kind: 'rod', a: held, b: held, r: 0 } as const
    const back = Math.max(0, besideArm(upper, body.arms.R, pullover.camera).back ?? 0)
    const gear = body.gear?.map((item) => (item.name === 'dumbbell' ? { ...item, back } : item))
    return { ...body, gear }
  },
}

export const checks: SceneChecks = { planted: onItsBench, holds: holding('dumbbell') }

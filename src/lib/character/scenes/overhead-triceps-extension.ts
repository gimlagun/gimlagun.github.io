import type { SceneChecks } from '../checks/types'
import { add, lerp, type Body, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import { folding, palm, standing } from '../overhead'
import { authored } from '../scene'

// One dumbbell hangs from both palms under its upper end. Only the forearms move: down behind the head
// and up until the arms are straight, with the elbows beside the head.
const dumbbell = (body: Pick<Body, 'arms'>): Gear[] => {
  const grip = lerp(palm(body, 'L'), palm(body, 'R'), 0.5)
  const at = (up: number): V3 => add(grip, [0, 0, 1], up)
  const end = (up: number): Gear => ({
    kind: 'disc',
    at: at(up),
    axis: [0, 0, 1],
    r: 0.065,
    thick: 0.06,
  })
  const handle: Gear = { kind: 'rod', a: at(-0.16), b: at(0.04), r: 0.014 }
  return [handle, end(-0.155), end(0.045)].map((item) => ({ ...item, name: 'dumbbell' }))
}
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const folded = ease(
        [
          [0.05, 128],
          [0.4, 0],
          [0.5, 0],
          [0.97, 128],
        ],
        t,
      )
      return {
        ...standing([0, 0, 0.5], { share: 0.2 }),
        ...folding(folded, { tilt: 4, apart: [0.14 + (0.015 * folded) / 128, 0.08] }),
      }
    }),
    gear: dumbbell,
  },
  { camera: { yaw: 40, pitch: 8 }, still: 0.02, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbell' },
    { hand: 'R', what: 'dumbbell' },
  ],
}

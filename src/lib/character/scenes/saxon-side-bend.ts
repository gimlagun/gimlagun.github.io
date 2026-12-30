import { add, frameOf, HIP, sub, unit, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { heldDumbbell } from '../overhead'
import { bothSides, feet, flat, kneesOver, spine, stance, turned, type Pose } from '../poses'
import { authored } from '../scene'

// Facing the viewer, two light dumbbells on straight arms overhead. The waist bends to the left, comes
// back to the middle and bends to the right; the hips stay where they are.
const on = stance({ width: 0.34, toesOut: 8 })
const both = { L: flat(on.L), R: flat(on.R) }
const HIPS: V3 = [0, 0, 0.085 + Math.sqrt(0.826 ** 2 - (0.17 - HIP) ** 2)]
const camera = { yaw: 5, pitch: 12 }

function bent(over: number): Pose {
  const [pelvis, chest] = [{ roll: 3 * over }, { roll: 34 * over }]
  const { f, l, u } = frameOf(chest)
  const neck = add(HIPS, spine(pelvis, chest))
  const hand = (side: 1 | -1) => add(add(add(neck, u, 0.5365), l, side * 0.2), f, 0.02)
  return {
    hip: HIPS,
    pelvis,
    chest,
    face: { roll: 28 * over },
    ...feet(both),
    knees: kneesOver(HIPS, pelvis, both),
    hands: { L: hand(1), R: hand(-1) },
    elbows: { L: l, R: add([0, 0, 0], l, -1) },
  }
}

const keys = dense(
  36,
  (t) =>
    turned(
      bent(
        ease(
          [
            [0.02, 0],
            [0.24, 1],
            [0.29, 1],
            [0.48, 0],
          ],
          t,
        ),
      ),
      90,
    ),
  0.5,
)

export const scene = authored(
  bothSides(
    {
      grips: true,
      keys,
      // The handles stay in line with the shoulders.
      gear: ({ arms }) => {
        const across = unit(sub(arms.L.root, arms.R.root))
        return (['L', 'R'] as Side[]).flatMap((k) => heldDumbbell(camera, { arms }, k, across))
      },
    },
    90,
  ),
  { camera, still: 0.26, reps: 2, shows: 'both' },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}

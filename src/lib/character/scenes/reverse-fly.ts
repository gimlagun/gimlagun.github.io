import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { RAD } from '../body'
import { dense } from '../keys'
import type { Reach } from '../overhead'
import { stance } from '../poses'
import { armAlong, armInSpace, dumbbellsAcross, raisedBy } from '../raises'
import { bentOver } from '../rows'
import { authored } from '../scene'

// Bent over with a flat back that stays still. The arms open from under the shoulders until they are in line
// with them, palms facing each other below.
const camera = { yaw: 56, pitch: 12 }
const { neck, ...body } = bentOver(stance({ width: 0.26, toesOut: 8 }), {
  lean: 68,
  shoulders: -0.24,
  leg: 0.79,
})
const SOFT = 16
const out = (angle: number): Reach => [0, Math.sin(angle * RAD), -Math.cos(angle * RAD)]

export const scene = authored(
  {
    grips: true,
    keys: dense(36, (t) => {
      const angle = 1 + 87 * raisedBy(t)
      const arm = armAlong(out(angle + SOFT / 2), out(angle - SOFT / 2))
      const [l, r] = [
        armInSpace(neck, body.chest, 'L', arm),
        armInSpace(neck, body.chest, 'R', arm),
      ]
      return {
        ...body,
        face: { pitch: 34 },
        hands: { L: l.hand, R: r.hand },
        elbows: { L: l.elbow, R: r.elbow },
      }
    }),
    gear: dumbbellsAcross(camera, [1, 0, 0]),
  },
  { camera, still: 0.38, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}

import { add, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bridge, BRIDGE_FEET, headDown, lyingFoot, type Foot } from '../poses'
import { authored } from '../scene'

// The near leg works. The other one stays straight and comes up with the body, in line with it at the top.
const FREE = 0.115
const planted = lyingFoot(BRIDGE_FEET, -0.1)
const free = (hip: V3, slope: number): Foot => {
  const along: V3 = [Math.cos(slope), 0, Math.sin(slope)]
  const front: V3 = [-Math.sin(slope), 0, Math.cos(slope)]
  const ankle = add([hip[0], FREE, hip[2]], along, 0.828)
  const [toes, instep] = [add(front, along, 0.25), add(add([0, 0, 0], along, -1), front, 0.25)]
  return { at: ankle, toes, instep, heel: 0, ankle }
}
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(36, (t) => {
    const lift = ease(
      [
        [0.02, 0],
        [0.34, 1],
        [0.46, 1],
        [0.95, 0],
      ],
      t,
    )
    const { hip, slope } = bridge({ L: planted, R: planted }, lift)
    const leg = free(hip, slope - 2 * RAD * (1 - lift))
    return bridge({ L: leg, R: planted }, lift).pose
  }),
}

export const scene = headDown(
  authored(movement, { camera: { yaw: 26, pitch: 14 }, still: 0.4, reps: 1, shows: 'right' }),
)

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }, { point: 'head' }, { point: 'footR' }],
  holds: [],
}

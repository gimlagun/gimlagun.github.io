import type { Gear, V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { kneePad } from '../equipment/machines'
import { BAR, gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.62
const place = pullUp({ width: WIDTH })

const movement: Movement = {
  keys: dense(48, (t) => {
    const up = ease(
      [
        [0.03, 0],
        [0.4, 1],
        [0.47, 1],
        [0.97, 0],
      ],
      t,
    )
    return hangFrom({
      ...place(up),
      width: WIDTH,
      elbows: [-0.35 + 0.25 * up, 0.8, -1],
      face: -8 * up,
      // On the knees, and the pad comes along.
      legs: { thigh: 8 - 8 * up, knee: 98 - 8 * up, point: 60 },
    })
  }),
}

/** The top of the machine as high as the bar here. */
const raised = ([x, y, z]: V3): V3 => [x, y, z > 2 ? z + BAR - 2.05 : z]
const fitted = (item: Gear): Gear => {
  if (item.kind === 'rod') return { ...item, a: raised(item.a), b: raised(item.b) }
  if (item.kind === 'band') return { ...item, points: item.points.map(raised) }
  return item
}

export const scene = onPullUpBar(movement, {
  half: 0.48,
  gear: (body) => kneePad(body).map((item) => ({ ...fitted(item), name: 'machine' })),
  camera: { yaw: 48, pitch: 6 },
  still: 0.44,
  reps: 1,
})

export const checks: SceneChecks = gripped

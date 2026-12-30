import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableBar, PULL, pulldownStation } from '../cables'
import { dense, ease } from '../keys'
import { along, pressing, type Reach } from '../overhead'
import { seated } from '../poses'
import { authored, type CharacterScene } from '../scene'

// Facing the column with the thighs under the roller. The wide bar comes down in front of the face to the
// upper chest, with the elbows under it.
const PATH: [number, Reach][] = [
  [0, [0.1, 0.36, 0.493]],
  [0.5, [0.19, 0.36, 0.2]],
  [1, [0.145, 0.36, -0.075]],
]
const PULLEY: V3 = [-0.11, 0, 1.92]
const camera = { yaw: 38, pitch: 8 }
const pull = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const pulled = ease(PULL, t)
      const lean = -4 - 8 * pulled
      return {
        ...seated({ height: 0.41, lean, width: 0.26 }),
        face: { pitch: -6 },
        ...pressing(along(PATH, pulled), [-0.35, 0.5, -1], lean),
      }
    }),
    gear: (body) => cableBar(camera, body, PULLEY, 0.14),
  },
  { camera, still: 0.45, reps: 1 },
)
export const scene: CharacterScene = {
  ...pull,
  body: (t) => {
    const body = pull.body(t)
    return { ...body, gear: [...pulldownStation(body, PULLEY), ...(body.gear ?? [])] }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'hip', on: 'machine' }],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
}

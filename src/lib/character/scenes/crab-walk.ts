import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { flowing } from '../gait'
import { flat, sides, SPINE, type Pose } from '../poses'
import type { CharacterScene } from '../scene'
import { crawling } from '../supports'

// Belly up and feet first: the right hand with the left foot, then the left hand with the right foot.
// The hips stay up and the chest open.
const GAIT = { step: 0.26, swing: 0.4 }
const HIP: V3 = [-0.16, 0, 0.36]
const LEAN = -63
const neckX = HIP[0] + SPINE * Math.sin((-LEAN * Math.PI) / 180)

const pose = (t: number): Pose => {
  const first = GAIT.swing / 2
  const hand = { R: crawling(GAIT, t, -first), L: crawling(GAIT, t, 0.5 - first) }
  const foot = { L: hand.R, R: hand.L }
  const on = sides((side, k) =>
    flat({
      ball: [HIP[0] - 0.55 - foot[k].ahead, side * 0.12, 0.05 * foot[k].up],
      toward: -side * 5,
    }),
  )
  return {
    hip: HIP,
    pelvis: { pitch: LEAN },
    chest: { pitch: LEAN },
    face: { pitch: LEAN + 44 },
    hands: sides((side, k): V3 => [neckX - hand[k].ahead, side * 0.22, 0.045 + 0.05 * hand[k].up]),
    // Back, toward the head, and a little out.
    elbows: sides((side): V3 => [1, side * 0.4, 0]),
    feet: { L: on.L.at, R: on.R.at },
    toes: { L: on.L.toes, R: on.R.toes },
    instep: { L: on.L.instep, R: on.R.instep },
    knees: [-0.3, 0, 1],
  }
}

export const scene: CharacterScene = {
  body: flowing(pose, { handsOnChest: false, fingers: [-1, 0, 0] }),
  camera: { yaw: 32, pitch: 12 },
  still: 0.98,
}

// The floor moves under the figure, so nothing stays on one spot of the picture: see `crawling`.
export const checks: SceneChecks = { planted: [], holds: [] }

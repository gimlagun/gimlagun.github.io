import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { flowing } from '../gait'
import { onToes, sides, SPINE, type Pose } from '../poses'
import type { CharacterScene } from '../scene'
import { crawling } from '../supports'

// Small steps of the right hand with the left foot, then the left hand with the right foot. The back
// stays level and the knees a few centimetres off the floor.
const GAIT = { step: 0.3, swing: 0.4 }
const HIP: V3 = [0.2, 0, 0.505]
/** From the hips to the middle of the way of each foot, where the knee is right under the hip. */
const FEET = 0.42
const PITCH = 82
const neckX = HIP[0] - SPINE * Math.sin((PITCH * Math.PI) / 180)

const pose = (t: number): Pose => {
  const first = GAIT.swing / 2
  const hand = { R: crawling(GAIT, t, -first), L: crawling(GAIT, t, 0.5 - first) }
  const foot = { L: hand.R, R: hand.L }
  // The toes hang down from a foot in the air: it goes high enough to keep them off the floor.
  const on = sides((side, k) =>
    onToes(
      {
        ball: [HIP[0] + FEET + 0.03 - foot[k].ahead, side * 0.11, 0.062 * foot[k].up],
        toward: 0,
      },
      58 - 10 * foot[k].up,
    ),
  )
  return {
    hip: HIP,
    pelvis: { pitch: PITCH },
    chest: { pitch: PITCH },
    face: { pitch: 66 },
    hands: sides((side, k): V3 => [neckX - hand[k].ahead, side * 0.19, 0.045 + 0.06 * hand[k].up]),
    elbows: sides((side): V3 => [1, side * 0.5, 0]),
    feet: { L: on.L.at, R: on.R.at },
    toes: { L: on.L.toes, R: on.R.toes },
    instep: { L: on.L.instep, R: on.R.instep },
    knees: [-0.4, 0, -1],
  }
}

export const scene: CharacterScene = {
  body: flowing(pose, { handsOnChest: false, fingers: [-1, 0, 0] }),
  camera: { yaw: 30, pitch: 10 },
  still: 0.98,
}

// The floor moves under the figure, so nothing stays on one spot of the picture: see `crawling`.
export const checks: SceneChecks = { planted: [], holds: [] }

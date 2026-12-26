import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, lerp, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { flowing } from '../gait'
import { ease } from '../keys'
import { onToes, sides, SPINE, type Pose } from '../poses'
import type { CharacterScene } from '../scene'

// As if running: one knee under the chest while the other foot stands, and a quick switch in the air.
// The hands, the hips and the flat back stay where they are.
const [WIDE, WRIST] = [0.2, 0.045]
/** High enough for a knee to pass over the floor, and hardly above the line from shoulders to feet. */
const HIPS = 0.468
const leg = MANNEQUIN.thigh + MANNEQUIN.shin - 0.004
const arm = Math.sqrt(0.538 ** 2 - (WIDE - SHOULDER) ** 2)

const back = onToes({ ball: [0.8, 0, 0], toward: 0 }, 70)
const hip: V3 = [back.ankle[0] - Math.sqrt(leg ** 2 - (HIPS - back.ankle[2]) ** 2), 0, HIPS]
const slope = Math.asin((WRIST + arm - HIPS) / SPINE)
const trunk = { pitch: 90 - slope / RAD }
const neckX = hip[0] - SPINE * Math.cos(slope)
/** The ankle and the heel of the leg whose knee is under the chest. Its foot does not touch the floor. */
const [FRONT, HEEL]: [V3, number] = [[hip[0] + 0.17, 0, 0.2], 34]

/** The left foot stands from 0.36 to 0.64, and its knee is in front around 0. */
const foot = (t: number, side: 1 | -1) => {
  // The power lets the straight knee start and end gently.
  const front =
    ease(
      [
        [0.07, 1],
        [0.38, 0],
        [0.62, 0],
        [0.93, 1],
      ],
      t,
    ) ** 1.2
  const [x, , z] = lerp(back.ankle, FRONT, front)
  const heel = (70 + (HEEL - 70) * front) * RAD
  // High enough to keep the toes from dragging over the floor.
  const lift = 0.07 * Math.sin(Math.PI * front) ** 2
  return {
    ankle: [x, side * HIP, z + lift] as V3,
    toes: [-Math.cos(heel), 0, -Math.sin(heel)] as V3,
    instep: [-Math.sin(heel), 0, Math.cos(heel)] as V3,
  }
}

const pose = (t: number): Pose => {
  const [L, R] = [foot(t, -1), foot((t + 0.5) % 1, 1)]
  return {
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: trunk.pitch - 18 },
    hands: sides((side): V3 => [neckX, side * WIDE, WRIST]),
    elbows: sides((side): V3 => [1, side * 0.5, 0]),
    feet: { L: L.ankle, R: R.ankle },
    toes: { L: L.toes, R: R.toes },
    instep: { L: L.instep, R: R.instep },
    knees: [-1, 0, -1],
  }
}

export const scene: CharacterScene = {
  body: flowing(pose, { handsOnChest: false, fingers: [-1, 0, 0] }),
  camera: { yaw: 18, pitch: 10 },
  still: 0,
}

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'ballL', from: 0.38, to: 0.62 },
    { point: 'ballR', from: 0.88, to: 0.12 },
  ],
  holds: [],
  quick: 16,
  accepted: [
    {
      rule: 'jump',
      parts: ['toeL', 'toeR'],
      upTo: 9,
      why: 'The bent toes spring straight when the foot leaves the floor, within a frame or two.',
    },
  ],
}

import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, RAD, type Body, type Side, type Turn, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, flat, type Foot, type Pose } from '../poses'
import { authored, type CharacterScene } from '../scene'

export const SPINE = 2 * MANNEQUIN.torsoSegment
/** From the neck to the knees of a body in one line. */
const LINE = SPINE + MANNEQUIN.thigh
const NECK_X = -0.46
/** Where the shins are upright at the top of the bridge. */
export const BENT = 0.288
/** Lying this way, head to the left, the left side is the far one. */
export const lyingSides = <T>(make: (side: 1 | -1) => T): Record<Side, T> => ({
  L: make(1),
  R: make(-1),
})
export const lying: Turn = { yaw: 180, pitch: -90 }

/** The neck and the slope of the back, in radians, on the way from the floor to the line. */
function backOf(ankle: V3, lift: number, arch: number) {
  const neck: V3 = [NECK_X, 0, 0.115 - 0.025 * lift]
  const [x, z] = [ankle[0] - neck[0], ankle[2] - neck[2]]
  const far = Math.hypot(x, z)
  const share = (LINE ** 2 - MANNEQUIN.shin ** 2 + far ** 2) / (2 * far * LINE)
  const line = Math.atan2(z, x) + Math.acos(Math.min(1, share))
  return { neck, slope: line * lift + arch * RAD }
}

/** On the back with the shoulders, the head and the arms on the floor. At `lift` 1 shoulders, hips and
 * knees are in one line for feet at `ankle`; `arch` has the hips that many degrees higher. */
export function bridge(
  on: Record<Side, Foot>,
  lift: number,
  { arch = 0, ankle = on.R.ankle } = {},
) {
  const { neck, slope } = backOf(ankle, lift, arch)
  const turn = { yaw: 180, pitch: -90 - slope / RAD }
  const hip = add(neck, [Math.cos(slope), 0, Math.sin(slope)], SPINE)
  const pose: Pose = {
    hip,
    pelvis: turn,
    chest: turn,
    face: { yaw: 180, pitch: -82 },
    ...feet(on),
    knees: [0.4, 0, 1],
    hands: lyingSides((side) => [NECK_X + 0.5, side * 0.27, 0.045]),
    elbows: lyingSides((side) => [0, side, 0.1]),
  }
  return { pose, slope, hip }
}

/** Puts the head where the neck bends to, away from the line of the chest. */
export const withHead = (scene: CharacterScene, place: (body: Body) => V3): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    return { ...body, head: place(body) }
  },
})
/** The head stays on the floor while the chest comes up. */
export const headDown = (scene: CharacterScene) =>
  withHead(scene, ({ neck }) => [neck[0] - 0.205, 0, 0.118])

export const flatFoot = (x: number, y: number) => flat({ ball: [x + 0.1, y, 0], toward: 180 })

/** The parts of the body that stay on the floor in every bridge. */
export const onFloor: SceneChecks['planted'] = [
  { point: 'handL' },
  { point: 'handR' },
  { point: 'head' },
]

const on = lyingSides((side) => flatFoot(BENT, side * 0.11))
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(30, (t) => {
    const lift = ease(
      [
        [0.02, 0],
        [0.38, 1],
        [0.52, 1],
        [0.95, 0],
      ],
      t,
    )
    return bridge(on, lift).pose
  }),
}

export const scene = headDown(authored(movement, { camera: { yaw: 26, pitch: 14 }, still: 0.45 }))

export const checks: SceneChecks = {
  planted: [...onFloor, { point: 'footL' }, { point: 'footR' }],
  holds: [],
}

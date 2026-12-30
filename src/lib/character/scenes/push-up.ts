import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, frameOf, HIP, RAD, SHOULDER, unit, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, type Pose } from '../poses'
import { authored, type CharacterScene } from '../scene'

export const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.001
export const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.0012
export const SPINE = 2 * MANNEQUIN.torsoSegment
/** Wrist over a flat palm. */
export const WRIST = 0.045
export const both = <T>(make: (side: 1 | -1) => T): Record<Side, T> => ({ L: make(-1), R: make(1) })

type PressUp = {
  /** Heights of what the hands and the toes stand on. */
  hands?: number
  toes?: number
  /** Between the wrists. */
  width?: number
  /** Degrees that straight arms point ahead of the shoulders. Below 0 the shoulders lean past the hands. */
  ahead?: number
  /** Height of the neck over the hands at the bottom. */
  low?: number
  /** Degrees between the upper arms and the ribs. */
  flare?: number
  /** Degrees that the hips are bent, which brings them above the line from shoulders to feet. */
  pike?: number
  /** Degrees that the heels are up. */
  heel?: number
}

/** The push-ups of this family: 0 is the top, on straight arms, and 1 the bottom. Hands and feet stay
 * where they are, and the body turns about the ankles in one line. Below 0 the hands would leave the
 * floor. */
export function pressUp(options: PressUp = {}): (down: number) => Pose {
  const { hands = 0, toes = 0, width = 0.5, ahead = -6, low = 0.162 } = options
  const { flare = 45, pike = 0, heel = 70 } = options
  const foot = both((side) => onToes({ ball: [0.8, side * HIP, toes], toward: 0 }, heel))
  const [ax, , az] = foot.L.ankle
  const straight = Math.sqrt(ARM ** 2 - (width / 2 - SHOULDER) ** 2)
  const top = hands + WRIST + straight * Math.cos(ahead * RAD)
  const body = (neck: number) => {
    // One line, or two with the hips above it: turned until the neck is at its height.
    const [c, s] = [LEG + SPINE * Math.cos(pike * RAD), SPINE * Math.sin(pike * RAD)]
    const legs = Math.asin((neck - az) / Math.hypot(c, s)) + Math.atan2(s, c)
    const back = legs - pike * RAD
    const hip: V3 = [ax - LEG * Math.cos(legs), 0, az + LEG * Math.sin(legs)]
    return { hip, back, x: hip[0] - SPINE * Math.cos(back) }
  }
  const wrist = body(top).x - straight * Math.sin(ahead * RAD)
  return (down) => {
    const { hip, back } = body(top + (hands + low - top) * down)
    const chest = { pitch: 90 - back / RAD }
    const { u, f } = frameOf(chest)
    const elbow = add(add([0, 0, 0], u, -Math.cos(flare * RAD)), f, -0.2)
    return {
      hip,
      pelvis: chest,
      chest,
      face: { pitch: chest.pitch - 18 },
      ...feet(foot),
      knees: [-0.3, 0, -1],
      hands: both((side) => [wrist, (side * width) / 2, hands + WRIST]),
      elbows: both((side) => add(elbow, [0, side, 0], Math.sin(flare * RAD))),
    }
  }
}

/** Lays the fingers this way for each hand, also on a bench or a wall, where `fingers` of a movement
 * does not reach. */
export const withFingers = (scene: CharacterScene, way: Record<Side, V3>): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    const arm = (k: Side) => ({ ...body.arms[k], tip: add(body.arms[k].end, unit(way[k]), 0.09) })
    return { ...body, arms: { L: arm('L'), R: arm('R') } }
  },
})

/** Holds the shoulder joints at `roots` while the ribs move between the blades. The arms go straight to
 * the wrists at `hands` on the floor, also where the ribs alone would be out of their reach. */
export const withShoulders = (
  scene: CharacterScene,
  roots: Record<Side, V3>,
  hands: Record<Side, V3>,
  fingers: V3,
): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    const arm = (k: Side) => {
      const { upperArm, forearm } = MANNEQUIN
      const back = add([0, 0, 0], fingers, -1)
      const { mid, end } = bend(roots[k], hands[k], upperArm, forearm, back)
      return { root: roots[k], mid, end, tip: add(end, fingers, 0.09) }
    }
    return { ...body, arms: { L: arm('L'), R: arm('R') } }
  },
})

/** Down with control, a short stop above the floor, and up. */
export const repetition = (t: number) =>
  ease(
    [
      [0, 0],
      [0.5, 1],
      [0.58, 1],
      [0.95, 0],
    ],
    t,
  )

export const plantedPressUp: SceneChecks['planted'] = [
  { point: 'handL' },
  { point: 'handR' },
  { point: 'ballL' },
  { point: 'ballR' },
]

const pose = pressUp()
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(repetition(t))),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.54, reps: 1 })

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }

import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  frameOf,
  SHOULDER,
  type Body,
  type Gear,
  type Side,
  type Turn,
  type V3,
} from '../body'
import type { SceneChecks } from '../checks/types'
import { projector, type Camera } from '../draw'
import { dense, ease } from '../keys'
import { equipped, feet, flat, kneesOver, type Pose } from '../poses'
import type { CharacterScene } from '../scene'

type Rod = Extract<Gear, { kind: 'rod' }>

export const TORSO = 2 * MANNEQUIN.torsoSegment
/** As straight as an arm goes. */
export const REACH = (MANNEQUIN.upperArm + MANNEQUIN.forearm) * 0.999
/** From the wrist to the middle of the bar in the fist. */
export const FIST = 0.045
/** On the back the left side is the far one. */
export const both = <T>(make: (side: 1 | -1) => T): Record<Side, T> => ({ L: make(1), R: make(-1) })

/** On the back, head to the left and feet flat on the floor beside the bench. `incline` is how many
 * degrees the head end is up, and `tuck` how far the chin is down. */
export function lying({
  hip = [0, 0, 0.55] as V3,
  incline = 0,
  ankles = 0.42,
  width = 0.42,
  tuck = 8,
} = {}) {
  const back: Turn = { yaw: 180, pitch: incline - 90 }
  const foot = both((side) =>
    flat({ ball: [ankles + 0.1, (side * width) / 2, 0], toward: 180 + side * 8 }),
  )
  return {
    hip,
    pelvis: back,
    chest: back,
    face: { yaw: 180, pitch: incline - 90 + tuck },
    ...feet(foot),
    knees: kneesOver(hip, back, foot),
  } satisfies Omit<Pose, 'hands'>
}

type Press = {
  /** Where the bar or the dumbbells stop, from the neck: off the spine and toward the feet. */
  low: readonly [off: number, down: number]
  /** From the middle to each wrist, at the bottom and at the top. */
  wide: readonly [low: number, top: number]
  /** Where the elbows point: toward the feet, out and up. */
  elbows?: V3
}

/** Hands of a press by how far down it is: 0 is on straight arms over the shoulders. */
export function pressing(
  { hip, chest }: Pick<Pose, 'hip' | 'chest'>,
  { low, wide, elbows = [1, 1, -1] }: Press,
) {
  const { f, u } = frameOf(chest)
  const neck = add(hip, u, TORSO)
  const bottom = add(add(neck, f, low[0]), u, -low[1])
  const top = Math.sqrt(REACH ** 2 - (wide[1] - SHOULDER) ** 2)
  return (down: number): Pick<Pose, 'hands' | 'elbows'> => ({
    hands: both((side) => [
      neck[0] + (bottom[0] - neck[0]) * down,
      side * (wide[1] + (wide[0] - wide[1]) * down),
      neck[2] + top + (bottom[2] - FIST - neck[2] - top) * down,
    ]),
    elbows: both((side) => [elbows[0], side * elbows[1], elbows[2]]),
  })
}

/** Down with control, a short stop, up, and a moment on straight arms. */
export const repetition = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.47, 1],
      [0.55, 1],
      [0.94, 0],
    ],
    t,
  )

/** A leg of a bench. It ends below the pad, or its top would show in front of it. */
export const post = (x: number, pad: number): Gear => ({
  kind: 'rod',
  a: [x, 0, 0],
  b: [x, 0, pad - 0.02],
  r: 0.022,
  name: 'bench',
})
/** A level pad. It covers what is beyond it. */
const level = (from: number, to: number, top: number): Gear => ({
  kind: 'box',
  min: [from, -0.14, top - 0.07],
  max: [to, 0.14, top],
  back: 3,
  hides: true,
  name: 'bench',
})
/** A level bench under the head, the back and the hips. */
export const flatBench = (from = -0.8, to = 0.2, top = 0.45): Gear[] => [
  post(from + 0.12, top - 0.07),
  post(to - 0.1, top - 0.07),
  level(from, to, top),
]

/** A pad under a back at any tilt, from above the head to below the hips. */
export function tiltedPad(hip: V3, incline: number, from = 0.79, to = -0.02): Gear {
  const { f, u } = frameOf({ yaw: 180, pitch: incline - 90 })
  const at = (up: number) => add(add(hip, f, -0.145), u, up)
  const pad = { kind: 'slab', across: [0, 1, 0], wide: 0.28, thick: 0.07, name: 'bench' } as const
  return { ...pad, across: [0, 1, 0], a: at(from), b: at(to), back: 0.12 }
}
/** A bench with its head end up and a level seat. */
export function inclineBench(hip: V3, incline: number): Gear[] {
  const seat = hip[2] - 0.1
  const x = -0.55
  const under = hip[2] + (hip[0] - x) * Math.tan((incline * Math.PI) / 180) - 0.22
  return [
    { kind: 'rod', a: [x, 0, 0.02], b: [hip[0] + 0.12, 0, 0.02], r: 0.022, name: 'bench' },
    post(x, under),
    post(hip[0] + 0.12, seat - 0.07),
    level(hip[0] - 0.05, hip[0] + 0.24, seat),
    tiltedPad(hip, incline),
  ]
}

/** A straight piece painted just behind the forearm and hand of `arm`, or just in front of them with
 * `over`. By its own middle it would change places with them during the loop. */
export function besideArm(
  item: Rod,
  { mid, end }: Body['arms'][Side],
  camera: Camera,
  over = false,
): Rod {
  const { to } = projector(camera)
  const arm = (to(mid).depth + to(end).depth) / 2
  const own = (to(item.a).depth + to(item.b).depth) / 2
  return { ...item, back: arm - own + (over ? -0.01 : 0.01) }
}

/** The scene on another bench than the mannequin's, with its barbell or dumbbells in the fists: over
 * the body and behind the fingers. `grip` is from the middle to a hand on the bar. */
export function onBench(scene: CharacterScene, bench: Gear[], grip = 0.3): CharacterScene {
  const { camera } = scene
  const inFists = (item: Gear, arms: Body['arms']): Gear[] => {
    if (item.kind !== 'rod') return [item]
    if (item.name === 'dumbbellL') return [besideArm(item, arms.L, camera)]
    if (item.name === 'dumbbellR') return [besideArm(item, arms.R, camera)]
    if (item.name !== 'barbell' || item.b[1] - item.a[1] < 1) return [item]
    const at = (y: number): V3 => [item.a[0], y, item.a[2]]
    const inner = grip - 0.05
    const between = { ...item, a: at(-inner), b: at(inner) }
    const { back = 0 } = besideArm(between, arms.R, camera)
    return [
      besideArm({ ...item, b: at(-inner) }, arms.R, camera),
      // In front of the body, but never of the near arm.
      { ...between, back: Math.max(-0.12, back) },
      besideArm({ ...item, a: at(inner) }, arms.L, camera),
    ]
  }
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      const held = body.gear?.filter(({ name }) => name !== 'bench') ?? []
      return { ...body, gear: [...bench, ...held.flatMap((item) => inFists(item, body.arms))] }
    },
  }
}

export const CAMERA = { yaw: 48, pitch: 16 }
/** From higher up, so that the upper side of the pad shows and not its back. */
export const INCLINE_CAMERA = { yaw: 42, pitch: 28 }

export const onItsBench: SceneChecks['planted'] = [
  { point: 'hip', on: 'bench' },
  { point: 'back', on: 'bench' },
  { point: 'head', on: 'bench' },
  { point: 'footL' },
  { point: 'footR' },
]
export const holding = (left: string, right = left): SceneChecks['holds'] => [
  { hand: 'L', what: left },
  { hand: 'R', what: right },
]

const body = lying()
const hands = pressing(body, { low: [0.137, 0.17], wide: [0.3, 0.3], elbows: [1.4, 1, -1] })

export const scene = onBench(
  equipped(
    'bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: CAMERA, still: 0.25 },
  ),
  flatBench(),
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }

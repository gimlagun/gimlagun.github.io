// What the curls and the wrist exercises share: weights that lie on the palm side of a hand, so that palms
// up and palms down look different, hands that bend at the wrist, and the seat of the wrist curls.
// Figures face -x, unless told otherwise.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  cross,
  frameOf,
  lerp,
  RAD,
  spin,
  sub,
  unit,
  type Body,
  type Gear,
  type Limb,
  type Side,
  type V3,
} from './body'
import { pinned } from './cables'
import type { SceneChecks } from './checks/types'
import type { Camera } from './draw'
import { levelBench } from './equipment/furniture'
import { dense, ease } from './keys'
import { FEET, layers } from './overhead'
import type { Movement } from './perform'
import { feet, flat, kneesOver, sides, SPINE, squat, stance, type Pose } from './poses'
import { solve } from './rows'
import { authored, type CharacterScene } from './scene'

type Arm = Limb & { tip: V3 }
type Arms = Pick<Body, 'arms'>
const SIDES = ['L', 'R'] as const
/** Just before or after a hand in the paint order. */
const JUST = 0.004

/** In a loop of 84 frames: up in a second, a moment at the top and down in two. */
export const CURL: [number, number][] = [
  [0.03, 0],
  [0.34, 1],
  [0.43, 1],
  [0.97, 0],
]

/** A curl on two feet: the forearms turn from `long` to `curled` degrees and the elbows stay at the sides. */
export function standingCurl(
  [long, curled]: [long: number, curled: number],
  {
    upper,
    apart,
    gear,
    ...view
  }: Omit<Parameters<typeof pinned>[1], 'lean'> &
    Pick<Movement, 'gear'> &
    Pick<CharacterScene, 'camera' | 'still' | 'reps'>,
): CharacterScene {
  const stand = squat({ on: FEET })
  return authored(
    {
      handsOnChest: true,
      keys: dense(36, (t) => ({
        ...stand,
        ...pinned(long + (curled - long) * ease(CURL, t), { upper, apart, lean: 0 }),
      })),
      gear,
    },
    view,
  )
}
/** What stays still in it: for `planted`. */
export const ELBOWS_REST: SceneChecks['planted'] = [
  { point: 'footL' },
  { point: 'footR' },
  { point: 'elbowL', on: 'torso' },
  { point: 'elbowR', on: 'torso' },
]

export type Palms = 'up' | 'down'
/** Which way the palm of a level forearm faces. `ahead` is 1 for a figure that faces +x. */
export function palmSide({ end, tip }: Arm, palms: Palms, ahead: 1 | -1 = -1): V3 {
  const side = palms === 'up' ? -ahead : ahead
  return unit(cross([0, side, 0], sub(tip, end)))
}

/** Where a weight lies in a hand: `reach` from the wrist and `off` its middle on the palm side, so that
 * it shows there past the fist. */
export const inPalm = (
  arm: Arm,
  palms: Palms,
  { reach = 0.055, off = 0.03, ahead = -1 as 1 | -1 } = {},
): V3 => add(add(arm.end, unit(sub(arm.tip, arm.end)), reach), palmSide(arm, palms, ahead), off)

/** A barbell with small plates across both palms. The hands cover it and it covers the body. */
export function curlBar(camera: Camera, palms: Palms) {
  const { inHand } = layers(camera)
  // Clear of the fist, so that the grip shows in small pictures too.
  const off = 0.042
  return (body: Arms): Gear[] => {
    const [l, r] = [inPalm(body.arms.L, palms, { off }), inPalm(body.arms.R, palms, { off })]
    const [x, , z] = lerp(l, r, 0.5)
    const at = (y: number): V3 => [x, y, z]
    const rod = (from: number, to: number, r = 0.014): Gear => ({
      kind: 'rod',
      a: at(from),
      b: at(to),
      r,
    })
    const plate = (y: number): Gear => ({
      kind: 'disc',
      at: at(y),
      axis: [0, 1, 0],
      r: 0.14,
      thick: 0.05,
    })
    return [
      rod(-0.68, -0.56, 0.02),
      plate(-0.56),
      rod(-0.56, l[1] - 0.05),
      inHand(body, 'L', rod(l[1] - 0.05, l[1] + 0.05)),
      rod(l[1] + 0.05, r[1] - 0.05),
      inHand(body, 'R', rod(r[1] - 0.05, r[1] + 0.05)),
      rod(r[1] + 0.05, 0.56),
      plate(0.56),
      rod(0.56, 0.68, 0.02),
    ].map((item) => ({ ...item, name: 'barbell' }))
  }
}

/** A dumbbell with its handle through `grip`. The hand covers the handle, and of its two ends only the
 * nearer one may cover the hand. `size` is 1 for the usual one. */
export function dumbbellAt(
  camera: Camera,
  body: Arms,
  k: Side,
  { grip, axis = [0, 1, 0], size = 1 }: { grip: V3; axis?: V3; size?: number },
): Gear[] {
  const { at, hand, depth } = layers(camera)
  const [way, level, half] = [unit(axis), hand(body, k), 0.1 * size]
  const end = (side: 1 | -1): Gear => {
    const place = add(grip, way, side * half)
    const over = depth(place) < depth(grip) ? -JUST : JUST
    return at(
      { kind: 'disc', at: place, axis: way, r: 0.065 * size, thick: 0.06 * size },
      level + over,
    )
  }
  const handle: Gear = { kind: 'rod', a: add(grip, way, -half), b: add(grip, way, half), r: 0.014 }
  return [at(handle, level + 2 * JUST), end(1), end(-1)].map((item) => ({
    ...item,
    name: `dumbbell${k}`,
  }))
}

/** Bends the wrists of a scene, and then puts `gear` in its hands. `hand` tells which way the fingers
 * point and how far the hand reaches from the wrist: 0.09 is flat and less is closed. */
export const withWrists = (
  scene: CharacterScene,
  hand: (arm: Arm, t: number, k: Side) => { way: V3; long?: number },
  gear?: (body: Body, t: number) => Gear[],
): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    const bent = (k: Side): Arm => {
      const { way, long = 0.09 } = hand(body.arms[k], t % 1, k)
      return { ...body.arms[k], tip: add(body.arms[k].end, unit(way), long) }
    }
    const now = { ...body, arms: { L: bent('L'), R: bent('R') } }
    return gear ? { ...now, gear: [...(body.gear ?? []), ...gear(now, t % 1)] } : now
  },
})

/** The way of a hand that is raised by `angle` degrees from the line of its forearm. Below 0 it hangs. */
export function raised({ mid, end }: Limb, angle: number): V3 {
  const along = unit(sub(end, mid))
  const up = unit(add([0, 0, 1], along, -along[2]))
  return spin(along, up, angle * RAD)[0]
}

/** A bench for a sitter whose shins stand in front of its end: the whole body is painted over it. */
export const seatBench: Gear[] = levelBench(-0.2, 0.42).map((item) =>
  item.kind === 'box' ? { ...item, hides: false } : { ...item, back: 3 },
)

/** Sitting with the forearms along the thighs and the wrists past the knees. It goes with
 * `seatBench`. */
export function forearmsOnThighs(): Pose {
  const hip: V3 = [0, 0, 0.565]
  const spots = stance({ width: 0.3, toesOut: 6, x: -0.3 })
  const both = { L: flat(spots.L), R: flat(spots.R) }
  const elbow: V3 = [-0.245, 0.165, 0.655]
  const wrist: V3 = add(elbow, unit([-0.255, -0.015, -0.075]), MANNEQUIN.forearm)
  // The back leans just as far as it takes to bring the elbows there.
  const neckAt = (lean: number) => add(hip, frameOf({ pitch: lean }).u, SPINE)
  const lean = solve(20, 80, (angle) => {
    const [x, , z] = neckAt(angle)
    return MANNEQUIN.upperArm - Math.hypot(x - elbow[0], 0.168 - elbow[1], z - elbow[2])
  })
  const turn = { pitch: lean }
  const middle = lerp(neckAt(lean), wrist, 0.5)
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: lean * 0.75 },
    ...feet(both),
    knees: kneesOver(hip, turn, both),
    hands: sides((side) => [wrist[0], side * wrist[1], wrist[2]]),
    elbows: sides((side) => [
      elbow[0] - middle[0],
      side * (elbow[1] - (0.168 + wrist[1]) / 2),
      elbow[2] - middle[2],
    ]),
  }
}

/** Holds the forearms of `forearmsOnThighs` still: for `planted`. */
export const FOREARMS_REST = SIDES.flatMap((k) => [
  { point: `foot${k}` as const },
  { point: `elbow${k}` as const, on: `thigh${k}` },
])

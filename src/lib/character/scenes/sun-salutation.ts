import { add, HIP, lerp, RAD, SHOULDER, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import type { Key } from '../perform'
import { feet, plank, rolling, sides, spine, spot, type Pose } from '../poses'
import { authored } from '../scene'
import { headFollows, leanOver, pikeOver } from '../stretches'

// Reach up, fold, step back to the plank, hips down and chest up, hips up and back, step in and rise. The hands
// stay on one spot from the fold to the fold, and the feet step to them and away.
const PLANK = plank()
const HANDS = PLANK.hands.L
/** The balls of the feet, standing and stepped back. */
const [NEAR, FAR] = [HANDS[0] + 0.23, 0.8]
type Step = readonly [ball: number, heel: number, up?: number]
const IN: Step = [NEAR, 0]
const OUT: Step = [FAR, 72]
/** Halfway through a step. */
const OVER: Step = [(NEAR + FAR) / 2, 48, 0.07]

type Shape = {
  hip: readonly [x: number, z: number]
  pelvis: number
  chest: number
  face?: number
  /** Left and right foot. */
  on?: readonly [Step, Step]
  /** Straight arms, by their angle from hanging down to overhead, instead of hands on the floor. */
  arms?: number
  /** The knees of a step pass beside the ribs. */
  out?: number
}
function pose({
  hip: [x, z],
  pelvis,
  chest,
  face = chest,
  on = [IN, IN],
  arms,
  out = 0,
}: Shape): Pose {
  const hip: V3 = [x, 0, z]
  const neck = add(hip, spine({ pitch: pelvis }, { pitch: chest }))
  const foot = (k: Side, [ball, heel, up = 0]: Step) =>
    rolling(spot(k, ball, { z: up, out: HIP, toesOut: 0 }), heel)
  return {
    hip,
    pelvis: { pitch: pelvis },
    chest: { pitch: chest },
    face: { pitch: face },
    ...feet({ L: foot('L', on[0]), R: foot('R', on[1]) }),
    knees: sides((side) => [-1, side * out, -0.1]),
    hands: sides((side, k) => {
      if (arms === undefined) return PLANK.hands[k]
      const reach = 0.525
      return [
        neck[0] - reach * Math.sin(arms * RAD),
        side * (SHOULDER + 0.05),
        neck[2] - reach * Math.cos(arms * RAD),
      ]
    }),
    elbows: sides((side) => [
      Math.cos((arms ?? 0) * RAD),
      side * 0.6,
      -Math.sin((arms ?? 0) * RAD),
    ]),
  }
}

/** The hands on the floor, seen from the side. */
const PALMS: V3 = [HANDS[0], 0, HANDS[2]]
/** Arms and back in line over the hands, however high the hips are. */
const over = (hip: V3, on: Shape['on'], out = 0, face = 6): Pose => {
  const lean = leanOver(hip, PALMS)
  return pose({ hip: [hip[0], hip[2]], pelvis: lean, chest: lean, face: lean + face, on, out })
}
const ankleOf = ([ball, heel]: Step) =>
  rolling(spot('L', ball, { out: HIP, toesOut: 0 }), heel).ankle
/** The hips so high, on straight legs from the toes that stepped back. */
const behind = (z: number, leg = 0.826): V3 => {
  const [x, , up] = ankleOf(OUT)
  return [x - Math.sqrt(leg ** 2 - (up - z) ** 2), 0, z]
}

const TALL = NEAR + 0.1
const DOWN: Step = [FAR, 14]
const DOG = pikeOver(PALMS, ankleOf(DOWN), 0.79)
const FOLD: V3 = [TALL + 0.02, 0, 0.885]
const stand = pose({ hip: [TALL - 0.01, 0.908], pelvis: 0, chest: 0, arms: 6 })
const ahead = pose({ hip: [TALL - 0.01, 0.908], pelvis: 0, chest: -1, arms: 92 })
const reach = pose({ hip: [TALL - 0.02, 0.908], pelvis: -2, chest: -5, face: -10, arms: 176 })
const bow = pose({ hip: [TALL + 0.07, 0.895], pelvis: 66, chest: 70, arms: 84 })
const rising = pose({ hip: [TALL + 0.06, 0.897], pelvis: 68, chest: 74, arms: 32 })
const fold = over(FOLD, [IN, IN])
const steppingOut = over(lerp(FOLD, DOG, 0.5), [IN, OVER], 0.5)
const oneOut = over(add(DOG, [-0.04, 0, -0.03]), [IN, OUT], 0.5)
const steppingBoth = over(add(DOG, [-0.04, 0, -0.06]), [OVER, OUT], 0.5)
const board: Pose = {
  ...PLANK,
  ...feet(sides((_, k) => rolling(spot(k, FAR, { out: HIP, toesOut: 0 }), 72))),
  face: { pitch: 62 },
  elbows: sides((side) => [1, side * 0.6, 0]),
}
const low = pose({ hip: [behind(0.15)[0], 0.15], pelvis: 87, chest: 79, face: 76, on: [OUT, OUT] })
const cobra = pose({
  hip: [behind(0.118)[0], 0.118],
  pelvis: 83,
  chest: 42,
  face: 38,
  on: [OUT, OUT],
})
const HALF: Step = [FAR, 58]
const lifting = over(behind(0.42, 0.8), [HALF, HALF], 0, -10)
const dog = over(DOG, [DOWN, DOWN])
const steppingIn = over(add(DOG, [-0.03, 0, 0]), [[FAR, 45], OVER], 0.5)
const oneIn = over(lerp(DOG, FOLD, 0.35), [[FAR, 66], IN], 0.5)
const closing = over(lerp(DOG, FOLD, 0.65), [OVER, IN], 0.5)

const order: [number, Pose][] = [
  [0, stand],
  [0.05, ahead],
  [0.1, reach],
  [0.13, reach],
  [0.18, bow],
  [0.24, fold],
  [0.27, fold],
  [0.3, steppingOut],
  [0.335, oneOut],
  [0.37, steppingBoth],
  [0.41, board],
  [0.445, board],
  [0.5, low],
  [0.56, cobra],
  [0.61, cobra],
  [0.65, lifting],
  [0.7, dog],
  [0.77, dog],
  [0.8, steppingIn],
  [0.835, oneIn],
  [0.87, closing],
  [0.895, fold],
  [0.905, fold],
  [0.955, rising],
]
const keys: Key[] = order.map(([t, at]) => ({ t, ...at }))

export const scene = headFollows(
  authored(
    { fingers: [-1, 0, 0], onBall: ['L', 'R'], keys },
    { camera: { yaw: 14, pitch: 9 }, still: 0.73, reps: 1 },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: 0.24, to: 0.905 },
    { point: 'handR', from: 0.24, to: 0.905 },
    { point: 'ballR', from: 0.85, to: 0.27 },
    { point: 'ballR', from: 0.345, to: 0.77 },
    { point: 'ballL', from: 0.9, to: 0.33 },
    { point: 'ballL', from: 0.415, to: 0.83 },
    { point: 'hip', from: 0.56, to: 0.61 },
  ],
  holds: [],
  // Folded, and as each foot steps, the thighs come to the ribs.
  touching: [
    { parts: ['thighL', 'torso'], upTo: 6 },
    { parts: ['thighR', 'torso'], upTo: 6 },
    { parts: ['shinL', 'upperL'], upTo: 4 },
    { parts: ['shinR', 'upperR'], upTo: 4 },
  ],
  accepted: [
    {
      rule: 'bend',
      parts: ['kneeL', 'kneeR'],
      upTo: 26,
      why: 'With one foot between the hands that thigh lies along the ribs, so its knee points past the arm.',
    },
  ],
}

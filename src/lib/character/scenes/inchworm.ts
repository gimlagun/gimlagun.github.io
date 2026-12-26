import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, lerp, RAD, SHOULDER, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, rolling, sides, SPINE, spot, squat, stance, type Pose } from '../poses'
import { authored } from '../scene'

// Down to the floor with soft knees, nine small steps of the hands to a straight plank, a pause, and the
// same way back. The balls of the feet never move; the heels rise as the legs lean forward.
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm
const [WRIST, WIDE, FEET] = [0.045, 0.19, 0.09]
const place = (k: Side) => spot(k, -0.1, { out: FEET, toesOut: 0 })
const smooth = (u: number) => u * u * (3 - 2 * u)

/** The body on the floor, from folded over the feet at 0 to a straight plank at 1. */
function walked(out: number) {
  // Elbows that stay a little soft between the steps, and straight arms at the end.
  const soft = (0.05 + 0.1 * out * (1 - out)) * (1 - smooth(Math.max(0, out - 0.55) / 0.45))
  const pike = 136 * (1 - smooth(out ** 1.2)) * RAD
  const leg = LEG - 0.002 - 0.02 * (1 - out)
  const height = WRIST + Math.sqrt((ARM - 0.003) ** 2 - (WIDE - SHOULDER) ** 2) - soft
  const far = Math.sqrt(leg ** 2 + SPINE ** 2 + 2 * leg * SPINE * Math.cos(pike))
  // How far the heels are up depends on the legs, and the legs start at the ankles.
  let [heel, legs] = [0, 0]
  let ankle: V3 = [0, 0, 0]
  for (let i = 0; i < 30; i += 1) {
    ankle = onToes(place('L'), heel).ankle
    const slope = Math.asin((height - ankle[2]) / far)
    legs = slope + Math.asin((SPINE * Math.sin(pike)) / far)
    if (pike > Math.PI / 2 && leg + SPINE * Math.cos(pike) < 0) legs = Math.PI - legs
    const lean = 90 - legs / RAD
    heel = 70 * smooth(Math.max(0, Math.min(1, (lean - 8) / 64)))
  }
  const hip: V3 = [ankle[0] - leg * Math.cos(legs), 0, ankle[2] + leg * Math.sin(legs)]
  const pitch = 90 - (legs - pike) / RAD
  const neck = hip[0] - SPINE * Math.sin(pitch * RAD)
  return { hip, pitch, neck, heel, height }
}

// ---------------------------------------------------------------- Hands
const STEPS = 9
const FIRST = walked(0).neck
const LAST = walked(1).neck
/** Where a hand stands after so many steps: right under where the shoulders pass meanwhile. */
const spots = Array.from({ length: STEPS + 1 }, (_, step) => {
  if (step === 0) return FIRST - 0.02
  return step >= STEPS - 1 ? LAST : walked((step + 0.5) / STEPS).neck
})
/** The left hand takes the odd steps and the right hand the even ones. */
function handAt(k: Side, out: number): V3 {
  const now = Math.min(STEPS - 1e-9, out * STEPS)
  const moving = Math.floor(now) + 1
  const mine = moving % 2 === (k === 'L' ? 1 : 0)
  const u = smooth(now - moving + 1)
  const [from, to] = mine ? [Math.max(0, moving - 2), moving] : [moving - 1, moving - 1]
  const x = lerp([spots[from] as number, 0, 0], [spots[to] as number, 0, 0], u)[0]
  const up = mine ? 0.06 * Math.sin(Math.PI * u) ** 2 : 0
  return [x, (k === 'L' ? -1 : 1) * WIDE, WRIST + up]
}

// ---------------------------------------------------------------- The whole way
const tall = squat({ on: stance({ width: 2 * FEET, toesOut: 0 }) })
const folded = walked(0)

function pose(down: number, out: number): Pose {
  const floor = walked(out)
  const hip = lerp(tall.hip, floor.hip, down)
  const pitch = floor.pitch * down
  const neck = add(hip, [-Math.sin(pitch * RAD), 0, Math.cos(pitch * RAD)], SPINE)
  // Arms hang from the shoulders until the hands reach the floor.
  const fall = (neck[2] - folded.height) / (tall.hip[2] + SPINE - folded.height)
  const hang = sides((side): V3 => [
    neck[0] - 0.02,
    side * (0.25 - (0.25 - WIDE) * down),
    WRIST + (tall.hip[2] + SPINE - 0.52 - WRIST) * fall,
  ])
  return {
    hip,
    pelvis: { pitch },
    chest: { pitch },
    face: { pitch: pitch * 0.92 - 8 * out },
    ...feet({ L: rolling(place('L'), floor.heel), R: rolling(place('R'), floor.heel) }),
    knees: [-1, 0, 0],
    hands: sides((_, k) => (down < 1 ? hang[k] : handAt(k, out))),
    elbows: sides((side): V3 => [1, side * 0.5, 0]),
  }
}

const DOWN: [number, number] = [0.015, 0.14]
const OUT: [number, number] = [0.155, 0.435]
const BACK: [number, number] = [0.56, 0.84]
const RISE: [number, number] = [0.855, 0.985]
const between = ([from, to]: [number, number], t: number) =>
  Math.max(0, Math.min(1, (t - from) / (to - from)))

const movement: Movement = {
  onBall: ['L', 'R'],
  fingers: [-1, 0, 0],
  keys: dense(96, (t) =>
    pose(
      ease(
        [
          [DOWN[0], 0],
          [DOWN[1], 1],
          [RISE[0], 1],
          [RISE[1], 0],
        ],
        t,
      ),
      between(OUT, t) - between(BACK, t),
    ),
  ),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 10 }, still: 0.36 })

/** When each hand stands still, from its landing until it leaves again. */
const LEFT = [
  [0.14, 0.155],
  [0.187, 0.216],
  [0.249, 0.279],
  [0.312, 0.341],
  [0.374, 0.403],
  [0.436, 0.56],
  [0.592, 0.621],
  [0.654, 0.683],
  [0.717, 0.746],
  [0.779, 0.808],
  [0.841, 0.855],
] as const
const RIGHT = [
  [0.14, 0.186],
  [0.218, 0.248],
  [0.28, 0.31],
  [0.343, 0.372],
  [0.405, 0.59],
  [0.623, 0.652],
  [0.685, 0.715],
  [0.748, 0.777],
  [0.81, 0.855],
] as const

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    ...LEFT.map(([from, to]) => ({ point: 'handL', from, to }) as const),
    ...RIGHT.map(([from, to]) => ({ point: 'handR', from, to }) as const),
  ],
  holds: [],
}

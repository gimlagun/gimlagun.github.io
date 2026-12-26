// What the lifts from the floor to the shoulders and overhead share: keys by frame, the pull from the
// floor on straight arms, bodies under a weight and the weights in the hands. Figures face -x.
import {
  add,
  cross,
  dot,
  frameOf,
  HIP,
  lerp,
  RAD,
  SHOULDER,
  unit,
  type Body,
  type Gear,
  type Side,
  type Turn,
  type V3,
} from './body'
import type { Camera } from './draw'
import { kettlebell } from './equipment/weights'
import { heldDumbbell, layers, palm, type Reach } from './overhead'
import type { Key } from './perform'
import {
  feet,
  flat,
  kneesOver,
  onToes,
  rolling,
  sides,
  SPINE,
  spine,
  squat,
  type Foot,
  type Pose,
  type Spot,
} from './poses'
import { hangs } from './rows'
import type { CharacterScene } from './scene'

type Both<T> = Record<Side, T>
type Stand = Omit<Pose, 'hands'>

// ---------------------------------------------------------------- Time

/** From 0 to 1 with a soft start and a soft end. */
export const soft = (u: number) => u * u * (3 - 2 * u)

/** A stretch of the loop in frames, and its pose at a share from 0 to 1. A single frame has one pose, and
 * between two of those the movement flows on. */
type Stretch = readonly [from: number, to: number, pose: (share: number) => Pose]

/** Keys at every second frame of each stretch. */
export const timeline = (frames: number, stretches: readonly Stretch[]): Key[] =>
  stretches.flatMap(([from, to, pose]) => {
    const steps = Math.ceil((to - from) / 2)
    if (steps === 0) return [{ t: from / frames, ...pose(0) }]
    return Array.from({ length: steps + 1 }, (_, i) => ({
      t: (from + ((to - from) * i) / steps) / frames,
      ...pose(i / steps),
    }))
  })

// ---------------------------------------------------------------- Body

const neckOf = ({ hip, pelvis, chest }: Pick<Stand, 'hip' | 'pelvis' | 'chest'>) =>
  add(hip, spine(pelvis, chest))

/** A place measured from the neck along the chest, for the hand of one side. */
export function fromNeck(stand: Stand, k: Side, [forward, out, up]: Reach): V3 {
  const { f, l, u } = frameOf(stand.chest)
  const own = k === 'L' ? out : -out
  return add(add(add(neckOf(stand), f, forward), l, own), u, up)
}

/** Both hands at the same place from the neck. */
export const handsAt = (stand: Stand, reach: Reach): Both<V3> => ({
  L: fromNeck(stand, 'L', reach),
  R: fromNeck(stand, 'R', reach),
})

/** Elbows of arms that turn over, by how far they are round the line from shoulder to hand. 0 is out to
 * the side; from there they go up in front of a hanging arm above 0, and below 0 they swing down and
 * forward under a weight on the shoulders, to about -110. */
export function elbowsRound(stand: Stand, hands: Both<V3>, angle: number): Both<V3> {
  const { l } = frameOf(stand.chest)
  const [out, up] = [Math.cos(angle * RAD), Math.sin(angle * RAD)]
  return sides((_, k) => {
    const own = k === 'L' ? 1 : -1
    const shoulder = add(neckOf(stand), l, SHOULDER * own)
    const along = unit(add(hands[k], shoulder, -1))
    const aside = unit(add(l, along, -dot(l, along)))
    return add(add([0, 0, 0], aside, own * out), unit(cross(along, l)), up)
  })
}

type Under = {
  /** Degrees that the heels are up. */
  heel?: number
  /** How far the hips are below standing tall. */
  lower?: number
  lean?: number
  /** Lean of the pelvis as a share of that of the chest. */
  pelvis?: number
  /** What stays over the feet, from the neck: forward and up along the chest. */
  over?: readonly [forward: number, up: number]
}
/** Standing or squatting, also on the toes: for feet in `onBall`. */
export function under(
  on: Both<Spot>,
  { heel = 0, lower = 0, lean = 0, pelvis = 0.7, over }: Under = {},
): Stand {
  const foot = { L: onToes(on.L, heel), R: onToes(on.R, heel) }
  const pose = (height?: number) => squat({ on: foot, height, lean, pelvis: lean * pelvis, over })
  const tall = pose()
  return {
    ...(lower > 0 ? pose(tall.hip[2] - lower) : tall),
    ...feet({ L: rolling(on.L, heel), R: rolling(on.R, heel) }),
    face: { pitch: lean * 0.4 },
  }
}

type Pull = {
  on: Both<Spot>
  /** The hands: `x`, from the middle and how high above the floor they start. */
  hand: { x: number; out: number; low: number }
  /** Of the flat back at the floor. */
  lean: number
  /** Where the neck is then: a little in front of the hands. */
  shoulders: number
}
/** The pull from the floor on straight arms, the way of a deadlift: 0 is standing and 1 has the weight on
 * the floor. The knees open first, while the back keeps its lean; past the knees the hips open. */
export function pulling({ on, hand, lean, shoulders }: Pull): (low: number) => Pose {
  const both: Both<Foot> = { L: flat(on.L), R: flat(on.R) }
  const long = hangs(hand.out, hand.x - shoulders)
  const aside = Math.abs(both.R.ankle[1]) - HIP
  const trunk = (hinge: number) => {
    const turn: Turn = { pitch: (lean + 1) * hinge - 1 }
    const { u } = frameOf(turn)
    return { turn, u, x: shoulders * hinge - SPINE * u[0] }
  }
  const bottom = trunk(1)
  const start = Math.hypot(bottom.x, aside, hand.low + long - SPINE * bottom.u[2] - both.L.ankle[2])
  return (low) => {
    const hinge = 1 - (1 - Math.min(1, low / 0.7)) ** 2
    const { turn, u, x } = trunk(hinge)
    // From hip to ankle.
    const leg = 0.826 - 0.036 * hinge - (0.79 - start) * low ** 3
    const hip: V3 = [x, 0, both.L.ankle[2] + Math.sqrt(leg ** 2 - x ** 2 - aside ** 2)]
    const neck = add(hip, u, SPINE)
    const z = neck[2] - hangs(hand.out, hand.x - neck[0])
    return {
      hip,
      pelvis: turn,
      chest: turn,
      face: { pitch: (turn.pitch ?? 0) * 0.55 },
      ...feet({ L: rolling(on.L), R: rolling(on.R) }),
      knees: kneesOver(hip, turn, both),
      hands: sides((side) => [hand.x, side * hand.out, z]),
      elbows: sides((side) => [0.4, side, 0]),
    }
  }
}

/** Two dumbbells from beside the feet to the shoulders, with the palms facing each other. */
export function dumbbellPair(on: Both<Spot>) {
  const pull = pulling({
    on,
    hand: { x: -0.12, out: 0.27, low: DUMBBELL_LOW },
    lean: 74,
    shoulders: -0.17,
  })
  /** In the air: how far in front of the ankles, from the middle and high the hands are. */
  const flying = (body: Under, [x, out, z]: Reach, round: number): Pose => {
    const stand = under(on, { over: [0.05, 0], ...body })
    const hands = sides((side): V3 => [-x, side * out, z])
    return { ...stand, hands, elbows: elbowsRound(stand, hands, round) }
  }
  /** On the shoulders with the elbows forward, or anywhere measured from the neck. */
  const racked = (lower: number, reach: Reach = [0.17, 0.22, 0.05], round = -105): Pose => {
    const stand = under(on, { lower, lean: 30 * lower, over: [0.06, 0] })
    const hands = handsAt(stand, reach)
    return { ...stand, hands, elbows: elbowsRound(stand, hands, round) }
  }
  /** From the floor to a soft catch, for 49 frames from `start`. */
  const up = (start: number): Stretch[] => [
    [start, start + 6, () => pull(1)],
    [start + 8, start + 27, (u) => pull(1 - 0.55 * (0.45 * u + 0.55 * u * u))],
    [start + 30, start + 30, () => pull(0.16)],
    [
      start + 33,
      start + 33,
      () => flying({ heel: 24, lean: -4, over: [0.09, 0] }, [0.13, 0.27, 0.92], 0),
    ],
    [start + 36, start + 36, () => flying({ heel: 12, lower: 0.03 }, [0.16, 0.265, 1.1], 0)],
    [start + 39, start + 39, () => flying({ lower: 0.09, lean: 3 }, [0.18, 0.25, 1.27], -20)],
    [start + 42, start + 42, () => racked(0.13, [0.18, 0.23, 0.03], -64)],
    [start + 46, start + 49, () => racked(0.15)],
  ]
  /** From the shoulders to the floor, for 46 frames from `start`. */
  const down = (start: number): Stretch[] => [
    [start, start, () => racked(0)],
    [start + 4, start + 4, () => racked(0, [0.18, 0.23, 0], -65)],
    [start + 8, start + 8, () => flying({ lower: 0.01 }, [0.17, 0.25, 1.15], -25)],
    [start + 13, start + 13, () => flying({ lower: 0.03, lean: 4 }, [0.15, 0.27, 0.95], -10)],
    [start + 18, start + 46, (u) => pull(0.14 + 0.86 * soft(u))],
  ]
  return { up, down, racked }
}

/** A swing between the legs, with the weight in front of the hips: a flat back at this lean. */
function hinged(on: Both<Spot>, lean: number): Stand {
  const share = lean / 52
  const { f, u } = frameOf({ pitch: lean })
  const shoulders = -0.13 * share
  const leg = 0.808 - 0.075 * share
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - SPINE * u[0]) ** 2)
  return {
    ...squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] }),
    ...feet({ L: rolling(on.L), R: rolling(on.R) }),
    face: { pitch: lean * 0.6 },
  }
}

/** Only the left hand works. The other arm hangs a little out from the body, and farther when it leans,
 * clear of the knees. */
export function oneHand(stand: Stand, hand: V3, elbow: V3): Pose {
  const low = Math.max(0, stand.chest.pitch ?? 0) / 64
  return {
    ...stand,
    hands: {
      L: hand,
      R: add(neckOf(stand), [-0.06, 0.32 + 0.19 * low, -0.45 + 0.07 * low]),
    },
    elbows: { L: elbow, R: [1, 0.5 + 5 * low, 0] },
  }
}

/** The clean of one kettlebell: `racked` at the shoulder, `down` from there into the backswing and `up`
 * again. */
export function bellClean(on: Both<Spot>) {
  const racked = (body: Under = {}): Pose => {
    const stand = under(on, { over: [0.075, 0], ...body })
    return oneHand(stand, fromNeck(stand, 'L', [0.15, 0.15, 0.04]), [-0.1, -0.35, -1])
  }
  /** On a long arm: `angle` is 0 straight down, forward above it. */
  const swung = (lean: number, angle: number, y: number): Pose => {
    const stand = hinged(on, lean)
    const reach = Math.sqrt(0.535 ** 2 - (y + SHOULDER) ** 2)
    const [x, , z] = neckOf(stand)
    const [ahead, below] = [Math.sin(angle * RAD), Math.cos(angle * RAD)]
    return oneHand(stand, [x - reach * ahead, y, z - reach * below], [0.5, -1, 0])
  }
  /** On the way, close to the body. */
  const passing = (body: Under, [forward, out, up]: Reach): Pose => {
    const stand = under(on, { over: [0.06, 0], ...body })
    return oneHand(stand, fromNeck(stand, 'L', [forward, out, up]), [0.6, -0.5, -0.7])
  }
  return {
    racked,
    /** Let go into the swing, for 18 frames from `start`. */
    down: (start: number): Stretch[] => [
      [start, start, () => racked()],
      [start + 4, start + 4, () => passing({ lean: 1 }, [0.25, 0.14, -0.1])],
      [start + 8, start + 8, () => passing({ lean: 6, lower: 0.01 }, [0.27, 0.1, -0.36])],
      [start + 12, start + 12, () => swung(30, 2, -0.07)],
      [start + 18, start + 18, () => swung(56, -36, -0.03)],
    ],
    /** Out of the swing and to the shoulder, for 16 frames from `start`. */
    up: (start: number): Stretch[] => [
      [start + 3, start + 3, () => swung(40, -18, -0.055)],
      [start + 6, start + 6, () => swung(8, 14, -0.09)],
      [start + 9, start + 9, () => passing({ lean: -3 }, [0.25, 0.11, -0.3])],
      [start + 12, start + 12, () => passing({ lean: -1 }, [0.24, 0.14, -0.06])],
      [start + 16, start + 16, () => racked({ lower: 0.012 })],
    ],
  }
}

// ---------------------------------------------------------------- Weights

/** The wrist over a bar whose plates stand on the floor. */
export const BAR_LOW = 0.232
/** The wrist over a dumbbell that lies on the floor. */
export const DUMBBELL_LOW = 0.083
/** Where the bar rests on the front of the shoulders: forward and up from the neck. */
export const RACK = [0.095, 0.05] as const

type Shown = Pick<Body, 'arms' | 'neck' | 'chest'>

/** A barbell in both hands. `racked` moves it from the palms, at 0, to the front of the shoulders, at 1.
 * The hands cover it and it covers the body. */
export function liftedBar(camera: Camera, body: Shown, racked = 0): Gear[] {
  const { inHand } = layers(camera)
  const { arms, neck, chest } = body
  const [l, r] = [palm({ arms }, 'L'), palm({ arms }, 'R')]
  const rest = add(add(neck, chest.f, RACK[0]), chest.u, RACK[1])
  const [x, , z] = lerp(lerp(l, r, 0.5), rest, racked)
  const on = (y: number): V3 => [x, y, z]
  const rod = (from: number, to: number, thick = 0.014, back?: number): Gear => ({
    kind: 'rod',
    a: on(from),
    b: on(to),
    r: thick,
    back,
  })
  const plate = (y: number): Gear => ({
    kind: 'disc',
    at: on(y),
    axis: [0, 1, 0],
    r: 0.21,
    thick: 0.05,
  })
  const [near, far] = [l[1], r[1]]
  return [
    rod(-0.72, -0.6, 0.02),
    plate(-0.6),
    rod(-0.6, near - 0.05),
    inHand(body, 'L', rod(near - 0.05, near + 0.05)),
    rod(near + 0.05, far - 0.05, 0.014, -0.12),
    inHand(body, 'R', rod(far - 0.05, far + 0.05)),
    rod(far + 0.05, 0.6),
    plate(0.6),
    rod(0.6, 0.72, 0.02),
  ].map((item) => ({ ...item, name: 'barbell' }))
}

/** A dumbbell in each hand that points front to back all the way, as with palms that face each other. The
 * right one is beyond the lower leg when it is low. */
export function levelDumbbells(camera: Camera, body: Shown): Gear[] {
  const beyond = 0.07 * (1 - between(0.6, 0.9, body.arms.R.end[2]))
  return [
    ...heldDumbbell(camera, body, 'L', [1, 0, 0]),
    ...heldDumbbell(camera, body, 'R', [1, 0, 0]).map((item) => ({
      ...item,
      back: (item.back ?? 0) + beyond,
    })),
  ]
}

/** From 0 to 1 while `value` goes from one place to another. */
const between = (from: number, to: number, value: number) =>
  soft(Math.max(0, Math.min(1, (value - from) / (to - from))))

/** A kettlebell in one hand, called `kettlebell`. It swings in line with a long arm, hangs from a level
 * forearm and lies against the back of a raised one: beside it at the shoulder, behind it overhead. */
export function cleanedBell(camera: Camera, body: Shown, k: Side): Gear[] {
  const { inHand } = layers(camera)
  const { root, mid, end } = body.arms[k]
  const { f, l } = body.chest
  const fore = unit(add(end, mid, -1))
  const own = k === 'L' ? 1 : -1
  const high = between(0, 0.7, unit(add(mid, root, -1))[2])
  const beside: V3 = add([0, 0, -0.75], l, own)
  const behind: V3 = add(add([0, 0, -0.75], f, -0.85), l, 0.5 * own)
  const hanging = unit(lerp(fore, [0, 0, -1], between(-0.75, -0.1, fore[2])))
  const resting = unit(lerp(beside, behind, high))
  const way = unit(lerp(hanging, resting, between(-0.1, 0.75, fore[2])))
  return kettlebell(palm(body, k), way, unit(cross(l, way))).map((item) => {
    // The hand covers it, and so does whatever is nearer than the bell itself, such as a leg.
    const back = Math.max(0, inHand(body, k, item).back ?? 0)
    return { ...item, back, name: 'kettlebell' }
  })
}

/** The scene with weights that need the whole body or the time. */
export const holding = (
  scene: CharacterScene,
  gear: (body: Body, t: number) => Gear[],
): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    return { ...body, gear: gear(body, t) }
  },
})

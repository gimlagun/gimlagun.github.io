// The body of the character: joints in space (metres). x = right, y = away from the viewer, z = up.
// The side views of the exercise animations face -x with their "L" side nearest to the viewer.
export type V3 = [number, number, number]
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V3, b: V3): V3 => add(a, b, -1)
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const lerp = (a: V3, b: V3, u: number): V3 => add(a, sub(b, a), u)
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a: V3): V3 => {
  const length = Math.hypot(...a) || 1
  return [a[0] / length, a[1] / length, a[2] / length]
}

/** Which way a body part faces: forward, to its left, and up along the spine. */
export type Frame = { f: V3; l: V3; u: V3 }
export type Limb = { root: V3; mid: V3; end: V3 }
export type Side = 'L' | 'R'
export type Body = {
  hip: V3
  waist: V3
  neck: V3
  head: V3
  pelvis: Frame
  chest: Frame
  face: Frame
  arms: Record<Side, Limb & { tip: V3 }>
  /** `shoe` has the ten points of `shoeOf`, in that order, and two at the ball of a foot whose toes
   * bend. */
  legs: Record<Side, Limb & { shoe: V3[] }>
  ball?: V3
  bell?: V3
  gear?: Gear[]
}

/** Equipment as simple solids. */
export type Solid =
  /** A round bar with round ends. With `a` equal to `b` it is a ball. */
  | { kind: 'rod'; a: V3; b: V3; r: number }
  /** A plate, round about `axis`. `upright` draws its face across the picture whatever the axis. */
  | { kind: 'disc'; at: V3; axis: V3; r: number; thick: number; upright?: boolean }
  /** A box square to the floor. */
  | { kind: 'box'; min: V3; max: V3 }
  /** A pad or board at any tilt: the middle runs from `a` to `b`, the width lies along `across`. */
  | { kind: 'slab'; a: V3; b: V3; across: V3; wide: number; thick: number }
  /** A band, cable or rope through these points. */
  | { kind: 'band'; points: V3[]; r: number }

export type Gear = Solid & {
  /** What the checks call it. Pieces of one thing share a name. */
  name?: string
  /** `light` for a second part of the same machine, `ground` for walls. */
  tone?: 'light' | 'ground'
  /** Metres farther from the viewer than its middle, when it covers what it should not. */
  back?: number
  /** For a box: it hides what is beyond it and not what is on it, for each part of the body. */
  hides?: boolean
}

/** From the spine to a shoulder and to a hip joint. */
export const SHOULDER = 0.168
export const HIP = 0.09
export const BALL = 0.115
export const RAD = Math.PI / 180

/** Sizes that `draw` paints, in metres. Pairs are the start and the end of a part, or its half
 * width and half depth. The checks measure with the same ones. */
export const PAINT = {
  head: 0.112,
  bun: 0.047,
  shoulders: [0.172, 0.085],
  ribs: [0.15, 0.1],
  belly: [0.13, 0.088],
  seat: [0.135, 0.095],
  shirtEdge: 0.04,
  shortsEdge: 0.05,
  short: [0.1, 0.086],
  /** Where the shorts end along the thigh, and the sleeve along the upper arm. */
  hem: 0.62,
  cuff: 0.55,
  thigh: [0.075, 0.058],
  calf: 0.062,
  calfAt: 0.3,
  ankle: 0.037,
  shoeEdge: 0.025,
  sleeve: [0.068, 0.06],
  upper: [0.05, 0.042],
  fore: [0.043, 0.03],
  hand: [0.037, 0.03],
  /** How much of the way from wrist to fingertip the hand is drawn. */
  handAt: 0.6,
  bell: 0.085,
} as const

/** Angles in degrees: yaw turns left about the vertical, pitch leans forward, twist turns the part
 * about its own spine axis, whatever its lean. */
export type Turn = { yaw?: number; pitch?: number; roll?: number; twist?: number }

export const spin = (a: V3, b: V3, angle: number): [V3, V3] => {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [add([a[0] * c, a[1] * c, a[2] * c], b, s), add([b[0] * c, b[1] * c, b[2] * c], a, -s)]
}

export function frameOf({ yaw = 0, pitch = 0, roll = 0, twist = 0 }: Turn): Frame {
  let f: V3 = [-1, 0, 0]
  let l: V3 = [0, -1, 0]
  let u: V3 = [0, 0, 1]
  ;[f, l] = spin(f, l, yaw * RAD)
  ;[u, f] = spin(u, f, pitch * RAD)
  ;[u, l] = spin(u, l, roll * RAD)
  ;[f, l] = spin(f, l, twist * RAD)
  return { f, l, u }
}

/** Knee or elbow of a two-bone limb, bending toward `pole`. */
export function bend(root: V3, end: V3, a: number, b: number, pole: V3): { mid: V3; end: V3 } {
  const along = unit(sub(end, root))
  const d = Math.min(Math.hypot(...sub(end, root)), (a + b) * 0.999)
  const x = (a * a - b * b + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, a * a - x * x))
  const side = unit(add(pole, along, -dot(pole, along)))
  return { mid: add(add(root, along, x), side, h), end: add(root, along, d) }
}

/** Half width and half depth of the shirt, by how far below the neck. */
const RIBS = [
  [0.035, ...PAINT.shoulders],
  [0.127, ...PAINT.ribs],
  [0.345, ...PAINT.belly],
] as const
/** Cloth and flesh that give way before an elbow is moved. */
const GIVE = 0.02

/** How deep a ball lies in the ribs, below 0 when it is clear of them. */
function intoRibs(p: V3, r: number, neck: V3, { f, l, u }: Frame): number {
  const from = sub(p, neck)
  const below = -dot(from, u)
  const after = RIBS.findIndex(([at]) => at > below)
  const high = RIBS[Math.max(0, after < 0 ? RIBS.length - 1 : after - 1)] as (typeof RIBS)[number]
  const low = RIBS[after < 0 ? RIBS.length - 1 : after] as (typeof RIBS)[number]
  const u01 = high === low ? 0 : (below - high[0]) / (low[0] - high[0])
  const [wide, deep] = [high[1] + (low[1] - high[1]) * u01, high[2] + (low[2] - high[2]) * u01]
  const out = Math.max(0, Math.abs(dot(from, l)) - (wide - deep))
  const past = Math.max(0, RIBS[0][0] - below, below - RIBS[2][0])
  return deep + PAINT.shirtEdge / 2 + r - Math.hypot(dot(from, f), out, past)
}

/** How much too deep the upper arm lies in the ribs, 0 when it is clear of them. */
export const armInRibs = (root: V3, elbow: V3, neck: V3, chest: Frame) =>
  Math.max(
    0,
    ...[PAINT.cuff, 0.7, 0.85, 1].map((share) => {
      const r = PAINT.upper[0] + (PAINT.upper[1] - PAINT.upper[0]) * share
      return intoRibs(lerp(root, elbow, share), r, neck, chest) - GIVE
    }),
  )

/** Turns an elbow round the line from shoulder to wrist, away from the body, just as far as it takes
 * to bring the upper arm out of the ribs. */
export function clearOfRibs(limb: Limb, neck: V3, chest: Frame, side: Side): Limb {
  const { root, mid, end } = limb
  if (!armInRibs(root, mid, neck, chest)) return limb
  const along = unit(sub(end, root))
  const arm = sub(mid, root)
  const centre = add(root, along, dot(arm, along))
  const off = sub(mid, centre)
  const outward: V3 = add([0, 0, 0], chest.l, side === 'L' ? 1 : -1)
  const target = unit(add(outward, along, -dot(outward, along)))
  const way = unit(off)
  const most = Math.acos(Math.max(-1, Math.min(1, dot(way, target))))
  const across = unit(add(target, way, -dot(target, way)))
  const at = (angle: number) => add(centre, spin(way, across, angle)[0], Math.hypot(...off))
  let [from, to] = [0, most]
  for (let i = 0; i < 10; i += 1) {
    const half = (from + to) / 2
    if (armInRibs(root, at(half), neck, chest)) from = half
    else to = half
  }
  return { root, mid: at(to), end }
}

/** Eight corners of a box, the last four on top. */
export const boxCorners = ({ min, max }: Extract<Gear, { kind: 'box' }>): V3[] =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [
    k & 1 ? max[0] : min[0],
    k & 2 ? max[1] : min[1],
    k & 4 ? max[2] : min[2],
  ])

/** The eight corners of a slab, four on each of its large faces. */
export function slabCorners({ a, b, across, wide, thick }: Extract<Gear, { kind: 'slab' }>): V3[] {
  const side = unit(across)
  const normal = unit(cross(sub(b, a), side))
  return [-1, 1].flatMap((k) =>
    [a, b].flatMap((p) =>
      [-1, 1].map((w) => add(add(p, side, (w * wide) / 2), normal, (k * thick) / 2)),
    ),
  )
}

/** Outline of a shoe, five points for each of its sides: heel, heel at the sole, toe at the sole, toe,
 * instep. */
export function shoeOf(ankle: V3, toward: V3, up: V3 = [0, 0, 1]): V3[] {
  const d = unit(toward)
  const across = unit(cross(up, d))
  return [-0.036, 0.036].flatMap((w) =>
    (
      [
        [-0.03, 0],
        [-0.06, -0.075],
        [0.17, -0.075],
        [0.15, -0.03],
        [0.04, 0.01],
      ] as const
    ).map(([k, z]) => add(add(add(ankle, d, k), up, z), across, w)),
  )
}

/** Where the ball of the foot is, back from the tip of the sole. */
export const TOES = 0.07
const MOST_TOES = 95 * RAD

/** The sole under the ball of the foot, where the toes bend. */
export function ballOfFoot(shoe: V3[]): V3 {
  if (shoe[10]) return lerp(shoe[10], shoe[11] as V3, 0.5)
  const tip = lerp(shoe[2] as V3, shoe[7] as V3, 0.5)
  return add(tip, unit(sub(lerp(shoe[1] as V3, shoe[6] as V3, 0.5), tip)), TOES)
}

/** Bends the toes of a shoe up from the ball of the foot, just enough to keep them out of the floor,
 * or of a step whose top is at `ground`. */
export function bendToes(shoe: V3[], ground = 0): V3[] {
  const tip = lerp(shoe[2] as V3, shoe[7] as V3, 0.5)
  const heel = lerp(shoe[1] as V3, shoe[6] as V3, 0.5)
  if (tip[2] >= ground) return shoe
  const d = unit(sub(tip, heel))
  const above = sub(lerp(shoe[3] as V3, shoe[8] as V3, 0.5), tip)
  const up = unit(add(above, d, -dot(above, d)))
  const ball = ballOfFoot(shoe)
  const turnTo = (goal: number) => {
    const reach = Math.hypot(d[2], up[2])
    const [start, sine] = [Math.atan2(d[2], up[2]), goal / reach]
    return (sine >= 1 ? Math.PI / 2 : Math.asin(Math.max(-1, sine))) - start
  }
  const angle = Math.max(0, Math.min(MOST_TOES, turnTo((ground - ball[2]) / TOES)))
  const [forward, top] = spin(d, up, angle)
  const turned = (p: V3): V3 => {
    const from = sub(p, ball)
    const [x, z] = [dot(from, d), dot(from, up)]
    return add(add(add(ball, sub(from, add(add([0, 0, 0], d, x), up, z))), forward, x), top, z)
  }
  const bent = shoe.map((p, i) => ([2, 3, 7, 8].includes(i) ? turned(p) : p))
  const side = sub(shoe[7] as V3, tip)
  return [...bent, add(ball, side, -1), add(ball, side)]
}

/** Height of the sole of a flat foot: the painted edge of the shoe fills the rest. */
export const SOLE = 0.01
/** Ankle, direction and top of a foot that stands on its ball at `ball`, with the heel turned up by
 * `heel` degrees. */
export function footOnBall(ball: V3, toward: V3, heel: number): { ankle: V3; d: V3; up: V3 } {
  const [up, d] = spin([0, 0, 1], unit([toward[0], toward[1], 0]), heel * RAD)
  const stand: V3 = [ball[0], ball[1], ball[2] + SOLE]
  return { ankle: add(add(stand, d, TOES - 0.17), up, 0.075), d, up }
}

/** Middle of the hair bun, at the back of the head. */
export const bunOf = ({ head, face }: Body): V3 => add(add(head, face.f, -0.092), face.u, 0.085)

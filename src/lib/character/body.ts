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
  legs: Record<Side, Limb & { shoe: V3[] }>
  ball?: V3
  bell?: V3
  gear?: Gear[]
}

/** Equipment as simple solids. */
export type Gear =
  | { kind: 'rod'; a: V3; b: V3; r: number }
  | { kind: 'disc'; at: V3; axis: V3; r: number; thick: number }
  | { kind: 'box'; min: V3; max: V3 }

/** From the spine to a shoulder and to a hip joint. */
export const SHOULDER = 0.168
export const HIP = 0.09
export const BALL = 0.115
export const RAD = Math.PI / 180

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

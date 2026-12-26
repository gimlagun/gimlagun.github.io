// Shared pieces of the rows: the tempo, bent-over trunks, the way of the hands and the low bar.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  dot,
  frameOf,
  HIP,
  lerp,
  RAD,
  SHOULDER,
  sub,
  type Body,
  type Gear,
  type Turn,
  type V3,
} from './body'
import { projector } from './draw'
import { benchPost } from './equipment/furniture'
import { ease } from './keys'
import {
  feet,
  flat,
  kneesOver,
  onHeel,
  onToes,
  sides,
  SPINE,
  spot,
  type Foot,
  type Pose,
  type Spot,
} from './poses'
import type { CharacterScene } from './scene'

/** Straight, with a trace of a bend. */
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.0015
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002

/** From 0 on long arms to 1 at the body: up, a short squeeze and slowly back. */
export const rowed = (
  t: number,
  stops: [number, number][] = [
    [0.03, 0],
    [0.38, 1],
    [0.47, 1],
    [0.96, 0],
  ],
) => ease(stops, t)

/** How far below a shoulder a straight arm ends, `out` from the middle and `ahead` of it. */
export const hangs = (out: number, ahead = 0) =>
  Math.sqrt(ARM ** 2 - (out - SHOULDER) ** 2 - ahead ** 2)

/** A flat back at `lean` over flat feet whose ankles are at x = 0. `shoulders` is the x of the neck and
 * `leg` the way from hip to ankle: 0.83 is a straight one. */
export function bentOver(
  on: { L: Spot; R: Spot },
  { lean, shoulders, leg }: { lean: number; shoulders: number; leg: number },
) {
  const turn = { pitch: lean }
  const { u } = frameOf(turn)
  const x = shoulders - SPINE * u[0]
  const both = { L: flat(on.L), R: flat(on.R) }
  const aside = Math.abs(both.R.ankle[1]) - HIP
  const hip: V3 = [x, 0, both.R.ankle[2] + Math.sqrt(leg ** 2 - x ** 2 - aside ** 2)]
  return {
    hip,
    neck: add(hip, u, SPINE),
    pelvis: turn,
    chest: turn,
    face: { pitch: lean * 0.6 },
    ...feet(both),
    knees: kneesOver(hip, turn, both),
  }
}

/** A place on the body: `forward` from the spine, `down` from the neck and `out` from the middle. */
export function onTrunk(
  neck: V3,
  turn: Turn,
  { forward, down, out }: { forward: number; down: number; out: number },
): V3 {
  const { f, u } = frameOf(turn)
  return add(add(add(neck, f, forward), u, -down), [0, out, 0])
}

/** Elbows that go behind the back and toward the hips, `out` to the side. */
export function elbowsBack(turn: Turn, out = 0.5) {
  const { f, u } = frameOf(turn)
  const back = add(add([0, 0, 0], f, -1), u, -0.6)
  return sides((side): V3 => [back[0], side * out, back[2]])
}

/** The value between `low` and `high` where `make`, which grows, reaches 0. */
export function solve(low: number, high: number, make: (value: number) => number): number {
  let [from, to] = [low, high]
  for (let i = 0; i < 40; i += 1) {
    const half = (from + to) / 2
    if (make(half) < 0) from = half
    else to = half
  }
  return from
}

/** How the chest meets a low bar: this far below the neck, and from the spine to the bar. */
const [MEETS, DEEP] = [0.14, 0.135]

/** Under a low bar, head to the left, straight from the heels to the head. The heels stay where they
 * are, at 0 the arms are straight and at 1 the chest is at the bar. `out` is from the middle to a hand
 * and `wide` to a foot. `wrist` is where the wrists are from the bar, for an edge held from above. */
export function underBar({ height = 0.66, out = 0.28, wide = 0.1, wrist = [0, 0] } = {}) {
  const foot = (y: number): Foot => onHeel({ ball: [0.1, y, 0], toward: 180 }, 62)
  // The left side of a figure on its back is the far one.
  const on = { L: foot(wide), R: foot(-wide) }
  const leg = Math.sqrt(LEG ** 2 - (wide - HIP) ** 2)
  const [ax, , az] = on.L.ankle
  const long = leg + SPINE
  const at = (angle: number, far: number, off = 0): V3 => [
    ax - far * Math.cos(angle) + off * Math.sin(angle),
    0,
    az + far * Math.sin(angle) + off * Math.cos(angle),
  ]
  const top = solve(0, 1, (angle) => at(angle, long - MEETS, DEEP)[2] - height)
  const bar: V3 = [at(top, long - MEETS, DEEP)[0], 0, height]
  const reach = hangs(out)
  const [dx = 0, dz = 0] = wrist
  const low = solve(-0.2, top, (angle) => {
    const neck = at(angle, long)
    return reach - Math.hypot(neck[0] - bar[0] - dx, neck[2] - bar[2] - dz)
  })
  const pose = (pulled: number) => {
    const angle = low + (top - low) * pulled
    const turn = { yaw: 180, pitch: angle / RAD - 90 }
    const body = {
      hip: at(angle, leg),
      pelvis: turn,
      chest: turn,
      face: { yaw: 180, pitch: turn.pitch + 14 },
      ...feet(on),
      knees: [0, 0, 1] as V3,
    }
    return { body, neck: at(angle, long) }
  }
  return { bar, pose }
}

/** A low bar on two posts. The part between the hands, `grip` from the middle, passes over the chest. */
export function lowBar([x, , z]: V3, grip: number, farHand = true): Gear[] {
  const at = (y: number): V3 => [x, y, z]
  const rod = (a: V3, b: V3, back?: number): Gear => ({
    kind: 'rod',
    a,
    b,
    r: 0.018,
    back,
    name: 'bar',
  })
  return [
    ...[-0.62, 0.62].map((y): Gear => ({
      kind: 'rod',
      a: [x, y, 0],
      b: [x, y, z + 0.06],
      r: 0.024,
      tone: 'light',
      name: 'post',
    })),
    rod(at(-0.62), at(-grip)),
    rod(at(-grip), at(grip), -0.12),
    // Behind the far hand, or over the far arm when that one lies on the body.
    rod(at(grip), at(0.62), farHand ? 0.12 : -0.25),
  ]
}

/** Lying under the edge of a table with the feet flat and one line from the knees to the shoulders. The
 * neck goes from `low` to `high`, and the hips and knees follow. */
export function underEdge(on: { L: Foot; R: Foot }, neck: V3): Omit<Pose, 'hands'> {
  const line = SPINE + MANNEQUIN.thigh
  const [x, z] = [on.R.ankle[0] - neck[0], on.R.ankle[2] - neck[2]]
  const far = Math.hypot(x, z)
  const share = (line ** 2 - MANNEQUIN.shin ** 2 + far ** 2) / (2 * far * line)
  const slope = Math.atan2(z, x) + Math.acos(Math.min(1, share))
  const turn = { yaw: 180, pitch: -90 - slope / RAD }
  return {
    hip: add(neck, [Math.cos(slope), 0, Math.sin(slope)], SPINE),
    pelvis: turn,
    chest: turn,
    face: { yaw: 180, pitch: turn.pitch + 14 },
    ...feet(on),
    knees: [0.4, 0, 1],
  }
}

/** How far a point is from a line between two others. */
function fromLine(p: V3, a: V3, b: V3): number {
  const way = sub(b, a)
  const share = Math.max(0, Math.min(1, dot(sub(p, a), way) / (dot(way, way) || 1)))
  return Math.hypot(...sub(p, lerp(a, b, share)))
}

/** Paints every short bar, handle or end of a band that lies in a fist just behind it, all loop long.
 * By their own middles they would change places. */
export function inFists(scene: CharacterScene): CharacterScene {
  const { to } = projector(scene.camera)
  const depth = (points: V3[]) => points.reduce((sum, p) => sum + to(p).depth, 0) / points.length
  const held = (item: Gear, arms: Body['arms']): Gear => {
    if (item.kind !== 'rod' && item.kind !== 'band') return item
    const points = item.kind === 'rod' ? [item.a, item.b] : item.points
    const arm = [arms.L, arms.R].find(({ end, tip }) =>
      points.slice(1).some((b, i) => fromLine(lerp(end, tip, 0.4), points[i] as V3, b) < 0.03),
    )
    return arm ? { ...item, back: depth([arm.mid, arm.end]) - depth(points) + 0.01 } : item
  }
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      return { ...body, gear: body.gear?.map((item) => held(item, body.arms)) }
    },
  }
}

/** Chest down on a pad at 45 degrees, legs long behind it on the balls of the feet. */
export function chestOnPad() {
  const hip: V3 = [0.1, 0, 0.8]
  const trunk = { pitch: 47 }
  const { f, u } = frameOf(trunk)
  /** On the front of the trunk, from the hips up. */
  const under = (up: number, off = 0.155) => add(add(hip, f, off), u, up)
  const [top, foot] = [under(0.45), under(0.07)]
  const bench: Gear[] = [
    {
      kind: 'slab',
      a: top,
      b: foot,
      across: [0, 1, 0],
      wide: 0.26,
      thick: 0.07,
      name: 'bench',
    },
    benchPost(top[0] + 0.05, top[2] - 0.07),
    benchPost(foot[0] - 0.03, foot[2]),
    {
      kind: 'rod',
      a: [top[0] + 0.05, 0, 0.02],
      b: [foot[0] + 0.12, 0, 0.02],
      r: 0.022,
      name: 'bench',
    },
  ]
  const pose = {
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: 30 },
    ...feet(sides((_, k) => onToes(spot(k, 0.5, { out: 0.13, toesOut: 4 }), 32))),
    knees: [-1, 0, -0.4] as V3,
  }
  return { pose, trunk, neck: add(hip, u, SPINE), bench }
}

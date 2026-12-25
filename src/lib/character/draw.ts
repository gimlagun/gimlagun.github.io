// Draws a Body as flat vector paths, back to front. No gradients, filters or clipping.
import {
  add,
  BALL,
  boxCorners,
  bunOf,
  cross,
  dot,
  lerp,
  PAINT,
  slabCorners,
  unit,
  type Body,
  type Frame,
  type Gear,
  type Side,
  type V3,
} from './body'

export type Camera = { yaw: number; pitch: number }

/** Theme tokens of the character, defined in `index.css`. */
const colors = {
  skin: 'var(--figure-skin)',
  hair: 'var(--figure-hair)',
  shirt: 'var(--figure-shirt)',
  front: 'var(--figure-shirt-front)',
  sleeve: 'var(--figure-sleeve)',
  shorts: 'var(--figure-shorts)',
  shoe: 'var(--figure-shoe)',
  gear: 'var(--figure-gear)',
  far: 'var(--figure-far)',
  ground: 'var(--figure-ground)',
} as const

export type Shape = { id: string; d: string; fill: string; stroke?: number }
type Box = Extract<Gear, { kind: 'box' }>
/** How much nearer than the hips a far thigh must be to cover them, in metres. */
const IN_FRONT = 0.2

type P = { x: number; y: number; depth: number }

const n = (value: number) => Math.round(value * 1000) / 1000

/** `share` of the way from `from` to `to`. The browser mixes them, so both follow the theme. */
function mix(from: string, to: string, share: number): string {
  const percent = Math.round(share * 100)
  return percent === 0 ? from : `color-mix(in srgb, ${to} ${percent}%, ${from})`
}

export function projector({ yaw, pitch }: Camera) {
  const [cy, sy] = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)]
  const [cp, sp] = [Math.cos((pitch * Math.PI) / 180), Math.sin((pitch * Math.PI) / 180)]
  const to = ([x, y, z]: V3): P => {
    const back = x * sy + y * cy
    return { x: x * cy - y * sy, y: -(z * cp + back * sp), depth: back * cp - z * sp }
  }
  /** Above 0 when a direction points at the viewer. */
  const facing = (v: V3) => -to(v).depth
  return { to, facing }
}

/** Two circles joined by their outer tangents: a tapered limb. */
function capsule(a: P, ra: number, b: P, rb: number): string {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  if (d <= Math.abs(ra - rb) + 1e-4) {
    const [c, r] = ra > rb ? [a, ra] : [b, rb]
    return `M${n(c.x - r)} ${n(c.y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0z`
  }
  const base = Math.atan2(b.y - a.y, b.x - a.x)
  const spread = Math.acos((ra - rb) / d)
  const at = (c: P, r: number, angle: number) =>
    `${n(c.x + r * Math.cos(angle))} ${n(c.y + r * Math.sin(angle))}`
  const big = (value: boolean) => (value ? 1 : 0)
  return (
    `M${at(a, ra, base + spread)}` +
    `A${n(ra)} ${n(ra)} 0 ${big(ra > rb)} 1 ${at(a, ra, base - spread)}` +
    `L${at(b, rb, base - spread)}` +
    `A${n(rb)} ${n(rb)} 0 ${big(rb > ra)} 1 ${at(b, rb, base + spread)}z`
  )
}

function hull(points: P[]): P[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const turn = (o: P, a: P, b: P) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (list: P[]) => {
    const out: P[] = []
    for (const p of list) {
      while (out.length > 1 && turn(out.at(-2) as P, out.at(-1) as P, p) <= 0) out.pop()
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

const polygon = (points: P[]) =>
  points.length ? `M${points.map((p) => `${n(p.x)} ${n(p.y)}`).join('L')}z` : ''

function ring(centre: V3, { l, f }: Frame, wide: number, deep: number, count = 12): V3[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI
    return add(add(centre, l, wide * Math.cos(a)), f, deep * Math.sin(a))
  })
}

/** The visible part of the face: a cap of the head's ball around the direction `axis`. */
function facePath(centre: V3, axis: V3, up: V3, cam: ReturnType<typeof projector>): string {
  const cut = 0.12
  const r = PAINT.head * 1.005
  const side = unit([
    axis[1] * up[2] - axis[2] * up[1],
    axis[2] * up[0] - axis[0] * up[2],
    axis[0] * up[1] - axis[1] * up[0],
  ])
  const third: V3 = unit(add(up, axis, -dot(up, axis)))
  const rim = Math.sqrt(1 - cut * cut)
  const c = cam.to(centre)
  const rimPoints: { p: P; on: boolean }[] = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * 2 * Math.PI
    const v = add(
      add([axis[0] * cut, axis[1] * cut, axis[2] * cut], side, rim * Math.cos(a)),
      third,
      rim * Math.sin(a),
    )
    return { p: cam.to(add(centre, v, r)), on: cam.facing(v) >= 0 }
  })
  if (rimPoints.every((item) => !item.on)) return ''
  if (rimPoints.every((item) => item.on)) return polygon(rimPoints.map((item) => item.p))
  const start = rimPoints.findIndex(
    (item, i) => item.on && !rimPoints[(i + rimPoints.length - 1) % rimPoints.length]?.on,
  )
  const arc: P[] = []
  for (let i = 0; i < rimPoints.length; i += 1) {
    const item = rimPoints[(start + i) % rimPoints.length]
    if (!item?.on) break
    arc.push(item.p)
  }
  // Close along the head's outline, on the side the face points to.
  const first = arc[0] as P
  const last = arc.at(-1) as P
  const from = Math.atan2(last.y - c.y, last.x - c.x)
  const to = Math.atan2(first.y - c.y, first.x - c.x)
  const tip = cam.to(add(centre, axis, r))
  const toward = Math.atan2(tip.y - c.y, tip.x - c.x)
  const wrap = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  const forward = wrap(toward - from) <= wrap(to - from)
  const span = forward ? wrap(to - from) : wrap(to - from) - 2 * Math.PI
  for (let i = 1; i < 10; i += 1) {
    const a = from + (span * i) / 10
    arc.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a), depth: 0 })
  }
  return polygon(arc)
}

const toneOf = ({ tone }: Gear) =>
  tone === 'ground'
    ? colors.ground
    : tone === 'light'
      ? mix(colors.gear, 'white', 0.3)
      : colors.gear

type GearShape = { part: string; depth: number; fill: string; d: string; stroke?: number }

/** One piece of equipment: its outline, and its lighter face if it has one. */
function gearShapes(item: Gear, cam: ReturnType<typeof projector>): GearShape[] {
  const { to } = cam
  const fill = toneOf(item)
  const mean = (points: P[]) => points.reduce((sum, p) => sum + p.depth, 0) / points.length
  switch (item.kind) {
    case 'rod': {
      const [a, b] = [to(item.a), to(item.b)]
      const depth = mean([a, b]) + (item.back ?? 0)
      return [{ part: '', depth, fill, d: capsule(a, item.r, b, item.r) }]
    }
    case 'band': {
      const points = item.points.map(to)
      const depth = mean(points) + (item.back ?? 0)
      const d = points
        .slice(1)
        .map((p, i) => capsule(points[i] as P, item.r, p, item.r))
        .join('')
      return [{ part: '', depth, fill, d }]
    }
    case 'disc': {
      const { axis } = item
      const flat = item.upright || Math.hypot(axis[0], axis[1]) < 1e-6
      const side: V3 = flat ? [1, 0, 0] : unit(cross(axis, [0, 0, 1]))
      const frame: Frame = { f: item.upright ? [0, 0, 1] : cross(side, axis), l: side, u: axis }
      const face = (k: number) =>
        ring(add(item.at, axis, (k * item.thick) / 2), frame, item.r, item.r, 20)
      const depth = to(item.at).depth + (item.back ?? 0)
      const front = cam.facing(axis) > 0 ? 1 : -1
      const hub = face(front).map((p) =>
        to(lerp(add(item.at, axis, (front * item.thick) / 2), p, 0.45)),
      )
      return [
        { part: '', depth, fill, d: polygon(hull([...face(-1), ...face(1)].map(to))) },
        { part: 'hub', depth: depth - 0.001, fill: mix(fill, 'white', 0.3), d: polygon(hub) },
      ]
    }
    case 'box': {
      const { min, max } = item
      const corners = boxCorners(item)
      return block(corners, to(lerp(min, max, 0.5)).depth + (item.back ?? 0.1), fill, cam)
    }
    case 'slab': {
      const depth = to(lerp(item.a, item.b, 0.5)).depth + (item.back ?? 0.1)
      const corners = slabCorners(item)
      const seen = to(corners[0] as V3).depth < to(corners[4] as V3).depth
      return block(seen ? corners.reverse() : corners, depth, fill, cam)
    }
  }
}

/** Eight corners, the last four on the face that is drawn lighter. */
function block(
  corners: V3[],
  depth: number,
  fill: string,
  { to }: ReturnType<typeof projector>,
): GearShape[] {
  return [
    { part: '', depth, fill, d: polygon(hull(corners.map(to))), stroke: 0.02 },
    {
      part: 'top',
      depth: depth - 0.001,
      fill: mix(fill, 'white', 0.22),
      d: polygon(hull(corners.slice(4).map(to))),
      stroke: 0.01,
    },
  ]
}

type Item = Shape & { depth: number }

/** Is this part of the body beyond the box? The side of the box that keeps them apart best tells. */
function isBeyond(points: V3[], { min, max }: Box, { facing }: ReturnType<typeof projector>) {
  let [near, far] = [-Infinity, -Infinity]
  for (const axis of [0, 1, 2] as const) {
    for (const way of [1, -1] as const) {
      const normal: V3 = [0, 0, 0]
      normal[axis] = way
      const seen = facing(normal)
      const side = way === 1 ? max[axis] : -min[axis]
      const apart = Math.min(...points.map((p) => way * p[axis] - side))
      if (seen > 1e-6) near = Math.max(near, apart)
      if (seen < -1e-6) far = Math.max(far, apart)
    }
  }
  return far > near
}

/** Puts a box that hides things between the parts of the body beyond it and the ones on it. Parts that
 * it does not meet in the picture keep their order. */
function settle(
  items: Item[],
  name: string,
  box: Box,
  body: Body,
  cam: ReturnType<typeof projector>,
) {
  const span = (points: V3[], edge: number) => {
    const at = points.map(cam.to)
    const [x, y] = [at.map((p) => p.x), at.map((p) => p.y)]
    return [
      Math.min(...x) - edge,
      Math.max(...x) + edge,
      Math.min(...y) - edge,
      Math.max(...y) + edge,
    ]
  }
  const corners = boxCorners(box)
  const [left = 0, right = 0, top = 0, bottom = 0] = span(corners, 0)
  const places = placesOf(body)
  const beyond = new Map<string, boolean>()
  for (const [id, points] of Object.entries(places)) {
    const knee = /^sh(in|oe)/.test(id) ? [body.legs[id.slice(-1) as Side].mid] : []
    const [l = 0, r = 0, t = 0, b = 0] = span([...points, ...knee], 0.07)
    if (l < right && r > left && t < bottom && b > top) beyond.set(id, isBeyond(points, box, cam))
  }
  const own = items.filter(({ id }) => id === name || id === `${name}top`)
  const rest = items.filter((item) => !own.includes(item))
  const usual = items.findIndex(({ id }) => id === name)
  const last = rest.findLastIndex(({ id }) => beyond.get(id) === true)
  const cut = Math.max(usual, last + 1)
  const before = rest.slice(0, cut)
  const isOn = ({ id }: Item) => beyond.get(id) === false
  return [
    ...before.filter((item) => !isOn(item)),
    ...own,
    ...before.filter(isOn),
    ...rest.slice(cut),
  ]
}

/** The limbs and the hips by the names of their shapes, as points. */
function placesOf({ arms, legs, hip, waist }: Body): Record<string, V3[]> {
  const places: Record<string, V3[]> = { seat: [hip, waist] }
  for (const k of ['L', 'R'] as Side[]) {
    const [leg, arm] = [legs[k], arms[k]]
    places[`thigh${k}`] = places[`short${k}`] = [leg.root, leg.mid]
    // The foot decides for the whole lower leg, so that the two never part.
    places[`shin${k}`] = places[`shoe${k}`] = leg.shoe
    places[`upper${k}`] = places[`sleeve${k}`] = [arm.root, arm.mid]
    places[`fore${k}`] = [arm.mid, arm.end, arm.tip]
  }
  return places
}

export function draw(body: Body, camera: Camera): Shape[] {
  const cam = projector(camera)
  const { to } = cam
  const items: Item[] = []
  const put = (id: string, depth: number, fill: string, d: string, stroke?: number) => {
    if (d) items.push({ id, depth, fill, d, stroke })
  }
  /** The farther limb of a pair is dimmer; `gap` is how much farther it is. */
  const shade = (color: string, gap: number) =>
    mix(color, colors.far, Math.max(0, Math.min(1, (gap - 0.06) / 0.14)) * 0.4)
  const mean = (...points: P[]) => points.reduce((sum, p) => sum + p.depth, 0) / points.length

  // Torso: a shirt that is lighter in front, and the waist of the shorts.
  const upper = add(body.neck, body.chest.u, -0.035)
  const shoulders = ring(upper, body.chest, ...PAINT.shoulders)
  const ribs = ring(lerp(body.waist, body.neck, 0.45), body.chest, ...PAINT.ribs)
  const middle = lerp(body.waist, body.hip, 0.5)
  const belly = ring(middle, body.pelvis, ...PAINT.belly)
  const seat = ring(body.hip, body.pelvis, ...PAINT.seat)
  const torsoDepth = mean(to(body.waist), to(body.neck))
  // Always under the shirt, or its hem would jump whenever the two change places.
  const seatDepth = Math.max(to(body.hip).depth, torsoDepth + 0.0005)
  put(
    'seat',
    seatDepth,
    colors.shorts,
    polygon(hull([...belly, ...seat].map(to))),
    PAINT.shortsEdge,
  )
  put(
    'shirt',
    torsoDepth,
    colors.shirt,
    polygon(hull([...shoulders, ...ribs].map(to))) + polygon(hull([...ribs, ...belly].map(to))),
    PAINT.shirtEdge,
  )
  const strip = (frame: Frame, centre: V3, wide: number, deep: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const a = ((90 + (i - 5) * 11) * Math.PI) / 180
      const normal = add(add([0, 0, 0], frame.l, Math.cos(a) / wide), frame.f, Math.sin(a) / deep)
      const p = add(add(centre, frame.l, wide * Math.cos(a)), frame.f, deep * Math.sin(a))
      return { p: to(p), seen: cam.facing(normal) > 0 }
    })
  const rows = [
    strip(body.chest, add(upper, body.chest.u, 0.015), 0.18, 0.1),
    strip(body.chest, lerp(body.waist, body.neck, 0.45), 0.166, 0.116),
    strip(body.pelvis, middle, 0.146, 0.104),
  ]
  const panel = [rows.slice(0, 2), rows.slice(1, 3)]
    .map(([a = [], b = []]) => {
      const keep = a.map((_, i) => Boolean(a[i]?.seen && b[i]?.seen))
      const top = a.filter((_, i) => keep[i]).map((item) => item.p)
      const low = b.filter((_, i) => keep[i]).map((item) => item.p)
      return top.length > 1 ? polygon([...top, ...low.reverse()]) : ''
    })
    .join('')
  put('front', torsoDepth - 0.001, colors.front, panel, 0.006)

  // Head: hair ball, face, nose and a bun that marks the back.
  const h = to(body.head)
  const { f, u } = body.face
  const bun = to(bunOf(body))
  const nose = to(add(add(body.head, f, 0.114), u, -0.012))
  // The neck is always over the collar and the head over the neck, or they would jump whenever the chest
  // leans forward or back.
  const neckDepth = Math.min(to(body.neck).depth + 0.02, torsoDepth - 0.0012)
  const headDepth = Math.min(h.depth, neckDepth - 0.0021)
  put('neck', neckDepth, colors.skin, capsule(to(body.neck), 0.05, h, 0.045))
  put(
    'bun',
    headDepth + (bun.depth > h.depth ? 0.002 : -0.002),
    colors.hair,
    capsule(bun, PAINT.bun, bun, PAINT.bun),
  )
  put('hair', headDepth, colors.hair, capsule(h, PAINT.head, h, PAINT.head))
  put('face', headDepth - 0.001, colors.skin, facePath(body.head, unit(add(f, u, -0.42)), u, cam))
  put(
    'nose',
    headDepth + (nose.depth > h.depth ? 0.001 : -0.0015),
    colors.skin,
    capsule(nose, 0.02, nose, 0.02),
  )

  const far = (limb: 'arms' | 'legs', k: Side) => {
    const depthOf = (s: Side) =>
      mean(to(body[limb][s].root), to(body[limb][s].mid), to(body[limb][s].end))
    return depthOf(k) - depthOf(k === 'L' ? 'R' : 'L')
  }
  for (const k of ['L', 'R'] as Side[]) {
    const leg = body.legs[k]
    const legGap = far('legs', k)
    const armGap = far('arms', k)
    const [hip, knee, ankle] = [to(leg.root), to(leg.mid), to(leg.end)]
    const hem = to(lerp(leg.root, leg.mid, PAINT.hem))
    const calf = to(lerp(leg.mid, leg.end, PAINT.calfAt))
    // The far leg is paler than the waist of the shorts. It stays under it unless it clearly points at
    // the viewer, or its top would come and go during a movement.
    const own = mean(hip, knee)
    const thighDepth =
      legGap > 0 && own > seatDepth - IN_FRONT ? Math.max(own, seatDepth + 0.001) : own
    const shinDepth = mean(knee, ankle)
    put(
      `thigh${k}`,
      thighDepth + 0.0005,
      shade(colors.skin, legGap),
      capsule(hip, PAINT.thigh[0], knee, PAINT.thigh[1]),
    )
    put(
      `short${k}`,
      thighDepth,
      shade(colors.shorts, legGap),
      capsule(hip, PAINT.short[0], hem, PAINT.short[1]),
    )
    put(
      `shin${k}`,
      shinDepth,
      shade(colors.skin, legGap),
      capsule(knee, PAINT.thigh[1], calf, PAINT.calf) +
        capsule(calf, PAINT.calf, ankle, PAINT.ankle),
    )
    put(
      `shoe${k}`,
      shinDepth - 0.0005,
      shade(colors.shoe, legGap),
      polygon(hull(leg.shoe.map(to))),
      PAINT.shoeEdge,
    )

    const arm = body.arms[k]
    const [shoulder, elbow, wrist, tip] = [to(arm.root), to(arm.mid), to(arm.end), to(arm.tip)]
    const cuff = to(lerp(arm.root, arm.mid, PAINT.cuff))
    const upperDepth = mean(shoulder, elbow)
    const lowerDepth = mean(elbow, wrist)
    put(
      `upper${k}`,
      upperDepth + 0.0005,
      shade(colors.skin, armGap),
      capsule(shoulder, PAINT.upper[0], elbow, PAINT.upper[1]),
    )
    put(
      `sleeve${k}`,
      upperDepth,
      shade(colors.sleeve, armGap),
      capsule(shoulder, PAINT.sleeve[0], cuff, PAINT.sleeve[1]),
    )
    put(
      `fore${k}`,
      lowerDepth,
      shade(colors.skin, armGap),
      capsule(elbow, PAINT.fore[0], wrist, PAINT.fore[1]) +
        capsule(wrist, PAINT.hand[0], lerpP(wrist, tip, PAINT.handAt), PAINT.hand[1]),
    )
  }
  if (body.ball) {
    const b = to(body.ball)
    put('ball', b.depth, colors.gear, capsule(b, BALL, b, BALL))
  }
  if (body.bell) {
    const b = to(body.bell)
    const [l, r] = [to(body.arms.L.end), to(body.arms.R.end)]
    const near = (p: P) => Math.hypot(p.x - b.x, p.y - b.y)
    const hand = near(l) < near(r) ? l : r
    put(
      'bell',
      b.depth - 0.01,
      colors.gear,
      capsule(b, PAINT.bell, b, PAINT.bell) + capsule(hand, 0.03, b, 0.05),
    )
  }
  body.gear?.forEach((item, i) => {
    for (const { part, depth, fill, d, stroke } of gearShapes(item, cam)) {
      put(`gear${i}${part}`, depth, fill, d, stroke)
    }
  })
  let sorted = items.sort((a, b) => b.depth - a.depth)
  body.gear?.forEach((item, i) => {
    if (item.kind === 'box' && item.hides) sorted = settle(sorted, `gear${i}`, item, body, cam)
  })
  return sorted.map(({ id, d, fill, stroke }) => ({ id, d, fill, stroke }))
}

const lerpP = (a: P, b: P, u: number): P => ({
  x: a.x + (b.x - a.x) * u,
  y: a.y + (b.y - a.y) * u,
  depth: a.depth + (b.depth - a.depth) * u,
})

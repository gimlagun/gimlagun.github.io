// Machines: a light frame, pads that touch the body and parts that move with the hands and feet.
// Each function reads only the body, so authored scenes can use them too. Side machines suit a
// figure that faces -x (the chest press one that faces +x), front machines one that faces -y.
// Straight handles and cable bars that the animation draws itself (`barEnd`) are left to it.
import { AIR_BIKE_FAN, AIR_BIKE_LEVER_PIVOT, BIKE_CRANK } from '@/lib/exerciseAnimations/pedalling'
import { add, lerp, sub, unit, type Body, type Gear, type Side, type V3 } from '../body'
import type { Area, Equipment, Figure } from './types'

/** No hints yet: what this area needs from an exercise goes here. */
export type MachineHints = object

const SIDES: Side[] = ['L', 'R']
/** The left of a figure that faces -x is at -y. */
const sideY = (k: Side) => (k === 'L' ? -1 : 1)

const tube = (a: V3, b: V3, r = 0.022): Gear => ({ kind: 'rod', a, b, r, tone: 'light' })
const grip = (a: V3, b: V3, r = 0.022): Gear => ({ kind: 'rod', a, b, r })
const frame = (points: V3[], r = 0.018): Gear => ({ kind: 'band', points, r, tone: 'light' })
/** A pad or plate across the figure, from `a` to `b`. */
const pad = (a: V3, b: V3, wide: number, thick = 0.07, back?: number) => ({
  kind: 'slab' as const,
  a,
  b,
  across: [0, 1, 0] as V3,
  wide,
  thick,
  back,
})
/** A roller across both legs, in two halves so that each sorts against its own leg. */
const roller = ([x, , z]: V3, half: number, r: number): Gear[] =>
  [-half, half].map((y) => grip([x, 0, z], [x, y, z], r))
/** A wheel or rim in the plane of the movement. */
const rim = ([x, y, z]: V3, r: number, thick = 0.016): Gear =>
  frame(
    Array.from({ length: 25 }, (_, i): V3 => {
      const a = (i / 24) * 2 * Math.PI
      return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
    }),
    thick,
  )

/** The middle of the hand, where a handle lies in it. */
const palm = ({ arms }: Body, k: Side) => lerp(arms[k].end, arms[k].tip, 0.45)
const between = (a: V3, b: V3) => lerp(a, b, 0.5)

/** Heel and toe ends of a sole, and the direction out of it, away from the ankle. */
function sole({ legs }: Body, k: Side) {
  const { shoe, end } = legs[k]
  const heel = between(shoe[1] as V3, shoe[6] as V3)
  const toe = between(shoe[2] as V3, shoe[7] as V3)
  const along = unit(sub(toe, heel))
  const normal: V3 = [along[2], 0, -along[0]]
  const away = sub(between(heel, toe), end)
  const out = normal[0] * away[0] + normal[2] * away[2] < 0 ? -1 : 1
  return { heel, toe, along, down: [normal[0] * out, 0, normal[2] * out] as V3 }
}

/** The middle of both soles, with the direction of one: their feet move together. */
function soles(body: Body) {
  const [l, r] = [sole(body, 'L'), sole(body, 'R')]
  const middle = between(between(l.heel, l.toe), between(r.heel, r.toe))
  return { middle, along: l.along, down: l.down }
}

/** A footrest under one sole, from `before` the heel to `past` the toe. */
function footrest(body: Body, k: Side, wide = 0.12, before = 0.02, past = 0.02): Gear {
  const { heel, toe, along, down } = sole(body, k)
  const under = (p: V3, reach: number) => add(add(p, along, reach), down, 0.032)
  return pad(under(heel, -before), under(toe, past), wide, 0.035, 0.12)
}

/** The seat pad under the hips, from `behind` them to `ahead` of them toward -x. */
function seatPad({ hip }: Body, behind: number, ahead: number, wide = 0.34): Gear {
  const z = hip[2] - 0.135
  return pad([hip[0] + behind, 0, z], [hip[0] - ahead, 0, z], wide)
}

/** A pad along the back, between two shares of the way from the hips to the neck. */
function backPad({ hip, neck, chest }: Body, from = 0.1, to = 0.95, front = chest.f): Gear {
  const at = (u: number) => add(lerp(hip, neck, u), front, -0.155)
  const wide = 0.28
  return pad(at(from), at(to), wide)
}

const floorBar = (from: number, to: number, y = 0): Gear =>
  tube([from, y, 0.03], [to, y, 0.03], 0.03)

export function chestPress(body: Body, [x, z]: readonly [number, number]): Gear[] {
  const { hip, neck } = body
  // As the mannequin draws it: the sitter faces +x, with the column behind.
  const column = -0.48
  const front: V3 = [1, 0, 0]
  return [
    tube([column, 0, 0], [column, 0, Math.max(z, neck[2])], 0.03),
    tube([column, 0, z], [x, 0, z], 0.026),
    floorBar(column, hip[0] + 0.2),
    tube([hip[0], 0, 0], [hip[0], 0, hip[2] - 0.16], 0.028),
    seatPad(body, 0.13, 0.2),
    backPad(body, 0.1, 0.95, front),
    tube(add(lerp(hip, neck, 0.6), front, -0.17), [column, 0, hip[2] + 0.25]),
    tube([x, -0.3, z], [x, 0.3, z], 0.018),
    // A lever outside each shoulder, ending in the handle.
    ...SIDES.map((k) => {
      const hand = palm(body, k)
      const y = sideY(k) * 0.3
      return frame([[x, y, z], [hand[0], y, hand[2]], hand])
    }),
  ]
}

export function legPress(body: Body): Gear[] {
  const { hip, neck, chest } = body
  const { middle, along, down } = soles(body)
  const centre = add(middle, down, 0.04)
  const carriage: V3 = [centre[0] + 0.1, 0, 0.17]
  return [
    floorBar(hip[0] - 1.05, hip[0] + 0.45),
    tube([hip[0] - 1, 0, 0.17], [hip[0] - 0.05, 0, 0.17], 0.025),
    tube([hip[0] - 1, 0, 0], [hip[0] - 1, 0, 0.17]),
    seatPad(body, 0.14, 0.12),
    tube([hip[0], 0, 0], [hip[0], 0, hip[2] - 0.16], 0.028),
    backPad(body, 0.1, 1),
    tube(add(lerp(hip, neck, 0.55), chest.f, -0.18), [hip[0] + 0.36, 0, 0.03]),
    // Painted behind the feet, so that they stay visible on it.
    pad(add(centre, along, -0.2), add(centre, along, 0.18), 0.4, 0.045, 0.4),
    frame([[centre[0], 0, centre[2]], carriage], 0.025),
    grip([carriage[0] - 0.08, 0, 0.19], [carriage[0] + 0.08, 0, 0.19], 0.035),
    // Handles beside the seat.
    ...SIDES.flatMap((k) => {
      const hand = palm(body, k)
      return [
        grip(add(hand, [-0.06, 0, 0]), add(hand, [0.06, 0, 0])),
        tube(hand, [hip[0] + 0.02, hand[1], hip[2] - 0.15], 0.014),
      ]
    }),
  ]
}

/** Where a roller lies against the shins, `above` the ankle, on their front or their back. */
function onShins({ legs }: Body, above: number, reach: number): { at: V3; knee: V3 } {
  const knee = between(legs.L.mid, legs.R.mid)
  const ankle = between(legs.L.end, legs.R.end)
  const along = unit(sub(ankle, knee))
  // The front of a shin that hangs down faces -x.
  const front: V3 = [along[2], 0, -along[0]]
  return { at: add(add(ankle, along, -above), front, reach), knee }
}

/** The arm on each side, from the knee's axis to the end of the roller. */
const levers = (at: V3, knee: V3, half: number): Gear[] =>
  [-half, half].map((y) =>
    frame(
      [
        [knee[0], y, knee[2]],
        [at[0], y, at[2]],
      ],
      0.017,
    ),
  )

export function legExtension(body: Body): Gear[] {
  const { hip, neck, chest } = body
  const { at, knee } = onShins(body, 0.08, 0.095)
  const seat = hip[2] - 0.135
  const front = knee[0] + 0.1
  return [
    floorBar(knee[0] + 0.14, hip[0] + 0.3),
    tube([front + 0.06, 0, 0], [front + 0.06, 0, seat], 0.028),
    tube([hip[0], 0, 0], [hip[0], 0, seat], 0.028),
    pad([hip[0] + 0.13, 0, seat], [front, 0, seat], 0.34),
    backPad(body),
    tube(add(lerp(hip, neck, 0.5), chest.f, -0.18), [hip[0] + 0.28, 0, 0.03]),
    ...levers(at, knee, 0.21),
    ...roller(at, 0.22, 0.05),
    ...SIDES.map((k) => {
      const hand = palm(body, k)
      return frame([
        add(hand, [-0.05, 0, 0]),
        add(hand, [0.05, 0, 0]),
        [hip[0] + 0.05, hand[1], seat],
      ])
    }),
  ]
}

export function legRoller(body: Body): Gear[] {
  // The back of the leg, just above the ankle.
  const { at, knee } = onShins(body, 0.05, -0.095)
  return [...levers(at, knee, 0.21), ...roller(at, 0.22, 0.052)]
}

export function calfRaise(body: Body): Gear[] {
  const { hip, legs } = body
  const knee = between(legs.L.mid, legs.R.mid)
  const at = add(add(knee, unit(sub(hip, knee)), 0.09), [0, 0, 0.125])
  const pivot: V3 = [hip[0] - 0.8, 0, hip[2]]
  return [
    floorBar(pivot[0] - 0.08, hip[0] + 0.12),
    tube([pivot[0], 0, 0], pivot, 0.028),
    tube(pivot, at),
    { kind: 'disc', at: lerp(pivot, at, 0.45), axis: [0, 1, 0], r: 0.1, thick: 0.07 },
    ...roller(at, 0.21, 0.05),
    tube([hip[0], 0, 0], [hip[0], 0, hip[2] - 0.16], 0.028),
  ]
}

const RAIL = 0.27
const FLYWHEEL: V3 = [-0.84, 0, 0.36]

export function rower(body: Body): Gear[] {
  const { hip } = body
  const hands = between(palm(body, 'L'), palm(body, 'R'))
  // Ahead of the hands at the catch, so that the chain always pulls forward.
  const port: V3 = [-0.72, 0, 0.58]
  const monitor: V3 = [-0.9, 0, 0.9]
  const rail = Math.min(RAIL, hip[2] - 0.17)
  const wide = Math.abs(body.arms.R.end[1]) + 0.06
  return [
    floorBar(-1.06, -0.62),
    tube([FLYWHEEL[0], 0, 0], FLYWHEEL, 0.03),
    tube([0.74, 0, 0], [0.74, 0, rail], 0.025),
    tube([-0.8, 0, rail], [0.78, 0, rail], 0.03),
    tube(FLYWHEEL, monitor, 0.016),
    grip(add(monitor, [-0.015, 0, -0.04]), add(monitor, [0.015, 0, 0.05]), 0.045),
    // An open cage with its hub, lighter than a solid drum in front of the shins.
    rim(FLYWHEEL, 0.21, 0.028),
    { kind: 'disc', at: FLYWHEEL, axis: [0, 1, 0], r: 0.09, thick: 0.09 },
    seatPad(body, 0.11, 0.11, 0.3),
    grip([hip[0], -0.05, rail + 0.04], [hip[0], 0.05, rail + 0.04], 0.03),
    // Seen from below, so in front of the shoes.
    ...SIDES.map((k) => ({ ...footrest(body, k), back: -0.12 })),
    tube([-0.36, 0, 0.27], [-0.66, 0, 0.33]),
    // The chain and its straight handle.
    { kind: 'band', points: [port, hands], r: 0.008 },
    grip([hands[0], -wide, hands[2]], [hands[0], wide, hands[2]], 0.018),
  ]
}

export function rowStation(body: Body): Gear[] {
  const { hip } = body
  const { middle, along, down } = soles(body)
  const under = add(middle, down, 0.045)
  return [
    floorBar(-1, hip[0] + 0.18),
    tube([hip[0], 0, 0], [hip[0], 0, hip[2] - 0.16], 0.03),
    seatPad(body, 0.17, 0.16),
    // One plate under both feet, painted behind them.
    pad(add(under, along, -0.14), add(under, along, 0.14), 0.36, 0.045, 0.25),
    tube([under[0], 0, 0], under, 0.025),
  ]
}

export function rowMachine(body: Body): Gear[] {
  const { hip, neck, chest } = body
  const column = -0.75
  const [x, z] = [-0.45, 1.25]
  const on = (u: number) => add(lerp(hip, neck, u), chest.f, 0.155)
  const middle = on(0.55)
  return [
    tube([column, 0, 0], [column, 0, z], 0.03),
    tube([column, 0, z], [x, 0, z], 0.026),
    floorBar(column, hip[0] + 0.18),
    tube([hip[0], 0, 0], [hip[0], 0, hip[2] - 0.16], 0.028),
    seatPad(body, 0.16, 0.14),
    pad(on(0.45), on(0.85), 0.22, 0.07, 0.05),
    tube(add(middle, chest.f, 0.02), [middle[0] - 0.03, 0, 0.03], 0.018),
    tube([x, -0.28, z], [x, 0.28, z], 0.018),
    ...SIDES.map((k) => {
      const hand = palm(body, k)
      const y = sideY(k) * 0.28
      return frame([[x, y, z], [hand[0], y, hand[2]], hand], 0.015)
    }),
  ]
}

export function latPulldown(body: Body, [x, z]: readonly [number, number]): Gear[] {
  const { hip, legs } = body
  const knee = between(legs.L.mid, legs.R.mid)
  const column = x + 0.4
  // The roller holds the thighs down, just behind the knees.
  const at = add(add(knee, unit(sub(hip, knee)), 0.1), [0, 0, 0.12])
  const hands = between(palm(body, 'L'), palm(body, 'R'))
  return [
    floorBar(at[0], column + 0.2),
    tube([column, 0, 0], [column, 0, z + 0.08], 0.03),
    tube([column, 0, z + 0.08], [x, 0, z + 0.04], 0.026),
    { kind: 'disc', at: [x, 0, z], axis: [0, 1, 0], r: 0.055, thick: 0.04 },
    {
      kind: 'band',
      points: [[x - 0.05, 0, z], hands],
      r: 0.007,
    },
    seatPad(body, 0.2, 0.18),
    tube([hip[0] + 0.05, 0, 0], [hip[0] + 0.05, 0, hip[2] - 0.16], 0.028),
    ...roller(at, 0.22, 0.05),
    tube([at[0], 0, 0], at),
  ]
}

export function kneePad({ legs }: Body): Gear[] {
  const knee = between(legs.L.mid, legs.R.mid)
  const z = knee[2] - 0.114
  const column = 0.55
  return [
    pad([knee[0] - 0.09, 0, z], [knee[0] + 0.3, 0, z - 0.02], 0.36, 0.065),
    frame(
      [
        [knee[0] + 0.1, 0, z - 0.05],
        [column, 0, z - 0.08],
      ],
      0.022,
    ),
    tube([column, 0, 0], [column, 0, 2.12], 0.03),
    // Arms out to the pull-up bar, wide of the head.
    ...[-0.48, 0.48].map((y) =>
      frame(
        [
          [column, 0, 2.05],
          [column, y, 2.05],
          [0, y, 2.05],
        ],
        0.02,
      ),
    ),
    floorBar(column - 0.55, column + 0.18),
  ]
}

/** Crank arm and pedal of one side, the pedal under the ball of that foot. */
function crank(body: Body, k: Side): Gear[] {
  const { heel, along, down } = sole(body, k)
  const at = add(add(heel, along, 0.15), down, 0.03)
  const y = sideY(k) * 0.07
  const [x, z] = BIKE_CRANK
  return [
    frame([[x, y, z], [at[0], y, at[2]], at], 0.014),
    grip(add(at, along, -0.055), add(at, along, 0.055), 0.018),
  ]
}

function saddle({ hip }: Body): Gear[] {
  const z = hip[2] - 0.125
  return [
    grip([hip[0] + 0.08, 0, z], [hip[0] - 0.11, 0, z], 0.028),
    tube([BIKE_CRANK[0], 0, BIKE_CRANK[1]], [hip[0], 0, z]),
  ]
}

export function bike(body: Body): Gear[] {
  const bracket: V3 = [BIKE_CRANK[0], 0, BIKE_CRANK[1]]
  const front: V3 = [-0.55, 0, 0.33]
  const rear: V3 = [0.46, 0, 0.33]
  const cluster: V3 = [0.22, 0, 0.82]
  const head: V3 = [-0.36, 0, 0.88]
  const hands = between(palm(body, 'L'), palm(body, 'R'))
  const wide = Math.abs(body.arms.R.end[1]) + 0.035
  return [
    rim(front, 0.32),
    rim(rear, 0.32),
    frame([bracket, rear, cluster, head, bracket]),
    tube(cluster, bracket),
    frame([front, head, [-0.4, 0, 0.96], [hands[0] + 0.02, 0, hands[2] - 0.01]]),
    grip([hands[0], -wide, hands[2]], [hands[0], wide, hands[2]], 0.018),
    ...saddle(body),
    ...SIDES.flatMap((k) => crank(body, k)),
  ]
}

/** A bike that stays in its place: a heavy wheel in front, on a frame with two feet. */
export function stationaryBike(body: Body): Gear[] {
  const bracket: V3 = [BIKE_CRANK[0], 0, BIKE_CRANK[1]]
  const wheel: V3 = [-0.42, 0, 0.32]
  const head: V3 = [-0.36, 0, 0.8]
  const hands = between(palm(body, 'L'), palm(body, 'R'))
  const wide = Math.abs(body.arms.R.end[1]) + 0.035
  return [
    { kind: 'disc', at: wheel, axis: [0, 1, 0], r: 0.21, thick: 0.03 },
    frame([[-0.6, 0, 0.05], wheel, head, bracket], 0.024),
    // By itself, behind the near foot.
    frame([bracket, [0.42, 0, 0.05]], 0.024),
    frame([wheel, bracket], 0.024),
    tube([-0.6, -0.2, 0.03], [-0.6, 0.2, 0.03], 0.03),
    tube([0.42, -0.2, 0.03], [0.42, 0.2, 0.03], 0.03),
    frame([head, [hands[0] + 0.02, 0, hands[2] - 0.01]], 0.022),
    grip([hands[0], -wide, hands[2]], [hands[0], wide, hands[2]], 0.018),
    ...saddle(body),
    ...SIDES.flatMap((k) => crank(body, k)),
  ]
}

export function airBike(body: Body, t: number): Gear[] {
  const fan: V3 = [AIR_BIKE_FAN[0], 0, AIR_BIKE_FAN[1]]
  const bracket: V3 = [BIKE_CRANK[0], 0, BIKE_CRANK[1]]
  const rear: V3 = [0.46, 0, 0.04]
  const blades = Array.from({ length: 8 }, (_, blade): V3[] => {
    const a = (t + blade / 8) * 2 * Math.PI
    return [add(fan, [Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27]), fan]
  }).flat()
  return [
    rim(fan, 0.3, 0.02),
    frame(blades, 0.012),
    floorBar(-0.75, -0.35),
    floorBar(0.31, 0.61),
    frame([[fan[0], 0, 0.03], fan, bracket]),
    frame([bracket, rear]),
    ...saddle(body),
    ...SIDES.flatMap((k) => {
      const hand = palm(body, k)
      const y = sideY(k)
      return [
        ...crank(body, k),
        frame([
          [AIR_BIKE_LEVER_PIVOT[0], y * 0.16, AIR_BIKE_LEVER_PIVOT[1]],
          add(hand, [0, 0, -0.06]),
        ]),
        grip(add(hand, [0, 0, -0.07]), add(hand, [0, 0, 0.06])),
      ]
    }),
  ]
}

export function elliptical(body: Body): Gear[] {
  const wheel: V3 = [-0.62, 0, 0.3]
  const pivot: V3 = [-0.5, 0, 0.72]
  return [
    floorBar(-0.85, 0.55),
    rim(wheel, 0.23, 0.022),
    tube([wheel[0], 0, 0], wheel),
    frame([wheel, pivot, [-0.53, 0, 1.12]], 0.024),
    { ...grip([-0.535, 0, 1.13], [-0.515, 0, 1.2], 0.05), name: 'console' },
    ...SIDES.flatMap((k) => {
      const { heel, toe, down } = sole(body, k)
      const under = (p: V3) => add(p, down, 0.065)
      const y = sideY(k)
      const hand = palm(body, k)
      return [
        footrest(body, k, 0.12, 0.05, 0.04),
        // From a crank low on the wheel, under the whole foot.
        frame([[wheel[0], y * 0.11, wheel[2] - 0.14], under(toe), under(heel)]),
        frame([
          [pivot[0], y * 0.22, pivot[2]],
          add(hand, [0, 0, -0.06]),
          hand,
          add(hand, [0, 0, 0.1]),
        ]),
      ]
    }),
  ]
}

/** How high above the shoulders the arms of the pec deck turn. */
const DECK_RISE = 0.36
/** An upright pad that faces the viewer. */
const facingPad = (y: number, from: number, to: number, wide: number, back?: number): Gear => ({
  ...pad([0, y, from], [0, y, to], wide, 0.06, back),
  across: [1, 0, 0],
})
const frontSeat = ({ hip, legs }: Body, half: number): Gear => ({
  kind: 'box',
  // As far forward as the thighs reach, when the body has them.
  min: [-half, Math.min(-0.02, legs.L.mid[1] * 0.6), hip[2] - 0.17],
  max: [half, 0.2, hip[2] - 0.1],
  back: 0.3,
})

export function pecDeck(body: Body, chestPad = false): Gear[] {
  const { hip, neck } = body
  const top = neck[2] + DECK_RISE
  return [
    tube([0, 0.28, 0], [0, 0.28, top], 0.03),
    tube([-0.34, 0.28, 0.03], [0.34, 0.28, 0.03], 0.03),
    tube([-0.22, 0.24, top], [0.22, 0.24, top], 0.028),
    facingPad(0.17, hip[2] + 0.02, neck[2] + 0.02, 0.3),
    frontSeat(body, 0.23),
    // For the reverse fly the chest rests on a narrow pad.
    ...(chestPad ? [facingPad(-0.16, hip[2] + 0.08, neck[2] - 0.09, 0.16, 0)] : []),
    ...SIDES.flatMap((k) => {
      const x = k === 'L' ? 0.22 : -0.22
      const hand = palm(body, k)
      return [
        frame([[x, 0.24, top], [hand[0], hand[1], top], add(hand, [0, 0, 0.1])]),
        grip(add(hand, [0, 0, -0.09]), add(hand, [0, 0, 0.1]), 0.024),
      ]
    }),
  ]
}

export function hipMachine(body: Body, pads: 'outside' | 'inside'): Gear[] {
  const { hip, neck, legs, arms } = body
  const seat = hip[2] - 0.135
  return [
    tube([0, 0.2, 0], [0, 0.2, seat], 0.035),
    tube([-0.3, 0.2, 0.03], [0.3, 0.2, 0.03], 0.03),
    facingPad(0.17, hip[2], neck[2] + 0.04, 0.34),
    frontSeat(body, 0.25),
    ...SIDES.flatMap((k) => {
      const x = k === 'L' ? 1 : -1
      const at = add(legs[k].mid, [x * (pads === 'outside' ? 0.115 : -0.115), -0.01, 0])
      const hand = arms[k].end
      return [
        frame([[x * 0.12, 0.12, seat - 0.06], [at[0], at[1], seat - 0.12], add(at, [0, 0, -0.08])]),
        grip(add(at, [0, 0, -0.08]), add(at, [0, 0, 0.09]), 0.04),
        grip(add(hand, [0, -0.01, -0.05]), add(hand, [0, -0.01, 0.05])),
        tube(add(hand, [0, 0, -0.05]), [x * 0.2, 0.05, seat], 0.014),
      ]
    }),
  ]
}

const gear = (items: Gear[]): Equipment => ({ gear: items })
const side = (make: (body: Body) => Gear[]) => ({
  side: (_: unknown, { body }: Figure) => gear(make(body)),
})

export const machines = {
  props: {
    chestPress: { side: (prop, { body }) => gear(chestPress(body, prop.pivot)) },
    legPress: side(legPress),
    legExtension: side(legExtension),
    legRoller: side(legRoller),
    calfRaise: side(calfRaise),
    rower: side(rower),
    rowStation: side(rowStation),
    rowMachine: side(rowMachine),
    latPulldown: { side: (prop, { body }) => gear(latPulldown(body, prop.at)) },
    pecDeck: { front: (prop, { body }) => gear(pecDeck(body, prop.chestPad)) },
    hipMachine: { front: (prop, { body }) => gear(hipMachine(body, prop.pads)) },
    kneePad: side(kneePad),
    bike: side(bike),
    airBike: { side: (_, { body, t }) => gear(airBike(body, t)) },
    elliptical: side(elliptical),
  },
} satisfies Area

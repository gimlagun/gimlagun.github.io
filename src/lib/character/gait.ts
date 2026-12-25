// Walking, running, sprinting and what is made of them. The figure faces -x and stays in the middle of
// the picture, so a standing foot travels back with the floor, always at the same speed.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bendToes, HIP, RAD, SOLE, type Body, type Gear, type Side, type V3 } from './body'
import { perform, type Key, type Movement } from './perform'
import type { Pose } from './poses'

/** The knee or the thigh between two steps: the largest angle, and when, as a share of the swing. */
type Peak = { most: number; at: number }

/** One contact of the left foot with the floor and the swing after it. Times are shares of the loop and
 * angles are degrees. `heel` angles are how far the heel is up; below 0 the toes are. */
export type Step = {
  from: number
  to: number
  /** How far the ankle is in front of the hips when the foot lands. */
  ahead: number
  /** Heel at landing, in the middle and when the foot leaves the floor. */
  land: number
  middle: number
  push: number
  /** When the foot has settled after landing, and when its heel starts to rise. */
  settled: number
  rises: number
  /** Of the knee, 0 is straight; of the thigh, 90 is level in front. */
  knee: Peak
  thigh: Peak
  /** Of the ankle halfway through the swing: 0 is square to the shin, below 0 has the toes up. */
  ankle: number
}
type Swing = { back: number; front: number }
/** How the arms go along, opposite to the legs. Angles of the upper arm from the chest, forward is
 * positive, and bend of the elbow in the same two moments. */
export type ArmSwing = {
  /** When the left hand is farthest forward: a walker's with the right heel, a sprinter's with the
   * right knee. */
  at: number
  shoulder: Swing
  elbow: Swing
  /** How far the hand is from the middle. */
  out: Swing
}
export type Gait = {
  /** Metres that the floor travels back in one loop: 0 stays on the spot. */
  stride: number
  /** Metres that it sinks in one loop, and how high it is where a foot lands: for stairs. */
  sinks: number
  floor: number
  /** What the left foot does in a loop. The right foot does the same half a loop later. */
  steps: Step[]
  /** The hips are highest at this time, and half a loop later, and this much higher than their middle. */
  highest: number
  bounce: number
  /** Makes the top of the bounce short and high, for a real hop. */
  hop: number
  /** Most of the leg's length that a standing leg uses. It decides how high the hips are. */
  reach: number
  /** Extra height, below 0 for more bend in the knees. */
  raise: number
  lean: number
  pelvis: number
  face: number
  /** Degrees that the pelvis turns with the legs, and the chest against them. */
  pelvisTurns: number
  chestTurns: number
  /** How far the hips move over the standing foot, and how far each foot is from the middle. */
  sway: number
  feetOut: number
  arms: ArmSwing
}
/** Hands that keep their place at the chest instead of swinging, for carries: see `atSides`,
 * `atShoulders` and `onBar`. */
export type Carrying = Pick<Key, 'hands' | 'elbows'>

/** Brisk: heel first, over the whole foot, off the toes, always one foot down. */
export const WALK: Gait = {
  stride: 1.12,
  sinks: 0,
  floor: 0,
  steps: [
    {
      from: 0,
      to: 0.61,
      ahead: 0.27,
      land: -20,
      middle: 0,
      push: 52,
      settled: 0.1,
      rises: 0.3,
      knee: { most: 60, at: 0.36 },
      thigh: { most: 27, at: 0.72 },
      ankle: -2,
    },
  ],
  highest: 0.31,
  bounce: 0.015,
  hop: 0,
  reach: 0.993,
  raise: 0,
  lean: 3,
  pelvis: 2,
  face: 1,
  pelvisTurns: 7,
  chestTurns: 6,
  sway: 0.014,
  feetOut: 0.075,
  arms: {
    at: 0.5,
    shoulder: { back: -27, front: 20 },
    elbow: { back: 14, front: 32 },
    out: { back: 0.235, front: 0.2 },
  },
}

/** An easy run: lands under the body, floats between the steps. */
export const RUN: Gait = {
  ...WALK,
  stride: 1.65,
  steps: [
    {
      from: 0,
      to: 0.34,
      ahead: 0.16,
      land: -6,
      middle: 0,
      push: 46,
      settled: 0.05,
      rises: 0.15,
      // Folded until the foot is past the standing leg, or the toes scrape the floor.
      knee: { most: 104, at: 0.48 },
      thigh: { most: 42, at: 0.68 },
      ankle: -2,
    },
  ],
  highest: 0.425,
  bounce: 0.038,
  reach: 0.975,
  lean: 6,
  pelvis: 5,
  face: 2,
  pelvisTurns: 8,
  chestTurns: 9,
  sway: 0.008,
  feetOut: 0.06,
  arms: {
    at: 0.44,
    shoulder: { back: -48, front: 14 },
    elbow: { back: 88, front: 98 },
    out: { back: 0.225, front: 0.13 },
  },
}

/** Flat out: on the balls of the feet, heel to the seat, knee up to the hips, big arms. */
export const SPRINT: Gait = {
  ...RUN,
  stride: 2.15,
  steps: [
    {
      from: 0,
      to: 0.3,
      ahead: 0.16,
      land: 10,
      middle: 8,
      push: 58,
      settled: 0.07,
      rises: 0.1,
      knee: { most: 114, at: 0.46 },
      thigh: { most: 72, at: 0.64 },
      ankle: 2,
    },
  ],
  highest: 0.4,
  reach: 0.968,
  bounce: 0.026,
  lean: 13,
  pelvis: 9,
  face: 4,
  pelvisTurns: 10,
  chestTurns: 13,
  arms: {
    at: 0.38,
    shoulder: { back: -58, front: 36 },
    elbow: { back: 80, front: 106 },
    out: { back: 0.235, front: 0.12 },
  },
}

/** Every number of a gait on the way to another, for a change of pace. Both need as many steps. */
export function between<T>(one: T, other: T, share: number): T {
  if (typeof one === 'number') return (one + ((other as number) - one) * share) as T
  if (Array.isArray(one)) {
    return one.map((item, i) => between(item, (other as unknown[])[i], share)) as T
  }
  return Object.fromEntries(
    Object.entries(one as object).map(([name, value]) => [
      name,
      between(value, (other as Record<string, unknown>)[name], share),
    ]),
  ) as T
}

const { thigh: THIGH, shin: SHIN, upperArm: UPPER, forearm: FORE } = MANNEQUIN
const SAMPLES = 48
/** From the ankle of a flat foot to its ball, to the end of its heel and to the sole. */
const [TO_BALL, TO_HEEL, TO_SOLE] = [0.1, 0.06, 0.075]

/** In the plane of the walk: forward and up, unlike the rest of the figure. */
type Flat = [ahead: number, up: number]
/** Radians: the thigh from straight down, the bend of the knee, and the ankle from square. */
type Joints = [thigh: number, knee: number, ankle: number]

const turnOf = (phase: number) => phase - Math.floor(phase)
const wave = (phase: number) => Math.cos(2 * Math.PI * phase)

/** The left foot at a time of a step: its ankle and how far the heel is up. */
function standing(
  { stride, sinks, floor }: Gait,
  step: Step,
  time: number,
): { at: Flat; heel: number } {
  const since = time - step.from
  const early = Math.max(0, 1 - since / step.settled)
  const late = Math.max(0, (time - step.from - step.rises) / (step.to - step.from - step.rises))
  const heel =
    step.middle + (step.land - step.middle) * early ** 2 + (step.push - step.middle) * late ** 1.7
  const [c, s] = [Math.cos(heel * RAD), Math.sin(heel * RAD)]
  // It turns round its ball, or round its heel while the toes are up.
  const long = heel < 0 ? -TO_HEEL : TO_BALL
  const x = step.ahead - stride * since + long
  const z = floor - sinks * since + SOLE
  return { at: [x - long * c + TO_SOLE * s, z + long * s + TO_SOLE * c], heel }
}

/** The angles that bring an ankle to its place. */
function jointsTo(hip: Flat, ankle: Flat, heel: number): Joints {
  const [x, z] = [ankle[0] - hip[0], hip[1] - ankle[1]]
  const far = Math.min(Math.hypot(x, z), (THIGH + SHIN) * 0.999)
  const knee = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - far ** 2) / (2 * THIGH * SHIN))
  const open = Math.acos((THIGH ** 2 + far ** 2 - SHIN ** 2) / (2 * THIGH * far))
  const thigh = Math.atan2(x, z) + open
  return [thigh, knee, heel * RAD + thigh - knee]
}

/** Through values with a slope at each: [time, value, slope]. */
type Knot = [number, number, number]
function through(knots: Knot[], time: number): number {
  const next = Math.max(
    1,
    knots.findIndex(([at]) => at >= time),
  )
  const [[t0, v0, m0], [t1, v1, m1]] = [knots[next - 1], knots[next]] as [Knot, Knot]
  const h = t1 - t0
  const u = (time - t0) / h
  const [u2, u3] = [u * u, u * u * u]
  return (
    v0 * (2 * u3 - 3 * u2 + 1) +
    v1 * (3 * u2 - 2 * u3) +
    h * (m0 * (u3 - 2 * u2 + u) + m1 * (u3 - u2))
  )
}

const armAt = ({ at: most, shoulder, elbow, out }: ArmSwing, phase: number, side: 1 | -1) => {
  const forward = (1 + wave(phase - most)) / 2
  const at = ({ back, front }: Swing) => back + (front - back) * forward
  const [a, b] = [at(shoulder) * RAD, (at(shoulder) + at(elbow)) * RAD]
  const hand: V3 = [
    UPPER * Math.sin(a) + FORE * Math.sin(b),
    side * at(out),
    -UPPER * Math.cos(a) - FORE * Math.cos(b),
  ]
  // Square to the line from shoulder to hand, on the side of the elbow, and a little out.
  const elbowTo: V3 = [-hand[2], side * 0.25 * Math.hypot(hand[0], hand[2]), hand[0]]
  return { hand, elbow: elbowTo }
}

/** The pose of a gait at any time of its loop: the left foot lands at 0 and the right one at 0.5. */
export function strider(gait: Gait, carrying?: Carrying): (phase: number) => Pose {
  const { steps, bounce, hop, highest, reach, raise } = gait
  const pelvisYaw = (phase: number) => -gait.pelvisTurns * wave(phase)
  /** The left hip joint is this far in front of the middle. */
  const hipAhead = (phase: number) => -HIP * Math.sin(pelvisYaw(phase) * RAD)
  const bob = (phase: number) =>
    bounce * wave(2 * (phase - highest)) + hop * wave(4 * (phase - highest))
  // As high as the standing leg allows at its longest.
  const most = reach * (THIGH + SHIN)
  const height =
    raise +
    Math.min(
      ...steps.flatMap((step) =>
        Array.from({ length: SAMPLES }, (_, i) => {
          const time = step.from + ((step.to - step.from) * i) / (SAMPLES - 1)
          const { at } = standing(gait, step, time)
          const x = Math.min(most, Math.abs(at[0] - hipAhead(time)))
          return at[1] + Math.sqrt(most ** 2 - x ** 2) - bob(time)
        }),
      ),
    )
  const hipAt = (time: number): Flat => [hipAhead(time), height + bob(time)]
  const onFloor = (step: Step, time: number): Joints => {
    const { at, heel } = standing(gait, step, time)
    return jointsTo(hipAt(time), at, heel)
  }
  // A swing takes over the angles and their speed from the step before it and hands them to the next.
  const swings = steps.map((step, i) => {
    const next = steps[(i + 1) % steps.length] as Step
    const lands = next.from + (i + 1 === steps.length ? 1 : 0)
    const tiny = 0.002
    const [off, before] = [onFloor(step, step.to), onFloor(step, step.to - tiny)]
    const [on, after] = [onFloor(next, next.from), onFloor(next, next.from + tiny)]
    const knots = ([0, 1, 2] as const).map((joint): Knot[] => {
      const { most: angle, at } = [step.thigh, step.knee, { most: step.ankle, at: 0.5 }][
        joint
      ] as Peak
      const [first, last] = [off[joint], on[joint]]
      const top = step.to + (lands - step.to) * at
      // The ankle gives way at a contact; the others keep their speed, unless that takes them too far.
      const keep = joint === 2 ? 0.25 : 1
      const speed = (value: number, slope: number, time: number) => {
        const limit = Math.abs((2.6 * (angle * RAD - value)) / time)
        return Math.max(-limit, Math.min(limit, slope * keep))
      }
      return [
        [step.to, first, speed(first, (first - before[joint]) / tiny, top - step.to)],
        [top, angle * RAD, 0],
        [lands, last, speed(last, (after[joint] - last) / tiny, lands - top)],
      ]
    })
    return { from: step.to, knots }
  })
  const legAt = (phase: number): Joints => {
    const time = turnOf(phase)
    const down = steps.find(({ from, to }) => time >= from && time <= to)
    if (down) return onFloor(down, time)
    const { knots } =
      swings.findLast(({ from }) => time > from) ?? (swings.at(-1) as (typeof swings)[0])
    const late = time < (knots[0]?.[0]?.[0] ?? 0) ? time + 1 : time
    return knots.map((joint) => through(joint, late)) as Joints
  }
  const leg = (phase: number, side: 1 | -1, k: Side) => {
    const [thigh, knee, ankle] = legAt(phase)
    const hip = hipAt(phase)
    const shin = thigh - knee
    const x = hip[0] + THIGH * Math.sin(thigh) + SHIN * Math.sin(shin)
    const z = hip[1] - THIGH * Math.cos(thigh) - SHIN * Math.cos(shin)
    const heel = ankle - shin
    const line = Math.atan2(x - hip[0], hip[1] - z)
    return {
      k,
      foot: [-x, side * gait.feetOut, z] as V3,
      toes: [-Math.cos(heel), side * 0.06 * Math.cos(heel), -Math.sin(heel)] as V3,
      instep: [-Math.sin(heel), 0, Math.cos(heel)] as V3,
      knee: [-Math.cos(line), side * 0.03, Math.sin(line)] as V3,
    }
  }
  return (phase) => {
    const [l, r] = [leg(phase, -1, 'L'), leg(phase + 0.5, 1, 'R')]
    const [armL, armR] = [armAt(gait.arms, phase, 1), armAt(gait.arms, phase + 0.5, -1)]
    const middle = (steps[0]?.to ?? 0) / 2
    // From forward, left and up along the chest to space, for its lean alone.
    const [c, s] = [Math.cos(gait.lean * RAD), Math.sin(gait.lean * RAD)]
    const space = ([f, left, u]: V3): V3 => [-(f * c + u * s), -left, u * c - f * s]
    const swinging: Carrying = {
      hands: { L: armL.hand, R: armR.hand },
      elbows: {
        L: space([-armL.elbow[0], armL.elbow[1], -armL.elbow[2]]),
        R: space([-armR.elbow[0], armR.elbow[1], -armR.elbow[2]]),
      },
    }
    return {
      hip: [0, -gait.sway * wave(phase - middle), height + bob(phase)],
      pelvis: { yaw: pelvisYaw(phase), pitch: gait.pelvis },
      chest: { pitch: gait.lean, twist: -gait.chestTurns * wave(phase - gait.arms.at) },
      face: { pitch: gait.face },
      feet: { L: l.foot, R: r.foot },
      toes: { L: l.toes, R: r.toes },
      instep: { L: l.instep, R: r.instep },
      knees: { L: l.knee, R: r.knee },
      ...(carrying ?? swinging),
    }
  }
}

/** A scene from a pose at every loop time, without keys: exact, for what changes this fast. */
export const flowing =
  (pose: (t: number) => Pose, movement: Omit<Movement, 'keys'> = {}) =>
  (t: number): Body =>
    perform({ handsOnChest: true, ...movement, keys: [{ t: 0, ...pose(t) }] }, 0)

/** A loop of one stride: a step of each foot. The length of the loop is the cadence. */
export function striding(gait: Gait, carrying?: Carrying): Movement {
  const pose = strider(gait, carrying)
  return {
    handsOnChest: true,
    keys: Array.from({ length: SAMPLES }, (_, i) => ({ t: i / SAMPLES, ...pose(i / SAMPLES) })),
  }
}

/** What a slope is made of, from under the hips: how far it goes `ahead` and `behind`. */
export type Slope = {
  degrees: number
  /** Height of its surface under the hips. */
  up: number
  ahead: number
  behind: number
  wide: number
  thick: number
  /** On posts, like a treadmill. */
  posts?: boolean
}
/** A body that moves on the level, put on a slope that rises toward -x. It turns with the slope: to be
 * upright on it, it has to lean that much more on the level. */
export function onSlope(level: (t: number) => Body, slope: Slope): (t: number) => Body {
  const { degrees, up, ahead, behind, wide, thick, posts } = slope
  const [c, s] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]
  const way = ([x, y, z]: V3): V3 => [x * c + z * s, y, z * c - x * s]
  const place = (p: V3) => add(way(p), [0, 0, up])
  const frame = ({ f, l, u }: Body['chest']) => ({ f: way(f), l: way(l), u: way(u) })
  const limb = <T extends { root: V3; mid: V3; end: V3 }>(old: T): T => ({
    ...old,
    root: place(old.root),
    mid: place(old.mid),
    end: place(old.end),
  })
  const [a, b] = [place([-ahead, 0, -thick / 2]), place([behind, 0, -thick / 2])]
  const post = (x: number, y: number): Gear => {
    const top = place([x, y, -thick])
    return { kind: 'rod', a: [top[0], y, 0.022], b: top, r: 0.022, name: 'slope', back: 0.6 }
  }
  const legs = posts ? [-ahead + 0.12, behind - 0.12] : []
  // Without posts it is a hill: columns under the surface, down to the floor.
  const [far, near] = [a[0] + 0.005, b[0] - 0.005]
  const columns = posts ? 0 : 8
  const ground = Array.from({ length: columns }, (_, i): Gear => {
    const x = far + ((near - far) * i) / columns
    const end = x + (near - far) / columns
    const top = Math.max(0.01, a[2] - (end - a[0]) * (s / c))
    const [min, max]: [V3, V3] = [
      [x, -wide / 2, 0],
      [end, wide / 2, top],
    ]
    return { kind: 'box', min, max, tone: 'light', name: 'slope', back: 1.5 }
  })
  const gear: Gear[] = [
    ...ground,
    {
      kind: 'slab',
      a,
      b,
      across: [0, 1, 0],
      wide,
      thick,
      name: 'slope',
      back: 0.6,
      ...(!posts && { tone: 'light' as const }),
    },
    ...legs.flatMap((x) => [-0.4, 0.4].map((share) => post(x, share * wide))),
  ]
  return (t) => {
    const body = level(t)
    const { arms, legs } = body
    return {
      ...body,
      hip: place(body.hip),
      waist: place(body.waist),
      neck: place(body.neck),
      head: place(body.head),
      pelvis: frame(body.pelvis),
      chest: frame(body.chest),
      face: frame(body.face),
      arms: {
        L: { ...limb(arms.L), tip: place(arms.L.tip) },
        R: { ...limb(arms.R), tip: place(arms.R.tip) },
      },
      legs: {
        L: { ...limb(legs.L), shoe: legs.L.shoe.map(place) },
        R: { ...limb(legs.R), shoe: legs.R.shoe.map(place) },
      },
      gear,
    }
  }
}

/** Climbing stairs that come down to meet the feet, like a stair machine. Every half loop brings one
 * step, `tread` deep and `rise` high; the gait lands on it at `floor`. */
export function onStairs(gait: Gait, tread: number, rise: number): (t: number) => Body {
  const climbing = { ...gait, stride: 2 * tread, sinks: 2 * rise }
  const body = flowing(strider(climbing))
  const step = gait.steps[0] as Step
  return (t) => {
    const now = body(t)
    const leg = (k: Side) => {
      const since = turnOf(k === 'L' ? t : t + 0.5)
      const { shoe, ...limb } = now.legs[k]
      // The toes bend on the step instead of on the floor, also just after they push off.
      return {
        ...limb,
        shoe:
          since <= step.to + 0.05 ? bendToes(shoe, climbing.floor - climbing.sinks * since) : shoe,
      }
    }
    const gear = Array.from({ length: 7 }, (_, i): Gear[] => {
      const above = i - 4 - 2 * turnOf(t)
      const near = step.ahead - 0.1 + above * tread
      const far = Math.min(near + tread, step.ahead - 0.1 + 1.7 * tread)
      const top = climbing.floor + above * rise
      return top > 0.005 && far - near > 0.01
        ? [
            {
              kind: 'box',
              min: [-far, -0.34, 0],
              max: [-near, 0.34, top],
              tone: 'light',
              back: 0.6,
              name: 'stairs',
            },
          ]
        : []
    }).flat()
    return { ...now, legs: { L: leg('L'), R: leg('R') }, gear }
  }
}

// Shared pieces of the exercises that hold the body up on the arms: parallel bars, side planks and
// crawling. Figures face -x, with their left side nearest to the viewer.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  bend,
  frameOf,
  HIP,
  RAD,
  shoeOf,
  SHOULDER,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import type { SceneChecks } from './checks/types'
import { projector, type Camera } from './draw'
import { hipsUnder, legFrom, type Leg } from './hanging'
import { ease } from './keys'
import { perform } from './perform'
import { sides, spine } from './poses'
import type { CharacterScene } from './scene'

const { upperArm: UPPER, forearm: FORE } = MANNEQUIN

// ---------------------------------------------------------------- Parallel bars

const RADIUS = 0.022
/** From the middle of a bar to the wrist of the hand that leans on it. */
const PALM = 0.045

export type Support = {
  /** Height of the bars, and from the middle to each of them. */
  bars: number
  wide: number
  /** Degrees between the upper arm and level: 90 is straight up from the bar, 0 is level. */
  upper: number
  /** Degrees that the forearm leans back. */
  fore?: number
  /** From the middle to the elbow. On the line from wrist to shoulder when left out. */
  elbow?: number
}

/** Arms between a bar and the shoulders, worked out from the bar upward: exact also when straight. */
export function armsOnBars({ bars, wide, upper, fore = 0, elbow }: Support) {
  const straight = SHOULDER + ((wide - SHOULDER) * UPPER) / (UPPER + FORE)
  const out = elbow ?? straight
  const [a, b] = [
    Math.sqrt(UPPER ** 2 - (out - SHOULDER) ** 2),
    Math.sqrt(FORE ** 2 - (wide - out) ** 2),
  ]
  const z = bars + PALM
  const mid: V3 = [b * Math.sin(fore * RAD), out, z + b * Math.cos(fore * RAD)]
  const root: V3 = [
    mid[0] - a * Math.cos(upper * RAD),
    SHOULDER,
    mid[2] + a * Math.sin(upper * RAD),
  ]
  const beside = ([x, y, up]: V3, side: 1 | -1): V3 => [x, side * y, up]
  const arms = sides((side) => ({
    root: beside(root, side),
    mid: beside(mid, side),
    end: beside([0, wide, z], side),
    // Closed over the bar, with the thumb side in front.
    tip: beside([-0.045, wide, bars + 0.02], side),
  }))
  return { arms, shoulder: [root[0], 0, root[2]] as V3 }
}

type OnBars = Support & {
  chest: number
  pelvis?: number
  legs: Leg | Record<Side, Leg>
  face?: number
  /** How far the shoulders are pushed down, away from the ears. */
  pressed?: number
}

/** The two bars, called `bars`, each on two posts. The near one is painted over the body and under its
 * hand, and its posts over the legs, wherever they swing. */
export function parallelBars(
  body: Body,
  camera: Camera,
  bars: number,
  [front, back]: readonly [number, number],
): Gear[] {
  const { to } = projector(camera)
  const mean = (...points: V3[]) => points.reduce((sum, p) => sum + to(p).depth, 0) / points.length
  const legs = [body.legs.L, body.legs.R].flatMap(({ root, mid, end }) => [
    mean(root, mid),
    mean(mid, end),
  ])
  return (['L', 'R'] as const).flatMap((k): Gear[] => {
    const { mid, end } = body.arms[k]
    const rod = (a: V3, b: V3, depth: number): Gear => ({
      kind: 'rod',
      a,
      b,
      r: RADIUS,
      name: 'bars',
      back: depth - mean(a, b),
    })
    const [a, b]: [V3, V3] = [
      [-front, end[1], bars],
      [back, end[1], bars],
    ]
    const behindHand = mean(mid, end) + 0.0003
    const near = mean(end) < mean(body.hip)
    const posts = near
      ? Math.min(behindHand, ...legs.map((leg) => leg - 0.002))
      : Math.max(behindHand, ...legs.map((leg) => leg + 0.002))
    return [
      rod(a, b, behindHand),
      ...[a, b].map((top) => rod([top[0], top[1], 0], top, posts + 0.0002)),
    ]
  })
}

/** Held up on two parallel bars. */
export function onParallelBars(
  pose: (t: number) => OnBars,
  {
    reach = [0.48, 0.34],
    ...view
  }: Omit<CharacterScene, 'body' | 'source'> & {
    /** How far the bars go in front of the hands and behind them. */
    reach?: readonly [number, number]
  },
): CharacterScene {
  return {
    ...view,
    body: (t) => {
      const now = pose(t)
      const { chest, pelvis = chest, legs, face = chest, pressed = 0.02 } = now
      const { arms, shoulder } = armsOnBars(now)
      const hip = hipsUnder(add(shoulder, [0, 0, pressed]), chest, pelvis)
      const both = sides((side, k) => legFrom(hip, side, 'thigh' in legs ? legs : legs[k]))
      const body = perform(
        {
          keys: [
            {
              t: 0,
              hip,
              pelvis: { pitch: pelvis },
              chest: { pitch: chest },
              face: { pitch: face },
              hands: { L: arms.L.end, R: arms.R.end },
              feet: { L: both.L.foot, R: both.R.foot },
              toes: { L: both.L.toes, R: both.R.toes },
              instep: { L: both.L.instep, R: both.R.instep },
              knees: { L: both.L.knee, R: both.R.knee },
            },
          ],
        },
        0,
      )
      return { ...body, arms, gear: parallelBars({ ...body, arms }, view.camera, now.bars, reach) }
    },
  }
}

/** For `checks`: both hands stay where they are on the bars. */
export const onTheBars: Pick<SceneChecks, 'planted' | 'holds'> = {
  planted: [
    { point: 'handL', on: 'bars' },
    { point: 'handR', on: 'bars' },
  ],
  holds: [
    { hand: 'L', what: 'bars' },
    { hand: 'R', what: 'bars' },
  ],
}

/** How far down a dip is in a loop of 84 frames: slowly down, a short stop, and up. */
export const dipped = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.57, 1],
      [0.65, 1],
      [0.95, 0],
    ],
    t,
  )

/** A bench that stands across the figure, from the edge at `from`. It reaches from `near` the viewer to
 * `far`; `paint` says what it covers. */
export function benchAcross(
  from: number,
  {
    top,
    near,
    far,
    ...paint
  }: { top: number; near: number; far: number } & Pick<
    Extract<Gear, { kind: 'box' }>,
    'back' | 'hides'
  >,
): Gear[] {
  const pad = top - 0.07
  const post = (y: number): Gear => ({
    kind: 'rod',
    a: [from + 0.24, y, 0],
    b: [from + 0.24, y, pad],
    r: 0.022,
    name: 'bench',
    // Just beyond the pad.
    ...(paint.back !== undefined && { back: paint.back + 1 }),
  })
  return [
    post(near + 0.2),
    post(far - 0.2),
    {
      kind: 'box',
      min: [from, near, pad],
      max: [from + 0.32, far, top],
      name: 'bench',
      ...paint,
    },
  ]
}

// ---------------------------------------------------------------- On one forearm

/** The elbow of the lower arm on the floor, under the shoulder. */
const ELBOW: V3 = [0, -0.03, 0.045]
const STRAIGHT = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
/** Between the ankles of feet that lie on each other. */
const STACKED = 0.1

const halve = (low: number, high: number, tooHigh: (value: number) => boolean) => {
  let [from, to] = [low, high]
  for (let i = 0; i < 40; i += 1) {
    const middle = (from + to) / 2
    if (tooHigh(middle)) to = middle
    else from = middle
  }
  return (from + to) / 2
}
/** A part of the body that faces the viewer, head to the left, its left side up. `slope` is how many
 * degrees its head end is up. */
const sideways = (slope: number) => ({ pitch: 90 - slope, twist: 90 })
const along = (slope: number): V3 => [-Math.cos(slope * RAD), 0, Math.sin(slope * RAD)]
const slopeOf = ([x, , z]: V3) => Math.atan2(z, -x) / RAD

type SideProp = {
  /** The leg that holds the body up, and how high its ankle is. */
  on: Side
  ankle: number
  /** Height of the hips before they come up. */
  low: number
  /** The ankle of a lower leg that hangs free, when the hips are down and when they are up. */
  free?: readonly [down: number, up: number]
  /** Share of the bend of a lowered body that the hip joints take from the waist. */
  hips?: number
}
/** A side plank on the right forearm, facing the viewer with the head to the left and the left hand on
 * the hip. At `lift` 1 the body is one line from head to feet; below that the hips hang between the
 * elbow and the feet, which stay where they are. `breath` moves the chest. */
export function sidePlank({ on, ankle, low, free, hips = 0 }: SideProp) {
  const own = on === 'L' ? 1 : -1
  // In line: the shoulder right over the elbow, and the feet on each other.
  const inLine = (slope: number) => {
    const { l, u } = frameOf(sideways(slope))
    const neck = add(add(ELBOW, [0, 0, 1], UPPER), l, SHOULDER)
    const hip = add(neck, u, -2 * MANNEQUIN.torsoSegment)
    const feet = add(hip, u, 0.001 - STRAIGHT)
    return {
      hip,
      l,
      foot: add(feet, l, (own * STACKED) / 2),
      other: add(feet, l, (-own * STACKED) / 2),
    }
  }
  const top = halve(-30, 40, (slope) => inLine(slope).foot[2] < ankle)
  const { hip: high, l: across, foot, other } = inLine(top)
  const legTop = slopeOf(sub(add(high, across, own * HIP), foot))
  const drawnIn = legTop - top

  const trunk = (leg: number) => {
    const root = add(foot, along(leg), STRAIGHT)
    const from = leg - drawnIn
    const at = (chest: number) => {
      const pelvis = from + hips * (chest - from)
      const hip = add(root, frameOf(sideways(pelvis)).l, -own * HIP)
      const neck = add(hip, spine(sideways(pelvis), sideways(chest)))
      return {
        hip,
        neck,
        pelvis,
        chest,
        shoulder: add(neck, frameOf(sideways(chest)).l, -SHOULDER),
      }
    }
    const far = (chest: number) => Math.hypot(...sub(at(chest).shoulder, ELBOW)) > UPPER
    return at(halve(from - 4, 80, far))
  }
  const legLow = halve(-40, legTop, (leg) => trunk(leg).hip[2] > low)

  return (lift: number, breath = 0): Body => {
    const now = trunk(legLow + (legTop - legLow) * lift)
    const [pelvis, chest] = [frameOf(sideways(now.pelvis)), frameOf(sideways(now.chest))]
    const waist = add(now.neck, chest.u, -MANNEQUIN.torsoSegment)
    const leg = (k: Side) => {
      const root = add(now.hip, pelvis.l, k === 'L' ? HIP : -HIP)
      let end = k === on ? foot : other
      if (free && k !== on) {
        const z = free[0] + (free[1] - free[0]) * lift
        const down = root[2] - z
        end = [root[0] + Math.sqrt(STRAIGHT ** 2 - down ** 2), 0, z]
      }
      const limb = bend(root, end, MANNEQUIN.thigh, MANNEQUIN.shin, [0, -1, 0])
      const shin = unit(sub(limb.mid, limb.end))
      return { root, ...limb, shoe: shoeOf(limb.end, [0, -1, 0], shin) }
    }
    const wrist = add(ELBOW, [0, -1, 0], FORE)
    const root = add(now.neck, chest.l, SHOULDER)
    const hand = add(add(add(now.hip, pelvis.u, 0.08), pelvis.l, 0.188 + breath), pelvis.f, 0.01)
    const elbow = add(add([0, 0, 0], chest.l, 1), chest.f, -0.9)
    return {
      hip: now.hip,
      waist,
      neck: now.neck,
      head: add(now.neck, chest.u, 0.21),
      pelvis,
      chest,
      face: chest,
      arms: {
        L: {
          root,
          ...bend(root, hand, UPPER, FORE, elbow),
          tip: add(hand, unit(add(pelvis.f, pelvis.u, -0.8)), 0.09),
        },
        R: { root: now.shoulder, mid: ELBOW, end: wrist, tip: add(wrist, [0, -1, 0], 0.09) },
      },
      legs: { L: leg('L'), R: leg('R') },
    }
  }
}

/** Hips up once, a long hold and down again, in a loop of 144 frames. */
export const heldUp = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.2, 1],
      [0.8, 1],
      [0.97, 0],
    ],
    t,
  )
/** Two breaths in a loop, from 0 to 1. */
export const breathing = (t: number) => (1 - Math.cos(4 * Math.PI * t)) / 2

// ---------------------------------------------------------------- Crawling

/** A hand or a foot over one loop in which it takes one step. The figure stays in the middle of the
 * picture: what stands on the floor goes back with it, always at the same speed. */
export type Crawl = {
  /** How far one step goes, and so how far the floor travels in one loop. */
  step: number
  /** Share of the loop that a hand or a foot is in the air. Below a half, the pairs never fly together. */
  swing: number
}

/** Where a limb is that leaves the floor at time `from`: `ahead` of its middle place and how far `up`,
 * from 0 to 1. */
export function crawling({ step, swing }: Crawl, t: number, from: number) {
  const since = (((t - from) % 1) + 1) % 1
  const reach = (step * (1 - swing)) / 2
  if (since >= swing) return { ahead: reach - step * (since - swing), up: 0 }
  // Leaves and lands at the speed of the floor, so that nothing jerks.
  const u = since / swing
  const speed = -step * swing
  const [u2, u3] = [u * u, u * u * u]
  return {
    ahead:
      -reach * (2 * u3 - 3 * u2 + 1) + reach * (3 * u2 - 2 * u3) + speed * (2 * u3 - 3 * u2 + u),
    up: Math.sin(Math.PI * u) ** 2,
  }
}

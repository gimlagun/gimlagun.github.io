// Shared pieces of the exercises that hold the body up on the arms: parallel bars, side planks and
// crawling. Figures face -x, with their left side nearest to the viewer.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, RAD, SHOULDER, type Body, type Gear, type Side, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import { projector, type Camera } from './draw'
import { hipsUnder, legFrom, type Leg } from './hanging'
import { ease } from './keys'
import { perform } from './perform'
import { sides, type Pose } from './poses'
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

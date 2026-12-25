// Shared pieces of the exercises on a pull-up bar. The figure faces -x, with its left side nearest to
// the viewer, and hangs from a bar along y at x = 0.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  bend,
  frameOf,
  RAD,
  SHOULDER,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import type { SceneChecks } from './checks/types'
import { projector, type Camera } from './draw'
import { perform, type Movement } from './perform'
import { sides, SPINE, type Pose } from './poses'
import type { CharacterScene } from './scene'

/** High enough for the feet to hang clear of the floor. */
export const BAR = 2.15
const RADIUS = 0.018
/** An arm that is as good as straight: 173 degrees at the elbow. */
export const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.001

/** `over` has the palms away from the face and the wrists behind the bar, `under` the other way. */
export type Grip = 'over' | 'under'
const behind = (grip: Grip) => (grip === 'over' ? 1 : -1)
const WRIST = { back: 0.022, down: 0.034 }

/** Both wrists, just under the bar. `width` is between them. */
export const wrists = (width: number, grip: Grip = 'over') =>
  sides((side): V3 => [WRIST.back * behind(grip), (side * width) / 2, BAR - WRIST.down])

/** The neck under straight arms that point `tilt` degrees backward from the bar, seen from the side. */
export function neckUnder(width: number, tilt = 0, grip: Grip = 'over'): V3 {
  const reach = Math.sqrt(ARM ** 2 - (width / 2 - SHOULDER) ** 2)
  const [x, , z] = wrists(width, grip).L
  return [x + reach * Math.sin(tilt * RAD), 0, z - reach * Math.cos(tilt * RAD)]
}

/** The hips below a neck, for a chest and a pelvis at these leans. */
export function hipsUnder(neck: V3, chest: number, pelvis: number): V3 {
  const [low, high] = [frameOf({ pitch: pelvis }).u, frameOf({ pitch: chest }).u]
  return add(add(neck, high, -SPINE / 2), unit(add(low, unit(add(low, high)))), -SPINE / 2)
}

/** A direction in the side view: 0 is down, 90 forward, 180 up. */
export const way = (angle: number): V3 => [-Math.sin(angle * RAD), 0, -Math.cos(angle * RAD)]

export type Leg = {
  /** Degrees that the thigh is raised to the front, from straight down. */
  thigh: number
  /** Degrees that the knee is bent. */
  knee?: number
  /** Degrees that the toes are pointed. 0 has the foot square to the shin. */
  point?: number
}
/** A leg in the side view, from its hip joint. */
export function legFrom(hip: V3, side: 1 | -1, { thigh, knee = 4, point = 40 }: Leg) {
  const shin = thigh - knee
  const ankle = add(add(hip, way(thigh), MANNEQUIN.thigh), way(shin), MANNEQUIN.shin)
  return {
    foot: [ankle[0], side * 0.08, ankle[2]] as V3,
    toes: way(shin + 90 - point),
    instep: way(shin + 180 - point),
    knee: way(thigh + 90),
  }
}

type Hang = {
  neck: V3
  width: number
  grip?: Grip
  chest?: number
  pelvis?: number
  legs: Leg | Record<Side, Leg>
  /** Where the left and the right elbow point: forward (-x), outward and up. */
  elbows?: V3
  face?: number
}
/** Both hands on the bar and the neck anywhere below or behind it. */
export function hangFrom(options: Hang): Pose {
  const { neck, width, grip, chest = 0, pelvis = chest, legs, face = chest } = options
  const { elbows = [-0.3, 0.6, -1] } = options
  const hip = hipsUnder(neck, chest, pelvis)
  const both = sides((side, k) => legFrom(hip, side, 'thigh' in legs ? legs : legs[k]))
  return {
    hip,
    pelvis: { pitch: pelvis },
    chest: { pitch: chest },
    face: { pitch: face },
    hands: wrists(width, grip),
    elbows: sides((side): V3 => [elbows[0], side * elbows[1], elbows[2]]),
    feet: { L: both.L.foot, R: both.R.foot },
    toes: { L: both.L.toes, R: both.R.toes },
    instep: { L: both.L.instep, R: both.R.instep },
    knees: { L: both.L.knee, R: both.R.knee },
  }
}

/** Closes the hands: the fingers go over the bar, away from the palm. */
function closed(body: Body, k: Side, grip: Grip): Body['arms'][Side] {
  const arm = body.arms[k]
  // `draw` paints the hand for 0.6 of the way to the tip.
  const over: V3 = [-0.012 * behind(grip), arm.end[1], BAR + 0.016]
  return { ...arm, tip: add(arm.end, add(over, arm.end, -1), 1 / 0.6) }
}

/** The bar, called `bar`. It is one line in the picture, in pieces so that each hand covers it while it
 * covers the neck and the chest behind it. */
export function barOf(body: Body, camera: Camera, half: number, holds = true): Gear[] {
  const { to } = projector(camera)
  const mean = (...points: V3[]) => points.reduce((sum, p) => sum + to(p).depth, 0) / points.length
  const at = (y: number): V3 => [0, y, BAR]
  const piece = (from: number, until: number, depth: number): Gear => {
    const [a, b] = [at(from), at(until)]
    return { kind: 'rod', a, b, r: RADIUS, name: 'bar', back: depth - mean(a, b) }
  }
  const { L, R } = body.arms
  const fore = ({ mid, end }: Body['arms'][Side]) => mean(mid, end)
  const upper = ({ root, mid }: Body['arms'][Side]) => mean(root, mid)
  // The head, the chest and the shoulders are behind the bar.
  const torso = mean(body.waist, body.neck)
  const before = Math.min(torso, mean(body.head), mean(body.neck), upper(L), upper(R)) - 0.007
  if (!holds) return [piece(-half, half, before)]
  // A forearm is in front of it with the elbow forward, and behind it with the elbow back.
  const near = fore(L) < fore(R) ? L : R
  const beside =
    near.mid[0] > 0.02
      ? Math.min(before, fore(near) - 0.004)
      : Math.max(before, fore(near) + 0.0002)
  // Feet that come up to it from the front cover it.
  const raised = [body.legs.L, body.legs.R].filter(
    ({ end, shoe }) => end[0] < 0 && Math.max(...shoe.map((p) => p[2])) > BAR - 0.3,
  )
  const middle = Math.max(beside, ...raised.map((leg) => mean(leg.mid, leg.end) + 0.002))
  const [l, r] = [L.end[1] + 0.08, R.end[1] - 0.08]
  return [piece(-half, l, fore(L) + 0.0002), piece(l, r, middle), piece(r, half, fore(R) + 0.0002)]
}

/** A movement on the bar as a scene: closed hands, the bar and whatever `gear` adds. */
export function onPullUpBar(
  movement: Movement,
  {
    grip = 'over',
    half = 0.6,
    holds = () => true,
    gear = () => [],
    adjust = (body) => body,
    ...view
  }: Omit<CharacterScene, 'body' | 'source'> & {
    grip?: Grip
    /** Half of the length of the bar. */
    half?: number
    /** Are the hands on the bar at this time? */
    holds?: (t: number) => boolean
    gear?: (body: Body) => Gear[]
    /** The last change of the body, such as shoulders that move by themselves. */
    adjust?: (body: Body, t: number) => Body
  },
): CharacterScene {
  return {
    ...view,
    body: (t) => {
      const open = adjust(perform(movement, t), t)
      const arms = holds(t) ? { L: closed(open, 'L', grip), R: closed(open, 'R', grip) } : open.arms
      const body = { ...open, arms }
      return { ...body, gear: [...barOf(body, view.camera, half, holds(t)), ...gear(body)] }
    },
  }
}

/** How far up a pull-up is, from straight arms at 0 to the chin over the bar at 1. The head goes back
 * round the bar on the way. */
export function pullUp({ width = 0.62, grip = 'over' as Grip, high = 0.055, back = 0.115 } = {}) {
  const low = neckUnder(width, 0, grip)
  return (up: number) => {
    const z = low[2] + (BAR - high - low[2]) * up
    // Behind the bar before the face reaches it.
    const away = Math.min(1, up / 0.55)
    const x = low[0] + (back - low[0]) * away * away * (3 - 2 * away)
    const chest = -13 * Math.sin(Math.min(1, up / 0.75) * 90 * RAD)
    return { neck: [x, 0, z] as V3, chest, pelvis: chest * 0.8 }
  }
}

/** For `adjust`: straight arms that hang from the bar at `tilt` degrees, whatever the ribs do between the
 * shoulder blades. */
export const withShoulders =
  (width: number, tilt: (t: number) => number = () => 0) =>
  (body: Body, t: number): Body => {
    const [x, , z] = neckUnder(width, tilt(t))
    const arms = sides((side, k) => {
      const root: V3 = [x, side * SHOULDER, z]
      const { end, tip } = body.arms[k]
      const hand: V3 = wrists(width)[k]
      const { upperArm, forearm } = MANNEQUIN
      return {
        root,
        tip: add(tip, add(hand, end, -1)),
        ...bend(root, hand, upperArm, forearm, [0, side, 0]),
      }
    })
    return { ...body, arms }
  }

/** For `checks`: both hands stay where they are on the bar and closed around it. */
export const gripped: Pick<SceneChecks, 'planted' | 'holds'> = {
  planted: [
    { point: 'handL', on: 'bar' },
    { point: 'handR', on: 'bar' },
  ],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
}

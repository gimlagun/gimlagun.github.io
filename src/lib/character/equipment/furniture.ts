// Walls, boxes, benches, stairs and tables.
import {
  frontSkeletonAt,
  skeletonAt,
  type ExerciseAnimation,
  type ExerciseProp,
  type Vec2,
} from '@/lib/exerciseAnimation'
import { add, frameOf, RAD, type Gear, type V3 } from '../body'
import type { Area, Figure } from './types'

export type FurnitureHints = {
  /** A bench standing across the figure: its near and far edge and its height. */
  benchAcross?: { from: number; to: number; top: number }
}

/** Metres farther than its middle, so that the whole body is painted over a piece. */
const BEHIND = 3
const ACROSS: V3 = [0, 1, 0]

type Bench = Extract<ExerciseProp, { kind: 'bench' }>

const flat = ([x, z]: Vec2, y = 0): V3 => [x, y, z]
const rod = (a: V3, b: V3, r: number, back?: number): Gear => ({ kind: 'rod', a, b, r, back })

/**
 * An upright panel whose face is at `face`, on the far side of it from the figure: `toward` is 1
 * when the figure is at larger x. It is shallow and painted behind the body, so that it also works
 * between the camera and the figure.
 */
/** A wall beside the figure, on its right. */
export const sideWall = (face: number): Gear => ({
  kind: 'slab',
  a: [-0.02, face + 0.03, 0],
  b: [-0.02, face + 0.03, 1.85],
  across: [1, 0, 0],
  wide: 1,
  thick: 0.06,
  tone: 'ground',
  back: BEHIND + 1,
  name: 'wall',
})

export function wallPanel(face: number, toward: 1 | -1, height: number): Gear {
  const x = face - toward * 0.03
  return {
    kind: 'slab',
    a: [x, 0.03, 0],
    b: [x, 0.03, height],
    across: ACROSS,
    wide: 0.66,
    thick: 0.06,
    tone: 'ground',
    back: BEHIND + 1,
  }
}

/** Thickness of `mat`. */
export const MAT = 0.02
/** A mat under a figure that kneels at x = 0 with its shins toward +x. */
export const mat: Gear = {
  kind: 'box',
  min: [-0.17, -0.27, 0],
  max: [0.7, 0.27, MAT],
  tone: 'light',
  back: BEHIND,
  name: 'mat',
}

/** A plyometric box or a step, `height` above `base`. It hides the feet on the floor beyond it. */
export function plyoBox(x: number, width: number, height: number, base = 0): Gear {
  return {
    kind: 'box',
    min: [x - width / 2, -0.29, base],
    max: [x + width / 2, 0.29, base + height],
    tone: 'light',
    back: BEHIND,
    hides: true,
  }
}

/**
 * The top of a box, a little lower for a shoe that dips at its edge, and low enough for the seat of
 * a figure that sits on it.
 */
function boxTop(animation: ExerciseAnimation, x: number, width: number, top: number): number {
  let seat = Infinity
  for (let i = 0; i < 16; i += 1) {
    const { hip } = skeletonAt(animation, i / 16)
    if (Math.abs(hip[0] - x) < width / 2 && hip[1] > top) seat = Math.min(seat, hip[1])
  }
  return Math.min(top - 0.005, seat - 0.095)
}

const heights = new WeakMap<ExerciseAnimation, number>()
/** A little above the highest point of the figure over the loop. */
function wallHeight(animation: ExerciseAnimation): number {
  const known = heights.get(animation)
  if (known) return known
  let top = 0
  for (let i = 0; i < 16; i += 1) {
    if (animation.view === 'front') {
      const { head, sides } = frontSkeletonAt(animation, i / 16)
      top = Math.max(top, head[1], sides.L.handTip[1], sides.R.handTip[1])
    } else {
      const { head, sides } = skeletonAt(animation, i / 16)
      top = Math.max(top, head[1], ...[sides.L, sides.R].flatMap((s) => [s.handTip[1], s.ankle[1]]))
    }
  }
  heights.set(animation, top + 0.15)
  return top + 0.15
}

/** The pad along the figure, level. */
function flatBench(prop: Bench, { hints }: Figure): Gear[] {
  const [x, z] = prop.at
  const beside = hints.benchAcross
  // Along the figure as in the app, or across it.
  const [x0, x1, top, half] = beside
    ? [beside.from, beside.to, beside.top, 0.45]
    : [x - (prop.length ?? 0.62), x + 0.3, z, 0.14]
  const legs: [number, number][] = beside
    ? [-0.36, 0.36].map((y) => [(x0 + x1) / 2, y])
    : [
        [x0 + 0.12, 0],
        [x1 - 0.12, 0],
      ]
  const gear: Gear[] = legs.map(([px, y]) => ({
    kind: 'rod',
    a: [px, y, 0],
    b: [px, y, top - 0.07],
    r: 0.022,
  }))
  return [...gear, { kind: 'box', min: [x0, -half, top - 0.07], max: [x1, half, top] }]
}

/** A leg of a bench. It ends below the pad, or its top would show in front of it. */
export const benchPost = (x: number, pad: number): Gear => ({
  kind: 'rod',
  a: [x, 0, 0],
  b: [x, 0, pad - 0.02],
  r: 0.022,
  name: 'bench',
})
/** A level pad. It covers what is beyond it. */
const level = (from: number, to: number, top: number): Gear => ({
  kind: 'box',
  min: [from, -0.14, top - 0.07],
  max: [to, 0.14, top],
  back: BEHIND,
  hides: true,
  name: 'bench',
})
/** A bench for authored scenes, under the head, the back and the hips. */
export const levelBench = (from = -0.8, to = 0.2, top = 0.45): Gear[] => [
  benchPost(from + 0.12, top - 0.07),
  benchPost(to - 0.1, top - 0.07),
  level(from, to, top),
]

/** A pad under a back at any tilt, from above the head to below the hips. */
export function tiltedPad(hip: V3, incline: number, from = 0.79, to = -0.02): Gear {
  const { f, u } = frameOf({ yaw: 180, pitch: incline - 90 })
  const at = (up: number) => add(add(hip, f, -0.145), u, up)
  const pad = { kind: 'slab', across: [0, 1, 0], wide: 0.28, thick: 0.07, name: 'bench' } as const
  return { ...pad, across: [0, 1, 0], a: at(from), b: at(to), back: 0.12 }
}
/** A bench with its head end up and a level seat. */
export function inclineBench(hip: V3, incline: number): Gear[] {
  const seat = hip[2] - 0.1
  const x = -0.55
  const under = hip[2] + (hip[0] - x) * Math.tan(incline * RAD) - 0.22
  return [
    { kind: 'rod', a: [x, 0, 0.02], b: [hip[0] + 0.12, 0, 0.02], r: 0.022, name: 'bench' },
    benchPost(x, under),
    benchPost(hip[0] + 0.12, seat - 0.07),
    level(hip[0] - 0.05, hip[0] + 0.24, seat),
    tiltedPad(hip, incline),
  ]
}

/**
 * A tilted pad, with a seat under the hips when the back leans on it, a roller for the shins when
 * the head is down, or a treadmill belt when it is long and nearly level. The mannequin's pad is a
 * line under a thin figure, so the pad moves square to itself until the torso lies on it.
 */
function tiltedBench(prop: Bench, { animation }: Figure): Gear[] {
  const angle = ((prop.angle ?? 0) * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const length = prop.length ?? 0.62
  const [px, pz] = prop.at
  /** A point `along` the pad from its pivot toward +x, `out` from its upper side. */
  const at = (along: number, out: number): Vec2 => [
    px + along * cos + out * sin,
    pz - along * sin + out * cos,
  ]
  const alongOf = ([x, z]: Vec2) => (x - px) * cos - (z - pz) * sin
  const outOf = ([x, z]: Vec2) => (x - px) * sin + (z - pz) * cos

  const { hip, spine, shoulder, sides } = skeletonAt(animation, 0)
  const treadmill = Math.abs(prop.angle ?? 0) <= 15 && length >= 1
  /** 1 when the body is on the upper side of the pad. */
  const side = outOf(spine) < 0 ? -1 : 1
  // Head toward -x and hands under the shoulders is face down on the pad; a press is face up.
  const prone = shoulder[0] < hip[0] && sides.L.wrist[1] < shoulder[1]
  const usual = side > 0 ? 0 : -0.07
  const thigh: Vec2 = [(hip[0] + sides.L.knee[0]) / 2, (hip[1] + sides.L.knee[1]) / 2]
  /** Face down with a torso that moves: the hips rest on the pad and the body hinges there. */
  const hinges = prone && Math.abs(skeletonAt(animation, 0.5).shoulder[1] - shoulder[1]) > 0.1
  /** The stretch of the pad that the body leaves free. */
  let [from, to] = [-length, 0.3]
  if (hinges) from = Math.max(from, alongOf(hip))
  // The thighs pass below a chest pad and in front of the foot of a bench with the head down.
  else if (prone) to = Math.min(to, alongOf(hip) - 0.11)
  else if (shoulder[1] < hip[1] - 0.05) to = 0.25
  // A pad behind a standing back ends under the head.
  if (side < 0) from = Math.max(from, alongOf(shoulder) - 0.02)
  const rests = (
    [
      [hip, 0.095],
      [spine, 0.108],
      [shoulder, 0.11],
      [thigh, 0.075],
    ] as const
  )
    .filter(([p]) => alongOf(p) > -length - 0.05 && alongOf(p) < 0.35)
    .map(([p, r]) => outOf(p) - side * r)
  const touching = rests.length ? (side > 0 ? Math.min(...rests) : Math.max(...rests)) : usual
  /** The side of the pad that the body lies on. */
  // A belt a little low leaves room for the toes of the swinging foot.
  const face = treadmill ? usual - 0.015 : Math.max(usual - 0.12, Math.min(usual + 0.12, touching))
  const middle = face - side * 0.035

  const seated = !prone && side > 0 && !treadmill && shoulder[1] - hip[1] > 0.1
  const seat = hip[1] - 0.115
  if (seated && Math.abs(sin) > 0.2) {
    // The back pad ends where the seat begins.
    const meets = (pz + face * cos - (seat - 0.03)) / sin
    if (sin > 0) to = Math.min(to, meets)
    else from = Math.max(from, meets)
  }
  const back = prone ? 0 : BEHIND
  const gear: Gear[] = [
    {
      kind: 'slab',
      a: flat(at(from, middle)),
      b: flat(at(to, middle)),
      across: ACROSS,
      wide: treadmill ? 0.56 : 0.28,
      thick: 0.07,
      back,
    },
  ]
  const post = ([x, z]: Vec2) => rod([x, 0, 0], [x, 0, z], 0.022, back)
  const inset = Math.min(0.12, (to - from) / 4)
  if (seated) {
    const toward = Math.sign(sides.L.knee[0] - hip[0]) || 1
    const [near, far] = [hip[0] - toward * 0.1, hip[0] + toward * 0.24]
    const high = at(sin > 0 ? from + inset : to - inset, middle)
    const under = (near + far) / 2
    gear.push(
      {
        kind: 'slab',
        a: [near, 0, seat - 0.035],
        b: [far, 0, seat - 0.035],
        across: ACROSS,
        wide: 0.3,
        thick: 0.07,
        back,
      },
      post(high),
      post([under, seat - 0.05]),
      rod([high[0], 0, 0.02], [under, 0, 0.02], 0.02, back),
    )
  } else {
    gear.push(post(at(from + inset, middle)), post(at(to - inset, middle)))
  }
  if (!prone && shoulder[1] < hip[1] - 0.05) {
    // Head down: a roller in front of the shins holds the body on the bench.
    const roller: Vec2 = [
      (sides.L.ankle[0] + sides.R.ankle[0]) / 2 - 0.085,
      (sides.L.ankle[1] + sides.R.ankle[1]) / 2 + 0.06,
    ]
    gear.push(
      rod(flat(at(to, middle)), flat(roller), 0.022, back),
      rod(flat(roller, -0.22), flat(roller, 0.22), 0.048, back),
    )
  }
  return gear
}

/** The arm pad under the upper arms of the first frame, a seat and the frame that joins them. */
function preacherBench({ animation }: Figure): Gear[] {
  const skeleton = skeletonAt(animation, 0)
  const shoulder = skeleton.shoulders.R
  const elbow = skeleton.sides.R.elbow
  const long = Math.hypot(elbow[0] - shoulder[0], elbow[1] - shoulder[1]) || 1
  const along: Vec2 = [(elbow[0] - shoulder[0]) / long, (elbow[1] - shoulder[1]) / long]
  // Half the pad plus the arm, toward the underside of the upper arm.
  const turn = along[0] > 0 ? -0.07 : 0.07
  const under: Vec2 = [-along[1] * turn, along[0] * turn]
  const beside = ([x, z]: Vec2, k: number): Vec2 => [
    x + along[0] * k + under[0],
    z + along[1] * k + under[1],
  ]
  const [top, bottom] = [beside(shoulder, 0.16), beside(elbow, 0.09)]
  const hip = skeleton.hip
  const seat = hip[1] - 0.115
  const post: Vec2 = [(top[0] + bottom[0]) / 2, (top[1] + bottom[1]) / 2 - 0.02]
  return [
    rod([hip[0], 0, 0.02], [post[0], 0, 0.02], 0.022, BEHIND),
    rod([post[0], 0, 0], flat(post), 0.025, BEHIND),
    rod([hip[0], 0, 0], [hip[0], 0, seat - 0.05], 0.025, BEHIND),
    {
      kind: 'box',
      min: [hip[0] - 0.14, -0.15, seat - 0.07],
      max: [hip[0] + 0.14, 0.15, seat],
      back: BEHIND,
    },
    // Behind both upper arms, which lie on it.
    {
      kind: 'slab',
      a: flat(top),
      b: flat(bottom),
      across: ACROSS,
      wide: 0.5,
      thick: 0.07,
      back: 0.25,
    },
  ]
}

const STAIR_RISE = 0.14
const STAIR_TREAD = 0.25
const STAIR_STEPS = 3

/** The mannequin's moving staircase, one step per half loop, eased like its keys. */
function stairs([x, z]: Vec2, t: number): Gear[] {
  const quarters = (t * 4) % 2
  const u = quarters % 1
  const travel = (Math.floor(quarters) + u * u * (3 - 2 * u)) / 2
  // The shoe is longer than the mannequin's foot: the risers stand a little further on.
  const first = x - 0.035
  const end = first - STAIR_STEPS * STAIR_TREAD
  return Array.from({ length: STAIR_STEPS + 1 }, (_, step): Gear[] => {
    const front = first - (step - travel) * STAIR_TREAD
    const left = Math.max(front - STAIR_TREAD, end)
    const height = (step + 1 - travel) * STAIR_RISE
    return front - left > 0.01 && height > 0.01
      ? [
          {
            kind: 'box',
            min: [left, -0.34, z],
            max: [front, 0.34, z + height],
            tone: 'light',
            back: BEHIND,
          },
        ]
      : []
  }).flat()
}

/** A table to hang under: the top and four legs. */
function table([x, z]: Vec2, width = 0.9): Gear[] {
  // The forearms come up past the edge to the hands on it.
  const near = x + 0.035
  // Set in from the ends, clear of the arms that hang from the edge.
  const legs = [near + 0.18, x + width - 0.08].flatMap((legX) =>
    [-0.4, 0.4].map((y) => rod([legX, y, 0], [legX, y, z - 0.035], 0.022)),
  )
  return [
    ...legs,
    // Behind the hands that grip its edge.
    { kind: 'box', min: [near, -0.44, z - 0.035], max: [x + width, 0.44, z], back: 0.6 },
  ]
}

/** A roller over the ankles, held by a post on each side behind the feet. */
function anklePad({ animation }: Figure): Gear[] {
  const [x, z] = skeletonAt(animation, 0).sides.L.ankle
  const at: Vec2 = [x - 0.03, z + 0.102]
  return [
    rod(flat(at, -0.25), flat(at, 0.25), 0.055),
    ...[-0.25, 0.25].flatMap((y) => [
      rod(flat(at, y), [at[0] + 0.22, y, at[1]], 0.018),
      rod([at[0] + 0.22, y, at[1]], [at[0] + 0.22, y, 0], 0.018),
    ]),
  ]
}

const wall = (at: Vec2, hip: Vec2, animation: ExerciseAnimation, gap = 0): Gear => {
  const toward = hip[0] > at[0] ? 1 : -1
  return wallPanel(at[0] - toward * gap, toward, wallHeight(animation))
}

export const furniture = {
  props: {
    bench: {
      side: (prop, figure) => ({
        gear: prop.angle ? tiltedBench(prop, figure) : flatBench(prop, figure),
      }),
      front: ({ at: [x, y], length = 0.62 }) => {
        const [x0, x1] = [x - length, x + 0.3]
        // The mannequin's foot is a point on the top; the shoe reaches below the ankle.
        const top = y - 0.05
        return {
          gear: [
            rod([x0 + 0.1, 0, 0], [x0 + 0.1, 0, top - 0.07], 0.022, BEHIND),
            rod([x1 - 0.1, 0, 0], [x1 - 0.1, 0, top - 0.07], 0.022, BEHIND),
            { kind: 'box', min: [x0, -0.14, top - 0.07], max: [x1, 0.14, top], back: BEHIND },
          ],
        }
      },
    },
    preacherBench: { side: (_, figure) => ({ gear: preacherBench(figure) }) },
    wall: {
      side: ({ at }, { animation, skeleton }) => ({
        gear: [wall(at, skeleton.hip, animation)],
      }),
      // The hand that leans on it reaches past its wrist.
      front: ({ at }, { animation, t }) => ({
        gear: [wall(at, frontSkeletonAt(animation, t).hip, animation, 0.095)],
      }),
    },
    box: {
      side: ({ at: [x, base], height, width = 0.5 }, { animation }) => {
        const top = boxTop(animation, x, width, base + height)
        return { gear: [plyoBox(x, width, top - base, base)] }
      },
    },
    stairs: { side: ({ at }, { t }) => ({ gear: stairs(at, t) }) },
    table: { side: ({ at, width }) => ({ gear: table(at, width) }) },
    anklePad: { side: (_, figure) => ({ gear: anklePad(figure) }) },
  },
} satisfies Area

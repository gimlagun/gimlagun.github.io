/**
 * Declarative mannequin animations for catalog exercises.
 *
 * A spec is a list of key poses over a normalized loop time [0, 1]. Each key
 * inherits every field it does not set from the previous key, and the last key
 * wraps back to the first, so a loop only needs its distinct poses.
 *
 * Coordinates are meters in a side view: [forward, up]. Positive angles lean
 * or swing toward +forward. This is the same data the Blender render pipeline
 * consumes, so a spec drives both the in-app figure and the clay videos.
 */
export type Vec2 = [number, number]

/** A target for both sides, or per side (L/R) for asymmetric poses. */
export type LimbTargets = Vec2 | { L: Vec2; R: Vec2 }

export type ExerciseAnimationKey = {
  t: number
  hip?: Vec2
  /** Lower-spine and chest lean in degrees, or a single lower-spine value. */
  lean?: number | Vec2
  hands?: LimbTargets | null
  feet?: LimbTargets | null
  armBend?: 1 | -1
  legBend?: 1 | -1
  armAbduct?: number
  legAbduct?: number
  /** Direct leg angles in degrees, used when `feet` is null. */
  thighAngle?: number
  kneeAngle?: number
  /** World pitch of the foot/wrist in degrees, or "follow" the parent limb. */
  foot?: number | 'follow'
  wrist?: number | 'follow'
  bar?: Vec2 | null
}

export type ExerciseAnimation = {
  catalogId: string
  frames: number
  /** Weight drawn in the working hand, if any. */
  load?: 'kettlebell'
  keys: ExerciseAnimationKey[]
}

export const exerciseAnimations: ExerciseAnimation[] = [
  {
    catalogId: 'back-squat',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [0, 0.92],
        feet: [0, 0.09],
        lean: [0, 0],
        hands: [0.05, 1.34],
        bar: [0.05, 1.34],
      },
      { t: 0.45, hip: [0.1, 0.56], lean: [20, 10], hands: [-0.05, 1.02], bar: [-0.05, 1.02] },
      { t: 0.55, hip: [0.1, 0.56], lean: [20, 10], hands: [-0.05, 1.02], bar: [-0.05, 1.02] },
    ],
  },
  {
    catalogId: 'push-up',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [-0.23, 0.344],
        lean: [70, 0],
        hands: [-0.45, 0.06],
        feet: [0.55, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [-0.262, 0.233], lean: [78, 0] },
      { t: 0.6, hip: [-0.262, 0.233], lean: [78, 0] },
    ],
  },
  {
    catalogId: 'deadlift',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [0.18, 0.52],
        feet: [0, 0.09],
        lean: [30, 25],
        hands: [-0.03, 0.31],
        bar: [-0.03, 0.31],
      },
      { t: 0.5, hip: [0, 0.92], lean: [4, 2], hands: [0, 0.88], bar: [0, 0.88] },
      { t: 0.62, hip: [0, 0.92], lean: [4, 2], hands: [0, 0.88], bar: [0, 0.88] },
    ],
  },
  {
    catalogId: 'pull-up',
    frames: 48,
    keys: [
      { t: 0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
      { t: 0.5, hip: [0.04, 1.35], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
      { t: 0.6, hip: [0.04, 1.35], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
    ],
  },
  {
    catalogId: 'overhead-press',
    frames: 48,
    keys: [
      { t: 0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.18, 1.3], bar: [-0.18, 1.3] },
      { t: 0.5, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
      { t: 0.6, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
    ],
  },
  {
    catalogId: 'barbell-curl',
    frames: 48,
    keys: [
      { t: 0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.1, 0.86], bar: [-0.1, 0.86] },
      { t: 0.45, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
      { t: 0.55, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
    ],
  },
  {
    catalogId: 'plank',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [-0.262, 0.233],
        lean: [78, 0],
        hands: [-0.72, 0.06],
        feet: [0.55, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [-0.262, 0.238] },
    ],
  },
  {
    catalogId: 'hanging-leg-raise',
    frames: 48,
    keys: [
      { t: 0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5 },
      { t: 0.5, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
      { t: 0.6, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
    ],
  },
  {
    catalogId: 'running',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [0, 0.9],
        lean: [6, 2],
        hands: { L: [-0.22, 1.12], R: [0.2, 1.0] },
        feet: { L: [-0.18, 0.35], R: [0.3, 0.16] },
        foot: 'follow',
      },
      {
        t: 0.5,
        hip: [0, 0.92],
        hands: { L: [0.2, 1.0], R: [-0.22, 1.12] },
        feet: { L: [0.3, 0.16], R: [-0.18, 0.35] },
      },
    ],
  },
  {
    catalogId: 'cat-cow',
    frames: 48,
    keys: [
      {
        t: 0,
        hip: [0, 0.5],
        lean: [80, 20],
        hands: [-0.45, 0.06],
        feet: [0.43, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [0, 0.54], lean: [100, -20], hands: [-0.45, 0.06], feet: [0.43, 0.06] },
    ],
  },
  {
    catalogId: 'turkish-get-up',
    frames: 144,
    load: 'kettlebell',
    keys: [
      {
        t: 0,
        hip: [0, 0.16],
        lean: [95, 0],
        hands: { L: [-0.05, 0.07], R: [-0.46, 0.6] },
        feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
      },
      {
        t: 0.12,
        hip: [-0.02, 0.22],
        lean: [75, 8],
        hands: { L: [0.02, 0.1], R: [-0.47, 0.81] },
        feet: { L: [0.74, 0.06], R: [0.42, 0.09] },
      },
      {
        t: 0.24,
        hip: [-0.04, 0.32],
        lean: [60, 8],
        hands: { L: [-0.3, 0.06], R: [-0.45, 1.04] },
        feet: { L: [0.72, 0.06], R: [0.38, 0.09] },
      },
      {
        t: 0.36,
        hip: [0, 0.42],
        lean: [35, 8],
        hands: { L: [-0.2, 0.35], R: [-0.29, 1.29] },
        feet: { L: [0.42, 0.06], R: [0.32, 0.09] },
      },
      {
        t: 0.48,
        hip: [0.05, 0.55],
        lean: [12, 4],
        hands: { L: [-0.25, 0.55], R: [-0.05, 1.5] },
        feet: { L: [0.5, 0.06], R: [0.12, 0.09] },
      },
      {
        t: 0.6,
        hip: [0, 0.92],
        lean: [0, 0],
        hands: { L: [0.05, 0.86], R: [-0.02, 1.9] },
        feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
      },
      {
        t: 0.68,
        hip: [0, 0.92],
        lean: [0, 0],
        hands: { L: [0.05, 0.86], R: [-0.02, 1.9] },
        feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
      },
      {
        t: 0.78,
        hip: [0.05, 0.55],
        lean: [12, 4],
        hands: { L: [-0.25, 0.55], R: [-0.05, 1.5] },
        feet: { L: [0.5, 0.06], R: [0.12, 0.09] },
      },
      {
        t: 0.88,
        hip: [-0.04, 0.32],
        lean: [60, 8],
        hands: { L: [-0.3, 0.06], R: [-0.45, 1.04] },
        feet: { L: [0.72, 0.06], R: [0.38, 0.09] },
      },
      {
        t: 0.96,
        hip: [0, 0.16],
        lean: [95, 0],
        hands: { L: [-0.05, 0.07], R: [-0.46, 0.6] },
        feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
      },
    ],
  },
]

/** Skeleton segment lengths in meters, shared by every figure. */
export const MANNEQUIN = {
  hipHeight: 0.92,
  thigh: 0.4,
  shin: 0.43,
  torsoSegment: 0.23,
  upperArm: 0.28,
  forearm: 0.26,
  headOffset: 0.16,
} as const

export type Pose = {
  hip: Vec2
  lean: Vec2
  hands: { L: Vec2; R: Vec2 } | null
  feet: { L: Vec2; R: Vec2 } | null
  armBend: number
  legBend: number
  armAbduct: number
  legAbduct: number
  thighAngle: number
  kneeAngle: number
  foot: number | 'follow'
  wrist: number | 'follow'
  bar: Vec2 | null
}

type NormalizedKey = Pose & { t: number }

const DEFAULTS: Pose = {
  hip: [0, MANNEQUIN.hipHeight],
  lean: [0, 0],
  hands: null,
  feet: null,
  armBend: 1,
  legBend: -1,
  armAbduct: 0,
  legAbduct: 0,
  thighAngle: 0,
  kneeAngle: 0,
  foot: 0,
  wrist: 'follow',
  bar: null,
}

function toSides(value: LimbTargets | null): { L: Vec2; R: Vec2 } | null {
  if (value === null) {
    return null
  }
  if (Array.isArray(value)) {
    return { L: value, R: value }
  }
  return value
}

function normalizeKey(raw: ExerciseAnimationKey, previous: NormalizedKey): NormalizedKey {
  const lean: Vec2 =
    raw.lean === undefined ? previous.lean : typeof raw.lean === 'number' ? [raw.lean, 0] : raw.lean
  return {
    t: raw.t,
    hip: raw.hip ?? previous.hip,
    lean,
    hands: raw.hands === undefined ? previous.hands : toSides(raw.hands),
    feet: raw.feet === undefined ? previous.feet : toSides(raw.feet),
    armBend: raw.armBend ?? previous.armBend,
    legBend: raw.legBend ?? previous.legBend,
    armAbduct: raw.armAbduct ?? previous.armAbduct,
    legAbduct: raw.legAbduct ?? previous.legAbduct,
    thighAngle: raw.thighAngle ?? previous.thighAngle,
    kneeAngle: raw.kneeAngle ?? previous.kneeAngle,
    foot: raw.foot ?? previous.foot,
    wrist: raw.wrist ?? previous.wrist,
    bar: raw.bar === undefined ? previous.bar : raw.bar,
  }
}

function effectiveKeys(animation: ExerciseAnimation): NormalizedKey[] {
  const keys: NormalizedKey[] = []
  let previous: NormalizedKey = { ...DEFAULTS, t: 0 }
  for (const raw of animation.keys) {
    previous = normalizeKey(raw, previous)
    keys.push(previous)
  }
  if (keys[keys.length - 1].t < 1) {
    keys.push({ ...keys[0], t: 1 })
  }
  return keys
}

const keyCache = new Map<string, NormalizedKey[]>()

function keysFor(animation: ExerciseAnimation): NormalizedKey[] {
  let keys = keyCache.get(animation.catalogId)
  if (!keys) {
    keys = effectiveKeys(animation)
    keyCache.set(animation.catalogId, keys)
  }
  return keys
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u
}

function lerpValue<T>(a: T, b: T, u: number): T {
  if (typeof a === 'number' && typeof b === 'number') {
    return lerp(a, b, u) as T
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.map((value, index) => lerpValue(value, b[index], u)) as T
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(a)) {
      result[key] = lerpValue(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        u,
      )
    }
    return result as T
  }
  return (u < 0.5 ? a : b) as T
}

/** Pose at loop time t in [0, 1], eased between keys. */
export function poseAt(animation: ExerciseAnimation, t: number): Pose {
  const keys = keysFor(animation)
  const clamped = Math.min(Math.max(t, 0), 1)
  for (let index = 0; index < keys.length - 1; index += 1) {
    const k0 = keys[index]
    const k1 = keys[index + 1]
    if (clamped >= k0.t && clamped <= k1.t) {
      const span = k1.t - k0.t
      const raw = span === 0 ? 0 : (clamped - k0.t) / span
      const u = raw * raw * (3 - 2 * raw)
      return {
        hip: lerpValue(k0.hip, k1.hip, u),
        lean: lerpValue(k0.lean, k1.lean, u),
        hands: lerpValue(k0.hands, k1.hands, u),
        feet: lerpValue(k0.feet, k1.feet, u),
        armBend: lerpValue(k0.armBend, k1.armBend, u),
        legBend: lerpValue(k0.legBend, k1.legBend, u),
        armAbduct: lerpValue(k0.armAbduct, k1.armAbduct, u),
        legAbduct: lerpValue(k0.legAbduct, k1.legAbduct, u),
        thighAngle: lerpValue(k0.thighAngle, k1.thighAngle, u),
        kneeAngle: lerpValue(k0.kneeAngle, k1.kneeAngle, u),
        foot: lerpValue(k0.foot, k1.foot, u),
        wrist: lerpValue(k0.wrist, k1.wrist, u),
        bar: lerpValue(k0.bar, k1.bar, u),
      }
    }
  }
  const last = keys[keys.length - 1]
  return {
    hip: last.hip,
    lean: last.lean,
    hands: last.hands,
    feet: last.feet,
    armBend: last.armBend,
    legBend: last.legBend,
    armAbduct: last.armAbduct,
    legAbduct: last.legAbduct,
    thighAngle: last.thighAngle,
    kneeAngle: last.kneeAngle,
    foot: last.foot,
    wrist: last.wrist,
    bar: last.bar,
  }
}

export function findExerciseAnimation(catalogId: string): ExerciseAnimation | undefined {
  return exerciseAnimations.find((animation) => animation.catalogId === catalogId)
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** Two-bone IK in the side plane. Angles are from the downward vertical,
 * positive toward +forward; the second is relative to the first. */
function solveTwoBone(
  joint: Vec2,
  target: Vec2,
  first: number,
  second: number,
  bend: number,
): [number, number] {
  const dy = target[0] - joint[0]
  const dz = target[1] - joint[1]
  const distance = Math.min(Math.hypot(dy, dz), first + second - 1e-3)
  const down = Math.atan2(dy, -dz)
  const alpha = Math.acos(
    clamp((first * first + distance * distance - second * second) / (2 * first * distance)),
  )
  const beta = Math.acos(
    clamp((first * first + second * second - distance * distance) / (2 * first * second)),
  )
  return [down + bend * alpha, -bend * (Math.PI - beta)]
}

const offset = (origin: Vec2, angle: number, length: number): Vec2 => [
  origin[0] + length * Math.sin(angle),
  origin[1] - length * Math.cos(angle),
]

export type SideSkeleton = {
  elbow: Vec2
  wrist: Vec2
  knee: Vec2
  ankle: Vec2
  footTip: Vec2
}

export type Skeleton = {
  hip: Vec2
  spine: Vec2
  shoulder: Vec2
  head: Vec2
  sides: { L: SideSkeleton; R: SideSkeleton }
  bar: Vec2 | null
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Joint positions for a loop time, in the same side-view meters. */
export function skeletonAt(animation: ExerciseAnimation, t: number): Skeleton {
  const pose = poseAt(animation, t)
  const lean1 = toRadians(pose.lean[0])
  const lean2 = toRadians(pose.lean[1])
  const chestWorld = lean1 + lean2

  const spine: Vec2 = [
    pose.hip[0] - MANNEQUIN.torsoSegment * Math.sin(lean1),
    pose.hip[1] + MANNEQUIN.torsoSegment * Math.cos(lean1),
  ]
  const shoulder: Vec2 = [
    spine[0] - MANNEQUIN.torsoSegment * Math.sin(chestWorld),
    spine[1] + MANNEQUIN.torsoSegment * Math.cos(chestWorld),
  ]
  const head: Vec2 = [
    shoulder[0] - MANNEQUIN.headOffset * Math.sin(chestWorld),
    shoulder[1] + MANNEQUIN.headOffset * Math.cos(chestWorld),
  ]

  const sides = { L: undefined as unknown as SideSkeleton, R: undefined as unknown as SideSkeleton }
  for (const side of ['L', 'R'] as const) {
    const hand = pose.hands ? pose.hands[side] : null
    const [armAngle, elbowAngle] = hand
      ? solveTwoBone(shoulder, hand, MANNEQUIN.upperArm, MANNEQUIN.forearm, pose.armBend)
      : [toRadians(5), toRadians(10)]
    const elbow = offset(shoulder, armAngle, MANNEQUIN.upperArm)
    const wrist = offset(elbow, armAngle + elbowAngle, MANNEQUIN.forearm)

    const foot = pose.feet ? pose.feet[side] : null
    const [thighAngle, kneeAngle] = foot
      ? solveTwoBone(pose.hip, foot, MANNEQUIN.thigh, MANNEQUIN.shin, pose.legBend)
      : [toRadians(pose.thighAngle), toRadians(pose.kneeAngle)]
    const knee = offset(pose.hip, thighAngle, MANNEQUIN.thigh)
    const ankle = offset(knee, thighAngle + kneeAngle, MANNEQUIN.shin)

    const footWorld = pose.foot === 'follow' ? thighAngle + kneeAngle : toRadians(pose.foot)
    const footTip: Vec2 = [
      ankle[0] - 0.16 * Math.cos(footWorld),
      ankle[1] - 0.16 * Math.sin(footWorld),
    ]

    sides[side] = { elbow, wrist, knee, ankle, footTip }
  }

  return { hip: pose.hip, spine, shoulder, head, sides, bar: pose.bar }
}

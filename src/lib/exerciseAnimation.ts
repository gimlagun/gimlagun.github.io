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
import { exerciseAnimations } from './exerciseAnimations'

export type Vec2 = [number, number]

/** A target for both sides, or per side (L/R) for asymmetric poses. */
export type LimbTargets = Vec2 | { L: Vec2; R: Vec2 }

/** A value for both sides, or per side (L/R) for asymmetric poses. */
export type SidedValue = number | { L: number; R: number }

/** 0 points the toes forward (-x), positive values point them down. */
export type FootPitch = number | 'follow'

/** World pitch of the hand, like `FootPitch`: 0 points the fingers toward -x,
 * -90 up and 180 toward +x. "follow" carries on from the forearm. */
export type WristPitch = number | 'follow'

export type ExerciseAnimationKey = {
  t: number
  hip?: Vec2
  /** Lower-spine and chest lean in degrees, or a single lower-spine value. */
  lean?: number | Vec2
  /** Axial rotation of the chest about the spine in degrees. Positive turns
   * the chest toward the figure's left: the left shoulder moves back when
   * upright and up when the torso is horizontal. The pelvis stays square, so
   * this reads as thoracic rather than lumbar rotation. */
  twist?: number
  /** Shoulder blade travel: meters the shoulder joints sit in front of the top
   * of the ribcage. Positive is protraction, negative retraction. */
  scapula?: number
  /** Front view only: meters the shoulders rise toward the ears. */
  shrug?: number
  hands?: LimbTargets | null
  /** Hand targets in the front plane, [lateral, up] with +lateral toward the
   * figure's left. Front view only: the arms are solved onto them with the
   * elbows bending outward, so the hands can stay put while the body moves. */
  frontHands?: LimbTargets | null
  /** Ankle targets in the front plane, like `frontHands`. Front view only: the
   * legs are solved onto them with the knees bending outward. */
  frontFeet?: LimbTargets | null
  /** Sideways shift of the hips in meters, +toward the figure's left, for the
   * front view. */
  hipSide?: number
  feet?: LimbTargets | null
  armBend?: 1 | -1
  legBend?: 1 | -1
  /** Abduction of the arms from the body in degrees, for the front view. */
  armAbduct?: SidedValue
  /** Abduction of the legs from the body in degrees, for the front view. */
  legAbduct?: SidedValue
  /** Sideways lean of the torso in degrees, for the front view. */
  leanSide?: number
  /** Direct leg angles in degrees, used when `feet` is null. */
  thighAngle?: number
  kneeAngle?: number
  /** Top view only: roll of the bent legs about the spine axis in degrees, both
   * or per side. 0 leaves them on the floor as drawn, 90 points the knees at
   * the viewer, side by side, and 180 lays them on the other side. */
  legRoll?: SidedValue
  /** Direct arm angles in degrees, used when `hands` is null: the upper arm
   * from the downward vertical and the elbow relative to it. Negative flexes
   * the elbow of an upright figure. The hands travel on an arc. */
  armAngle?: SidedValue
  elbowAngle?: SidedValue
  /** World pitch of the foot in degrees, or "follow" the shin. */
  foot?: FootPitch | { L: FootPitch; R: FootPitch }
  /** World pitch of the hand in degrees, or "follow" the forearm, which also
   * bends the hand flat rather than letting it through the floor. */
  wrist?: WristPitch | { L: WristPitch; R: WristPitch }
  bar?: Vec2 | null
  /** Ball position when it leaves the hands (wall ball throw). */
  ball?: Vec2 | null
}

export type ExerciseAnimation = {
  catalogId: string
  frames: number
  /** Projection used to draw the figure. Defaults to the side view. A top view
   * reads the same coordinates as a floor plan of a lying figure: no floor is
   * drawn and neither side is faded. */
  view?: 'side' | 'front' | 'top'
  /** Front view only: draws all limbs over the torso, for limbs reaching
   * toward the viewer. By default the right ones pass behind it. */
  limbsInFront?: boolean
  /** Weight drawn in the hands: a kettlebell, a dumbbell whose axis lies in
   * the sagittal plane (neutral grip), or one seen end-on (lateral grip). */
  load?: 'kettlebell' | 'dumbbell' | 'dumbbell-end'
  /** Keeps a kettlebell hanging straight down instead of in line with the
   * forearm, for a weight held still against the body (goblet squat). */
  loadUpright?: boolean
  /** Only this hand holds the load (suitcase carry, one-arm rows). Both by default.
   * In the front view it also picks the hand a cable runs to (right by default). */
  loadSide?: 'L' | 'R'
  /** Equipment and held objects drawn with the figure, in side-view meters. */
  props?: ExerciseProp[]
  /** A bar that stays in the hands, for arms driven by angle. */
  barInHands?: boolean
  /** Resistance band running from the feet to the hands, or to the shoulders
   * for a band laid across the upper back, or on the near side only. */
  band?: boolean | 'shoulders' | 'near'
  /** Overrides the hand shape. By default the hands are fists while they
   * hold a load, a bar, a band or a handle, and open otherwise. */
  hand?: HandShape
  keys: ExerciseAnimationKey[]
}

/** How a hand is drawn: open fingers or closed around what it holds. */
export type HandShape = 'open' | 'fist'

/** Props the hands wrap around, so they close into fists. */
const GRIPPED_PROPS: ReadonlySet<ExerciseProp['kind']> = new Set([
  'pullupBar',
  'parallelBars',
  'barEnd',
  'chestPress',
  'pecDeck',
  'anchoredBar',
  'cable',
  'wheel',
  'legExtension',
  'calfRaise',
  'rower',
  'bike',
  'airBike',
  'latPulldown',
  'rope',
  'band',
  'bandAnchor',
  'elliptical',
])

/** The load held by one side's hand, if any. */
export function loadFor(
  animation: ExerciseAnimation,
  side: 'L' | 'R',
): ExerciseAnimation['load'] | undefined {
  return animation.loadSide && animation.loadSide !== side ? undefined : animation.load
}

/** Whether the hands are drawn open or as fists for this animation. */
export function handShape(animation: ExerciseAnimation): HandShape {
  if (animation.hand) {
    return animation.hand
  }
  const gripsBar = animation.barInHands === true || animation.keys.some((key) => key.bar)
  const grips =
    animation.load !== undefined ||
    gripsBar ||
    Boolean(animation.band) ||
    (animation.props ?? []).some((prop) => GRIPPED_PROPS.has(prop.kind))
  return grips ? 'fist' : 'open'
}

/** A prop drawn alongside the mannequin: fixed equipment or something held. */
export type ExerciseProp =
  /** Wall-mounted pull-up bar at the hand of the first frame: the far (right)
   * one, or the near one with `grip` when only that hand holds it. */
  | { kind: 'pullupBar'; grip?: 'L' }
  /** Parallel bars for dips, gripped at the hands of the first frame. */
  | { kind: 'parallelBars' }
  /** Wall behind the body, rising from `at` to the top of the frame. */
  | { kind: 'wall'; at: Vec2 }
  /** Cable stack: a column with a pulley at `at` and the cable out to the hands. */
  | { kind: 'cable'; at: Vec2 }
  /** Chest or shoulder press machine: seat, backrest and weight stack, with a
   * lever from `pivot` to the handle in the hands. */
  | { kind: 'chestPress'; pivot: Vec2 }
  /** Leg press machine: seat top at `at`, backrest behind the body, platform at the feet. */
  | { kind: 'legPress'; at: Vec2 }
  /** Leg extension machine: seat and backrest, side handles at the hands and a
   * lever pivoting at the knees with a roller pad in front of the shins. */
  | { kind: 'legExtension' }
  /** Seated calf raise: a pad on the thighs by the knees, on a weighted lever
   * pivoting on a post in front of the feet. */
  | { kind: 'calfRaise' }
  /** Ab wheel seen edge-on, gripped by the hands. */
  | { kind: 'wheel' }
  /** Rowing machine: flywheel, foot stretcher, monorail and sliding seat. */
  | { kind: 'rower' }
  /** Seated cable row station: a low seat under the hips and a slanted
   * footplate against the soles, joined by a floor rail to the cable column. */
  | { kind: 'rowStation' }
  /** Front view only: pec deck with a backrest, a seat at `seat` and two
   * overhead levers whose handles follow the hands. */
  | {
      kind: 'pecDeck'
      seat: number
      /** A pad in front of the chest, for the rear delt fly facing the machine. */
      chestPad?: boolean
    }
  /** Road or spin bike: two wheels, cranks and pedals under the feet, a seat
   * under the hips and grips at the hands. */
  | { kind: 'bike' }
  /** Air bike: a fan wheel in front, cranks and pedals, and levers in the hands. */
  | { kind: 'airBike' }
  /** Resistance band stretched between the hands. */
  | { kind: 'band' }
  /** Resistance band tied at `at`, pulled by both hands (band pulldown) or
   * looped under the near foot (band-assisted pull-up) or round the near ankle. Below
   * head height it is tied to a post. In the front view only the left hand holds it. */
  | { kind: 'bandAnchor'; at: Vec2; to: 'hands' | 'foot' | 'ankle' }
  /** Front view only: a loop band around both legs, just above the knees. */
  | { kind: 'legBand' }
  /** Side and top views: a loop band around both feet. */
  | { kind: 'footBand' }
  /** Bench pad. `at` is the top of the pad at the hip end; `angle` tilts the
   * head end up by that many degrees (0 for a flat bench) and `length` caps how
   * far the pad reaches toward the head. */
  | { kind: 'bench'; at: Vec2; angle?: number; length?: number }
  /** Preacher bench: a pad under the upper arms of the first frame and a seat
   * under the hips. */
  | { kind: 'preacherBench' }
  /** Staircase rising toward -x from `at` on the floor. */
  | { kind: 'stairs'; at: Vec2 }
  /** Sturdy table seen from the side: its top surface at height `at[1]`, from
   * the near edge at `at[0]` toward +x for `width` meters (0.9 by default). */
  | { kind: 'table'; at: Vec2; width?: number }
  /** Plyometric box standing on the floor, centered at `at`. */
  | { kind: 'box'; at: Vec2; height: number; width?: number }
  /** Jump rope looping from the hands under the feet. */
  | { kind: 'rope' }
  /** Ball held in the hands. */
  | { kind: 'ball' }
  /** Bar seen end-on, gripped by the hands. */
  | { kind: 'barEnd' }
  /** Barbell with one end pivoting on the floor at `at`, running to the near
   * (left) hand. The plate sits just past the hand (T-bar row), or short of it
   * with `gripEnd`, when the hand holds the very end of the bar (landmine). */
  | { kind: 'anchoredBar'; at: Vec2; gripEnd?: boolean }
  /** Lat pulldown station: the high pulley at `at`, an upright frame behind
   * it, a seat under the hips and a thigh pad over the thighs. */
  | { kind: 'latPulldown'; at: Vec2 }
  /** Leg curl roller behind the ankles, on a lever pivoting at the knee. */
  | { kind: 'legRoller' }
  /** Elliptical trainer: a flywheel, a pedal under each foot and moving handles. */
  | { kind: 'elliptical' }
  /** Row machine: a seat, a chest pad fitted to the first frame and a lever to
   * the handle. */
  | { kind: 'rowMachine' }
  /** Assisted pull-up machine: the counterweighted pad under the knees. */
  | { kind: 'kneePad' }
  /** Low padded bar that holds the ankles down (Nordic curl). */
  | { kind: 'anklePad' }
  /** Front view only: hip abduction or adduction machine with its seat at
   * `seat` and the pads on the outside or the inside of the knees. */
  | { kind: 'hipMachine'; seat: number; pads: 'outside' | 'inside' }

/** Skeleton segment lengths in meters, shared by every figure. */
export const MANNEQUIN = {
  hipHeight: 0.92,
  thigh: 0.4,
  shin: 0.43,
  torsoSegment: 0.23,
  shoulderHalf: 0.11,
  upperArm: 0.28,
  forearm: 0.26,
  hand: 0.13,
  headOffset: 0.16,
} as const

export type Pose = {
  hip: Vec2
  lean: Vec2
  twist: number
  scapula: number
  shrug: number
  hands: { L: Vec2; R: Vec2 } | null
  frontHands: { L: Vec2; R: Vec2 } | null
  frontFeet: { L: Vec2; R: Vec2 } | null
  hipSide: number
  feet: { L: Vec2; R: Vec2 } | null
  armBend: number
  legBend: number
  armAbduct: { L: number; R: number }
  legAbduct: { L: number; R: number }
  leanSide: number
  thighAngle: number
  kneeAngle: number
  legRoll: { L: number; R: number }
  armAngle: { L: number; R: number }
  elbowAngle: { L: number; R: number }
  foot: { L: FootPitch; R: FootPitch }
  wrist: { L: WristPitch; R: WristPitch }
  bar: Vec2 | null
  ball: Vec2 | null
}

type NormalizedKey = Pose & { t: number }

const DEFAULTS: Pose = {
  hip: [0, MANNEQUIN.hipHeight],
  lean: [0, 0],
  twist: 0,
  scapula: 0,
  shrug: 0,
  hands: null,
  frontHands: null,
  frontFeet: null,
  hipSide: 0,
  feet: null,
  armBend: 1,
  legBend: -1,
  armAbduct: { L: 0, R: 0 },
  legAbduct: { L: 0, R: 0 },
  leanSide: 0,
  thighAngle: 0,
  kneeAngle: 0,
  legRoll: { L: 0, R: 0 },
  armAngle: { L: 5, R: 5 },
  elbowAngle: { L: 10, R: 10 },
  foot: { L: 0, R: 0 },
  wrist: { L: 'follow', R: 'follow' },
  bar: null,
  ball: null,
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

function toSidedValue(value: SidedValue): { L: number; R: number } {
  return typeof value === 'number' ? { L: value, R: value } : value
}

/** Both sides' pitch of a foot or a hand. */
function toSidedPitch(value: FootPitch | { L: FootPitch; R: FootPitch }) {
  return typeof value === 'object' ? value : { L: value, R: value }
}

function normalizeKey(raw: ExerciseAnimationKey, previous: NormalizedKey): NormalizedKey {
  const lean: Vec2 =
    raw.lean === undefined ? previous.lean : typeof raw.lean === 'number' ? [raw.lean, 0] : raw.lean
  return {
    t: raw.t,
    hip: raw.hip ?? previous.hip,
    lean,
    twist: raw.twist ?? previous.twist,
    scapula: raw.scapula ?? previous.scapula,
    shrug: raw.shrug ?? previous.shrug,
    hands: raw.hands === undefined ? previous.hands : toSides(raw.hands),
    frontHands: raw.frontHands === undefined ? previous.frontHands : toSides(raw.frontHands),
    frontFeet: raw.frontFeet === undefined ? previous.frontFeet : toSides(raw.frontFeet),
    hipSide: raw.hipSide ?? previous.hipSide,
    feet: raw.feet === undefined ? previous.feet : toSides(raw.feet),
    armBend: raw.armBend ?? previous.armBend,
    legBend: raw.legBend ?? previous.legBend,
    armAbduct: raw.armAbduct === undefined ? previous.armAbduct : toSidedValue(raw.armAbduct),
    legAbduct: raw.legAbduct === undefined ? previous.legAbduct : toSidedValue(raw.legAbduct),
    leanSide: raw.leanSide ?? previous.leanSide,
    thighAngle: raw.thighAngle ?? previous.thighAngle,
    kneeAngle: raw.kneeAngle ?? previous.kneeAngle,
    legRoll: raw.legRoll === undefined ? previous.legRoll : toSidedValue(raw.legRoll),
    armAngle: raw.armAngle === undefined ? previous.armAngle : toSidedValue(raw.armAngle),
    elbowAngle: raw.elbowAngle === undefined ? previous.elbowAngle : toSidedValue(raw.elbowAngle),
    foot: raw.foot === undefined ? previous.foot : toSidedPitch(raw.foot),
    wrist: raw.wrist === undefined ? previous.wrist : toSidedPitch(raw.wrist),
    bar: raw.bar === undefined ? previous.bar : raw.bar,
    ball: raw.ball === undefined ? previous.ball : raw.ball,
  }
}

function effectiveKeys(animation: ExerciseAnimation): NormalizedKey[] {
  const keys: NormalizedKey[] = []
  let previous: NormalizedKey = { ...DEFAULTS, t: 0 }
  for (const raw of animation.keys) {
    previous = normalizeKey(raw, previous)
    keys.push(previous)
  }

  const first = keys[0]
  const last = keys[keys.length - 1]
  if (!first || !last) {
    return [{ ...DEFAULTS, t: 1 }]
  }

  if (last.t < 1) {
    keys.push({ ...first, t: 1 })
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
    if (!k0 || !k1) {
      continue
    }
    if (clamped >= k0.t && clamped <= k1.t) {
      const span = k1.t - k0.t
      const raw = span === 0 ? 0 : (clamped - k0.t) / span
      const u = raw * raw * (3 - 2 * raw)
      return {
        hip: lerpValue(k0.hip, k1.hip, u),
        lean: lerpValue(k0.lean, k1.lean, u),
        twist: lerpValue(k0.twist, k1.twist, u),
        scapula: lerpValue(k0.scapula, k1.scapula, u),
        shrug: lerpValue(k0.shrug, k1.shrug, u),
        hands: lerpValue(k0.hands, k1.hands, u),
        frontHands: lerpValue(k0.frontHands, k1.frontHands, u),
        frontFeet: lerpValue(k0.frontFeet, k1.frontFeet, u),
        hipSide: lerpValue(k0.hipSide, k1.hipSide, u),
        feet: lerpValue(k0.feet, k1.feet, u),
        armBend: lerpValue(k0.armBend, k1.armBend, u),
        legBend: lerpValue(k0.legBend, k1.legBend, u),
        armAbduct: lerpValue(k0.armAbduct, k1.armAbduct, u),
        legAbduct: lerpValue(k0.legAbduct, k1.legAbduct, u),
        leanSide: lerpValue(k0.leanSide, k1.leanSide, u),
        thighAngle: lerpValue(k0.thighAngle, k1.thighAngle, u),
        kneeAngle: lerpValue(k0.kneeAngle, k1.kneeAngle, u),
        legRoll: lerpValue(k0.legRoll, k1.legRoll, u),
        armAngle: lerpValue(k0.armAngle, k1.armAngle, u),
        elbowAngle: lerpValue(k0.elbowAngle, k1.elbowAngle, u),
        foot: lerpValue(k0.foot, k1.foot, u),
        wrist: lerpValue(k0.wrist, k1.wrist, u),
        bar: lerpValue(k0.bar, k1.bar, u),
        ball: lerpValue(k0.ball, k1.ball, u),
      }
    }
  }
  const last = keys[keys.length - 1]
  if (!last) {
    return { ...DEFAULTS }
  }

  return {
    hip: last.hip,
    lean: last.lean,
    twist: last.twist,
    scapula: last.scapula,
    shrug: last.shrug,
    hands: last.hands,
    frontHands: last.frontHands,
    frontFeet: last.frontFeet,
    hipSide: last.hipSide,
    feet: last.feet,
    armBend: last.armBend,
    legBend: last.legBend,
    armAbduct: last.armAbduct,
    legAbduct: last.legAbduct,
    leanSide: last.leanSide,
    thighAngle: last.thighAngle,
    kneeAngle: last.kneeAngle,
    legRoll: last.legRoll,
    armAngle: last.armAngle,
    elbowAngle: last.elbowAngle,
    foot: last.foot,
    wrist: last.wrist,
    bar: last.bar,
    ball: last.ball,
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
  /** End of the hand, oriented by the pose's `wrist` pitch. */
  handTip: Vec2
  knee: Vec2
  ankle: Vec2
  footTip: Vec2
}

export type Skeleton = {
  hip: Vec2
  spine: Vec2
  /** Top of the ribcage, midway along the shoulder line. */
  shoulder: Vec2
  /** Ends of the shoulder line once the chest twists. They coincide with
   * `shoulder` when the twist is zero. */
  ribs: { L: Vec2; R: Vec2 }
  /** Shoulder joints the arms hang from. They coincide with `ribs` unless the
   * shoulder blades move (`scapula`). */
  shoulders: { L: Vec2; R: Vec2 }
  head: Vec2
  sides: { L: SideSkeleton; R: SideSkeleton }
  bar: Vec2 | null
  ball: Vec2 | null
}

/** Half the distance between the hip joints, shown only by rolling legs. */
const HIP_HALF = 0.08

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Height of the middle of a hand lying on the floor. */
const HAND_FLOOR = 0.03

/** The end of a hand that would reach through the floor: it bends at the wrist
 * and lies flat, fingers toward -x unless the arm clearly points back. */
function flatOnFloor(wrist: Vec2, tip: Vec2): Vec2 {
  const drop = Math.min(Math.max(wrist[1] - HAND_FLOOR, 0), MANNEQUIN.hand)
  const along = Math.sqrt(MANNEQUIN.hand ** 2 - drop ** 2)
  const toward = tip[0] - wrist[0] > MANNEQUIN.hand / 3 ? 1 : -1
  return [wrist[0] + toward * along, wrist[1] - drop]
}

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

  // The chest turns about the spine axis. Seen from the side, the shoulder
  // line swings out of the camera axis by sin(twist) along the axis normal,
  // so the two shoulders separate exactly as much as the ribcage turns.
  const chest: Vec2 = [shoulder[0] - spine[0], shoulder[1] - spine[1]]
  const chestLength = Math.hypot(chest[0], chest[1]) || 1
  const axis: Vec2 = [chest[0] / chestLength, chest[1] / chestLength]
  const swing = MANNEQUIN.shoulderHalf * Math.sin(toRadians(pose.twist))
  const ribs = {
    L: [shoulder[0] + axis[1] * swing, shoulder[1] - axis[0] * swing] as Vec2,
    R: [shoulder[0] - axis[1] * swing, shoulder[1] + axis[0] * swing] as Vec2,
  }
  // The shoulder blades slide around the ribcage, moving the joints toward the
  // front of the body (protraction) or behind it (retraction).
  const reach: Vec2 = [-axis[1] * pose.scapula, axis[0] * pose.scapula]
  const shoulders = {
    L: [ribs.L[0] + reach[0], ribs.L[1] + reach[1]] as Vec2,
    R: [ribs.R[0] + reach[0], ribs.R[1] + reach[1]] as Vec2,
  }

  // The head turns with the ribcage, so it drifts off the spine axis by a
  // fraction of the shoulder swing rather than staying rigidly centered.
  const head: Vec2 = [
    shoulder[0] - MANNEQUIN.headOffset * Math.sin(chestWorld) + axis[1] * swing * 0.5,
    shoulder[1] + MANNEQUIN.headOffset * Math.cos(chestWorld) - axis[0] * swing * 0.5,
  ]

  // The hips turn only as far as both legs do: one leg opening leaves them still.
  const hipRoll = toRadians(Math.min(pose.legRoll.L, pose.legRoll.R))

  const sides = { L: undefined as unknown as SideSkeleton, R: undefined as unknown as SideSkeleton }
  for (const side of ['L', 'R'] as const) {
    const hand = pose.hands ? pose.hands[side] : null
    const [armAngle, elbowAngle] = hand
      ? solveTwoBone(shoulders[side], hand, MANNEQUIN.upperArm, MANNEQUIN.forearm, pose.armBend)
      : [toRadians(pose.armAngle[side]), toRadians(pose.elbowAngle[side])]
    const elbow = offset(shoulders[side], armAngle, MANNEQUIN.upperArm)
    const wrist = offset(elbow, armAngle + elbowAngle, MANNEQUIN.forearm)

    const pitch = pose.wrist[side]
    let handTip: Vec2
    if (pitch === 'follow') {
      handTip = offset(wrist, armAngle + elbowAngle, MANNEQUIN.hand)
      // Seen from the side or front, the second axis is height.
      if (animation.view !== 'top' && handTip[1] < HAND_FLOOR) {
        handTip = flatOnFloor(wrist, handTip)
      }
    } else {
      handTip = [
        wrist[0] - MANNEQUIN.hand * Math.cos(toRadians(pitch)),
        wrist[1] - MANNEQUIN.hand * Math.sin(toRadians(pitch)),
      ]
    }

    const foot = pose.feet ? pose.feet[side] : null
    const [thighAngle, kneeAngle] = foot
      ? solveTwoBone(pose.hip, foot, MANNEQUIN.thigh, MANNEQUIN.shin, pose.legBend)
      : [toRadians(pose.thighAngle), toRadians(pose.kneeAngle)]
    const knee = offset(pose.hip, thighAngle, MANNEQUIN.thigh)
    const ankle = offset(knee, thighAngle + kneeAngle, MANNEQUIN.shin)

    const footPitch = pose.foot[side]
    const footWorld = footPitch === 'follow' ? thighAngle + kneeAngle : toRadians(footPitch)
    const footTip: Vec2 = [
      ankle[0] - 0.16 * Math.cos(footWorld),
      ankle[1] - 0.16 * Math.sin(footWorld),
    ]

    // Rolling about the spine shortens the sideways reach seen from above, and
    // turns the hips from stacked to side by side.
    const roll = toRadians(pose.legRoll[side])
    const apart = (side === 'L' ? 1 : -1) * HIP_HALF * Math.sin(hipRoll)
    const rolled = (point: Vec2): Vec2 =>
      pose.legRoll[side] === 0
        ? point
        : [point[0], pose.hip[1] + (point[1] - pose.hip[1]) * Math.cos(roll) + apart]

    sides[side] = {
      elbow,
      wrist,
      handTip,
      knee: rolled(knee),
      ankle: rolled(ankle),
      footTip: rolled(footTip),
    }
  }

  const bar = animation.barInHands ? sides.L.wrist : pose.bar
  return { hip: pose.hip, spine, shoulder, ribs, shoulders, head, sides, bar, ball: pose.ball }
}

/** How far the sole line sits below a flat foot's ankle. The outline is stroked
 * with a round edge, which adds the rest of the standing ankle height. */
const SOLE_DEPTH = 0.075
const HEEL_LENGTH = 0.04

/**
 * Outline of a foot in the side view: ankle, instep, toe, sole and heel.
 *
 * The sole is on the side of the foot facing away from the knee. A pointed foot
 * lines up with the shin and has no such side, so the depth fades out instead of
 * flipping.
 */
export function footOutline({ knee, ankle, footTip }: SideSkeleton): Vec2[] {
  const length = Math.hypot(footTip[0] - ankle[0], footTip[1] - ankle[1]) || 1
  const along: Vec2 = [(footTip[0] - ankle[0]) / length, (footTip[1] - ankle[1]) / length]
  const shin = Math.hypot(knee[0] - ankle[0], knee[1] - ankle[1]) || 1
  // Sine of the angle from the shin to the foot; full depth from 30 degrees on.
  const turn = ((knee[0] - ankle[0]) * along[1] - (knee[1] - ankle[1]) * along[0]) / shin
  const facing = clamp(turn / 0.5)
  const down: Vec2 = [-along[1] * facing, along[0] * facing]
  const at = (from: Vec2, forward: number, depth: number): Vec2 => [
    from[0] + along[0] * forward + down[0] * depth,
    from[1] + along[1] * forward + down[1] * depth,
  ]
  return [
    ankle,
    at(footTip, 0, SOLE_DEPTH * 0.55),
    at(footTip, 0, SOLE_DEPTH),
    at(ankle, -HEEL_LENGTH, SOLE_DEPTH),
    at(ankle, -HEEL_LENGTH * 0.75, 0),
  ]
}

export type FrontSideSkeleton = {
  /** Root of the arm on the shoulder line. */
  armRoot: Vec2
  elbow: Vec2
  wrist: Vec2
  /** End of the hand, continuing the forearm in the front plane. */
  handTip: Vec2
  knee: Vec2
  ankle: Vec2
}

/** Points are [lateral, up] in meters, seen from the front. */
export type FrontSkeleton = {
  hip: Vec2
  shoulder: Vec2
  head: Vec2
  sides: { L: FrontSideSkeleton; R: FrontSideSkeleton }
}

/** Project a limb into the front plane given its sagittal angle and abduction. */
function projectFront(
  joint: Vec2,
  angle: number,
  abduct: number,
  length: number,
  sx: number,
): Vec2 {
  const theta = -sx * toRadians(abduct)
  const reach = length * Math.cos(angle)
  return [joint[0] - reach * Math.sin(theta), joint[1] - reach * Math.cos(theta)]
}

/** Joint positions for a loop time, seen from the front. The torso can lean
 * sideways (`leanSide`) and each limb abducts on its own, so asymmetrical poses
 * like a side plank can be drawn. */
export function frontSkeletonAt(animation: ExerciseAnimation, t: number): FrontSkeleton {
  const pose = poseAt(animation, t)
  const side = skeletonAt(animation, t)
  const angleOf = (from: Vec2, to: Vec2) => Math.atan2(to[0] - from[0], -(to[1] - from[1]))

  const hip: Vec2 = [pose.hipSide, side.hip[1]]
  const lean = toRadians(pose.leanSide)
  // A turned chest shows less of its shoulder line from the front.
  const facing = Math.cos(toRadians(pose.twist))
  const torso = Math.hypot(side.shoulder[0] - side.hip[0], side.shoulder[1] - side.hip[1])
  const axis: Vec2 = [-Math.sin(lean), Math.cos(lean)]
  const across: Vec2 = [Math.cos(lean), Math.sin(lean)]
  const shoulder: Vec2 = [hip[0] + axis[0] * torso, hip[1] + axis[1] * torso]
  const head: Vec2 = [shoulder[0] + axis[0] * 0.16, shoulder[1] + axis[1] * 0.16]

  const sides = {
    L: undefined as unknown as FrontSideSkeleton,
    R: undefined as unknown as FrontSideSkeleton,
  }
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1
    const limb = side.sides[s]

    const armRoot: Vec2 = [
      shoulder[0] + across[0] * 0.2 * facing * sx,
      shoulder[1] + across[1] * 0.2 * facing * sx + pose.shrug,
    ]
    let elbow: Vec2
    let wrist: Vec2
    const target = pose.frontHands?.[s]
    if (target) {
      const [upper, bend] = solveTwoBone(
        armRoot,
        target,
        MANNEQUIN.upperArm,
        MANNEQUIN.forearm,
        -sx,
      )
      elbow = offset(armRoot, upper, MANNEQUIN.upperArm)
      wrist = offset(elbow, upper + bend, MANNEQUIN.forearm)
    } else {
      const armAngle = angleOf(side.shoulders[s], limb.elbow)
      const elbowWorld = angleOf(limb.elbow, limb.wrist)
      elbow = projectFront(armRoot, armAngle, pose.armAbduct[s], MANNEQUIN.upperArm, sx)
      wrist = projectFront(elbow, elbowWorld, pose.armAbduct[s], MANNEQUIN.forearm, sx)
    }
    const handScale = MANNEQUIN.hand / MANNEQUIN.forearm
    const handTip: Vec2 = [
      wrist[0] + (wrist[0] - elbow[0]) * handScale,
      wrist[1] + (wrist[1] - elbow[1]) * handScale,
    ]

    const hipJoint: Vec2 = [hip[0] + 0.11 * sx, hip[1]]
    let knee: Vec2
    let ankle: Vec2
    const step = pose.frontFeet?.[s]
    if (step) {
      const [upper, bend] = solveTwoBone(hipJoint, step, MANNEQUIN.thigh, MANNEQUIN.shin, sx)
      knee = offset(hipJoint, upper, MANNEQUIN.thigh)
      ankle = offset(knee, upper + bend, MANNEQUIN.shin)
    } else {
      const thighAngle = angleOf(side.hip, limb.knee)
      const kneeWorld = angleOf(limb.knee, limb.ankle)
      knee = projectFront(hipJoint, thighAngle, pose.legAbduct[s], MANNEQUIN.thigh, sx)
      ankle = projectFront(knee, kneeWorld, pose.legAbduct[s], MANNEQUIN.shin, sx)
    }

    sides[s] = { armRoot, elbow, wrist, handTip, knee, ankle }
  }

  return { hip, shoulder, head, sides }
}

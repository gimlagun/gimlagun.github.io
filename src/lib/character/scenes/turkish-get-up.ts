import { cross, unit, type Turn, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { kettlebell } from '../equipment/weights'
import type { Key, Movement } from '../perform'
import { layers, palm } from '../overhead'
import { authored, type CharacterScene } from '../scene'

// Turkish get-up. The figure faces +x, so its right side is nearest to the viewer. The left hand
// holds the weight; the right hand and then the right knee carry the body. Down is up in reverse.

/** Where the support hand and the front foot stay planted. */
const HAND: V3 = [-0.16, -0.42, 0.045]
const FRONT: V3 = [0.42, 0.13, 0.085]

const turn = (pitch: number, roll = 0, twist = 0): Turn => ({ yaw: 180, pitch, roll, twist })
const UP: V3 = [0, 0, 1]
type Step = {
  t: number
  hip: V3
  pelvis: Turn
  chest: Turn
  face: Turn
  hand: V3
  elbow: V3
  foot: V3
  toe: V3
  top: V3
  knee: V3
  front: V3
}
const steps: Step[] = [
  // Flat on the back, front foot planted, the free arm out on the floor.
  {
    t: 0.02,
    hip: [0, 0, 0.11],
    pelvis: turn(-90),
    chest: turn(-88),
    face: turn(-88),
    hand: HAND,
    elbow: [-0.6, -1, -0.12],
    foot: [0.8, -0.17, 0.09],
    toe: [0.25, 0, 1],
    top: [-1, 0, 0.2],
    knee: UP,
    front: [0.2, 0, 1],
  },
  // Roll to the elbow.
  {
    t: 0.08,
    hip: [0, 0, 0.12],
    pelvis: turn(-80, 0, -12),
    chest: turn(-60, -4, -34),
    face: turn(-80),
    hand: HAND,
    elbow: [-0.9, -0.6, -0.42],
    foot: [0.8, -0.17, 0.09],
    toe: [0.25, 0, 1],
    top: [-1, 0, 0.2],
    knee: UP,
    front: [0.2, 0, 1],
  },
  // Press up to the hand.
  {
    t: 0.14,
    hip: [0, 0, 0.14],
    pelvis: turn(-55, 0, -12),
    chest: turn(-36, -8, -32),
    face: turn(-75),
    hand: HAND,
    elbow: [-1, -0.2, 0],
    foot: [0.8, -0.17, 0.09],
    toe: [0.25, 0, 1],
    top: [-1, 0, 0.2],
    knee: UP,
    front: [0.3, 0, 1],
  },
  // Bridge: the hips leave the floor.
  {
    t: 0.185,
    hip: [0.06, -0.02, 0.33],
    pelvis: turn(-62, -10, -20),
    chest: turn(-52, -14, -36),
    face: turn(-80),
    hand: HAND,
    elbow: [-1, -0.2, 0],
    foot: [0.78, -0.17, 0.09],
    toe: [0.25, 0, 1],
    top: [-1, 0, 0.2],
    knee: UP,
    front: [0.5, 0, 1],
  },
  // Sweep: the back leg folds and passes under the hips.
  {
    t: 0.24,
    hip: [0.02, 0, 0.42],
    pelvis: turn(-40, -28, -12),
    chest: turn(-36, -46, -20),
    face: turn(-80, -20),
    hand: HAND,
    elbow: [-1, -0.2, 0],
    foot: [0.3, -0.16, 0.16],
    toe: [1, 0, 0],
    top: UP,
    knee: [0.8, -0.5, 0.3],
    front: [0.7, 0, 1],
  },
  // Knee down under the hips, tipped sideways over the planted hand.
  {
    t: 0.315,
    hip: [0, -0.01, 0.503],
    pelvis: turn(-12, -30),
    chest: turn(-18, -78),
    face: turn(-70, -40),
    hand: HAND,
    elbow: [-1, -0.2, 0],
    foot: [-0.41, -0.1, 0.17],
    toe: [0.4, 0, -1],
    top: [1, 0, 0.3],
    knee: [1, 0, -1],
    front: [1, 0, 0.6],
  },
  // Upright: half-kneeling.
  {
    t: 0.395,
    hip: [0, 0, 0.48],
    pelvis: turn(0),
    chest: turn(0),
    face: turn(-14),
    hand: [0.06, -0.3, 0.5],
    elbow: [-1, -0.5, 0],
    foot: [-0.41, -0.1, 0.17],
    toe: [0.4, 0, -1],
    top: [1, 0, 0.3],
    knee: [1, 0, -1],
    front: [1, 0, 0.3],
  },
  // Drive up off the front foot.
  {
    t: 0.44,
    hip: [0.24, 0, 0.72],
    pelvis: turn(8),
    chest: turn(4),
    face: turn(0),
    hand: [0.24, -0.3, 0.68],
    elbow: [-1, -0.4, 0],
    foot: [-0.12, -0.11, 0.2],
    toe: [0.7, 0, -0.8],
    top: [1, 0, 0.6],
    knee: [1, 0, -0.2],
    front: [1, 0, 0.1],
  },
  // Stand, feet together.
  {
    t: 0.48,
    hip: [0.41, 0, 0.912],
    pelvis: turn(0),
    chest: turn(0),
    face: turn(0),
    hand: [0.4, -0.26, 0.84],
    elbow: [-1, -0.3, 0],
    foot: [0.4, -0.12, 0.085],
    toe: [1, -0.1, 0],
    top: UP,
    knee: [1, 0, 0],
    front: [1, 0, 0],
  },
]
const key = (s: Step, t: number): Key => ({
  t,
  hip: s.hip,
  pelvis: s.pelvis,
  chest: s.chest,
  face: s.face,
  hands: { L: [0, 0, 0], R: s.hand },
  elbows: { L: [-1, 0.4, 0], R: s.elbow },
  feet: { L: FRONT, R: s.foot },
  toes: { L: [1, 0.12, 0], R: s.toe },
  instep: { L: UP, R: s.top },
  knees: { L: s.front, R: s.knee },
})
const movement: Movement = {
  overhead: 'L',
  fingers: [-0.3, -1, 0],
  // Lying still from 0.98 to 0.02, standing from 0.48 to 0.52.
  keys: [...steps.map((s) => key(s, s.t)), ...steps.map((s) => key(s, 1 - s.t)).reverse()],
}

const camera = { yaw: -26, pitch: 12 }
const { inHand } = layers(camera)
const lifted = authored(movement, { camera, still: 0.395, reps: 1, shows: 'left' })
/** From the grip to the bell, which rests on the back of the forearm: on the side of the head while
 * she lies, and behind the arm when she stands. */
const REST = unit([-0.85, 0.35, -0.45])
const ACROSS = unit(cross(REST, UP))

export const scene: CharacterScene = {
  ...lifted,
  body: (t) => {
    const body = lifted.body(t)
    const weight = kettlebell(palm(body, 'L'), REST, ACROSS)
    return {
      ...body,
      gear: weight.map((item) => ({ ...inHand(body, 'L', item), name: 'kettlebell' })),
    }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'handR', from: 0.685, to: 0.315 },
    { point: 'kneeR', from: 0.32, to: 0.395 },
    { point: 'kneeR', from: 0.605, to: 0.68 },
  ],
  holds: [{ hand: 'L', what: 'kettlebell' }],
}

import { add, frameOf, HIP, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { layers, palm } from '../overhead'
import { feet, flat, kneesOver, spine, spot, turned, type Pose } from '../poses'
import { armAlong, armInSpace, dumbbellsAcross, liftedAside, raisedBy } from '../raises'
import { authored } from '../scene'

// Facing the viewer, the right hand on a post beside the feet and the whole body leaning out to the left on
// that straight arm. The dumbbell hangs straight down, clear of the leg, and goes up to shoulder height.
const camera = { yaw: 14, pitch: 7 }
const LEAN = 21
const both = {
  L: flat(spot('L', -0.1, { out: 0.05 })),
  R: flat(spot('R', -0.1, { out: 0.05 })),
}
// The hips tilt less than the legs, or the outer knee would have to bend.
const [pelvis, chest] = [{ roll: LEAN / 2 }, { roll: LEAN }]
const LEG = 0.828
const aside = Math.sin((LEAN * Math.PI) / 180) * LEG
const { l } = frameOf(pelvis)
const reach = (k: 'L' | 'R') => {
  const root = add([0, -aside, 0], l, k === 'L' ? HIP : -HIP)
  const { ankle } = both[k]
  return ankle[2] + Math.sqrt(LEG ** 2 - (root[1] - ankle[1]) ** 2) - root[2]
}
const hip: V3 = [0, -aside, Math.min(reach('L'), reach('R'))]
const neck = add(hip, spine(pelvis, chest))
const support = armInSpace(neck, chest, 'R', armAlong([0, 1, -0.16], [0, 1, -0.1]))

/** A fixed post from the floor up. The piece in the fist lies just behind it. */
const { inHand } = layers(camera)
function post(body: Pick<Body, 'arms'>): Gear[] {
  const [x, y, z] = palm(body, 'R')
  const piece = (from: number, to: number): Gear => ({
    kind: 'rod',
    a: [x, y, from],
    b: [x, y, to],
    r: 0.026,
    name: 'post',
  })
  const [low, high] = [z - 0.07, z + 0.07]
  return [
    piece(0, low / 2),
    piece(low / 2, low),
    inHand(body, 'R', piece(low, high)),
    piece(high, 1.9),
  ]
}

export const scene = authored(
  {
    grips: true,
    keys: dense(36, (t) => {
      const arm = armInSpace(neck, chest, 'L', liftedAside(2 + 88 * raisedBy(t), { soft: 15 }))
      const pose: Pose = {
        hip,
        pelvis,
        chest,
        face: { roll: LEAN * 0.7 },
        ...feet(both),
        knees: kneesOver(hip, pelvis, both),
        hands: { L: arm.hand, R: support.hand },
        elbows: { L: arm.elbow, R: [0.3, 0, -1] },
      }
      return turned(pose, 90)
    }),
    gear: (body) => [...post(body), ...dumbbellsAcross(camera, [0, -1, 0], ['L'])(body)],
  },
  { camera, still: 0.38, reps: 1, shows: 'left' },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'post' },
  ],
}

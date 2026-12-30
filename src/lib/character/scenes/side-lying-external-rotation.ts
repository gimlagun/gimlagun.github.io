import type { SceneChecks } from '../checks/types'
import { add, frameOf, lerp, RAD, type Gear, type V3 } from '../body'
import { dense } from '../keys'
import { heldDumbbell } from '../overhead'
import { onSide, spine } from '../poses'
import { armAlong, raisedBy } from '../raises'
import { authored } from '../scene'

// On the right side, facing the viewer, knees bent. The left upper arm rests on a rolled towel along the ribs,
// and the forearm turns about it: from in front of the belly to a little over the elbow.
const [DOWN, UP] = [-45, 32]
const camera = { yaw: 14, pitch: 20 }
const lying = onSide()
const chest = frameOf(lying.chest)
const neck = add(lying.hip, spine(lying.pelvis, lying.chest))
/** From forward, left and up of the chest to space. */
const onChest = ([forward, left, up]: readonly [number, number, number]): V3 =>
  add(add(add([0, 0, 0], chest.f, forward), chest.l, left), chest.u, up)

export const scene = authored(
  {
    grips: true,
    keys: dense(36, (t) => {
      const angle = (DOWN + (UP - DOWN) * raisedBy(t)) * RAD
      const arm = armAlong([0.1, 0.19, -1], [Math.cos(angle), Math.sin(angle), 0])
      return {
        ...lying,
        hands: { L: add(neck, onChest(arm.hand)), R: lying.hands.R },
        elbows: {
          L: onChest([-arm.elbow[0], -arm.elbow[1], arm.elbow[2]]),
          R: [-0.7, -1, -0.12] as V3,
        },
        feet: { L: [0.56, -0.02, 0.15], R: [0.56, -0.02, 0.05] },
        toes: { L: [0.35, -1, 0], R: [0.35, -1, 0] },
        knees: [0, -1, 0],
        instep: [-1, 0, 0],
      }
    }),
    gear: (body): Gear[] => {
      const { root, mid } = body.arms.L
      const under = add(lerp(root, mid, 0.8), chest.l, -0.056)
      return [
        ...heldDumbbell(camera, body, 'L', chest.u),
        {
          kind: 'rod',
          a: add(under, chest.f, -0.05),
          b: add(under, chest.f, 0.05),
          r: 0.026,
          tone: 'light',
          name: 'towel',
        },
      ]
    },
  },
  { camera, still: 0.45, reps: 1, shows: 'left' },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'elbowL', on: 'towel' },
    { point: 'ankleR' },
    { point: 'ankleL', on: 'shoeR' },
  ],
  holds: [{ hand: 'L', what: 'dumbbellL' }],
  // Soft, and pressed between the arm and the ribs.
  touching: [{ parts: ['torso', 'towel'], upTo: 5 }],
}

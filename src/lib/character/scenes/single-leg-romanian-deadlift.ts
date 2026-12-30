import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import type { Foot, Pose } from '../poses'
import { dumbbells, feet, flat, kneesOver, spot } from '../poses'
import { authored } from '../scene'

// On the left leg, nearest to the viewer, with the dumbbell in the right hand. The right leg goes up
// behind as the chest goes down, in one line with it, and the hips stay square to the floor.
const standing = flat(spot('L', -0.1, { out: 0.05, toesOut: 3 }))
const hinge = (down: number): Pose => {
  const turn = { pitch: 80 * down }
  const { f, u } = frameOf(turn)
  const x = 0.01 + 0.19 * down
  // A soft standing knee: from hip to ankle.
  const leg = 0.82 - 0.03 * down
  const hip: V3 = [x, 0, 0.085 + Math.sqrt(leg ** 2 - x ** 2)]
  const neck = add(hip, u, 0.46)
  const free = frameOf({ pitch: 2 + 76 * down })
  const ankle = add([hip[0], 0.1, hip[2]], free.u, -0.78 - 0.045 * down)
  const lifted: Foot = { at: ankle, toes: free.f, instep: free.u, heel: 0, ankle }
  const on = { L: standing, R: lifted }
  // The free hand rests on the hip.
  const rest = add(add(add(neck, f, 0.01), u, -0.34), [0, -0.2, 0])
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: 60 * down },
    ...feet(on),
    knees: { L: kneesOver(hip, turn, on).L, R: free.f },
    hands: { L: rest, R: [-0.16 - 0.01 * down, 0.2, neck[2] - 0.56] },
    elbows: { L: add([0, -1, 0], f, -0.7), R: [1, 0.3, 0] },
  }
}
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) =>
    hinge(
      ease(
        [
          [0, 0],
          [0.47, 1],
          [0.55, 1],
          [0.95, 0],
        ],
        t,
      ),
    ),
  ),
  gear: (body) => dumbbells([0, 1, 0])(body).filter(({ name }) => name === 'dumbbellR'),
}

export const scene = authored(movement, {
  camera: { yaw: 30, pitch: 8 },
  still: 0.5,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'handL', on: 'torso' }],
  holds: [{ hand: 'R', what: 'dumbbellR' }],
}

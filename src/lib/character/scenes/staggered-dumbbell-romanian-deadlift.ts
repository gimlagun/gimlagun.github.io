import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import type { Pose } from '../poses'
import { dumbbells, feet, flat, kneesOver, onToes, spot } from '../poses'
import { authored } from '../scene'

// The left leg, nearest to the viewer, works. The right foot stands half a step behind on its toes,
// only for balance, so the hips stay over the front foot.
const front = flat(spot('L', -0.1, { out: 0.1 }))
const back = onToes(spot('R', 0.2, { out: 0.12 }), 48)
const hinge = (down: number): Pose => {
  const lean = 68 * down
  const turn = { pitch: lean }
  const { u } = frameOf(turn)
  const shoulders = 0.015 - 0.18 * down
  const weights = -0.15 + 0.03 * down
  // A soft front knee: from hip to ankle.
  const leg = 0.82 - 0.03 * down
  const x = shoulders - 0.46 * u[0]
  const hip: V3 = [x, 0, 0.085 + Math.sqrt(leg ** 2 - x ** 2)]
  const neck = add(hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [weights, y, neck[2] - 0.56]
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: lean * 0.7 },
    ...feet({ L: front, R: back }),
    knees: kneesOver(hip, turn, { L: front, R: back }),
    hands: { L: hand(-0.205), R: hand(0.195) },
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
  gear: dumbbells([0, 1, 0]),
}

export const scene = authored(movement, {
  camera: { yaw: 30, pitch: 8 },
  still: 0.5,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'ballR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}

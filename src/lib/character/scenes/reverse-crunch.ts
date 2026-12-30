import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, RAD, sub, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { levelBench } from '../equipment/furniture'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { lyingSides, spine, type Pose } from '../poses'
import { authored } from '../scene'

// On the back on a bench, hands on its edges beside the head. The pelvis rolls up from the bench while
// the chest stays down; the knees keep their bend and only come along toward the chest.
const NECK: V3 = [-0.495, 0, 0.555]

/** A direction in the side view: 0 is toward the feet, 90 up, 180 toward the head. */
const way = (angle: number): V3 => [Math.cos(angle * RAD), 0, Math.sin(angle * RAD)]

function curled(up: number): Pose {
  const chest = { yaw: 180, pitch: -90 }
  const pelvis = { yaw: 180, pitch: -93 - 57 * up }
  const hip = sub(NECK, spine(pelvis, chest))
  const thigh = 90 + 62 * up
  const shin = thigh - 94
  const ankle = add(add(hip, way(thigh), MANNEQUIN.thigh), way(shin), MANNEQUIN.shin)
  const toes = way(shin + 40)
  return {
    hip,
    pelvis,
    chest,
    face: { yaw: 180, pitch: -74 },
    // The far hand is a little higher: under the edge, the bench would be painted over the thighs too.
    hands: { L: [-0.8, 0.135, 0.485], R: [-0.8, -0.17, 0.44] },
    elbows: lyingSides((side): V3 => [0, side * 1, 0.35]),
    feet: lyingSides((side) => add(ankle, [0, side * HIP, 0])),
    toes: { L: toes, R: toes },
    instep: way(shin + 130),
    knees: way(thigh + 60),
  }
}

const movement: Movement = {
  grips: true,
  gear: () => levelBench(-0.92, 0.16),
  // Up in a second, a short stop, and down slowly.
  keys: dense(42, (t) =>
    curled(
      ease(
        [
          [0.02, 0],
          [0.33, 1],
          [0.42, 1],
          [0.96, 0],
        ],
        t,
      ),
    ),
  ),
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 14 }, still: 0.38, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'head', on: 'bench' },
    { point: 'handL', on: 'bench' },
    { point: 'handR', on: 'bench' },
    { point: 'hip', on: 'bench', from: 0.97, to: 0.01 },
  ],
  holds: [
    { hand: 'L', what: 'bench' },
    { hand: 'R', what: 'bench' },
  ],
}

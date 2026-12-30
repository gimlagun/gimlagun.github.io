import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, bendToes, HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { equipped, feet, onToes, sides, spot } from '../poses'
import type { CharacterScene } from '../scene'

// The balls of the feet stay on the edge of the platform. The heels sink below it, rise as high as they go
// and stop there; the thighs lift the pad, with the hands resting on it.
const STEP = 0.115
const hip: V3 = [0, 0, 0.61]
const upright = { pitch: 4 }
const lifted = (t: number) =>
  ease(
    [
      [0.04, 0],
      [0.38, 1],
      [0.52, 1],
      [0.94, 0],
    ],
    t,
  )

const raising = equipped(
  'seated-calf-raise',
  {
    keys: dense(36, (t) => {
      const heel = -16 + 56 * lifted(t)
      const on = sides((_, k) => onToes(spot(k, -0.555, { z: STEP, out: 0.11, toesOut: 2 }), heel))
      const root = add(hip, [0, HIP, 0])
      const { mid } = bend(root, on.R.ankle, MANNEQUIN.thigh, MANNEQUIN.shin, [-1, 0, 1])
      return {
        hip,
        pelvis: upright,
        chest: upright,
        ...feet(on),
        knees: [-1, 0, 1],
        hands: sides((side) => [mid[0] + 0.13, side * 0.15, mid[2] + 0.198]),
        elbows: sides((side) => [0.9, side * 0.6, -0.5]),
      }
    }),
  },
  { camera: { yaw: 34, pitch: 9 }, still: 0.45, reps: 1 },
)
export const scene: CharacterScene = {
  ...raising,
  body: (t) => {
    const body = raising.body(t)
    const { L, R } = body.legs
    // The toes stay on the platform while the heels are up.
    const legs = {
      L: { ...L, shoe: bendToes(L.shoe, STEP) },
      R: { ...R, shoe: bendToes(R.shoe, STEP) },
    }
    return { ...body, legs }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'bench' },
    { point: 'ballL', on: 'box' },
    { point: 'ballR', on: 'box' },
  ],
  holds: [
    { hand: 'L', what: 'calfRaise', slides: true },
    { hand: 'R', what: 'calfRaise', slides: true },
  ],
}

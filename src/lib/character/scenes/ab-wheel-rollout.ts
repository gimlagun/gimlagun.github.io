import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, lerp, PAINT, SHOULDER, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { mat, MAT } from '../equipment/furniture'
import { ease } from '../keys'
import { perform } from '../perform'
import { besideArm, feet, onLaces, sides, spine } from '../poses'
import type { CharacterScene } from '../scene'

const CAMERA = { yaw: 28, pitch: 11 }
const WHEEL = 0.09
/** From the middle to each wrist, and how far the wrist is over the handle. */
const [WIDE, PALM] = [0.15, 0.034]
const ARM = Math.sqrt(0.5385 ** 2 - (SHOULDER - WIDE) ** 2)
const KNEE: V3 = [0, 0, MAT + PAINT.thigh[1]]
const on = sides((side) => onLaces({ ball: [0.53, side * 0.09, MAT], toward: 180 }))
const wide = { ...mat, min: [-0.14, -0.27, 0], max: [0.66, 0.27, MAT] } as Gear

/** Slowly out, a moment there, and back. Hips and arms move all the time, together. */
const rolled = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.55, 1],
      [0.62, 1],
      [0.95, 0],
    ],
    t,
  )

/** `out` is 0 with the hips over the knees and the wheel under the shoulders. */
function placed(out: number) {
  const thigh = 64 * out
  const hip = add(KNEE, frameOf({ pitch: thigh }).u, MANNEQUIN.thigh)
  // Slightly round all the way: the pelvis is tucked under and the chest a little lower than its line.
  const line = 65.5 + 12.5 * out
  const [pelvis, chest] = [{ pitch: line - 7 }, { pitch: line + 7 }]
  const neck = add(hip, spine(pelvis, chest))
  const down = neck[2] - WHEEL - PALM
  const handle: V3 = [neck[0] - Math.sqrt(Math.max(0, ARM ** 2 - down ** 2)), 0, WHEEL]
  return { hip, pelvis, chest, handle }
}
const start = placed(0).handle[0]

/** The wheel with four marks on each side, which show how it turns: as far as it rolls. */
function wheel(x: number, { arms }: Body): Gear[] {
  const at = (y: number): V3 => [x, y, WHEEL]
  const turn = (start - x) / WHEEL
  const named = { name: 'wheel' }
  const marks = [0, 1, 2, 3].map((k): Gear => {
    const angle = turn + (k * Math.PI) / 2
    const spot: V3 = [x - 0.062 * Math.sin(angle), -0.026, WHEEL + 0.062 * Math.cos(angle)]
    return { ...named, kind: 'rod', a: spot, b: spot, r: 0.012, tone: 'light', back: -0.03 }
  })
  const handle = (a: number, b: number) => ({ kind: 'rod', a: at(a), b: at(b), r: 0.014 }) as const
  return [
    { ...besideArm(handle(-0.2, -0.025), arms.L, CAMERA), ...named },
    { ...besideArm(handle(0.025, 0.2), arms.R, CAMERA), ...named },
    { ...named, kind: 'disc', at: at(0), axis: [0, 1, 0], r: WHEEL, thick: 0.05 },
    ...marks,
  ]
}

export const scene: CharacterScene = {
  body: (t) => {
    const { hip, pelvis, chest, handle } = placed(rolled(t))
    const body = perform(
      {
        keys: [
          {
            t: 0,
            hip,
            pelvis,
            chest,
            face: { pitch: chest.pitch - 12 },
            hands: sides((side): V3 => [handle[0], side * WIDE, WHEEL + PALM]),
            elbows: sides((side): V3 => [0.4, side, 0]),
            ...feet(on),
            knees: [-1, 0, -1],
          },
        ],
      },
      0,
    )
    // Fingers closed over the handle.
    const arms = sides((_, k) => {
      const arm = body.arms[k]
      const front: V3 = [handle[0] - 0.02, arm.end[1], WHEEL - 0.005]
      return { ...arm, tip: lerp(arm.end, front, 1.5) }
    })
    const now = { ...body, arms }
    return { ...now, gear: [wide, ...wheel(handle[0], now)] }
  },
  camera: CAMERA,
  still: 0.58,
  reps: 1,
}

export const checks: SceneChecks = {
  planted: [
    { point: 'kneeL', on: 'mat' },
    { point: 'kneeR', on: 'mat' },
    { point: 'ankleL', on: 'mat' },
    { point: 'ankleR', on: 'mat' },
  ],
  holds: holding('wheel').map((hold) => ({ ...hold, slides: true })),
}

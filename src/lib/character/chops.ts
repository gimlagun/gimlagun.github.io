// The wood chop, against a cable or a band: side-on to a high anchor on the right, the hands go from beside it
// to the opposite hip while the hips and the ribs turn. The arms stay long. Facing the viewer.
import { add, frameOf, SHOULDER, sub, type Side, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import { dense, ease } from './keys'
import type { Key, Movement } from './perform'
import { spine } from './poses'
import { solve } from './rows'
import { authored } from './scene'

type Place = {
  /** Degrees that the arms point up, straight ahead of the chest. */
  up: number
  chest: number
  pelvis: number
  hip: V3
  pitch: number
  pivot: number
}
const PLACES: [Place, Place, Place] = [
  {
    up: 36,
    chest: 38,
    pelvis: 68,
    hip: [-0.07, 0, 0.86],
    pitch: -2,
    pivot: 0,
  },
  {
    up: -11,
    chest: 88,
    pelvis: 88,
    hip: [0, 0, 0.83],
    pitch: 8,
    pivot: 0.2,
  },
  {
    up: -51,
    chest: 139,
    pelvis: 112,
    hip: [0.08, 0, 0.78],
    pitch: 20,
    pivot: 1,
  },
]
/** From one place to the next: 0 is beside the pulley, 0.5 past the chest and 1 at the far hip. */
const chop = (way: number): Omit<Key, 't'> => {
  const share = [(1 - way) * (1 - 2 * way), 4 * way * (1 - way), way * (2 * way - 1)] as const
  const mix = (get: (place: Place) => number) =>
    PLACES.reduce((sum, place, i) => sum + get(place) * (share[i] ?? 0), 0)
  const point = (get: (place: Place) => V3): V3 => [
    mix((p) => get(p)[0]),
    mix((p) => get(p)[1]),
    mix((p) => get(p)[2]),
  ]
  const [hip, pitch, pivot] = [point((p) => p.hip), mix((p) => p.pitch), mix((p) => p.pivot)]
  const pelvis = { yaw: mix((p) => p.pelvis), pitch: pitch * 0.5 }
  const chest = { yaw: mix((p) => p.chest), pitch }
  const neck = add(hip, spine(pelvis, chest))
  const { l } = frameOf(chest)
  const toward = frameOf({ yaw: chest.yaw, pitch: -mix((p) => p.up) }).f
  const hands = (reach: number): Record<Side, V3> => {
    const middle = add(neck, toward, reach)
    return { L: add(middle, l, 0.045), R: add(middle, l, -0.045) }
  }
  const farthest = (reach: number) => {
    const { L, R } = hands(reach)
    const [left, right] = [add(neck, l, SHOULDER), add(neck, l, -SHOULDER)]
    return Math.max(Math.hypot(...sub(L, left)), Math.hypot(...sub(R, right)))
  }
  return {
    hip,
    pelvis,
    chest,
    hands: hands(solve(0.2, 0.7, (reach) => farthest(reach) - 0.528)),
    feet: { L: [0.3, 0, 0.085], R: [-0.34, -0.09, 0] },
    heels: { R: pivot * 45 },
    toes: { L: [0.35 - pivot * 0.1, -1, 0], R: [-0.45 + pivot * 1.1, -1, 0] },
    knees: [0, -1, 0.1],
  }
}
/** The whole chop, for loops of 72 frames, with what the hands pull. */
export const chopping = (gear: Movement['gear']) =>
  authored(
    {
      grips: true,
      onBall: ['R'],
      keys: dense(36, (t) =>
        chop(
          ease(
            [
              [0.02, 0],
              [0.42, 1],
              [0.53, 1],
              [0.98, 0],
            ],
            t,
          ),
        ),
      ),
      gear,
    },
    { camera: { yaw: 10, pitch: 8 }, still: 0, reps: 1, shows: 'right' },
  )

export const CHOP_CHECKS: SceneChecks = {
  planted: [{ point: 'ankleL' }, { point: 'ballR' }],
  holds: [
    { hand: 'L', what: 'handle' },
    { hand: 'R', what: 'handle' },
  ],
}

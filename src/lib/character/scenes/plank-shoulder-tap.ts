import { add, frameOf, HIP, lerp, RAD, SHOULDER, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bothSides, feet, onToes, sides, SPINE, spot } from '../poses'
import { authored } from '../scene'

// On straight arms with the feet wider than the hips. Only one arm moves at a time: slowly up to the
// other shoulder, a touch, and back. The rest of the body stays still.
const [WIDE, FEET, WRIST] = [0.19, 0.24, 0.045]
const on = sides((_, k) => onToes(spot(k, 0.8, { out: FEET, toesOut: 0 }), 70))
const [ax, , az] = on.L.ankle
const leg = Math.sqrt(0.828 ** 2 - (FEET - HIP) ** 2)
const arm = Math.sqrt(0.538 ** 2 - (WIDE - SHOULDER) ** 2)
const slope = Math.asin((WRIST + arm - az) / (leg + SPINE))
const trunk = { pitch: 90 - slope / RAD }
const { f, l, u } = frameOf(trunk)
const hip: V3 = [ax - leg * Math.cos(slope), 0, az + leg * Math.sin(slope)]
const neck = add(hip, u, SPINE)
const down = sides((side): V3 => [neck[0], side * WIDE, WRIST])
/** The left wrist while its fingers touch the front of the right shoulder. */
const touch = add(add(add(neck, l, -0.078), f, 0.122), u, 0.035)
/** On the way it passes in front of the chest, clear of the floor. */
const way = add(add(add(neck, l, 0.1), f, 0.27), u, 0.05)

const movement: Movement = bothSides({
  fingers: [-1, 0, 0],
  keys: dense(
    36,
    (t) => {
      const up = ease(
        [
          [0.02, 0],
          [0.21, 1],
          [0.27, 1],
          [0.46, 0],
        ],
        t,
      )
      const hand = lerp(lerp(down.L, way, up), lerp(way, touch, up), up)
      return {
        hip,
        pelvis: trunk,
        chest: trunk,
        face: { pitch: trunk.pitch - 16 },
        ...feet(on),
        knees: [-0.3, 0, -1] as V3,
        hands: { L: hand, R: down.R },
        elbows: { L: unit(lerp([1, -0.5, 0], [0.5, -1, -0.8], up)), R: [1, 0.5, 0] as V3 },
      }
    },
    0.5,
  ),
})

export const scene = authored(movement, {
  camera: { yaw: 62, pitch: 12 },
  still: 0.24,
  reps: 2,
  shows: 'both',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'handR', from: 0, to: 0.5 },
    { point: 'handL', from: 0.5, to: 1 },
    { point: 'handL', on: 'upperR', from: 0.21, to: 0.27 },
    { point: 'handR', on: 'upperL', from: 0.71, to: 0.77 },
  ],
  holds: [],
}

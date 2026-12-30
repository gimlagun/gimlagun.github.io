import { add, frameOf, lerp, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { equipped, feet, sides, SPINE, type Foot } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'

// Sitting tall with soft knees and the feet on the plate. Both hands bring the handle to the navel; on the
// way back the shoulders go forward a little.
const hip: V3 = [0.3, 0, 0.25]
const on = sides((side): Foot => {
  const ankle: V3 = [-0.485, side * 0.1, 0.17]
  return { at: ankle, toes: [-0.36, 0, 1], instep: [1, 0, 0.36], heel: 0, ankle }
})
const [GRIP, DROP] = [0.09, 0.1]

const seatedRow = equipped(
  'seated-cable-row',
  {
    grips: true,
    keys: dense(36, (t) => {
      const pulled = rowed(t)
      const trunk = { pitch: 9 - 12 * pulled }
      const neck = add(hip, frameOf(trunk).u, SPINE)
      const low: V3 = [neck[0] - hangs(GRIP, DROP), 0, neck[2] - DROP]
      const high = onTrunk(neck, trunk, { forward: 0.171, down: 0.3, out: 0 })
      const x = low[0] + (high[0] - low[0]) * pulled
      const z = low[2] + (high[2] - low[2]) * pulled
      return {
        hip,
        pelvis: trunk,
        chest: trunk,
        face: { pitch: 2 },
        ...feet(on),
        knees: [-0.3, 0, 1],
        hands: sides((side) => [x, side * GRIP, z]),
        elbows: elbowsBack(trunk, 0.3),
      }
    }),
  },
  { camera: { yaw: 32, pitch: 10 }, still: 0.42, reps: 1 },
)
/** The handle in two halves, one in each hand. */
const halves = (item: Gear): Gear[] => {
  if (item.name !== 'barEnd' || item.kind !== 'rod') return [item]
  const middle = lerp(item.a, item.b, 0.5)
  return [
    { ...item, b: middle },
    { ...item, a: middle },
  ]
}
export const scene = inFists({
  ...seatedRow,
  body: (t) => {
    const body = seatedRow.body(t)
    return { ...body, gear: body.gear?.flatMap(halves) }
  },
})

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'rowStation' },
    { point: 'ankleL', on: 'rowStation' },
    { point: 'ankleR', on: 'rowStation' },
  ],
  holds: holding('barEnd'),
}

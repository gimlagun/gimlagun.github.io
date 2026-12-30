import { add, frameOf, lerp, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { levelBench } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells, feet, flat, kneesOver, onLaces, SPINE, spot } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'
import { authored } from '../scene'

// The far knee and hand on the bench, the near foot on the floor beside it, and the back flat. The near
// arm hangs beside the bench and brings the dumbbell to the hip.
const TOP = 0.45
const hip: V3 = [0.1, 0, 0.875]
const trunk = { pitch: 76 }
const neck = add(hip, frameOf(trunk).u, SPINE)
const on = {
  L: flat(spot('L', 0.06, { out: 0.23, toesOut: 6 })),
  R: onLaces({ ball: [0.5, 0.1, TOP], toward: 180 }),
}
const support: V3 = [neck[0] - 0.13, 0.17, TOP + 0.045]
const OUT = 0.26
const low: V3 = [neck[0], -OUT, neck[2] - hangs(OUT)]
const high = onTrunk(neck, trunk, { forward: 0.03, down: 0.34, out: -OUT })

// Under the knee and the hand: the near arm and leg pass beside it.
const bench = levelBench(-0.6, 0.66, TOP).map((item): Gear => {
  const aside = (p: V3) => add(p, [0, 0.09, 0])
  if (item.kind === 'box') return { ...item, min: aside(item.min), max: aside(item.max) }
  return item.kind === 'rod' ? { ...item, a: aside(item.a), b: aside(item.b) } : item
})
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => ({
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: 52 },
    ...feet(on),
    knees: { L: kneesOver(hip, trunk, on).L, R: [-1, 0, -0.4] },
    hands: { L: lerp(low, high, rowed(t)), R: support },
    elbows: { L: elbowsBack(trunk, 0.2).L, R: [1, 0.3, 0] },
  })),
  gear: (body) => [...bench, ...dumbbells()(body).filter(({ name }) => name === 'dumbbellL')],
}
const plain = authored(movement, {
  camera: { yaw: 32, pitch: 12 },
  still: 0.42,
  reps: 1,
  shows: 'left',
})
export const scene = inFists({
  ...plain,
  // The palm lies flat on the bench.
  body: (t: number) => {
    const body = plain.body(t)
    const R = { ...body.arms.R, tip: add(body.arms.R.end, [-0.09, 0, 0]) }
    return { ...body, arms: { ...body.arms, R } }
  },
})

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'kneeR', on: 'bench' }, { point: 'handR', on: 'bench' }],
  holds: [{ hand: 'L', what: 'dumbbellL' }],
}

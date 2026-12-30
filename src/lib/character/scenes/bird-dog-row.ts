import { add, frameOf, HIP, lerp, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { levelBench } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { allFours, dumbbells, SPINE } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'
import { authored } from '../scene'

// On the bench: the near knee and the far hand carry the body and the far leg reaches back. All that
// moves is the near arm, which hangs beside the bench and brings the dumbbell to the hip.
const TOP = 0.45
const base = allFours()
const lifted = (p: V3): V3 => add(p, [0, 0, TOP])
const hip = lifted(base.hip)
const trunk = { pitch: 77 }
const neck = add(hip, frameOf(trunk).u, SPINE)
const support: V3 = [neck[0] - 0.02, 0.13, TOP + 0.045]
const OUT = 0.27
const low: V3 = [neck[0], -OUT, neck[2] - hangs(OUT)]
const high = onTrunk(neck, trunk, { forward: 0.03, down: 0.32, out: -OUT })
// Level with the hips, the toes down.
const back: V3 = [0.826, HIP, hip[2]]

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => ({
    ...base,
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: 62 },
    hands: { L: lerp(low, high, rowed(t)), R: support },
    elbows: { L: elbowsBack(trunk, 0.2).L, R: [1, 0.3, 0] },
    feet: { L: lifted(base.feet.L), R: back },
    toes: { L: base.toes.L, R: [0.17, 0, -0.98] },
    instep: { L: [0, 0, -1], R: [-0.98, 0, -0.17] },
    knees: { L: [-1, 0, -1], R: [-0.3, 0, -1] },
  })),
  gear: (body): Gear[] => [
    ...levelBench(-0.68, 0.56, TOP),
    ...dumbbells()(body).filter(({ name }) => name === 'dumbbellL'),
  ],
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
  planted: [
    { point: 'kneeL', on: 'bench' },
    { point: 'handR', on: 'bench' },
  ],
  holds: [{ hand: 'L', what: 'dumbbellL' }],
}

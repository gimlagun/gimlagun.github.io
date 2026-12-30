import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, RAD, SHOULDER, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { levelBench } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells, feet, flat, kneesOver, onLaces, SPINE, spot } from '../poses'
import { elbowsBack, inFists, rowed } from '../rows'
import { authored } from '../scene'

// The far knee and hand on the bench, the near foot on the floor beside it, and the back flat. The near
// arm hangs beside the bench and brings the dumbbell to the hip, with the forearm upright under the elbow.
const TOP = 0.45
const hip: V3 = [0.1, 0, 0.875]
const trunk = { pitch: 76 }
const neck = add(hip, frameOf(trunk).u, SPINE)
const on = {
  L: flat(spot('L', 0.16, { out: 0.23, toesOut: 6 })),
  R: onLaces({ ball: [0.5, 0.1, TOP], toward: 180 }),
}
const support: V3 = [neck[0] - 0.13, 0.17, TOP + 0.045]
/** How far the elbow and the wrist are outside the shoulder. */
const [ELBOW_OUT, WRIST_OUT] = [0.06, 0.115]
/** Degrees of the upper arm above level: from almost hanging to the elbow just over the back. */
const [LOW, HIGH] = [-88, 12]
const across = (long: number, out: number) => Math.sqrt(long ** 2 - out ** 2)
const upper = across(MANNEQUIN.upperArm, ELBOW_OUT)
const fore = across(MANNEQUIN.forearm, WRIST_OUT - ELBOW_OUT)
const wrist = (pulled: number): V3 => {
  const angle = (LOW + (HIGH - LOW) * pulled) * RAD
  const [x, z] = [upper * Math.cos(angle), upper * Math.sin(angle) - fore]
  return add(neck, [x, -SHOULDER - WRIST_OUT, z])
}

// Under the knee and the hand: the near arm and leg pass beside it. Nothing is beyond it, so it is
// painted first, its posts before the pad. By the depth of its foot the near shin would go behind it.
const bench = levelBench(-0.6, 0.66, TOP).map((item): Gear => {
  const aside = (p: V3) => add(p, [0, 0.09, 0])
  if (item.kind === 'box') {
    return { ...item, min: aside(item.min), max: aside(item.max), back: 1, hides: false }
  }
  return item.kind === 'rod' ? { ...item, a: aside(item.a), b: aside(item.b), back: 2 } : item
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
    hands: { L: wrist(rowed(t)), R: support },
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

import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, lerp, RAD, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { lyingSides, onBack } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, stretched } from '../stretches'

// On the back, head to the left. The band goes round the sole of the right foot, nearest to the viewer. Both
// hands pull it toward the chest and the straight leg comes up with it.
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.003
const base = onBack()

function band({ arms, legs }: Pick<Body, 'arms' | 'legs'>): Gear[] {
  const { shoe } = legs.R
  // Under the arch, at both edges of the sole.
  const under = (toe: number, heel: number) => lerp(shoe[heel] as V3, shoe[toe] as V3, 0.55)
  const [one, other] = [under(2, 1), under(7, 6)]
  const down = add(lerp(one, other, 0.5), legs.R.end, -1)
  const out = (p: V3): V3 => add(p, down, 0.18)
  const palm = (k: 'L' | 'R') => lerp(arms[k].end, arms[k].tip, 0.5)
  const [near, far] = one[1] < other[1] ? [one, other] : [other, one]
  return [
    { kind: 'band', points: [palm('R'), out(near), out(far)], r: 0.011, name: 'band' },
    { kind: 'band', points: [palm('L'), out(far)], r: 0.011, name: 'band' },
  ]
}

const HOLD: Part = [0.42, 0.77]
export const scene = authored(
  {
    grips: true,
    keys: dense(36, (t) => {
      const up = alive(stretched(t, [0.4, 0.78]), t, HOLD)
      const angle = (42 + 38 * up) * RAD
      const along: V3 = [Math.cos(angle), 0, Math.sin(angle)]
      const toes: V3 = [-Math.sin(angle), 0, Math.cos(angle)]
      return {
        ...base,
        feet: { L: base.feet.L, R: add([base.hip[0], -HIP, base.hip[2]], along, LEG) },
        toes: { L: base.toes.L, R: toes },
        instep: { L: [-1, 0, 0.25], R: [-along[0], 0, -along[2]] },
        knees: [-0.4, 0, 1],
        hands: lyingSides((side) => [-0.06 - 0.15 * up, side * 0.12, 0.44 - 0.03 * up]),
        elbows: lyingSides((side) => [0.4, side * 0.7, -1]),
      }
    }),
    gear: band,
  },
  { camera: { yaw: 26, pitch: 14 }, still: 0.55, shows: 'right', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'back' }, { point: 'head' }, { point: 'heelL' }],
  holds: holding('band'),
}

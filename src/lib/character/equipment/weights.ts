// Hand weights and balls.
import { add, lerp, sub, unit, type Gear, type V3 } from '../body'
import type { Area, Figure } from './types'

export type WeightHints = {
  /** Dumbbells held palms in, this far out from the middle, clear of the thighs. */
  bellsBeside?: number
}

export function dumbbell(at: V3, axis: V3 = [0, 1, 0], upright = false): Gear[] {
  const y = (k: number): V3 => add(at, axis, k)
  return [
    { kind: 'rod', a: y(-0.1), b: y(0.1), r: 0.014 },
    { kind: 'disc', at: y(-0.1), axis, r: 0.065, thick: 0.06, upright },
    { kind: 'disc', at: y(0.1), axis, r: 0.065, thick: 0.06, upright },
  ]
}
const named = (name: string, gear: Gear[]) => gear.map((item) => ({ ...item, name }))

const kettlebell = (_: unknown, { animation, body }: Figure) => {
  const { end, mid } = body.arms[animation.loadSide ?? 'R']
  return { bell: add(end, unit(sub(end, mid)), 0.1) }
}

export const weights = {
  loads: {
    kettlebell: { side: kettlebell, front: kettlebell },
    'dumbbell-end': {
      side: (_, { animation, hints, body: { arms } }) => ({
        gear: (animation.loadSide ? [animation.loadSide] : (['L', 'R'] as const)).flatMap((k) =>
          named(
            `dumbbell${k}`,
            hints.bellsBeside
              ? dumbbell(lerp(arms[k].end, arms[k].tip, 0.35), [1, 0, 0], true)
              : dumbbell(arms[k].end),
          ),
        ),
      }),
    },
    dumbbell: {},
  },
  props: {
    ball: {},
    wheel: {},
  },
} satisfies Area

// Bands, cables, bars and ropes.
import { skeletonAt } from '@/lib/exerciseAnimation'
import { add, lerp, type Gear, type V3 } from '../body'
import type { Area } from './types'

/** No hints yet: what this area needs from an exercise goes here. */
export type LineHints = object

const flat = (p: readonly [number, number]): V3 => [p[0], 0, p[1]]

function barbell(at: V3): Gear[] {
  const y = (k: number): V3 => [at[0], k, at[2]]
  const plate = (k: number): Gear => ({
    kind: 'disc',
    at: y(k),
    axis: [0, 1, 0],
    r: 0.21,
    thick: 0.05,
  })
  return [
    { kind: 'rod', a: y(-0.72), b: y(-0.6), r: 0.02 },
    plate(-0.6),
    { kind: 'rod', a: y(-0.6), b: y(0.6), r: 0.014 },
    plate(0.6),
    { kind: 'rod', a: y(0.6), b: y(0.72), r: 0.02 },
  ]
}

export const lines = {
  bar: {
    side: (_, { skeleton }) => (skeleton.bar ? { gear: barbell(flat(skeleton.bar)) } : {}),
  },
  band: {},
  props: {
    pullupBar: {
      side: (prop, { animation }) => {
        const grip = flat(skeletonAt(animation, 0).sides[prop.grip ?? 'R'].wrist)
        const end = (y: number): V3 => add(grip, [0, 1, 0], y)
        return { gear: [{ kind: 'rod', a: end(-0.6), b: end(0.6), r: 0.018 }] }
      },
    },
    cable: {
      side: (prop, { body: { arms } }) => {
        const top = flat(prop.at)
        return {
          gear: [
            { kind: 'rod', a: flat([prop.at[0], 0]), b: top, r: 0.03, name: 'column' },
            { kind: 'rod', a: top, b: lerp(arms.L.end, arms.R.end, 0.5), r: 0.006 },
          ],
        }
      },
    },
    parallelBars: {},
    barEnd: {},
    anchoredBar: {},
    band: {},
    bandAnchor: {},
    legBand: {},
    footBand: {},
    rope: {},
  },
} satisfies Area

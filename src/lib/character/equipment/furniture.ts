// Walls, boxes, benches, stairs and tables.
import type { Gear } from '../body'
import type { Area } from './types'

export type FurnitureHints = {
  /** A bench standing across the figure: its near and far edge and its height. */
  benchAcross?: { from: number; to: number; top: number }
}

export const furniture = {
  props: {
    bench: {
      lacks: (prop) => (prop.angle ? 'tilt' : undefined),
      side: (prop, { hints }) => {
        const [x, z] = prop.at
        const beside = hints.benchAcross
        // Along the figure as in the app, or across it.
        const [x0, x1, top, half] = beside
          ? [beside.from, beside.to, beside.top, 0.45]
          : [x - (prop.length ?? 0.62), x + 0.3, z, 0.14]
        const legs: [number, number][] = beside
          ? [-0.36, 0.36].map((y) => [(x0 + x1) / 2, y])
          : [
              [x0 + 0.12, 0],
              [x1 - 0.12, 0],
            ]
        const gear: Gear[] = legs.map(([px, y]) => ({
          kind: 'rod',
          a: [px, y, 0],
          b: [px, y, top - 0.07],
          r: 0.022,
        }))
        return {
          gear: [...gear, { kind: 'box', min: [x0, -half, top - 0.07], max: [x1, half, top] }],
        }
      },
    },
    preacherBench: {},
    wall: {},
    box: {},
    stairs: {},
    table: {},
    anklePad: {},
  },
} satisfies Area

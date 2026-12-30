import { add, lerp, unit, sub, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { BAR, gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.62
const place = pullUp({ width: WIDTH })

const movement: Movement = {
  keys: dense(48, (t) => {
    const up = ease(
      [
        [0.03, 0],
        [0.4, 1],
        [0.47, 1],
        [0.97, 0],
      ],
      t,
    )
    const { neck, ...lean } = place(up)
    return hangFrom({
      ...lean,
      neck: add(neck, [0.03 * (1 - up), 0, 0.004 * (up - 1)]),
      width: WIDTH,
      elbows: [-0.35 + 0.25 * up, 0.8, -1],
      face: -8 * up,
      // The left foot stands in the band, a little in front. The other leg hangs behind it.
      legs: {
        L: { thigh: 20 - 2 * up, knee: 4, point: 12 },
        R: { thigh: 0, knee: 28 + 8 * up },
      },
    })
  }),
}

/** A loop over the bar and under the left foot, in front of the chest. */
function band({ legs }: Body): Gear[] {
  const { shoe } = legs.L
  const sole = [1, 2, 6, 7].reduce<V3>((sum, i) => add(sum, shoe[i] as V3, 0.25), [0, 0, 0])
  const across = unit(sub(shoe[5] as V3, shoe[0] as V3))
  const down = unit(sub(sole, legs.L.end))
  const under = add(sole, down, 0.012)
  const strand = (out: number): Gear[] => {
    const top: V3 = [-0.02, -0.18 + out * 0.4, BAR]
    const foot = add(under, across, out)
    return [0, 1, 2, 3, 4, 5].map((i) => ({
      kind: 'band',
      points: [lerp(top, foot, i / 6), lerp(top, foot, (i + 1) / 6)],
      r: 0.011,
      name: 'band',
      // In front of the chest and the shin all the way.
      back: -0.12,
    }))
  }
  return [
    ...strand(0.055),
    ...strand(-0.055),
    {
      kind: 'band',
      points: [add(under, across, 0.055), add(under, across, -0.055)],
      r: 0.013,
      name: 'band',
    },
    // Where it goes over the bar.
    {
      kind: 'rod',
      a: [0, -0.21, BAR],
      b: [0, -0.15, BAR],
      r: 0.03,
      name: 'band',
      back: -0.3,
    },
  ]
}

export const scene = onPullUpBar(movement, {
  gear: band,
  camera: { yaw: 62, pitch: 6 },
  still: 0.44,
  reps: 1,
})

export const checks: SceneChecks = gripped

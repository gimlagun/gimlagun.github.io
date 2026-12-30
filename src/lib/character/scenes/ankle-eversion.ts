import type { SceneChecks } from '../checks/types'
import { add, ballOfFoot, cross, dot, RAD, sub, unit, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

/** Ankle of a foot that points along `toes` and stands on the back of its heel. */
function onHeel(y: number, toes: V3, tilt: number): V3 {
  const d = unit(toes)
  const top = unit(add([1, 0, 0], d, -d[0]))
  // On the edge of the shoe the middle of the heel is a little higher.
  return add(add([-0.6, y, 0.014 + 0.014 * Math.sin(tilt)], d, 0.06), top, 0.075)
}

// Sitting with straight legs: one foot turns out against the band.
const movement: Movement = {
  keys: dense(12, (t) => {
    const out =
      ease(
        [
          [0, 0],
          [0.4, 42],
          [0.55, 42],
        ],
        t,
      ) * RAD
    const toes = {
      L: [-0.25, -Math.sin(out), Math.cos(out)] as V3,
      R: [-0.25, 0, 1] as V3,
    }
    return {
      hip: [0.28, 0, 0.12],
      pelvis: { pitch: -10 },
      chest: { pitch: -14 },
      hands: { L: [0.59, -0.26, 0.06], R: [0.59, 0.26, 0.06] },
      elbows: [1, 0, 0.2],
      feet: { L: onHeel(-0.11, toes.L, out), R: onHeel(0.11, toes.R, 0) },
      toes,
      knees: [0, 0, 1],
      instep: [1, 0, 0],
    }
  }),
  // The band runs round the balls of both feet, over the laces and under the soles.
  gear: ({ legs }) => {
    const round = (k: 'L' | 'R') => {
      const { shoe } = legs[k]
      const ball = ballOfFoot(shoe)
      const across = unit(sub(shoe[7] as V3, shoe[2] as V3))
      const along = unit(sub(shoe[2] as V3, shoe[1] as V3))
      const up = cross(along, across)
      const top = add([0, 0, 0], up, Math.sign(dot(up, sub(legs[k].end, ball))))
      const outer = Math.sign(across[1]) * (k === 'L' ? -1 : 1)
      const at = (side: number, high: number) => add(add(ball, across, side * outer), top, high)
      return { sole: at(0.045, -0.028), side: at(0.065, 0.02), laces: at(0.04, 0.09) }
    }
    const [l, r] = [round('L'), round('R')]
    const strand = (points: V3[]): Gear => ({ kind: 'band', points, r: 0.012, name: 'band' })
    return [
      strand([l.side, l.sole, r.sole, r.side]),
      strand([l.side, l.laces]),
      strand([l.laces, r.laces]),
      strand([r.laces, r.side]),
    ]
  },
}

export const scene = authored(movement, {
  camera: { yaw: 40, pitch: 16 },
  still: 0.48,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'handL' },
    { point: 'handR' },
    { point: 'heelL' },
    { point: 'heelR' },
  ],
  holds: [],
}

// The floor part of a burpee, shared by the exercises that have one: the squat with the hands on the
// floor, the plank and the lowest point. The figure faces -x.
import { HIP, type V3 } from './body'
import type { Key } from './perform'
import { feet, plank, rolling, spot } from './poses'

const press = (shoulders?: number) => plank({ width: 0.52, shoulders })
const FLOOR = press().hands

/** The same place or direction for both sides: x, how far out, and z. */
export const pair = ([x, out, z]: V3) => ({ L: [x, -out, z] as V3, R: [x, out, z] as V3 })

/** Both feet: where their balls are, how high, and how far the heels are up. */
export const soles = (x: number, z: number, heel: number, out = 0.1) =>
  feet({
    L: rolling(spot('L', x, { z, out, toesOut: 4 }), heel),
    R: rolling(spot('R', x, { z, out, toesOut: 4 }), heel),
  })

type Upright = { hip: [x: number, z: number]; lean: [pelvis: number, chest: number] }
/** Everything but the hands and the feet. The elbows point back. */
export const upright = ({ hip: [x, z], lean: [pelvis, chest] }: Upright) => ({
  hip: [x, 0, z] as V3,
  pelvis: { pitch: pelvis },
  chest: { pitch: chest },
  face: { pitch: chest * 0.75 },
  knees: pair([-1, 0.04, 0]),
  elbows: pair([1, 0.5, 0]),
})

/** The plank, with the shoulders at any height. */
export const lying = (t: number, shoulders?: number): Key => ({
  ...press(shoulders),
  ...soles(0.8, 0, 72, HIP),
  t,
})

/** Crouching with the hands where they are in the plank. */
export const onFloor = (t: number, pose: Upright, foot: Parameters<typeof soles>): Key => ({
  t,
  ...upright(pose),
  ...soles(...foot),
  hands: FLOOR,
})

export const standing = {
  ...upright({ hip: [0, 0.905], lean: [0, 0] }),
  ...soles(-0.1, 0, 0),
  hands: pair([-0.03, 0.25, 0.875]),
}

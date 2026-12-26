import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { floorLine, swaying } from '../hops'
import { bothSides, clasped, feet, kneesOver, rolling, spot, squat, turned } from '../poses'
import { authored } from '../scene'

// Facing the viewer, in a low stance that stays as low: three quick steps to the figure's left until that foot
// is on the line, and the same back. The right foot pushes, the left one steps out and the right one follows
// as far as the width of the hips.
const HALF = 32
const STEP = 0.36
const STEPS = 3
/** Frames of a step, when the first one starts and how long each foot is up. */
const LONG = 9
const START = 2
const UP = 5.5
/** From the middle of the feet to each of them, and from the middle of the way to its ends. */
const APART = 0.21
const FAR = (STEP * STEPS) / 2
const LINE = FAR + APART

const weight = swaying(0.45, { at: 0, turn: 12, half: HALF })
/** A foot that goes `STEPS` steps to the left. Its first one starts at frame `from`. */
const stepping = (frame: number, from: number) => {
  let [gone, up, heel] = [0, 0, 0]
  for (let i = 0; i < STEPS; i += 1) {
    const u = (frame - from - i * LONG) / UP
    if (u >= 1) gone += STEP
    else if (u > 0) {
      gone += STEP * u * u * (3 - 2 * u)
      up = 0.05 * Math.sin(Math.PI * u) ** 2
    }
    // The heel comes up in the push and is down again soon after the landing.
    if (u > -0.4 && u < 1.3)
      heel = u < 0 ? 24 * (1 + u / 0.4) : u < 1 ? 24 - 14 * u : 10 * ((1.3 - u) / 0.3)
  }
  return { gone, up, heel }
}
const LOW = squat({ on: { L: spot('L', 0), R: spot('R', 0) }, height: 0.68, lean: 30 })
const movement = { handsOnChest: true, onBall: ['L', 'R'] as ('L' | 'R')[] }
const keys = Array.from({ length: HALF }, (_, frame) => {
  const [lead, trail] = [stepping(frame, START), stepping(frame, START + LONG - UP)]
  // Before the turn toward the viewer the figure's left is -y.
  const on = {
    L: rolling(spot('L', 0, { out: -FAR + APART + lead.gone, z: lead.up, toesOut: 5 }), lead.heel),
    R: rolling(
      spot('R', 0, { out: FAR + APART - trail.gone, z: trail.up, toesOut: 5 }),
      trail.heel,
    ),
  }
  // A little ahead, for the weight of the arms: over the balls of the feet more than the heels.
  const hip: V3 = [LOW.hip[0] - 0.065, weight(frame), LOW.hip[2]]
  return {
    t: frame / (2 * HALF),
    ...turned(
      {
        ...LOW,
        ...feet(on),
        hip,
        knees: kneesOver(hip, LOW.pelvis, on),
        face: { pitch: 6 },
        ...clasped(0.32, -0.17, 0.36),
      },
      90,
      movement,
    ),
  }
})

export const scene = authored(
  bothSides({ ...movement, keys, gear: () => [floorLine(-LINE), floorLine(LINE)] }, 90),
  { camera: { yaw: 10, pitch: 12 }, still: 0.12 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.4, to: 0.58 },
    { point: 'ballR', from: 0.9, to: 0.08 },
    { point: 'ballL', from: 0.12, to: 0.17 },
    { point: 'ballL', from: 0.27, to: 0.31 },
    { point: 'ballR', from: 0.18, to: 0.22 },
    { point: 'ballR', from: 0.33, to: 0.36 },
  ],
  holds: [],
  quick: 16,
}

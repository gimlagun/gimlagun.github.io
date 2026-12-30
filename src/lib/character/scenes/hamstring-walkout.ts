import type { Side } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bridge, BRIDGE_FEET, headDown, onHeel, type Foot } from '../poses'
import { authored } from '../scene'

// Three small steps out with each foot, three back, and the hips stay up.
const FAR = 0.78
const STEPS = 3
/** The first step out, the first one back, and how long each takes. */
const [START, BACK, LONG] = [0.04, 0.53, 0.065]

/** A foot `share` of the way out: flat in the bridge, on its heel at the end. */
const onItsWay = (share: number, y: number, up = 0) =>
  onHeel(
    { ball: [BRIDGE_FEET + (FAR - BRIDGE_FEET) * share + 0.1, y, up], toward: 180 },
    26 * share,
  )
const footOf = (k: Side, t: number): Foot => {
  const y = k === 'L' ? 0.11 : -0.11
  // The left foot goes first, out and back.
  const turn = k === 'L' ? 0 : 1
  let [gone, up] = [0, 0]
  for (let step = 0; step < STEPS; step += 1) {
    for (const [from, way] of [
      [START, 1],
      [BACK, -1],
    ] as const) {
      const u = Math.max(0, Math.min(1, (t - from) / LONG - 2 * step - turn))
      gone += way * u * u * (3 - 2 * u)
      up += Math.sin(Math.PI * u) ** 2
    }
  }
  const share = gone / STEPS
  return onItsWay(share, y, 0.035 * up)
}
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(144, (t) => {
    const out = ease(
      [
        [START, 0],
        [BACK - 0.1, 1],
        [BACK, 1],
        [BACK + 6 * LONG, 0],
      ],
      t,
    )
    const on = { L: footOf('L', t), R: footOf('R', t) }
    return bridge(on, 1, { arch: 8 * out ** 2, ankle: onItsWay(out, 0).ankle }).pose
  }),
}

export const scene = headDown(
  authored(movement, { camera: { yaw: 26, pitch: 14 }, still: 0.48, reps: 1 }),
)

/** Between its steps each heel stays where it is. */
const standing = (k: Side) => {
  const turn = k === 'L' ? 0 : 1
  const steps = [START, BACK].flatMap((from) =>
    Array.from({ length: STEPS }, (_, step) => from + (2 * step + turn) * LONG),
  )
  return steps.map((from, i) => ({
    point: `heel${k}` as const,
    from: from + LONG,
    to: steps[(i + 1) % steps.length] as number,
  }))
}
export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'head' },
    ...standing('L'),
    ...standing('R'),
  ],
  holds: [],
}

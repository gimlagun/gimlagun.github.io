import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { equipped } from '../poses'
import { both, pressUp, repetition, withFingers } from './push-up'

const BENCH = 0.42
const pose = pressUp({ hands: BENCH, width: 0.56, ahead: 14, low: 0.185, heel: 58 })
const movement: Movement = { keys: dense(24, (t) => pose(repetition(t))) }
const wrist = pose(0).hands.L[0]

export const scene = withFingers(
  equipped('incline-push-up', movement, {
    camera: { yaw: 35, pitch: 12 },
    still: 0.54,
    reps: 1,
    // Across the figure, with the hands near the edge that the chest comes down to.
    hints: { benchAcross: { from: wrist - 0.24, to: wrist + 0.06, top: BENCH } },
  }),
  both(() => [-1, 0, 0]),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', on: 'bench' },
    { point: 'handR', on: 'bench' },
    { point: 'ballL' },
    { point: 'ballR' },
  ],
  holds: [],
}

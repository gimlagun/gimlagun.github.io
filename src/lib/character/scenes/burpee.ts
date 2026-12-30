import type { V3 } from '../body'
import { lying, onFloor, pair, soles, standing, upright } from '../burpee'
import type { SceneChecks } from '../checks/types'
import type { Movement } from '../perform'
import { authored } from '../scene'

// The whole range: down to a squat, feet back to a plank, chest to just above the floor, feet in again,
// and a jump with straight legs and arms.
/** Elbows turn along with the arms: from behind them to under them, then in front. */
const AHEAD: V3 = [0.1, 0.6, -1]
const UP: V3 = [-1, 0.7, -0.2]

const movement: Movement = {
  onBall: ['L', 'R'],
  fingers: [-1, 0, 0],
  keys: [
    { t: 0, ...standing },
    {
      t: 0.065,
      ...upright({ hip: [0.1, 0.66], lean: [34, 44] }),
      ...soles(-0.1, 0, 0),
      hands: pair([-0.4, 0.27, 0.6]),
    },
    onFloor(0.13, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    onFloor(0.155, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 30]),
    onFloor(0.2, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    lying(0.255),
    lying(0.285),
    lying(0.335, 0.4),
    lying(0.39, 0.19),
    lying(0.415, 0.19),
    lying(0.47, 0.4),
    lying(0.52),
    lying(0.545),
    onFloor(0.595, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    onFloor(0.64, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 28]),
    onFloor(0.66, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    {
      t: 0.715,
      ...upright({ hip: [0.09, 0.64], lean: [32, 40] }),
      ...soles(-0.1, 0, 4),
      hands: pair([-0.6, 0.25, 0.72]),
      elbows: pair([0.7, 0.6, -0.6]),
    },
    {
      t: 0.765,
      ...upright({ hip: [-0.05, 0.97], lean: [4, 6] }),
      ...soles(-0.1, 0, 42),
      hands: pair([-0.44, 0.22, 1.6]),
      elbows: pair(AHEAD),
    },
    {
      t: 0.79,
      ...upright({ hip: [-0.045, 1.12], lean: [2, 3] }),
      ...soles(-0.09, 0.12, 50),
      hands: pair([-0.24, 0.21, 1.97]),
      elbows: pair([-0.6, 0.7, -0.6]),
    },
    {
      t: 0.815,
      ...upright({ hip: [-0.04, 1.18], lean: [0, 0] }),
      ...soles(-0.08, 0.2, 48),
      hands: pair([-0.08, 0.2, 2.15]),
      elbows: pair(UP),
    },
    {
      t: 0.865,
      ...upright({ hip: [-0.05, 0.97], lean: [3, 5] }),
      ...soles(-0.1, 0, 42),
      hands: pair([-0.42, 0.22, 1.7]),
      elbows: pair([-0.6, 0.7, -0.6]),
    },
    {
      t: 0.91,
      ...upright({ hip: [0.03, 0.8], lean: [14, 17] }),
      ...soles(-0.1, 0, 0),
      hands: pair([-0.5, 0.25, 1.1]),
      elbows: pair([0.4, 0.6, -0.9]),
    },
    { t: 0.97, ...standing },
  ],
}

export const scene = authored(movement, { camera: { yaw: 30, pitch: 8 }, still: 0.405, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.88, to: 0.13 },
    { point: 'ballR', from: 0.88, to: 0.13 },
    { point: 'ballL', from: 0.26, to: 0.54 },
    { point: 'ballR', from: 0.26, to: 0.54 },
    { point: 'ballL', from: 0.65, to: 0.75 },
    { point: 'ballR', from: 0.65, to: 0.75 },
    { point: 'handL', from: 0.135, to: 0.655 },
    { point: 'handR', from: 0.135, to: 0.655 },
  ],
  holds: [],
  quick: 24,
}

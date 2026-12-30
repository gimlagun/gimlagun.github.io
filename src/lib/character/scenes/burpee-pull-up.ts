import { add } from '../body'
import { lying, onFloor, pair, soles, standing, upright } from '../burpee'
import type { SceneChecks } from '../checks/types'
import { hangFrom, onPullUpBar, pullUp, wrists } from '../hanging'
import { ease } from '../keys'
import type { Key, Movement } from '../perform'
import { onToes } from '../poses'

// The burpee of `burpee.ts` with its whole range, and then a jump to the bar, a pull-up and a soft
// landing. Times are in seconds here.
const SECONDS = 6.5
const WIDTH = 0.62
const at = (s: number, pose: Omit<Key, 't'>): Key => ({ ...pose, t: s / SECONDS })

const place = pullUp({ width: WIDTH })
/** Where the ankle is from the ball of a foot whose heel is up by `heel` degrees. */
const HEEL = 48
const ankleFrom = onToes({ ball: [0, 0, 0], toward: 0 }, HEEL).ankle
const hanging = (s: number, up: number, thigh = 3): Key => {
  const pose = hangFrom({
    ...place(up),
    width: WIDTH,
    elbows: [-0.35 + 0.25 * up, 0.8, -1],
    face: -8 * up,
    legs: { thigh, knee: 10 + thigh + 14 * up },
  })
  const [x, , z] = add(pose.feet.L, ankleFrom, -1)
  return at(s, { ...pose, ...soles(x, z, HEEL, 0.08) })
}

const GRAB = 3.24
/** The arms are long before the pull begins. */
const HANG = GRAB + 0.14
const TOP = 4.13
const LET_GO = 5.36
const pulls = Array.from({ length: 22 }, (_, i) => {
  const s = HANG + ((LET_GO - 0.06 - HANG) * i) / 21
  const up = ease(
    [
      [(HANG + 0.1) / SECONDS, 0],
      [TOP / SECONDS, 1],
      [(TOP + 0.17) / SECONDS, 1],
      [(LET_GO - 0.08) / SECONDS, 0],
    ],
    s / SECONDS,
  )
  return hanging(s, s >= LET_GO - 0.08 ? 0 : up)
})

const movement: Movement = {
  onBall: ['L', 'R'],
  fingers: [-1, 0, 0],
  keys: [
    at(0, standing),
    at(0.27, {
      ...upright({ hip: [0.1, 0.66], lean: [34, 44] }),
      ...soles(-0.1, 0, 0),
      hands: pair([-0.4, 0.27, 0.6]),
    }),
    onFloor(0.53 / SECONDS, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    onFloor(0.63 / SECONDS, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 30]),
    onFloor(0.81 / SECONDS, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    lying(1.03 / SECONDS),
    lying(1.15 / SECONDS),
    lying(1.35 / SECONDS, 0.4),
    lying(1.57 / SECONDS, 0.19),
    lying(1.67 / SECONDS, 0.19),
    lying(1.89 / SECONDS, 0.4),
    lying(2.09 / SECONDS),
    lying(2.19 / SECONDS),
    onFloor(2.39 / SECONDS, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    onFloor(2.57 / SECONDS, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 28]),
    onFloor(2.65 / SECONDS, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    at(2.87, {
      ...upright({ hip: [0.09, 0.64], lean: [32, 40] }),
      ...soles(-0.1, 0, 4),
      hands: pair([-0.3, 0.42, 0.72]),
      elbows: pair([0.7, 0.6, -0.6]),
    }),
    // The feet leave the floor and the hands go to the bar, beside the face.
    at(3.07, {
      ...upright({ hip: [-0.01, 0.97], lean: [4, 6] }),
      ...soles(-0.1, 0, 42),
      hands: pair([-0.16, 0.46, 1.62]),
      elbows: pair([0.1, 0.6, -1]),
    }),
    at(GRAB, { ...hanging(GRAB, 0.08), hands: wrists(WIDTH) }),
    ...pulls,
    at(LET_GO, hanging(LET_GO, 0)),
    // The feet land on their balls and the knees give way.
    at(LET_GO + 0.2, {
      ...upright({ hip: [0, 0.95], lean: [2, 3] }),
      ...soles(-0.1, 0, 36),
      hands: pair([-0.14, 0.45, 1.5]),
      elbows: pair([-0.1, 0.7, -1]),
    }),
    at(LET_GO + 0.45, {
      ...upright({ hip: [0.06, 0.76], lean: [18, 23] }),
      ...soles(-0.1, 0, 0),
      hands: pair([-0.28, 0.38, 0.92]),
      elbows: pair([0.6, 0.6, -0.8]),
    }),
    at(LET_GO + 0.95, standing),
  ],
}

const holds = (t: number) => t * SECONDS >= GRAB && t * SECONDS <= LET_GO
export const scene = onPullUpBar(movement, {
  holds,
  camera: { yaw: 40, pitch: 7 },
  still: TOP / SECONDS + 0.01,
  reps: 1,
})

const GRIP = { from: GRAB / SECONDS, to: LET_GO / SECONDS }
export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.86, to: 0.08 },
    { point: 'ballR', from: 0.86, to: 0.08 },
    { point: 'ballL', from: 0.16, to: 0.335 },
    { point: 'ballR', from: 0.16, to: 0.335 },
    { point: 'ballL', from: 0.41, to: 0.47 },
    { point: 'ballR', from: 0.41, to: 0.47 },
    { point: 'handL', from: 0.083, to: 0.407 },
    { point: 'handR', from: 0.083, to: 0.407 },
    { point: 'handL', on: 'bar', ...GRIP },
    { point: 'handR', on: 'bar', ...GRIP },
  ],
  holds: [
    { hand: 'L', what: 'bar', ...GRIP },
    { hand: 'R', what: 'bar', ...GRIP },
  ],
  // The hands close around the bar and let go of it.
  touching: [
    { parts: ['handL', 'bar'], upTo: 4.5 },
    { parts: ['handR', 'bar'], upTo: 4.5 },
  ],
  quick: 24,
}

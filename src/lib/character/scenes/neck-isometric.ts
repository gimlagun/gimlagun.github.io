import { add, lerp, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, type Reach } from '../overhead'
import { atSides, squat, stance } from '../poses'
import { authored, type Part } from '../scene'
import { breath } from '../stretches'

// Tall, with the chin level. The left palm goes to the forehead, to its side of the head and to the back, and the
// right one to the other side. Head and hand press against each other in each place: nothing moves but the breath,
// which takes both along, until the hand travels on.
const stand = { ...squat({ on: stance({ width: 0.24, toesOut: 8 }) }), ...atSides(0, 0.23) }

const HOLDS: [Part, ...Part[]] = [
  [0, 0.14],
  [0.22, 0.36],
  [0.44, 0.58],
  [0.73, 0.87],
]
const [FIRST, ...THEN] = HOLDS

/** What a hand passes: where it is from the neck, and where its fingers and its elbow point. `out` is positive for
 * a hand on its own side, and for fingers it is toward the head. */
type Place = { at: number; hand: Reach; fingers: V3; elbow: V3 }
const FOREHEAD: Omit<Place, 'at'> = {
  hand: [0.13, 0.04, 0.2],
  fingers: [0.1, 0.4, 1],
  elbow: [-0.5, -1, -0.5],
}
const SIDE: Omit<Place, 'at'> = {
  hand: [0.005, 0.142, 0.19],
  fingers: [0, 0.12, 1],
  elbow: [-0.3, -1, -0.4],
}
const DOWN: Omit<Place, 'at'> = {
  hand: [0, 0.23, -0.52],
  fingers: [0, 0, -1],
  elbow: [1, -0.4, 0],
}

const pathOf = (places: Place[], between: [number, Reach][]): [number, Reach][] =>
  [...places.map(({ at, hand }): [number, Reach] => [at, hand]), ...between].sort(
    ([a], [b]) => a - b,
  )
const LEFT: Place[] = [
  { at: 0, ...FOREHEAD },
  { at: 1, ...SIDE },
  { at: 2, hand: [-0.125, 0.07, 0.17], fingers: [0.1, 1, 0.1], elbow: [0, -1, 0.1] },
  { at: 2.3, hand: [-0.02, 0.22, 0.24], fingers: SIDE.fingers, elbow: SIDE.elbow },
  { at: 3, ...DOWN },
  { at: 4, ...FOREHEAD },
]
const LEFT_PATH = pathOf(LEFT, [
  [0.5, [0.13, 0.17, 0.25]],
  [1.5, [-0.1, 0.18, 0.2]],
  [2.5, [0.12, 0.27, 0.1]],
  [2.75, [0.14, 0.33, -0.22]],
  [3.4, [0.16, 0.31, -0.24]],
  [3.7, [0.23, 0.2, 0.05]],
])
const RIGHT: Place[] = [
  { at: 0, ...DOWN },
  { at: 1, ...SIDE },
]
const RIGHT_PATH = pathOf(RIGHT, [
  [0.4, [0.13, 0.33, -0.22]],
  [0.7, [0.13, 0.28, 0.06]],
])

/** Which place each hand is at. */
const leftAt = (t: number) =>
  ease(
    [
      [0, 0],
      [0.14, 0],
      [0.22, 1],
      [0.36, 1],
      [0.44, 2],
      [0.58, 2],
      [0.72, 3],
      [0.86, 3],
      [1, 4],
    ],
    t,
  )
const rightAt = (t: number) =>
  ease(
    [
      [0.59, 0],
      [0.73, 1],
      [0.87, 1],
      [0.99, 0],
    ],
    t,
  )
const between = (places: Place[], what: 'fingers' | 'elbow', at: number): V3 => {
  const next = Math.max(
    1,
    places.findIndex((place) => place.at >= at),
  )
  const [a, b] = [places[next - 1] as Place, places[next] as Place]
  return unit(lerp(a[what], b[what], (at - a.at) / (b.at - a.at)))
}
const mirrored = ([x, y, z]: V3): V3 => [x, -y, z]
const breathing = (t: number) => HOLDS.reduce((sum, [from, to]) => sum + breath(t, from, to, 1), 0)

const pressed = authored(
  {
    handsOnChest: true,
    keys: dense(120, (t) => {
      const [left, right] = [leftAt(t), rightAt(t)]
      const hand = along(RIGHT_PATH, right)
      return {
        ...stand,
        chest: { pitch: -0.8 * breathing(t) },
        face: { pitch: -0.8 * breathing(t) },
        hands: { L: [...along(LEFT_PATH, left)], R: [hand[0], -hand[1], hand[2]] },
        elbows: {
          L: between(LEFT, 'elbow', left),
          R: mirrored(between(RIGHT, 'elbow', right)),
        },
      }
    }),
  },
  {
    camera: { yaw: 34, pitch: 6 },
    still: 0.1,
    parts: { enter: [0, 0], work: FIRST, then: THEN, exit: [0.87, 1], workSeconds: 4 },
  },
)
export const scene = {
  ...pressed,
  body: (t: number) => {
    const body = pressed.body(t)
    const { L, R } = body.arms
    const left = add(L.end, between(LEFT, 'fingers', leftAt(t)), 0.09)
    const right = add(R.end, mirrored(between(RIGHT, 'fingers', rightAt(t))), 0.09)
    return { ...body, arms: { L: { ...L, tip: left }, R: { ...R, tip: right } } }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handL', on: 'head', from: 0.01, to: 0.13 },
    { point: 'handL', on: 'head', from: 0.23, to: 0.35 },
    { point: 'handL', on: 'head', from: 0.45, to: 0.57 },
    { point: 'handR', on: 'head', from: 0.74, to: 0.86 },
  ],
  holds: [],
  touching: [
    { parts: ['handL', 'head'], upTo: 2.5 },
    { parts: ['handR', 'head'], upTo: 2.5 },
  ],
}

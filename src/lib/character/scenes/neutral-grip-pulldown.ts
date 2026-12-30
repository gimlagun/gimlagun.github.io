import type { SceneChecks } from '../checks/types'
import { add, lerp, sub, unit, type Body, type Gear, type V3 } from '../body'
import { PULL, pulldownStation, taut } from '../cables'
import { dense, ease } from '../keys'
import { along, layers, palm, pressing, type Reach } from '../overhead'
import { seated } from '../poses'
import { authored, type CharacterScene } from '../scene'

// The station of the lat pulldown with a close handle: palms facing each other, elbows down along the
// ribs.
const OUT = 0.075
const PATH: [number, Reach][] = [
  [0, [0.12, OUT, 0.515]],
  [0.5, [0.24, OUT, 0.2]],
  [1, [0.19, OUT, -0.09]],
]
const PULLEY: V3 = [-0.13, 0, 1.92]
const camera = { yaw: 38, pitch: 8 }
const { inHand } = layers(camera)

/** Two grips that point ahead, joined over the hands where the cable ends. */
function handle(body: Pick<Body, 'arms'>): Gear[] {
  const middle = lerp(palm(body, 'L'), palm(body, 'R'), 0.5)
  const top = add(middle, unit(sub(PULLEY, middle)), 0.15)
  const grips = (['L', 'R'] as const).flatMap((k): Gear[] => {
    const hand = palm(body, k)
    const [a, b] = [add(hand, [-0.065, 0, 0]), add(hand, [0.065, 0, 0])]
    return [
      inHand(body, k, { kind: 'rod', a, b, r: 0.016 }),
      inHand(body, k, { kind: 'rod', a: hand, b: top, r: 0.011 }),
    ].map((item) => ({ ...item, name: 'handle' }))
  })
  return [...taut(PULLEY, top), ...grips]
}
const pull = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const pulled = ease(PULL, t)
      const lean = -4 - 8 * pulled
      return {
        ...seated({ height: 0.41, lean, width: 0.26 }),
        face: { pitch: -6 },
        // In front of the face on the way, and back beside the ribs at the end.
        ...pressing(along(PATH, pulled), [1 - 1.6 * pulled, 0.45, -1], lean),
      }
    }),
    gear: handle,
  },
  { camera, still: 0.45, reps: 1 },
)
export const scene: CharacterScene = {
  ...pull,
  body: (t) => {
    const body = pull.body(t)
    return { ...body, gear: [...pulldownStation(body, PULLEY), ...(body.gear ?? [])] }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'hip', on: 'machine' }],
  holds: [
    { hand: 'L', what: 'handle' },
    { hand: 'R', what: 'handle' },
  ],
}

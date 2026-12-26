import { lerp, type Body, type Gear } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { pinned } from '../cables'
import { CURL, dumbbellAt, palmSide } from '../curls'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// Thumbs up: the palms keep facing each other, so the dumbbells point ahead below and stand upright when
// the forearms are level. The elbows stay at the sides.
const [LONG, CURLED] = [7, 138]
const camera = { yaw: 40, pitch: 9 }
const stand = squat({ on: FEET })
const hammers = (body: Pick<Body, 'arms'>): Gear[] =>
  (['L', 'R'] as const).flatMap((k) => {
    const arm = body.arms[k]
    return dumbbellAt(camera, body, k, {
      grip: lerp(arm.end, arm.tip, 0.5),
      axis: palmSide(arm, 'up'),
    })
  })

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(36, (t) => ({
      ...stand,
      ...pinned(LONG + (CURLED - LONG) * ease(CURL, t), {
        upper: 4,
        apart: [0.215, 0.26],
        lean: 0,
      }),
    })),
    gear: hammers,
  },
  { camera, still: 0.24 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'elbowL', on: 'torso' },
    { point: 'elbowR', on: 'torso' },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
}

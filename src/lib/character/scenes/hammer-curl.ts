import { lerp, type Body, type Gear } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dumbbellAt, ELBOWS_REST, palmSide, standingCurl } from '../curls'

// Thumbs up: the palms keep facing each other, so the dumbbells point ahead below and stand upright when
// the forearms are level.
const camera = { yaw: 40, pitch: 9 }
const hammers = (body: Pick<Body, 'arms'>): Gear[] =>
  (['L', 'R'] as const).flatMap((k) => {
    const arm = body.arms[k]
    return dumbbellAt(camera, body, k, {
      grip: lerp(arm.end, arm.tip, 0.5),
      axis: palmSide(arm, 'up'),
    })
  })

export const scene = standingCurl([7, 138], {
  upper: 4,
  apart: [0.215, 0.26],
  gear: hammers,
  camera,
  still: 0.2,
  reps: 1,
})

export const checks: SceneChecks = {
  planted: ELBOWS_REST,
  holds: holding('dumbbellL', 'dumbbellR'),
}

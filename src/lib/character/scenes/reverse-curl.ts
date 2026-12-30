import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { curlBar, ELBOWS_REST, standingCurl } from '../curls'

// Palms down: the bar hangs under the fists when the forearms are level. The wrists stay straight.
const camera = { yaw: 60, pitch: 9 }

export const scene = standingCurl([17, 128], {
  upper: 13,
  apart: [0.21, 0.215],
  gear: curlBar(camera, 'down'),
  camera,
  still: 0.2,
  reps: 1,
})

export const checks: SceneChecks = {
  planted: ELBOWS_REST,
  holds: holding('barbell'),
}

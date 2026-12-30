import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { curlBar, ELBOWS_REST, standingCurl } from '../curls'

// Palms up: the bar lies on top of the fists when the forearms are level, and in front of them below.
const camera = { yaw: 60, pitch: 9 }

export const scene = standingCurl([13, 142], {
  upper: 9,
  apart: [0.21, 0.215],
  gear: curlBar(camera, 'up'),
  camera,
  still: 0.2,
  reps: 1,
})

export const checks: SceneChecks = {
  planted: ELBOWS_REST,
  holds: holding('barbell'),
}

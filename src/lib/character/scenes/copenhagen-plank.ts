import type { SceneChecks } from '../checks/types'
import { heldDuring, type CharacterScene } from '../scene'
import { benchAcross, breathing, heldUp, sidePlank } from '../supports'

const TOP = 0.42
// The top foot lies on its inside on the bench and carries the legs. The lower leg comes up from the
// floor and stays free under the bench.
const pose = sidePlank({ on: 'L', ankle: TOP + 0.052, low: 0.24, free: [0.075, 0.27], hips: 0.4 })
const [x] = pose(1).legs.L.end

/** It stands across, under the ankle and the foot. */
const bench = benchAcross(x - 0.09, { top: TOP, near: -0.2, far: 0.6, hides: true })

export const scene: CharacterScene = {
  body: (t) => ({ ...pose(heldUp(t), 0.006 * breathing(t)), gear: bench }),
  camera: { yaw: -14, pitch: 17 },
  still: 0.5,
  shows: 'left',
  parts: heldDuring([0.25, 0.75], 4),
}

export const checks: SceneChecks = {
  planted: [
    { point: 'elbowR' },
    { point: 'handR' },
    { point: 'ankleL', on: 'bench' },
    { point: 'handL', on: 'torso' },
  ],
  holds: [],
}

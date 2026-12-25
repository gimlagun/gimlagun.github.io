import type { SceneChecks } from '../checks/types'
import { flowing, SPRINT, strider } from '../gait'
import type { CharacterScene } from '../scene'

export const scene: CharacterScene = {
  body: flowing(strider(SPRINT)),
  camera: { yaw: 30, pitch: 8 },
  still: 0.31,
}

export const checks: SceneChecks = {
  planted: [],
  holds: [],
  quick: 38,
  accepted: [
    {
      rule: 'jump',
      parts: ['toeL', 'toeR'],
      upTo: 40,
      why: 'At this pace a foot stops on the floor within a frame, and its bent toes spring straight when it leaves.',
    },
  ],
}

import type { SceneChecks } from '../checks/types'
import { flowing, strider, WALK } from '../gait'
import type { CharacterScene } from '../scene'

export const scene: CharacterScene = {
  body: flowing(strider(WALK)),
  camera: { yaw: 30, pitch: 8 },
  still: 0.04,
}

export const checks: SceneChecks = {
  planted: [],
  holds: [],
  quick: 22,
  accepted: [
    {
      rule: 'jump',
      parts: ['toeL', 'toeR'],
      upTo: 15,
      why: 'The bent toes spring straight when the foot leaves the floor, within a frame or two.',
    },
  ],
}

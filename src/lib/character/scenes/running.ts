import type { SceneChecks } from '../checks/types'
import { flowing, RUN, strider } from '../gait'
import type { CharacterScene } from '../scene'

export const scene: CharacterScene = {
  body: flowing(strider(RUN)),
  camera: { yaw: 30, pitch: 8 },
  still: 0.42,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 26 }

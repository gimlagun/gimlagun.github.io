import type { SceneChecks } from '../checks/types'
import { between, flowing, RUN, SPRINT, strider } from '../gait'
import type { Pose } from '../poses'
import type { CharacterScene } from '../scene'

// Four fast strides, then three easy ones. Between them the pace changes over most of a stride.
const [FAST, EASY] = [14, 22]
const FRAMES = 4 * FAST + 3 * EASY
const CHANGE = 9
/** 1 is fast and 0 is easy, at a frame of the loop. */
function fast(frame: number): number {
  const edge = Math.min(Math.abs(frame), Math.abs(FRAMES - frame), Math.abs(frame - 4 * FAST))
  const u = Math.min(1, edge / CHANGE)
  const share = 0.5 + 0.5 * u * (1.5 - 0.5 * u * u)
  return frame < 4 * FAST ? share : 1 - share
}
/** Strides since the start of the loop, in quarters of a frame. */
const strides = Array.from({ length: 4 * FRAMES + 1 }, () => 0)
for (let i = 1; i < strides.length; i += 1) {
  const share = fast((i - 0.5) / 4)
  strides[i] = (strides[i - 1] ?? 0) + (share / FAST + (1 - share) / EASY) / 4
}
const pose = (t: number): Pose => {
  const at = t * (strides.length - 1)
  const low = Math.min(strides.length - 2, Math.floor(at))
  const [from, to] = [strides[low] ?? 0, strides[low + 1] ?? 0]
  return strider(between(RUN, SPRINT, fast(t * FRAMES)))(from + (to - from) * (at - low))
}

export const scene: CharacterScene = {
  body: flowing(pose),
  camera: { yaw: 30, pitch: 8 },
  still: 0.27,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 38 }

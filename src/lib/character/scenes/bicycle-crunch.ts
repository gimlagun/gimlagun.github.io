import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// On the back, head to the left: one shoulder turns toward the opposite knee.
const crunch = (t: number, side: 1 | -1): Key => {
  const near = [0.32, 0.09, 0.46] as const
  const far = [0.88, 0.09, 0.24] as const
  const place = (p: readonly [number, number, number], y: number) =>
    [p[0], p[1] * y, p[2]] as [number, number, number]
  return {
    t,
    hip: [0.08, 0, 0.11],
    pelvis: { yaw: 180, pitch: -84, twist: side * 6 },
    chest: { yaw: 180, pitch: -48, twist: side * 44 },
    face: { yaw: 180, pitch: -48, twist: side * 8 },
    hands: { L: [0, 0.13, 0.2], R: [0, -0.13, 0.2] },
    // The shoulder that comes up brings its elbow along, toward the opposite knee.
    tuck: { L: side > 0 ? 0 : 0.65, R: side > 0 ? 0.65 : 0 },
    // Turning left (away from the viewer) brings in the left knee, and the reverse.
    feet: { L: place(side > 0 ? near : far, 1), R: place(side > 0 ? far : near, -1) },
    toes: { L: [0.7, 0, 0.7], R: [0.7, 0, 0.7] },
    knees: [-1, 0, 1],
  }
}
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  elbows: 'out',
  keys: [crunch(0, -1), crunch(0.12, -1), crunch(0.5, 1), crunch(0.62, 1)],
}

export const scene = authored(movement, {
  camera: { yaw: 26, pitch: 24 },
  still: 0.06,
  reps: 2,
  start: 0.25,
})

export const checks: SceneChecks = { planted: [{ point: 'hip' }], holds: [] }

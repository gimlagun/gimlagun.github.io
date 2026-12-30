import type { SceneChecks } from '../checks/types'
import { dumbbellPair, holding, levelDumbbells, soft, timeline } from '../cleans'
import { stance } from '../poses'
import { authored } from '../scene'

// From beside the feet to the shoulders and back. The clean and press starts the same way.
const FRAMES = 132
const { up, down, racked } = dumbbellPair(stance({ width: 0.22, toesOut: 10 }))

const camera = { yaw: 42, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        ...up(0),
        [51, 63, (u) => racked(0.15 * (1 - soft(u)))],
        ...down(80),
      ]),
    },
    { camera, still: 0.35, reps: 1 },
  ),
  (body) => levelDumbbells(camera, body),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.31, to: 0.21 },
    { point: 'footR', from: 0.31, to: 0.21 },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
  // The knees are between the arms and against the trunk when the weights are on the floor.
  touching: (['L', 'R'] as const).flatMap((k) => [
    { parts: [`thigh${k}`, 'torso'], upTo: 7 },
    { parts: [`shin${k}`, 'torso'], upTo: 5.5 },
    { parts: [`upper${k}`, `thigh${k}`], upTo: 5 },
    { parts: [`upper${k}`, `shin${k}`], upTo: 5 },
  ]),
  quick: 16,
}

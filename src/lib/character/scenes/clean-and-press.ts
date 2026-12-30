import type { SceneChecks } from '../checks/types'
import { dumbbellPair, holding, levelDumbbells, soft, timeline } from '../cleans'
import { along, type Reach } from '../overhead'
import { stance } from '../poses'
import { authored } from '../scene'

// The dumbbell clean, a stop at the shoulders, and a press on still legs.
const FRAMES = 198
const PATH: [number, Reach][] = [
  [0, [0.17, 0.22, 0.05]],
  [0.5, [0.13, 0.25, 0.32]],
  [1, [0, 0.19, 0.539]],
]
const { up, down, racked } = dumbbellPair(stance({ width: 0.22, toesOut: 10 }))
const pressed = (share: number) => racked(0, along(PATH, share), -105 + 60 * share)

const camera = { yaw: 42, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        ...up(0),
        [51, 63, (u) => racked(0.15 * (1 - soft(u)))],
        [72, 94, (u) => pressed(soft(u))],
        [106, 132, (u) => pressed(1 - soft(u))],
        ...down(144),
      ]),
    },
    { camera, still: 0.5, reps: 1 },
  ),
  (body) => levelDumbbells(camera, body),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.21, to: 0.14 },
    { point: 'footR', from: 0.21, to: 0.14 },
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

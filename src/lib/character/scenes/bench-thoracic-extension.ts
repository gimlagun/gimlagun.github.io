import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, HIP, lerp, RAD, SHOULDER, sub, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { feet, onLaces, sides, spine } from '../poses'
import { authored } from '../scene'
import { headFollows, stretched } from '../stretches'

// On both knees, the elbows on the edge of a bench with the forearms upright. The hips go back and the chest sinks
// between the arms, with the head clear of the bench.
const TOP = 0.45
const ELBOW: V3 = [-0.2, 0.17, TOP + 0.044]
const HAND = add(ELBOW, [0, 0, 1], MANNEQUIN.forearm - 0.001)
const KNEE: V3 = [0.35, 0, 0.06]
const EDGE = ELBOW[0] + 0.002

const bench: Gear[] = [
  ...[-0.34, 0.34].map((y): Gear => ({
    kind: 'rod',
    a: [EDGE - 0.16, y, 0],
    b: [EDGE - 0.16, y, TOP - 0.09],
    r: 0.022,
    back: 3,
    name: 'bench',
  })),
  {
    kind: 'box',
    min: [EDGE - 0.32, -0.45, TOP - 0.07],
    max: [EDGE, 0.45, TOP],
    back: 1,
    name: 'bench',
  },
]

export const scene = headFollows(
  authored(
    {
      keys: dense(36, (t) => {
        const down = stretched(t, [0.44, 0.68])
        // The shoulders go round the elbows, and the hips stay on the thighs.
        const angle = (30 - 42 * down) * RAD
        const neck = add(
          [ELBOW[0], 0, ELBOW[2]],
          [Math.cos(angle), 0, Math.sin(angle)],
          MANNEQUIN.upperArm - 0.001,
        )
        // The upper back opens; the lower back stays long.
        const arch = 4 + 14 * down
        const shape = spine({ pitch: arch / 2 }, { pitch: -arch / 2 })
        const long = Math.hypot(...shape)
        const { mid: hip } = bend(neck, KNEE, long, MANNEQUIN.thigh, [1, 0, 0.6])
        const way = sub(neck, hip)
        const lean = (Math.atan2(-way[0], way[2]) - Math.atan2(-shape[0], shape[2])) / RAD
        return {
          hip,
          pelvis: { pitch: lean + arch / 2 },
          chest: { pitch: lean - arch / 2 },
          face: { pitch: 94 + 50 * (1 - (1 - down) ** 4) },
          ...feet(sides((side) => onLaces({ ball: [KNEE[0] + 0.53, side * HIP, 0], toward: 180 }))),
          knees: [-1, 0, -1],
          hands: sides((side) => [HAND[0], side * HAND[1], HAND[2]]),
          elbows: sides((side) =>
            sub(
              [ELBOW[0], side * ELBOW[1], ELBOW[2]],
              lerp([neck[0], side * SHOULDER, neck[2]], [HAND[0], side * HAND[1], HAND[2]], 0.5),
            ),
          ),
        }
      }),
      gear: () => bench,
    },
    { camera: { yaw: 30, pitch: 12 }, still: 0.55, reps: 1 },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'elbowL', on: 'bench' },
    { point: 'elbowR', on: 'bench' },
    { point: 'kneeL' },
    { point: 'kneeR' },
    { point: 'ankleL' },
    { point: 'ankleR' },
  ],
  holds: [],
}

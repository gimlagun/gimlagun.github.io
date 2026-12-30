import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, RAD, SHOULDER, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { CURL, dumbbellAt, inPalm } from '../curls'
import { inclineBench } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { lying, lyingSides, SPINE } from '../poses'
import { authored } from '../scene'

// Lying back at 50 degrees. The upper arms hang straight down beside the bench, behind the chest, and stay
// there. The palms face forward, so the dumbbells lie across.
const INCLINE = 50
const [ELBOW, HAND] = [0.245, 0.3]
const camera = { yaw: -20, pitch: 9 }
const body = lying({ incline: INCLINE, ankles: 0.44, width: 0.3 })
const neck = add(body.hip, frameOf(body.chest).u, SPINE)
const down = Math.sqrt(MANNEQUIN.upperArm ** 2 - (ELBOW - SHOULDER) ** 2)
const fore = Math.sqrt(MANNEQUIN.forearm ** 2 - (HAND - ELBOW) ** 2)

// By its own depth, so that the near dumbbell passes in front of the thigh and the far one behind the seat.
const bench = inclineBench(body.hip, INCLINE).map((item): Gear =>
  item.kind === 'box' ? { ...item, hides: false, back: 0.25 } : item,
)
const bells = (now: Pick<Body, 'arms'>): Gear[] =>
  (['L', 'R'] as const).flatMap((k) =>
    dumbbellAt(camera, now, k, { grip: inPalm(now.arms[k], 'up', { ahead: 1 }), size: 0.85 }),
  )

export const scene = authored(
  {
    keys: dense(36, (t) => {
      const angle = (4 + 132 * ease(CURL, t)) * RAD
      return {
        ...body,
        hands: lyingSides((side): V3 => [
          neck[0] + fore * Math.sin(angle),
          side * HAND,
          neck[2] - down - fore * Math.cos(angle),
        ]),
        // Square to the line from the shoulder to the hand.
        elbows: lyingSides((): V3 => [-Math.cos(angle / 2), 0, -Math.sin(angle / 2)]),
      }
    }),
    gear: (now) => [...bench, ...bells(now)],
  },
  { camera, still: 0.24, reps: 1 },
)

export const checks: SceneChecks = {
  planted: onItsBench,
  holds: holding('dumbbellL', 'dumbbellR'),
}

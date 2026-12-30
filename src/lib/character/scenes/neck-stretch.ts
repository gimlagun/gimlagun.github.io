import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { atSides, squat, stance } from '../poses'
import { authored, type Part } from '../scene'
import { alive, breath, headFollows } from '../stretches'

// Standing tall with the arms relaxed. One ear sinks toward its shoulder, then the other; then the chin turns
// to one shoulder and to the other. The shoulders stay level and no hand pulls.
const stand = { ...squat({ on: stance({ width: 0.24, toesOut: 8 }) }), ...atSides() }

/** The four holds. */
const HOLDS = [0, 0.25, 0.5, 0.75].map((from): Part => [from + 0.08, from + 0.17])
const [FIRST, ...THEN] = HOLDS as [Part, ...Part[]]

/** There, a hold in which the neck gives way with the breath, and back, from one time to another. */
const held = (t: number, from: number) => {
  const into = ease(
    [
      [0, 0],
      [from + 0.01, 0],
      [from + 0.08, 1],
      [from + 0.17, 1],
      [from + 0.24, 0],
      [1, 0],
    ],
    t,
  )
  return alive(into, t, [from + 0.08, from + 0.17], 0.07)
}

export const scene = headFollows(
  authored(
    {
      handsOnChest: true,
      keys: dense(80, (t) => ({
        ...stand,
        // The chest breathes: a head that only turns would look like a photograph.
        chest: { pitch: -0.8 * HOLDS.reduce((sum, [from, to]) => sum + breath(t, from, to, 1), 0) },
        face: { roll: 32 * (held(t, 0) - held(t, 0.25)), yaw: 58 * (held(t, 0.5) - held(t, 0.75)) },
      })),
    },
    {
      camera: { yaw: 72, pitch: 6 },
      still: 0.12,
      parts: { enter: [0, FIRST[0]], work: FIRST, then: THEN, exit: [0.92, 1], workSeconds: 4 },
    },
  ),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [],
}

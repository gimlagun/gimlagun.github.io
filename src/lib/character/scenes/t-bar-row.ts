import { add, lerp, unit, sub, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { besideArm, sides, stance } from '../poses'
import { bentOver, elbowsBack, hangs, onTrunk, rowed, solve } from '../rows'
import { authored } from '../scene'

// Astride a bar that turns about its far end on the floor behind. The hands go along its arc, from under
// the shoulders to the lower chest.
const CAMERA = { yaw: 42, pitch: 9 }
const GRIP = 0.1
const PIVOT: V3 = [1.35, 0, 0.04]
const { neck, ...body } = bentOver(stance({ width: 0.46, toesOut: 16 }), {
  lean: 45,
  shoulders: -0.17,
  leg: 0.79,
})
const AHEAD = 0.04
const low: V3 = [neck[0] - AHEAD, 0, neck[2] - hangs(GRIP, AHEAD)]
const far = (p: V3) => Math.hypot(...sub(p, PIVOT))
/** Where the arc of the hands meets the chest. */
const touch = (down: number) => onTrunk(neck, body.chest, { forward: 0.17, down, out: 0 })
const high = touch(solve(0.15, 0.4, (down) => far(low) - far(touch(down))))
const angle = ([x, , z]: V3) => Math.atan2(z - PIVOT[2], PIVOT[0] - x)

function tBar({ arms }: Pick<Body, 'arms'>): Gear[] {
  const palm = (k: 'L' | 'R') => lerp(arms[k].end, arms[k].tip, 0.5)
  const hand = lerp(palm('L'), palm('R'), 0.5)
  const along = unit(sub(hand, PIVOT))
  const end = add(hand, along, 0.36)
  const at = (share: number) => lerp(PIVOT, end, share)
  const piece = (from: number, to: number): Gear => ({
    kind: 'rod',
    a: at(from),
    b: at(to),
    r: 0.016,
    name: 'bar',
  })
  return [
    { kind: 'box', min: [1.26, -0.08, 0], max: [1.44, 0.08, 0.07], name: 'anchor' },
    // In pieces, each one between the legs or in front of them by itself.
    ...[0, 1, 2, 3, 4].map((i) => piece(i / 5, (i + 1) / 5)),
    { kind: 'disc', at: add(hand, along, 0.3), axis: along, r: 0.13, thick: 0.07, name: 'plate' },
    // Palms facing each other on two short grips.
    {
      kind: 'rod',
      a: add(palm('L'), along, 0.06),
      b: add(palm('R'), along, 0.06),
      r: 0.014,
      name: 'handle',
    },
    ...(['L', 'R'] as const).map((k) =>
      besideArm(
        {
          kind: 'rod',
          a: add(palm(k), along, -0.06),
          b: add(palm(k), along, 0.06),
          r: 0.016,
          name: 'handle',
        },
        arms[k] as Body['arms']['L'],
        CAMERA,
      ),
    ),
  ]
}

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const turn = angle(low) + (angle(high) - angle(low)) * rowed(t)
    const x = PIVOT[0] - far(low) * Math.cos(turn)
    const z = PIVOT[2] + far(low) * Math.sin(turn)
    return {
      ...body,
      hands: sides((side) => [x, side * GRIP, z]),
      elbows: elbowsBack(body.chest, 0.4),
    }
  }),
  gear: tBar,
}

export const scene = authored(movement, { camera: CAMERA, still: 0.42, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('handle'),
}

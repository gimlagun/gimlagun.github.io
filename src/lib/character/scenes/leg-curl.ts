import { lerp, type Body, type Gear } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted, type CharacterScene } from '../scene'

// Face down with the knees just past the end of the pad, where the lever turns.
const mannequin = animationOf('leg-curl')
const lying = converted(
  {
    ...mannequin,
    props: [{ kind: 'bench', at: [0.07, 0.395], length: 0.92 }, { kind: 'legRoller' }],
  },
  { camera: { yaw: 28, pitch: 16 }, still: 0.45, reps: 1, hints: { handsOut: 0.24 } },
)

/** Two handles under the head end, and the posts that carry the lever. */
function frame({ arms, legs }: Body): Gear[] {
  const knee = lerp(legs.L.mid, legs.R.mid, 0.5)
  return (['L', 'R'] as const).flatMap((k): Gear[] => {
    const hand = lerp(arms[k].end, arms[k].tip, 0.45)
    const y = Math.sign(hand[1])
    const light = { kind: 'rod', tone: 'light', name: 'frame' } as const
    return [
      { ...light, a: [knee[0], y * 0.21, 0], b: [knee[0], y * 0.21, knee[2]], r: 0.02 },
      { ...light, a: [hand[0], y * 0.1, 0.34], b: hand, r: 0.016, name: 'handles' },
      {
        kind: 'rod',
        a: [hand[0], hand[1] - 0.06, hand[2]],
        b: [hand[0], hand[1] + 0.06, hand[2]],
        r: 0.02,
        name: 'handles',
      },
    ]
  })
}
/** The near end of the roller and its lever are always in front of the near leg. */
const over = (item: Gear): Gear => {
  const y = item.kind === 'rod' ? item.b[1] : item.kind === 'band' ? (item.points[0]?.[1] ?? 0) : 0
  return item.name === 'legRoller' && y < 0 ? { ...item, back: -0.15 } : item
}
export const scene: CharacterScene = {
  ...lying,
  body: (t) => {
    const body = lying.body(t)
    return { ...body, gear: [...(body.gear ?? []).map(over), ...frame(body)] }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'bench' },
    { point: 'back', on: 'bench' },
  ],
  holds: holding('handles'),
}

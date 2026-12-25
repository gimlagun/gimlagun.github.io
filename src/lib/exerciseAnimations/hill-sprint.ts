import type { ExerciseAnimation, ExerciseAnimationKey, Vec2 } from '../exerciseAnimation'
import { INCLINE_DEGREES, INCLINE_PIVOT, inclineSurface } from './incline-walk'
import { sprint } from './sprint'

type Sides = { L: Vec2; R: Vec2 }

const rise = inclineSurface(0)
const lift = ([x, y]: Vec2): Vec2 => [x, y + inclineSurface(x)]
const raise = ([x, y]: Vec2): Vec2 => [x, y + rise - 0.06]

// The sprint stride on a slope: the feet follow the hill and the body leans into it.
export const hillSprint: ExerciseAnimation = {
  catalogId: 'hill-sprint',
  frames: 18,
  props: [{ kind: 'bench', at: INCLINE_PIVOT, angle: INCLINE_DEGREES, length: 1.1 }],
  keys: sprint.keys.map((key): ExerciseAnimationKey => {
    const feet = key.feet as Sides
    const hands = key.hands as Sides | undefined
    return {
      ...key,
      hip: raise(key.hip ?? [0, 0.89]),
      ...(key.lean ? { lean: [18, 2] } : {}),
      ...(hands ? { hands: { L: raise(hands.L), R: raise(hands.R) } } : {}),
      feet: { L: lift(feet.L), R: lift(feet.R) },
    }
  }),
}

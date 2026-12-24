import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

/** The deck rises toward -x from its pivot, 0.15 m up. It is long enough for the whole stride. */
export const INCLINE_PIVOT: [number, number] = [0.45, 0.15]
export const INCLINE_DEGREES = 10
const SLOPE = Math.tan((INCLINE_DEGREES * Math.PI) / 180)
/** Height of the deck surface under a given x. */
export const inclineSurface = (x: number) => INCLINE_PIVOT[1] + (INCLINE_PIVOT[0] - x) * SLOPE

export const inclineWalk: ExerciseAnimation = {
  catalogId: 'incline-walk',
  frames: 36,
  props: [{ kind: 'bench', at: INCLINE_PIVOT, angle: INCLINE_DEGREES, length: 1.1 }],
  keys: walkCycle({ lean: [8, 0], hands: null }).map((key, index): ExerciseAnimationKey => {
    const feet = key.feet as { L: [number, number]; R: [number, number] }
    const lift = ([x, y]: [number, number]): [number, number] => [x, y + inclineSurface(x)]
    return {
      ...key,
      hip: [0, (key.hip?.[1] ?? 0.92) + inclineSurface(0.3)],
      feet: { L: lift(feet.L), R: lift(feet.R) },
      foot: { L: 0, R: 0 },
      armAngle: [{ L: 22, R: -22 }, 0, { L: -22, R: 22 }, 0][index],
      elbowAngle: -18,
    }
  }),
}

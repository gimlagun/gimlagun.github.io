import type { ExerciseAnimation } from '../exerciseAnimation'
import { woodChop } from './wood-chop'

/** The wood chop against a band, which starts a step farther away. */
export const bandWoodChop: ExerciseAnimation = {
  ...woodChop,
  catalogId: 'band-wood-chop',
  props: [{ kind: 'bandAnchor', at: [-0.8, 2.0], to: 'hands' }],
}

import type { ExerciseAnimation } from '../exerciseAnimation'
import { pedalling } from './pedalling'

export const cycling: ExerciseAnimation = {
  catalogId: 'cycling',
  frames: 24,
  props: [{ kind: 'bike' }],
  keys: pedalling({ frames: 24, lean: [40, 5], hands: () => [-0.42, 0.98] }),
}

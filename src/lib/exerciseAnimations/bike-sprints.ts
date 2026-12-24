import type { ExerciseAnimation } from '../exerciseAnimation'
import { pedalling } from './pedalling'

export const bikeSprints: ExerciseAnimation = {
  catalogId: 'bike-sprints',
  frames: 12,
  props: [{ kind: 'bike' }],
  keys: pedalling({ frames: 12, lean: [50, 5], hands: () => [-0.42, 0.98] }),
}

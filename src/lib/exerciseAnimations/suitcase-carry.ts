import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const suitcaseCarry: ExerciseAnimation = {
  catalogId: 'suitcase-carry',
  frames: 36,
  load: 'kettlebell',
  loadSide: 'L',
  keys: walkCycle({ lean: [2, 0], hands: { L: [-0.016, 0.84], R: [0, 0.86] } }),
}

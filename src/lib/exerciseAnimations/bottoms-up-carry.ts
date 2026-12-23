import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const bottomsUpCarry: ExerciseAnimation = {
  catalogId: 'bottoms-up-carry',
  frames: 36,
  load: 'kettlebell',
  loadSide: 'L',
  keys: walkCycle({ lean: [2, 0], hands: { L: [-0.18, 1.39], R: [0, 0.86] } }),
}

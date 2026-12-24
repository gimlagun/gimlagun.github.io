import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const farmerCarry: ExerciseAnimation = {
  catalogId: 'farmer-carry',
  frames: 36,
  load: 'dumbbell',
  keys: walkCycle({ lean: [3, 0], hands: { L: [-0.024, 0.84], R: [-0.024, 0.84] } }),
}

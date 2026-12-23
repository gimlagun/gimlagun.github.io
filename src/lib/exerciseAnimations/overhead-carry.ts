import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const overheadCarry: ExerciseAnimation = {
  catalogId: 'overhead-carry',
  frames: 36,
  load: 'dumbbell',
  keys: walkCycle({ lean: [0, 0], hands: { L: [-0.02, 1.82], R: [-0.02, 1.82] } }),
}

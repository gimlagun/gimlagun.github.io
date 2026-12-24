import type { ExerciseAnimation } from '../exerciseAnimation'
import { walkCycle } from './walk-cycle'

export const frontRackCarry: ExerciseAnimation = {
  catalogId: 'front-rack-carry',
  frames: 36,
  load: 'kettlebell',
  loadSide: 'L',
  loadUpright: true,
  keys: walkCycle({ lean: [0, 0], hands: { L: [-0.16, 1.3], R: [0, 0.86] } }),
}

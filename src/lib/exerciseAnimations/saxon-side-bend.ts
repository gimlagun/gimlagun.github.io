import type { ExerciseAnimation } from '../exerciseAnimation'

export const saxonSideBend: ExerciseAnimation = {
  catalogId: 'saxon-side-bend',
  frames: 144,
  view: 'front',
  load: 'dumbbell-end',
  keys: [
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.02, 1.9] },
    { t: 0.2, leanSide: 18 },
    { t: 0.35, leanSide: 18 },
    { t: 0.5, leanSide: 0 },
    { t: 0.7, leanSide: -18 },
    { t: 0.85, leanSide: -18 },
  ],
}

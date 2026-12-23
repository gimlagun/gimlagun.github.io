import type { ExerciseAnimation } from '../exerciseAnimation'

export const sidePlank: ExerciseAnimation = {
  catalogId: 'side-plank',
  frames: 72,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.44],
      lean: [0, 0],
      // Sideways torso lean, one arm propping on the floor and one reaching
      // up, both legs stacked toward one side.
      leanSide: 55,
      armAbduct: { L: 180, R: 0 },
      legAbduct: { L: 65, R: -65 },
    },
    { t: 0.45, hip: [0, 0.47] },
    { t: 0.55, hip: [0, 0.47] },
  ],
}

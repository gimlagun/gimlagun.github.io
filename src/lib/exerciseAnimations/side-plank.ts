import type { ExerciseAnimation } from '../exerciseAnimation'

export const sidePlank: ExerciseAnimation = {
  catalogId: 'side-plank',
  frames: 144,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.44],
      lean: [0, 0],
      // Sideways torso lean, one arm propping on the floor and one reaching
      // up, both legs stacked toward one side.
      leanSide: 74,
      // The propping arm bends at the elbow so the forearm stays close to the
      // floor instead of driving the hand through it; the free arm reaches up.
      hands: { L: [0, 0.41], R: [0.2543, 0.5659] },
      armBend: -1,
      armAbduct: { L: 180, R: 0 },
      legAbduct: { L: 65, R: -65 },
    },
    { t: 0.45, hip: [0, 0.47] },
    { t: 0.55, hip: [0, 0.47] },
  ],
}

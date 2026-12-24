import type { ExerciseAnimation } from '../exerciseAnimation'

export const superman: ExerciseAnimation = {
  catalogId: 'superman',
  frames: 96,
  keys: [
    {
      // Face down with the arms reaching ahead.
      t: 0.0,
      hip: [0, 0.12],
      lean: [90, 0],
      hands: [-0.995, 0.1],
      feet: [0.827, 0.09],
      foot: 180,
      wrist: 0,
    },
    // The chest, arms and legs float off the floor together while the hips stay down.
    { t: 0.35, lean: [84, -14], hands: [-0.965, 0.35], feet: [0.812, 0.27], foot: 190 },
    { t: 0.65 },
  ],
}

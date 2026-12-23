import type { ExerciseAnimation } from '../exerciseAnimation'

export const standingSideBend: ExerciseAnimation = {
  catalogId: 'standing-side-bend',
  frames: 96,
  view: 'front',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.02, 1.8] },
    { t: 0.2, leanSide: 22 },
    { t: 0.35, leanSide: 22 },
    { t: 0.5, leanSide: 0 },
    { t: 0.7, leanSide: -22 },
    { t: 0.85, leanSide: -22 },
  ],
}

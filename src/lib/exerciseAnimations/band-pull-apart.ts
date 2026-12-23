import type { ExerciseAnimation } from '../exerciseAnimation'

// Front view: arms at chest height with the hands together in front, then pulled apart into a T
// and brought back (the forward reach is foreshortened, so the start is drawn at 55 degrees).
export const bandPullApart: ExerciseAnimation = {
  catalogId: 'band-pull-apart',
  frames: 48,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [0, 1.38],
      armAbduct: { L: 55, R: 55 },
    },
    { t: 0.45, armAbduct: { L: 88, R: 88 } },
    { t: 0.55, armAbduct: { L: 88, R: 88 } },
  ],
}

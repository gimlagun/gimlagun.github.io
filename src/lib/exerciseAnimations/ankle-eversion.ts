import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above with the legs straight: one foot turns outward against the
// band while the legs and the other foot stay still.
export const ankleEversion: ExerciseAnimation = {
  catalogId: 'ankle-eversion',
  frames: 60,
  view: 'top',
  props: [{ kind: 'footBand' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 115, R: 65 },
      elbowAngle: 0,
      feet: { L: [0.81, 0.93], R: [0.81, 0.67] },
      foot: 180,
    },
    { t: 0.4, foot: { L: 225, R: 180 } },
    { t: 0.55 },
  ],
}

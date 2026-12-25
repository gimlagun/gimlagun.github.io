import type { ExerciseAnimation } from '../exerciseAnimation'

export const pendlayRow: ExerciseAnimation = {
  catalogId: 'pendlay-row',
  frames: 60,
  keys: [
    // Torso near parallel to the floor, the bar resting dead on the floor.
    {
      t: 0.0,
      hip: [0.3, 0.68],
      lean: [78, 8],
      feet: [0, 0.09],
      hands: [-0.2, 0.225],
      bar: [-0.2, 0.225],
    },
    // Rowed explosively to the lower chest.
    { t: 0.3, hands: [-0.2, 0.66], bar: [-0.2, 0.66] },
    { t: 0.4, hands: [-0.2, 0.66], bar: [-0.2, 0.66] },
    // Returned to the floor for a dead stop before each rep.
    { t: 0.7, hands: [-0.2, 0.225], bar: [-0.2, 0.225] },
  ],
}

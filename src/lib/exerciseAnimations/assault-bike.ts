import type { ExerciseAnimation } from '../exerciseAnimation'

// Seated, torso leaned forward as in cycling; the handles pump back and forth with the legs.
export const assaultBike: ExerciseAnimation = {
  catalogId: 'assault-bike',
  frames: 24,
  props: [{ kind: 'bike' }],
  keys: [
    {
      t: 0.0,
      hip: [0.2, 0.55],
      lean: [35, 5],
      hands: { L: [-0.34, 0.66], R: [-0.24, 0.58] },
      feet: { L: [0.22, 0.43], R: [0.22, 0.09] },
    },
    { t: 0.25, feet: { L: [0.05, 0.26], R: [0.39, 0.26] } },
    {
      t: 0.5,
      hands: { L: [-0.24, 0.58], R: [-0.34, 0.66] },
      feet: { L: [0.22, 0.09], R: [0.22, 0.43] },
    },
    { t: 0.75, feet: { L: [0.39, 0.26], R: [0.05, 0.26] } },
  ],
}

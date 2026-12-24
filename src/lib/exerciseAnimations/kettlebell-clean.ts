import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellClean: ExerciseAnimation = {
  catalogId: 'kettlebell-clean',
  frames: 60,
  load: 'kettlebell',
  loadSide: 'L',
  loadUpright: true,
  keys: [
    // Hike the bell back between the legs, free arm out of the way.
    {
      t: 0.0,
      hip: [0.14, 0.72],
      lean: [48, 10],
      feet: [0, 0.09],
      hands: { L: [0.12, 0.58], R: [0.1, 0.8] },
    },
    // The hips snap and the bell travels up close to the body.
    { t: 0.24, hip: [0, 0.92], lean: [0, 0], hands: { L: [-0.2, 1.02], R: [0.08, 0.88] } },
    // Catch it in the rack, forearm vertical.
    { t: 0.4, hands: { L: [-0.16, 1.3], R: [0.06, 0.87] } },
    { t: 0.62 },
    { t: 0.8, hip: [0.04, 0.86], lean: [14, 4], hands: { L: [-0.24, 0.92], R: [0.08, 0.84] } },
  ],
}

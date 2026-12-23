import type { ExerciseAnimation } from '../exerciseAnimation'

export const proneRow: ExerciseAnimation = {
  catalogId: 'prone-row',
  frames: 48,
  keys: [
    {
      t: 0,
      hip: [0, 0.18],
      // Lying face down, arms reaching overhead along the floor.
      lean: [95, 0],
      hands: [-0.97, 0.06],
      feet: [0.8, 0.09],
      foot: 180,
      wrist: 0,
      // Elbows travel up and back, not down through the floor.
      armBend: -1,
    },
    // Pull the elbows to the ribs and squeeze the shoulder blades.
    { t: 0.5, hip: [0, 0.2], lean: [92, 0], hands: [-0.55, 0.07] },
    { t: 0.6, hip: [0, 0.2], lean: [92, 0], hands: [-0.55, 0.07] },
  ],
}

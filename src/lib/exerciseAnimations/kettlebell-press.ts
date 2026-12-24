import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellPress: ExerciseAnimation = {
  catalogId: 'kettlebell-press',
  frames: 72,
  load: 'kettlebell',
  loadSide: 'L',
  loadUpright: true,
  keys: [
    // One bell in the rack, the free arm at the side.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [-0.16, 1.3], R: [0.02, 0.86] },
    },
    // Press to a locked elbow by the ear.
    { t: 0.42, hands: { L: [-0.02, 1.95], R: [0.02, 0.86] } },
    { t: 0.55 },
  ],
}

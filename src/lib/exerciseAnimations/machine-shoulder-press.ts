import type { ExerciseAnimation } from '../exerciseAnimation'

export const machineShoulderPress: ExerciseAnimation = {
  catalogId: 'machine-shoulder-press',
  frames: 60,
  props: [{ kind: 'chestPress', pivot: [-0.31, 1.15] }, { kind: 'barEnd' }],
  keys: [
    // Seated against the backrest, handles level with the shoulders.
    {
      t: 0.0,
      hip: [0.05, 0.52],
      lean: [-3, 0],
      feet: { L: [0.45, 0.09], R: [0.4, 0.09] },
      legBend: 1,
      // Faces the other way from a standing figure, so flat toes point to +x.
      foot: 180,
      hands: [0.22, 1.04],
      armBend: -1,
    },
    // Pressed overhead.
    { t: 0.45, hands: [0.12, 1.48] },
    { t: 0.55, hands: [0.12, 1.48] },
  ],
}

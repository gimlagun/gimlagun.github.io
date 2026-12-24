import type { ExerciseAnimation } from '../exerciseAnimation'

export const machineChestPress: ExerciseAnimation = {
  catalogId: 'machine-chest-press',
  frames: 60,
  props: [{ kind: 'bench', at: [0.05, 0.45], angle: 80 }],
  keys: [
    {
      // Seated against the backrest, handles at chest height.
      t: 0.0,
      hip: [0.05, 0.52],
      lean: [-5, 0],
      feet: { L: [0.45, 0.09], R: [0.4, 0.09] },
      legBend: 1,
      // Faces the other way from a standing figure, so flat toes point to +x.
      foot: 180,
      hands: [0.22, 1.0],
      bar: [0.22, 1.0],
      armBend: -1,
    },
    // Pressed straight forward.
    { t: 0.45, hands: [0.62, 1.0], bar: [0.62, 1.0] },
    { t: 0.55, hands: [0.62, 1.0], bar: [0.62, 1.0] },
  ],
}

import type { ExerciseAnimation } from '../exerciseAnimation'

export const chestSupportedRow: ExerciseAnimation = {
  catalogId: 'chest-supported-row',
  frames: 60,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [0.17, 0.94], angle: 45, length: 0.2 }],
  keys: [
    // Chest against the incline pad, dumbbells hanging toward the floor.
    {
      t: 0.0,
      hip: [0.4, 0.8],
      lean: [38, 10],
      feet: [0.2, 0.09],
      hands: [0.1, 0.58],
    },
    // Elbows pull up and back beside the ribs.
    { t: 0.45, hands: [0.1, 0.85] },
    { t: 0.55, hands: [0.1, 0.85] },
  ],
}

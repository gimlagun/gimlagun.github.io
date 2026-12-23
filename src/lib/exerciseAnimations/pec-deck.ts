import type { ExerciseAnimation } from '../exerciseAnimation'

export const pecDeck: ExerciseAnimation = {
  catalogId: 'pec-deck',
  frames: 60,
  props: [{ kind: 'bench', at: [0.05, 0.45], angle: 80 }],
  keys: [
    {
      // Seated against the backrest, arms open at chest height.
      t: 0.0,
      hip: [0.05, 0.52],
      lean: [-5, 0],
      feet: { L: [0.45, 0.09], R: [0.4, 0.09] },
      legBend: 1,
      hands: [0.12, 1.12],
      armBend: -1,
    },
    // Arms swept together in front of the chest.
    { t: 0.5, hands: [0.45, 1.12] },
    { t: 0.6, hands: [0.45, 1.12] },
  ],
}

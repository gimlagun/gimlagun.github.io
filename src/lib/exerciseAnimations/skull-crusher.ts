import type { ExerciseAnimation } from '../exerciseAnimation'

export const skullCrusher: ExerciseAnimation = {
  catalogId: 'skull-crusher',
  frames: 60,
  barInHands: true,
  props: [{ kind: 'bench', at: [0.12, 0.45] }],
  keys: [
    {
      t: 0.0,
      hip: [0.12, 0.55],
      lean: [80, 5],
      feet: { L: [0.5, 0.09], R: [0.42, 0.09] },
      foot: 180,
      legBend: 1,
      // Upper arms stay just past vertical; only the elbows move.
      armAngle: -170,
      elbowAngle: 0,
    },
    { t: 0.45, elbowAngle: 100 },
    { t: 0.55, elbowAngle: 100 },
  ],
}

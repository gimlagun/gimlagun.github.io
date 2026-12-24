import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellPullover: ExerciseAnimation = {
  catalogId: 'dumbbell-pullover',
  frames: 72,
  load: 'dumbbell',
  props: [{ kind: 'bench', at: [0, 0.45] }],
  keys: [
    // Lying on the bench, dumbbell held straight over the chest.
    {
      t: 0.0,
      hip: [0, 0.55],
      lean: [85, 5],
      feet: { L: [0.38, 0.09], R: [0.3, 0.09] },
      foot: 180,
      legBend: 1,
      // The elbows keep one soft bend; only the shoulders move, so the dumbbell
      // travels on an arc.
      armAngle: -188,
      elbowAngle: 16,
    },
    // Back behind the head until the arms dip just below the bench line.
    { t: 0.45, armAngle: -92 },
    { t: 0.55, armAngle: -92 },
  ],
}

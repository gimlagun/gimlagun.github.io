import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellRow: ExerciseAnimation = {
  catalogId: 'dumbbell-row',
  frames: 48,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [-0.75, 0.45] }],
  // Bench ahead holds the support hand; the working arm hangs free.
  keys: [
    { t: 0.0, hip: [0.15, 0.72], lean: [55, 10], feet: [0, 0.09], hands: [-0.2, 0.4] },
    { t: 0.45, hands: [-0.1, 0.7] },
    { t: 0.55, hands: [-0.1, 0.7] },
  ],
}

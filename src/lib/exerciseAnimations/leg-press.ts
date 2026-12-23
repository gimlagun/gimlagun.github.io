import type { ExerciseAnimation } from '../exerciseAnimation'

export const legPress: ExerciseAnimation = {
  catalogId: 'leg-press',
  frames: 60,
  props: [{ kind: 'legPress', at: [0, 0.36] }],
  keys: [
    { t: 0.0, hip: [0, 0.42], lean: [60, 8], feet: [0.55, 0.62], legBend: 1 },
    { t: 0.45, feet: [0.75, 0.7] },
    { t: 0.55, feet: [0.75, 0.7] },
  ],
}

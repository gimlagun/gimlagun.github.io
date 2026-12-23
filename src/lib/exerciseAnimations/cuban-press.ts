import type { ExerciseAnimation } from '../exerciseAnimation'

export const cubanPress: ExerciseAnimation = {
  catalogId: 'cuban-press',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    // Dumbbells low in front of the thighs.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.12, 0.84] },
    // Upright row: elbows lead up to shoulder height.
    { t: 0.2, hands: [-0.2, 1.3] },
    // External rotation: forearms rotate up while the elbows stay high.
    { t: 0.4, hands: [-0.14, 1.72] },
    // Press overhead.
    { t: 0.55, hands: [-0.02, 1.95] },
    { t: 0.62, hands: [-0.02, 1.95] },
    // Lowering retraces the press, the rotation and the row.
    { t: 0.75, hands: [-0.14, 1.72] },
    { t: 0.88, hands: [-0.2, 1.3] },
  ],
}

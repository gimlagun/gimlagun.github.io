import type { ExerciseAnimation } from '../exerciseAnimation'

export const neutralGripPulldown: ExerciseAnimation = {
  catalogId: 'neutral-grip-pulldown',
  frames: 60,
  props: [{ kind: 'latPulldown', at: [0.02, 1.62] }, { kind: 'barEnd' }],
  keys: [
    // Seated tall, a V-handle held overhead with the palms facing in.
    { t: 0.0, hip: [0, 0.5], lean: [-6, 0], feet: [-0.38, 0.09], hands: [-0.02, 1.47] },
    // The elbows slide down close to the ribs and the handle reaches the upper chest.
    { t: 0.45, lean: [-12, 0], hands: [-0.12, 0.98] },
    { t: 0.55, lean: [-12, 0], hands: [-0.12, 0.98] },
  ],
}

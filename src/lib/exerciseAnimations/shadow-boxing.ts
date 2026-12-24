import type { ExerciseAnimation, Vec2 } from '../exerciseAnimation'

// Fists by the chin; punches travel straight out at shoulder height.
const guard: { L: Vec2; R: Vec2 } = { L: [-0.24, 1.4], R: [-0.18, 1.38] }
const jab: { L: Vec2; R: Vec2 } = { L: [-0.6, 1.3], R: guard.R }
const cross: { L: Vec2; R: Vec2 } = { L: guard.L, R: [-0.64, 1.28] }

export const shadowBoxing: ExerciseAnimation = {
  catalogId: 'shadow-boxing',
  frames: 60,
  keys: [
    // Staggered stance, knees soft, both fists up by the chin.
    {
      t: 0.0,
      hip: [0, 0.86],
      lean: [4, 0],
      feet: { L: [-0.24, 0.09], R: [0.24, 0.09] },
      foot: { L: 0, R: 30 },
      hands: guard,
      wrist: 0,
    },
    // Jab with the lead hand.
    { t: 0.1, hip: [-0.02, 0.84], twist: -8, hands: jab },
    { t: 0.2, hip: [0, 0.86], twist: 0, hands: guard },
    // Cross with the rear hand, the hips turning into it.
    { t: 0.32, hip: [-0.04, 0.84], lean: [6, 0], twist: 14, hands: cross },
    { t: 0.42, hip: [0, 0.86], lean: [4, 0], twist: 0, hands: guard },
    // Again.
    { t: 0.55, hip: [-0.02, 0.84], twist: -8, hands: jab },
    { t: 0.65, hip: [0, 0.86], twist: 0, hands: guard },
    { t: 0.77, hip: [-0.04, 0.84], lean: [6, 0], twist: 14, hands: cross },
    { t: 0.87, hip: [0, 0.86], lean: [4, 0], twist: 0, hands: guard },
  ],
}

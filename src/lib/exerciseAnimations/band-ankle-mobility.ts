import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandAnkleMobility: ExerciseAnimation = {
  catalogId: 'band-ankle-mobility',
  frames: 72,
  props: [
    { kind: 'wall', at: [-0.45, 0] },
    { kind: 'bandAnchor', at: [0.75, 0.12], to: 'ankle' },
  ],
  keys: [
    {
      t: 0.0,
      hip: [0.15, 0.75],
      lean: [8, 0],
      feet: { L: [-0.35, 0.09], R: [0.45, 0.19] },
      foot: { L: 0, R: 70 },
      hands: [-0.42, 1.12],
      wrist: -90,
    },
    { t: 0.4, hip: [0.0, 0.74], lean: [14, 0] },
    { t: 0.55, hip: [0.0, 0.74], lean: [14, 0] },
  ],
}

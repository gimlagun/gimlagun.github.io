import type { ExerciseAnimation } from '../exerciseAnimation'

// The figure faces +x throughout: face up with the head toward -x, then up into
// a half-kneel and a stand without turning round. R is the planted front foot
// with the bell overhead, L the leg that sweeps back to kneel.
export const turkishGetUp: ExerciseAnimation = {
  catalogId: 'turkish-get-up',
  frames: 192,
  load: 'kettlebell',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.16],
      lean: [95, 0],
      legBend: 1,
      hands: { L: [-0.05, 0.08], R: [-0.46, 0.6] },
      feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
      foot: { L: -90, R: 180 },
    },
    {
      t: 0.12,
      hip: [-0.02, 0.22],
      lean: [75, 8],
      hands: { L: [0.02, 0.1], R: [-0.47, 0.81] },
      feet: { L: [0.74, 0.06], R: [0.42, 0.09] },
    },
    {
      t: 0.24,
      hip: [-0.04, 0.32],
      lean: [60, 8],
      hands: { L: [-0.3, 0.06], R: [-0.45, 1.04] },
      feet: { L: [0.72, 0.06], R: [0.42, 0.09] },
    },
    // Lift the hips so the back leg can thread underneath.
    {
      t: 0.36,
      hip: [0, 0.45],
      lean: [35, 8],
      hands: { L: [-0.22, 0.35], R: [-0.25, 1.33] },
      feet: { L: [0.5, 0.08], R: [0.42, 0.09] },
      foot: { L: -130, R: 180 },
    },
    // Half-kneeling: knee under the hips, back toes tucked.
    {
      t: 0.48,
      hip: [0, 0.48],
      lean: [-6, -2],
      hands: { L: [0.2, 0.55], R: [0.03, 1.45] },
      feet: { L: [-0.41, 0.19], R: [0.42, 0.09] },
      foot: { L: -250, R: 180 },
    },
    // Same pose, written so the foot turns the short way from here.
    { t: 0.481, foot: { L: 110, R: 180 } },
    {
      t: 0.6,
      hip: [0.28, 0.92],
      lean: [0, 0],
      hands: { L: [0.23, 0.86], R: [0.3, 1.9] },
      feet: { L: [0.18, 0.09], R: [0.42, 0.09] },
      foot: { L: 180, R: 180 },
    },
    { t: 0.68 },
    {
      t: 0.78,
      hip: [0, 0.48],
      lean: [-6, -2],
      hands: { L: [0.2, 0.55], R: [0.03, 1.45] },
      feet: { L: [-0.41, 0.19], R: [0.42, 0.09] },
      foot: { L: 110, R: 180 },
    },
    { t: 0.781, foot: { L: -250, R: 180 } },
    {
      t: 0.88,
      hip: [-0.04, 0.32],
      lean: [60, 8],
      hands: { L: [-0.3, 0.06], R: [-0.45, 1.04] },
      feet: { L: [0.72, 0.06], R: [0.42, 0.09] },
      foot: { L: -90, R: 180 },
    },
    {
      t: 0.96,
      hip: [0, 0.16],
      lean: [95, 0],
      hands: { L: [-0.05, 0.08], R: [-0.46, 0.6] },
      feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
    },
  ],
}

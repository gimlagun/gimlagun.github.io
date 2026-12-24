import type { ExerciseAnimation } from '../exerciseAnimation'

export const backExtension: ExerciseAnimation = {
  catalogId: 'back-extension',
  frames: 72,
  // Roman chair: the pad sits under the hips, the legs are pinned along it.
  props: [{ kind: 'bench', at: [0.05, 0.78], angle: 40, length: 0.15 }],
  keys: [
    // Top: body in one straight line, hands crossed on the chest.
    {
      t: 0.0,
      hip: [0, 0.85],
      lean: [50, 0],
      feet: [0.62, 0.31],
      foot: 'follow',
      hands: [-0.25, 1.1],
    },
    // Hinge at the hips until the torso hangs toward the floor.
    { t: 0.45, lean: [125, 0], hands: [-0.45, 0.45] },
    { t: 0.55, lean: [125, 0], hands: [-0.45, 0.45] },
  ],
}

/**
 * Declarative mannequin animations for catalog exercises.
 *
 * A spec is a list of key poses over a normalized loop time [0, 1]. Each key
 * inherits every field it does not set from the previous key, and the last key
 * wraps back to the first, so a loop only needs its distinct poses.
 *
 * Coordinates are meters in a side view: [forward, up]. Positive angles lean
 * or swing toward +forward. This is the same data the Blender render pipeline
 * consumes, so a spec drives both the in-app figure and the clay videos.
 */
export type Vec2 = [number, number]

/** A target for both sides, or per side (L/R) for asymmetric poses. */
export type LimbTargets = Vec2 | { L: Vec2; R: Vec2 }

export type ExerciseAnimationKey = {
  t: number
  hip?: Vec2
  /** Lower-spine and chest lean in degrees, or a single lower-spine value. */
  lean?: number | Vec2
  hands?: LimbTargets | null
  feet?: LimbTargets | null
  armBend?: 1 | -1
  legBend?: 1 | -1
  armAbduct?: number
  legAbduct?: number
  /** Direct leg angles in degrees, used when `feet` is null. */
  thighAngle?: number
  kneeAngle?: number
  /** World pitch of the foot/wrist in degrees, or "follow" the parent limb. */
  foot?: number | 'follow'
  wrist?: number | 'follow'
  bar?: Vec2 | null
}

export type ExerciseAnimation = {
  catalogId: string
  frames: number
  /** Projection used to draw the figure. Defaults to the side view. */
  view?: 'side' | 'front'
  /** Weight drawn in the hands: a kettlebell, a dumbbell whose axis lies in
   * the sagittal plane (neutral grip), or one seen end-on (lateral grip). */
  load?: 'kettlebell' | 'dumbbell' | 'dumbbell-end'
  /** Fixed equipment drawn in the scene, if any. */
  equipment?: 'pullupBar' | 'bench'
  /** Resistance band running from the feet to the hands. */
  band?: boolean
  keys: ExerciseAnimationKey[]
}

export const exerciseAnimations: ExerciseAnimation[] = [
  {
    catalogId: 'back-squat',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.92],
        feet: [0, 0.09],
        lean: [0, 0],
        hands: [0.05, 1.34],
        bar: [0.05, 1.34],
      },
      { t: 0.45, hip: [0.1, 0.56], lean: [20, 10], hands: [-0.05, 1.02], bar: [-0.05, 1.02] },
      { t: 0.55, hip: [0.1, 0.56], lean: [20, 10], hands: [-0.05, 1.02], bar: [-0.05, 1.02] },
    ],
  },
  {
    catalogId: 'push-up',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [-0.23, 0.344],
        lean: [70, 0],
        hands: [-0.45, 0.06],
        feet: [0.55, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [-0.262, 0.233], lean: [78, 0] },
      { t: 0.6, hip: [-0.262, 0.233], lean: [78, 0] },
    ],
  },
  {
    catalogId: 'deadlift',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0.18, 0.52],
        feet: [0, 0.09],
        lean: [30, 25],
        hands: [-0.03, 0.31],
        bar: [-0.03, 0.31],
      },
      { t: 0.5, hip: [0.0, 0.92], lean: [4, 2], hands: [0.0, 0.88], bar: [0.0, 0.88] },
      { t: 0.62, hip: [0.0, 0.92], lean: [4, 2], hands: [0.0, 0.88], bar: [0.0, 0.88] },
    ],
  },
  {
    catalogId: 'pull-up',
    frames: 48,
    equipment: 'pullupBar',
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
      { t: 0.5, hip: [0.04, 1.35], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
      { t: 0.6, hip: [0.04, 1.35], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
    ],
  },
  {
    catalogId: 'overhead-press',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.18, 1.3], bar: [-0.18, 1.3] },
      { t: 0.5, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
      { t: 0.6, hip: [0, 0.9], hands: [-0.02, 1.88], bar: [-0.02, 1.88], lean: [-6, 0] },
    ],
  },
  {
    catalogId: 'barbell-curl',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.1, 0.86], bar: [-0.1, 0.86] },
      { t: 0.45, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
      { t: 0.55, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
    ],
  },
  {
    catalogId: 'plank',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [-0.262, 0.233],
        lean: [78, 0],
        hands: [-0.72, 0.06],
        feet: [0.55, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [-0.262, 0.238] },
    ],
  },
  {
    catalogId: 'hanging-leg-raise',
    frames: 48,
    equipment: 'pullupBar',
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5 },
      { t: 0.5, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
      { t: 0.6, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
    ],
  },
  {
    catalogId: 'running',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.9],
        lean: [6, 2],
        hands: { L: [-0.22, 1.12], R: [0.2, 1.0] },
        feet: { L: [-0.18, 0.35], R: [0.3, 0.16] },
        foot: 'follow',
      },
      {
        t: 0.5,
        hip: [0, 0.92],
        hands: { L: [0.2, 1.0], R: [-0.22, 1.12] },
        feet: { L: [0.3, 0.16], R: [-0.18, 0.35] },
      },
    ],
  },
  {
    catalogId: 'cat-cow',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.5],
        lean: [80, 20],
        hands: [-0.45, 0.06],
        feet: [0.43, 0.06],
        foot: 'follow',
      },
      { t: 0.5, hip: [0, 0.54], lean: [100, -20], hands: [-0.45, 0.06], feet: [0.43, 0.06] },
    ],
  },
  {
    catalogId: 'turkish-get-up',
    frames: 144,
    load: 'kettlebell',
    keys: [
      {
        t: 0.0,
        hip: [0, 0.16],
        lean: [95, 0],
        hands: { L: [-0.05, 0.07], R: [-0.46, 0.6] },
        feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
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
        feet: { L: [0.72, 0.06], R: [0.38, 0.09] },
      },
      {
        t: 0.36,
        hip: [0, 0.42],
        lean: [35, 8],
        hands: { L: [-0.2, 0.35], R: [-0.29, 1.29] },
        feet: { L: [0.42, 0.06], R: [0.32, 0.09] },
      },
      {
        t: 0.48,
        hip: [0.05, 0.55],
        lean: [12, 4],
        hands: { L: [-0.25, 0.55], R: [-0.05, 1.5] },
        feet: { L: [0.5, 0.06], R: [0.12, 0.09] },
      },
      {
        t: 0.6,
        hip: [0, 0.92],
        lean: [0, 0],
        hands: { L: [0.05, 0.86], R: [-0.02, 1.9] },
        feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
      },
      {
        t: 0.68,
        hip: [0, 0.92],
        lean: [0, 0],
        hands: { L: [0.05, 0.86], R: [-0.02, 1.9] },
        feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
      },
      {
        t: 0.78,
        hip: [0.05, 0.55],
        lean: [12, 4],
        hands: { L: [-0.25, 0.55], R: [-0.05, 1.5] },
        feet: { L: [0.5, 0.06], R: [0.12, 0.09] },
      },
      {
        t: 0.88,
        hip: [-0.04, 0.32],
        lean: [60, 8],
        hands: { L: [-0.3, 0.06], R: [-0.45, 1.04] },
        feet: { L: [0.72, 0.06], R: [0.38, 0.09] },
      },
      {
        t: 0.96,
        hip: [0, 0.16],
        lean: [95, 0],
        hands: { L: [-0.05, 0.07], R: [-0.46, 0.6] },
        feet: { L: [0.82, 0.06], R: [0.42, 0.09] },
      },
    ],
  },
  {
    catalogId: 'bench-press',
    frames: 48,
    equipment: 'bench',
    keys: [
      {
        t: 0.0,
        hip: [0, 0.55],
        lean: [85, 5],
        feet: [0.15, 0.09],
        hands: [-0.1, 0.9],
        bar: [-0.1, 0.9],
      },
      { t: 0.45, hands: [-0.3, 0.66], bar: [-0.3, 0.66] },
      { t: 0.55, hands: [-0.3, 0.66], bar: [-0.3, 0.66] },
    ],
  },
  {
    catalogId: 'incline-bench-press',
    frames: 48,
    equipment: 'bench',
    keys: [
      {
        t: 0.0,
        hip: [0.1, 0.5],
        lean: [60, 5],
        feet: [0.2, 0.09],
        hands: [-0.12, 1.02],
        bar: [-0.12, 1.02],
      },
      { t: 0.45, hands: [-0.28, 0.7], bar: [-0.28, 0.7] },
      { t: 0.55, hands: [-0.28, 0.7], bar: [-0.28, 0.7] },
    ],
  },
  {
    catalogId: 'dumbbell-bench-press',
    frames: 48,
    equipment: 'bench',
    keys: [
      { t: 0.0, hip: [0, 0.55], lean: [85, 5], feet: [0.15, 0.09], hands: [-0.12, 0.88] },
      { t: 0.45, hands: [-0.32, 0.68] },
      { t: 0.55, hands: [-0.32, 0.68] },
    ],
  },
  {
    catalogId: 'cable-fly',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [-5, 0], feet: [0, 0.09], hands: [0.05, 1.2] },
      { t: 0.45, hands: [-0.5, 1.25] },
      { t: 0.55, hands: [-0.5, 1.25] },
    ],
  },
  {
    catalogId: 'chest-dip',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.95], lean: [8, 0], feet: null, kneeAngle: 30, hands: [0.05, 0.95] },
      { t: 0.45, hip: [0, 0.78] },
      { t: 0.55, hip: [0, 0.78] },
    ],
  },
  {
    catalogId: 'chin-up',
    frames: 48,
    equipment: 'pullupBar',
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [-0.05, 2.05], thighAngle: 5, kneeAngle: 15 },
      { t: 0.45, hip: [0.04, 1.35], lean: [-8, 0], kneeAngle: 30 },
      { t: 0.55, hip: [0.04, 1.35], lean: [-8, 0], kneeAngle: 30 },
    ],
  },
  {
    catalogId: 'lat-pulldown',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.22, 0.52], lean: [-6, 0], feet: [0.5, 0.09], hands: [-0.1, 1.3] },
      { t: 0.45, hands: [-0.26, 0.98] },
      { t: 0.55, hands: [-0.26, 0.98] },
    ],
  },
  {
    catalogId: 'barbell-row',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0.15, 0.75],
        lean: [55, 10],
        feet: [0, 0.09],
        hands: [-0.35, 0.45],
        bar: [-0.35, 0.45],
      },
      { t: 0.45, hands: [-0.15, 0.75], bar: [-0.15, 0.75] },
      { t: 0.55, hands: [-0.15, 0.75], bar: [-0.15, 0.75] },
    ],
  },
  {
    catalogId: 'dumbbell-row',
    frames: 48,
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0.15, 0.72], lean: [55, 10], feet: [0, 0.09], hands: [-0.3, 0.42] },
      { t: 0.45, hands: [-0.12, 0.7] },
      { t: 0.55, hands: [-0.12, 0.7] },
    ],
  },
  {
    catalogId: 'front-squat',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.92],
        lean: [0, 0],
        feet: [0, 0.09],
        hands: [-0.15, 1.35],
        bar: [-0.15, 1.35],
      },
      { t: 0.45, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
      { t: 0.55, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
    ],
  },
  {
    catalogId: 'romanian-deadlift',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [4, 2], feet: [0, 0.09], hands: [0, 0.88], bar: [0, 0.88] },
      { t: 0.45, hip: [0.18, 0.78], lean: [40, 10], hands: [-0.05, 0.62], bar: [-0.05, 0.62] },
      { t: 0.55, hip: [0.18, 0.78], lean: [40, 10], hands: [-0.05, 0.62], bar: [-0.05, 0.62] },
    ],
  },
  {
    catalogId: 'leg-press',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.35, 0.42], lean: [60, 8], feet: [0.25, 0.45] },
      { t: 0.45, feet: [-0.15, 0.65] },
      { t: 0.55, feet: [-0.15, 0.65] },
    ],
  },
  {
    catalogId: 'walking-lunge',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.8], lean: [6, 2], feet: { L: [-0.28, 0.09], R: [0.32, 0.09] } },
      { t: 0.45, hip: [0, 0.52] },
      { t: 0.55, hip: [0, 0.52] },
    ],
  },
  {
    catalogId: 'bulgarian-split-squat',
    frames: 48,
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0, 0.78], lean: [6, 2], feet: { L: [-0.25, 0.09], R: [0.3, 0.4] } },
      { t: 0.45, hip: [0, 0.55] },
      { t: 0.55, hip: [0, 0.55] },
    ],
  },
  {
    catalogId: 'dumbbell-shoulder-press',
    frames: 48,
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.15, 1.28] },
      { t: 0.45, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
      { t: 0.55, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
    ],
  },
  {
    catalogId: 'lateral-raise',
    frames: 48,
    view: 'front',
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
      { t: 0.45, hands: [-0.05, 1.2], armAbduct: 70 },
      { t: 0.55, hands: [-0.05, 1.2], armAbduct: 70 },
    ],
  },
  {
    catalogId: 'front-raise',
    frames: 48,
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
      { t: 0.45, hands: [-0.5, 1.35] },
      { t: 0.55, hands: [-0.5, 1.35] },
    ],
  },
  {
    catalogId: 'reverse-fly',
    frames: 48,
    view: 'front',
    load: 'dumbbell-end',
    keys: [
      { t: 0.0, hip: [0.05, 0.88], lean: [15, 5], feet: [0, 0.09], hands: [-0.3, 1.05] },
      { t: 0.45, hands: [0.1, 1.05], armAbduct: 60 },
      { t: 0.55, hands: [0.1, 1.05], armAbduct: 60 },
    ],
  },
  {
    catalogId: 'face-pull',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.45, 1.35] },
      { t: 0.45, hands: [-0.1, 1.3] },
      { t: 0.55, hands: [-0.1, 1.3] },
    ],
  },
  {
    catalogId: 'hammer-curl',
    frames: 48,
    load: 'dumbbell',
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.05, 0.84] },
      { t: 0.45, hands: [-0.2, 1.2] },
      { t: 0.55, hands: [-0.2, 1.2] },
    ],
  },
  {
    catalogId: 'triceps-pushdown',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.2, 1.28] },
      { t: 0.45, hands: [0, 0.82] },
      { t: 0.55, hands: [0, 0.82] },
    ],
  },
  {
    catalogId: 'overhead-triceps-extension',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.08, 1.52] },
      { t: 0.45, hands: [0, 1.88] },
      { t: 0.55, hands: [0, 1.88] },
    ],
  },
  {
    catalogId: 'skull-crusher',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.12, 0.55], lean: [80, 5], feet: [0.2, 0.09], hands: [-0.25, 0.72] },
      { t: 0.45, hands: [-0.55, 0.95] },
      { t: 0.55, hands: [-0.55, 0.95] },
    ],
  },
  {
    catalogId: 'preacher-curl',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.05, 0.75], lean: [20, 5], feet: [0, 0.09], hands: [-0.25, 0.85] },
      { t: 0.45, hands: [-0.45, 1.05] },
      { t: 0.55, hands: [-0.45, 1.05] },
    ],
  },
  {
    catalogId: 'band-curl',
    frames: 48,
    band: true,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
      { t: 0.45, hands: [-0.26, 1.2], lean: [-2, 0] },
      { t: 0.55, hands: [-0.26, 1.2], lean: [-2, 0] },
    ],
  },
  {
    catalogId: 'side-plank',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.25], lean: [85, 0], hands: [-0.3, 0.06], feet: [0.6, 0.06] },
      { t: 0.45, hip: [0, 0.28] },
      { t: 0.55, hip: [0, 0.28] },
    ],
  },
  {
    catalogId: 'dead-bug',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.18],
        lean: [93, 0],
        hands: { L: [-0.4, 0.6], R: [0.1, 0.15] },
        feet: { L: [0.7, 0.1], R: [0.3, 0.35] },
      },
      {
        t: 0.5,
        hands: { L: [0.1, 0.15], R: [-0.4, 0.6] },
        feet: { L: [0.3, 0.35], R: [0.7, 0.1] },
      },
    ],
  },
  {
    catalogId: 'hollow-hold',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.18], lean: [80, -10], hands: [-0.55, 0.45], feet: [0.35, 0.3] },
      { t: 0.45, hip: [0, 0.2], feet: [0.38, 0.33] },
      { t: 0.55, hip: [0, 0.2], feet: [0.38, 0.33] },
    ],
  },
  {
    catalogId: 'ab-wheel-rollout',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.25, 0.34], lean: [55, 5], hands: [-0.22, 0.08], feet: [0.45, 0.06] },
      { t: 0.45, hip: [0.15, 0.3], lean: [85, 5] },
      { t: 0.55, hip: [0.15, 0.3], lean: [85, 5] },
    ],
  },
  {
    catalogId: 'rowing',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.25, 0.45], lean: [20, 5], feet: [-0.3, 0.25], hands: [-0.35, 0.85] },
      { t: 0.25, hip: [0.18, 0.5], lean: [5, 5], hands: [-0.2, 0.9] },
      { t: 0.5, hip: [0.15, 0.5], lean: [-15, 5], hands: [-0.1, 1.0] },
      { t: 0.75, hip: [0.2, 0.48], lean: [5, 5], hands: [-0.25, 0.9] },
    ],
  },
  {
    catalogId: 'cycling',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0.2, 0.55],
        lean: [45, 5],
        hands: [-0.3, 0.6],
        feet: { L: [0.35, 0.35], R: [0.1, 0.12] },
      },
      { t: 0.5, feet: { L: [0.1, 0.12], R: [0.35, 0.35] } },
    ],
  },
  {
    catalogId: 'jump-rope',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [2, 0], feet: [0, 0.09], hands: [-0.08, 1.0] },
      { t: 0.45, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
      { t: 0.5, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
    ],
  },
  {
    catalogId: 'assault-bike',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0.2, 0.55],
        lean: [45, 5],
        hands: { L: [-0.15, 0.95], R: [0.05, 0.75] },
        feet: { L: [0.35, 0.35], R: [0.1, 0.12] },
      },
      {
        t: 0.5,
        hands: { L: [0.05, 0.75], R: [-0.15, 0.95] },
        feet: { L: [0.1, 0.12], R: [0.35, 0.35] },
      },
    ],
  },
  {
    catalogId: 'stair-climbing',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.9],
        lean: [6, 0],
        feet: { L: [-0.05, 0.4], R: [0.02, 0.09] },
        hands: { L: [-0.1, 1.1], R: [0.1, 1.0] },
      },
      {
        t: 0.5,
        hip: [0, 0.92],
        feet: { L: [0.02, 0.09], R: [-0.05, 0.4] },
        hands: { L: [0.1, 1.0], R: [-0.1, 1.1] },
      },
    ],
  },
  {
    catalogId: 'world-greatest-stretch',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.75],
        lean: [10, 0],
        feet: { L: [-0.3, 0.09], R: [0.3, 0.09] },
        hands: [-0.4, 0.9],
      },
      { t: 0.45, hip: [0, 0.55], lean: [25, 10], hands: [-0.5, 0.6] },
      { t: 0.55, hip: [0, 0.55], lean: [25, 10], hands: [-0.5, 0.6] },
    ],
  },
  {
    catalogId: 'hip-flexor-stretch',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.65],
        lean: [0, 0],
        feet: { L: [-0.15, 0.09], R: [0.35, 0.09] },
        hands: [-0.15, 0.7],
      },
      { t: 0.45, hip: [0.08, 0.62], lean: [5, 0] },
      { t: 0.55, hip: [0.08, 0.62], lean: [5, 0] },
    ],
  },
  {
    catalogId: 'thoracic-rotation',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.5],
        lean: [90, 0],
        hands: { L: [-0.45, 0.06], R: [-0.3, 0.9] },
        feet: [0.43, 0.06],
      },
      { t: 0.5, hands: { L: [-0.3, 0.9], R: [-0.45, 0.06] } },
    ],
  },
  {
    catalogId: 'hamstring-stretch',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0.1, 0.85], lean: [60, 5], feet: [0, 0.09], hands: [-0.25, 0.75] },
      { t: 0.45, hands: [-0.45, 0.55] },
      { t: 0.55, hands: [-0.45, 0.55] },
    ],
  },
  {
    catalogId: 'shoulder-dislocate',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.15, 1.1] },
      { t: 0.35, hands: [0.05, 1.85] },
      { t: 0.5, hands: [0.05, 1.85] },
      { t: 0.85, hands: [0.15, 1.1] },
    ],
  },
  {
    catalogId: 'burpee',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.84] },
      { t: 0.15, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06] },
      { t: 0.3, hip: [-0.2, 0.35], lean: [75, 0], feet: [0.5, 0.06], foot: 'follow' },
      { t: 0.45, hip: [-0.2, 0.35], lean: [75, 0] },
      { t: 0.6, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06] },
      { t: 0.75, hip: [0, 0.98], lean: [0, 0], hands: [-0.05, 1.95] },
      { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [0.05, 0.84] },
    ],
  },
  {
    catalogId: 'kettlebell-swing',
    frames: 48,
    load: 'kettlebell',
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [5, 0], feet: [0, 0.09], hands: [-0.3, 1.05] },
      { t: 0.45, hip: [0.1, 0.7], lean: [40, 10], hands: [0.03, 0.55] },
      { t: 0.47000000000000003, hip: [0.1, 0.7], lean: [40, 10], hands: [0.03, 0.55] },
    ],
  },
  {
    catalogId: 'thruster',
    frames: 48,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.92],
        lean: [0, 0],
        feet: [0, 0.09],
        hands: [-0.15, 1.35],
        bar: [-0.15, 1.35],
      },
      { t: 0.3, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
      { t: 0.45, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
      { t: 0.7, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
      { t: 0.8, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
    ],
  },
  {
    catalogId: 'wall-ball',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.2, 1.2] },
      { t: 0.3, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.25, 0.95] },
      { t: 0.45, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.25, 0.95] },
      { t: 0.65, hip: [0, 0.92], lean: [-2, 0], hands: [-0.1, 1.9] },
      { t: 0.8, hip: [0, 0.92], lean: [0, 0], hands: [-0.2, 1.2] },
    ],
  },
  {
    catalogId: 'farmer-carry',
    frames: 48,
    load: 'dumbbell',
    keys: [
      {
        t: 0.0,
        hip: [0, 0.92],
        lean: [3, 0],
        hands: { L: [0, 0.84], R: [0, 0.84] },
        feet: { L: [-0.12, 0.18], R: [0.08, 0.09] },
      },
      { t: 0.5, hip: [0, 0.94], feet: { L: [0.08, 0.09], R: [-0.12, 0.18] } },
    ],
  },
  {
    catalogId: 'box-jump',
    frames: 48,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
      { t: 0.2, hip: [0.1, 0.6], lean: [25, 10], hands: [0.1, 0.6] },
      { t: 0.35, hip: [0, 1.05], lean: [5, 0], feet: [0, 0.3], hands: [-0.2, 1.2] },
      { t: 0.5, hip: [0, 1.25], lean: [8, 0], feet: [0, 0.5], hands: [0, 1.45] },
      { t: 0.65, hip: [0, 1.35], lean: [0, 0], feet: [0, 0.55], hands: [0, 1.55] },
      { t: 0.8, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
    ],
  },
]

/** Skeleton segment lengths in meters, shared by every figure. */
export const MANNEQUIN = {
  hipHeight: 0.92,
  thigh: 0.4,
  shin: 0.43,
  torsoSegment: 0.23,
  upperArm: 0.28,
  forearm: 0.26,
  headOffset: 0.16,
} as const

export type Pose = {
  hip: Vec2
  lean: Vec2
  hands: { L: Vec2; R: Vec2 } | null
  feet: { L: Vec2; R: Vec2 } | null
  armBend: number
  legBend: number
  armAbduct: number
  legAbduct: number
  thighAngle: number
  kneeAngle: number
  foot: number | 'follow'
  wrist: number | 'follow'
  bar: Vec2 | null
}

type NormalizedKey = Pose & { t: number }

const DEFAULTS: Pose = {
  hip: [0, MANNEQUIN.hipHeight],
  lean: [0, 0],
  hands: null,
  feet: null,
  armBend: 1,
  legBend: -1,
  armAbduct: 0,
  legAbduct: 0,
  thighAngle: 0,
  kneeAngle: 0,
  foot: 0,
  wrist: 'follow',
  bar: null,
}

function toSides(value: LimbTargets | null): { L: Vec2; R: Vec2 } | null {
  if (value === null) {
    return null
  }
  if (Array.isArray(value)) {
    return { L: value, R: value }
  }
  return value
}

function normalizeKey(raw: ExerciseAnimationKey, previous: NormalizedKey): NormalizedKey {
  const lean: Vec2 =
    raw.lean === undefined ? previous.lean : typeof raw.lean === 'number' ? [raw.lean, 0] : raw.lean
  return {
    t: raw.t,
    hip: raw.hip ?? previous.hip,
    lean,
    hands: raw.hands === undefined ? previous.hands : toSides(raw.hands),
    feet: raw.feet === undefined ? previous.feet : toSides(raw.feet),
    armBend: raw.armBend ?? previous.armBend,
    legBend: raw.legBend ?? previous.legBend,
    armAbduct: raw.armAbduct ?? previous.armAbduct,
    legAbduct: raw.legAbduct ?? previous.legAbduct,
    thighAngle: raw.thighAngle ?? previous.thighAngle,
    kneeAngle: raw.kneeAngle ?? previous.kneeAngle,
    foot: raw.foot ?? previous.foot,
    wrist: raw.wrist ?? previous.wrist,
    bar: raw.bar === undefined ? previous.bar : raw.bar,
  }
}

function effectiveKeys(animation: ExerciseAnimation): NormalizedKey[] {
  const keys: NormalizedKey[] = []
  let previous: NormalizedKey = { ...DEFAULTS, t: 0 }
  for (const raw of animation.keys) {
    previous = normalizeKey(raw, previous)
    keys.push(previous)
  }
  if (keys[keys.length - 1].t < 1) {
    keys.push({ ...keys[0], t: 1 })
  }
  return keys
}

const keyCache = new Map<string, NormalizedKey[]>()

function keysFor(animation: ExerciseAnimation): NormalizedKey[] {
  let keys = keyCache.get(animation.catalogId)
  if (!keys) {
    keys = effectiveKeys(animation)
    keyCache.set(animation.catalogId, keys)
  }
  return keys
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u
}

function lerpValue<T>(a: T, b: T, u: number): T {
  if (typeof a === 'number' && typeof b === 'number') {
    return lerp(a, b, u) as T
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.map((value, index) => lerpValue(value, b[index], u)) as T
  }
  if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(a)) {
      result[key] = lerpValue(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        u,
      )
    }
    return result as T
  }
  return (u < 0.5 ? a : b) as T
}

/** Pose at loop time t in [0, 1], eased between keys. */
export function poseAt(animation: ExerciseAnimation, t: number): Pose {
  const keys = keysFor(animation)
  const clamped = Math.min(Math.max(t, 0), 1)
  for (let index = 0; index < keys.length - 1; index += 1) {
    const k0 = keys[index]
    const k1 = keys[index + 1]
    if (clamped >= k0.t && clamped <= k1.t) {
      const span = k1.t - k0.t
      const raw = span === 0 ? 0 : (clamped - k0.t) / span
      const u = raw * raw * (3 - 2 * raw)
      return {
        hip: lerpValue(k0.hip, k1.hip, u),
        lean: lerpValue(k0.lean, k1.lean, u),
        hands: lerpValue(k0.hands, k1.hands, u),
        feet: lerpValue(k0.feet, k1.feet, u),
        armBend: lerpValue(k0.armBend, k1.armBend, u),
        legBend: lerpValue(k0.legBend, k1.legBend, u),
        armAbduct: lerpValue(k0.armAbduct, k1.armAbduct, u),
        legAbduct: lerpValue(k0.legAbduct, k1.legAbduct, u),
        thighAngle: lerpValue(k0.thighAngle, k1.thighAngle, u),
        kneeAngle: lerpValue(k0.kneeAngle, k1.kneeAngle, u),
        foot: lerpValue(k0.foot, k1.foot, u),
        wrist: lerpValue(k0.wrist, k1.wrist, u),
        bar: lerpValue(k0.bar, k1.bar, u),
      }
    }
  }
  const last = keys[keys.length - 1]
  return {
    hip: last.hip,
    lean: last.lean,
    hands: last.hands,
    feet: last.feet,
    armBend: last.armBend,
    legBend: last.legBend,
    armAbduct: last.armAbduct,
    legAbduct: last.legAbduct,
    thighAngle: last.thighAngle,
    kneeAngle: last.kneeAngle,
    foot: last.foot,
    wrist: last.wrist,
    bar: last.bar,
  }
}

export function findExerciseAnimation(catalogId: string): ExerciseAnimation | undefined {
  return exerciseAnimations.find((animation) => animation.catalogId === catalogId)
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** Two-bone IK in the side plane. Angles are from the downward vertical,
 * positive toward +forward; the second is relative to the first. */
function solveTwoBone(
  joint: Vec2,
  target: Vec2,
  first: number,
  second: number,
  bend: number,
): [number, number] {
  const dy = target[0] - joint[0]
  const dz = target[1] - joint[1]
  const distance = Math.min(Math.hypot(dy, dz), first + second - 1e-3)
  const down = Math.atan2(dy, -dz)
  const alpha = Math.acos(
    clamp((first * first + distance * distance - second * second) / (2 * first * distance)),
  )
  const beta = Math.acos(
    clamp((first * first + second * second - distance * distance) / (2 * first * second)),
  )
  return [down + bend * alpha, -bend * (Math.PI - beta)]
}

const offset = (origin: Vec2, angle: number, length: number): Vec2 => [
  origin[0] + length * Math.sin(angle),
  origin[1] - length * Math.cos(angle),
]

export type SideSkeleton = {
  elbow: Vec2
  wrist: Vec2
  knee: Vec2
  ankle: Vec2
  footTip: Vec2
}

export type Skeleton = {
  hip: Vec2
  spine: Vec2
  shoulder: Vec2
  head: Vec2
  sides: { L: SideSkeleton; R: SideSkeleton }
  bar: Vec2 | null
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Joint positions for a loop time, in the same side-view meters. */
export function skeletonAt(animation: ExerciseAnimation, t: number): Skeleton {
  const pose = poseAt(animation, t)
  const lean1 = toRadians(pose.lean[0])
  const lean2 = toRadians(pose.lean[1])
  const chestWorld = lean1 + lean2

  const spine: Vec2 = [
    pose.hip[0] - MANNEQUIN.torsoSegment * Math.sin(lean1),
    pose.hip[1] + MANNEQUIN.torsoSegment * Math.cos(lean1),
  ]
  const shoulder: Vec2 = [
    spine[0] - MANNEQUIN.torsoSegment * Math.sin(chestWorld),
    spine[1] + MANNEQUIN.torsoSegment * Math.cos(chestWorld),
  ]
  const head: Vec2 = [
    shoulder[0] - MANNEQUIN.headOffset * Math.sin(chestWorld),
    shoulder[1] + MANNEQUIN.headOffset * Math.cos(chestWorld),
  ]

  const sides = { L: undefined as unknown as SideSkeleton, R: undefined as unknown as SideSkeleton }
  for (const side of ['L', 'R'] as const) {
    const hand = pose.hands ? pose.hands[side] : null
    const [armAngle, elbowAngle] = hand
      ? solveTwoBone(shoulder, hand, MANNEQUIN.upperArm, MANNEQUIN.forearm, pose.armBend)
      : [toRadians(5), toRadians(10)]
    const elbow = offset(shoulder, armAngle, MANNEQUIN.upperArm)
    const wrist = offset(elbow, armAngle + elbowAngle, MANNEQUIN.forearm)

    const foot = pose.feet ? pose.feet[side] : null
    const [thighAngle, kneeAngle] = foot
      ? solveTwoBone(pose.hip, foot, MANNEQUIN.thigh, MANNEQUIN.shin, pose.legBend)
      : [toRadians(pose.thighAngle), toRadians(pose.kneeAngle)]
    const knee = offset(pose.hip, thighAngle, MANNEQUIN.thigh)
    const ankle = offset(knee, thighAngle + kneeAngle, MANNEQUIN.shin)

    const footWorld = pose.foot === 'follow' ? thighAngle + kneeAngle : toRadians(pose.foot)
    const footTip: Vec2 = [
      ankle[0] - 0.16 * Math.cos(footWorld),
      ankle[1] - 0.16 * Math.sin(footWorld),
    ]

    sides[side] = { elbow, wrist, knee, ankle, footTip }
  }

  return { hip: pose.hip, spine, shoulder, head, sides, bar: pose.bar }
}

export type FrontSideSkeleton = {
  elbow: Vec2
  wrist: Vec2
  knee: Vec2
  ankle: Vec2
}

/** Points are [lateral, up] in meters, seen from the front. */
export type FrontSkeleton = {
  hip: Vec2
  shoulder: Vec2
  head: Vec2
  sides: { L: FrontSideSkeleton; R: FrontSideSkeleton }
}

/** Project a limb into the front plane given its sagittal angle and abduction. */
function projectFront(
  joint: Vec2,
  angle: number,
  abduct: number,
  length: number,
  sx: number,
): Vec2 {
  const theta = -sx * toRadians(abduct)
  const reach = length * Math.cos(angle)
  return [joint[0] - reach * Math.sin(theta), joint[1] - reach * Math.cos(theta)]
}

/** Joint positions for a loop time, seen from the front. */
export function frontSkeletonAt(animation: ExerciseAnimation, t: number): FrontSkeleton {
  const pose = poseAt(animation, t)
  const side = skeletonAt(animation, t)
  const angleOf = (from: Vec2, to: Vec2) => Math.atan2(to[0] - from[0], -(to[1] - from[1]))

  const sides = {
    L: undefined as unknown as FrontSideSkeleton,
    R: undefined as unknown as FrontSideSkeleton,
  }
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1
    const limb = side.sides[s]

    const armAngle = angleOf(side.shoulder, limb.elbow)
    const elbowWorld = angleOf(limb.elbow, limb.wrist)
    const elbow = projectFront(
      [0.2 * sx, side.shoulder[1]],
      armAngle,
      pose.armAbduct,
      MANNEQUIN.upperArm,
      sx,
    )
    const wrist = projectFront(elbow, elbowWorld, pose.armAbduct, MANNEQUIN.forearm, sx)

    const thighAngle = angleOf(side.hip, limb.knee)
    const kneeWorld = angleOf(limb.knee, limb.ankle)
    const knee = projectFront(
      [0.11 * sx, side.hip[1]],
      thighAngle,
      pose.legAbduct,
      MANNEQUIN.thigh,
      sx,
    )
    const ankle = projectFront(knee, kneeWorld, pose.legAbduct, MANNEQUIN.shin, sx)

    sides[s] = { elbow, wrist, knee, ankle }
  }

  return {
    hip: [0, side.hip[1]],
    shoulder: [0, side.shoulder[1]],
    head: [0, side.head[1]],
    sides,
  }
}

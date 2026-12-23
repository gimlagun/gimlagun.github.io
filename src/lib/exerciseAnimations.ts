import type { ExerciseAnimation } from './exerciseAnimation'

export const exerciseAnimations: ExerciseAnimation[] = [
  {
    catalogId: 'back-squat',
    frames: 72,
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
        foot: 0,
      },
      { t: 0.5, hip: [-0.262, 0.233], lean: [78, 0] },
      { t: 0.6, hip: [-0.262, 0.233], lean: [78, 0] },
    ],
  },
  {
    catalogId: 'deadlift',
    frames: 72,
    keys: [
      {
        t: 0.0,
        hip: [0.16, 0.46],
        feet: [0, 0.09],
        lean: [40, 25],
        hands: [-0.1, 0.22],
        bar: [-0.1, 0.22],
      },
      { t: 0.5, hip: [0.0, 0.92], lean: [4, 2], hands: [0.0, 0.88], bar: [0.0, 0.88] },
      { t: 0.62, hip: [0.0, 0.92], lean: [4, 2], hands: [0.0, 0.88], bar: [0.0, 0.88] },
    ],
  },
  {
    catalogId: 'pull-up',
    frames: 60,
    props: [{ kind: 'pullupBar' }],
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
      { t: 0.5, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
      { t: 0.6, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
    ],
  },
  {
    catalogId: 'overhead-press',
    frames: 60,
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
    frames: 72,
    keys: [
      {
        t: 0.0,
        hip: [-0.262, 0.233],
        lean: [78, 0],
        hands: [-0.972, 0.06],
        feet: [0.55, 0.06],
        foot: 0,
      },
      { t: 0.5, hip: [-0.262, 0.238] },
    ],
  },
  {
    catalogId: 'hanging-leg-raise',
    frames: 60,
    props: [{ kind: 'pullupBar' }],
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5 },
      { t: 0.5, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
      { t: 0.6, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
    ],
  },
  {
    catalogId: 'running',
    frames: 18,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.9],
        lean: [6, 2],
        hands: { L: [0.2, 1.0], R: [-0.22, 1.12] },
        feet: { L: [-0.18, 0.35], R: [0.3, 0.16] },
        foot: 'follow',
      },
      {
        t: 0.5,
        hip: [0, 0.92],
        hands: { L: [-0.22, 1.12], R: [0.2, 1.0] },
        feet: { L: [0.3, 0.16], R: [-0.18, 0.35] },
      },
    ],
  },
  {
    catalogId: 'cat-cow',
    frames: 96,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.5],
        lean: [80, 20],
        hands: [-0.45, 0.06],
        feet: [0.43, 0.06],
        foot: 180,
      },
      { t: 0.5, hip: [0, 0.54], lean: [100, -20], hands: [-0.45, 0.06], feet: [0.43, 0.06] },
    ],
  },
  {
    catalogId: 'turkish-get-up',
    frames: 192,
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
    frames: 60,
    props: [{ kind: 'bench', at: [0, 0.45] }],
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
    frames: 60,
    props: [{ kind: 'bench', at: [0.04, 0.4], angle: 30 }],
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
    frames: 60,
    props: [{ kind: 'bench', at: [0, 0.45] }],
    load: 'dumbbell-end',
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
    frames: 60,
    props: [{ kind: 'pullupBar' }],
    keys: [
      { t: 0.0, hip: [0, 1.05], hands: [-0.05, 2.05], thighAngle: 5, kneeAngle: 15 },
      { t: 0.45, hip: [0.04, 1.45], lean: [-8, 0], kneeAngle: 30 },
      { t: 0.55, hip: [0.04, 1.45], lean: [-8, 0], kneeAngle: 30 },
    ],
  },
  {
    catalogId: 'lat-pulldown',
    frames: 60,
    props: [{ kind: 'barEnd' }],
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
    frames: 72,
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
    frames: 72,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [4, 2], feet: [0, 0.09], hands: [0, 0.88], bar: [0, 0.88] },
      { t: 0.45, hip: [0.18, 0.78], lean: [40, 10], hands: [-0.05, 0.62], bar: [-0.05, 0.62] },
      { t: 0.55, hip: [0.18, 0.78], lean: [40, 10], hands: [-0.05, 0.62], bar: [-0.05, 0.62] },
    ],
  },
  {
    catalogId: 'leg-press',
    frames: 60,
    keys: [
      { t: 0.0, hip: [0, 0.42], lean: [60, 8], feet: [0.55, 0.62], legBend: 1 },
      { t: 0.45, feet: [0.75, 0.7] },
      { t: 0.55, feet: [0.75, 0.7] },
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
    frames: 60,
    load: 'dumbbell-end',
    props: [{ kind: 'bench', at: [0.6, 0.38] }],
    keys: [
      { t: 0.0, hip: [0, 0.78], lean: [6, 2], feet: { L: [-0.25, 0.09], R: [0.3, 0.4] } },
      { t: 0.45, hip: [0, 0.55] },
      { t: 0.55, hip: [0, 0.55] },
    ],
  },
  {
    catalogId: 'dumbbell-shoulder-press',
    frames: 60,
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
      {
        t: 0.0,
        hip: [0.12, 0.55],
        lean: [80, 5],
        feet: [0.2, 0.09],
        hands: [-0.3, 1.1],
        bar: [-0.3, 1.1],
      },
      { t: 0.45, hands: [-0.52, 0.75], bar: [-0.52, 0.75] },
      { t: 0.55, hands: [-0.52, 0.75], bar: [-0.52, 0.75] },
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
    frames: 72,
    keys: [
      { t: 0.0, hip: [0, 0.25], lean: [85, 0], hands: [-0.718, 0.06], feet: [0.78, 0.06] },
      { t: 0.45, hip: [0, 0.28] },
      { t: 0.55, hip: [0, 0.28] },
    ],
  },
  {
    catalogId: 'dead-bug',
    frames: 72,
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
    frames: 72,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.18],
        lean: [80, -10],
        hands: [-0.9, 0.48],
        feet: null,
        thighAngle: 95,
        kneeAngle: 8,
        foot: 'follow',
      },
      { t: 0.45, hip: [0, 0.2], thighAngle: 100 },
      { t: 0.55, hip: [0, 0.2], thighAngle: 100 },
    ],
  },
  {
    catalogId: 'ab-wheel-rollout',
    frames: 60,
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
      { t: 0.0, hip: [0.15, 0.45], lean: [20, 5], feet: [-0.3, 0.25], hands: [-0.6, 0.8] },
      { t: 0.25, hip: [0.18, 0.5], lean: [5, 5], hands: [-0.25, 0.92] },
      { t: 0.5, hip: [0.25, 0.5], lean: [-15, 5], hands: [0.2, 0.95] },
      { t: 0.75, hip: [0.2, 0.48], lean: [5, 5], hands: [-0.2, 0.9] },
    ],
  },
  {
    catalogId: 'cycling',
    frames: 24,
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
    frames: 12,
    props: [{ kind: 'rope' }],
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [2, 0], feet: [0, 0.09], hands: [-0.08, 1.0] },
      { t: 0.45, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
      { t: 0.5, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
    ],
  },
  {
    catalogId: 'assault-bike',
    frames: 24,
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
    frames: 24,
    keys: [
      {
        t: 0.0,
        hip: [0, 0.9],
        lean: [6, 0],
        feet: { L: [-0.05, 0.4], R: [0.02, 0.09] },
        hands: { L: [0.1, 1.0], R: [-0.1, 1.1] },
      },
      {
        t: 0.5,
        hip: [0, 0.92],
        feet: { L: [0.02, 0.09], R: [-0.05, 0.4] },
        hands: { L: [-0.1, 1.1], R: [0.1, 1.0] },
      },
    ],
  },
  {
    catalogId: 'world-greatest-stretch',
    frames: 120,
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
    frames: 120,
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
    frames: 96,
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
    frames: 120,
    keys: [
      { t: 0.0, hip: [0.1, 0.85], lean: [60, 5], feet: [0, 0.09], hands: [-0.25, 0.75] },
      { t: 0.45, hands: [-0.45, 0.55] },
      { t: 0.55, hands: [-0.45, 0.55] },
    ],
  },
  {
    catalogId: 'shoulder-dislocate',
    frames: 96,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.15, 1.1] },
      { t: 0.35, hands: [0.05, 1.85] },
      { t: 0.5, hands: [0.05, 1.85] },
      { t: 0.85, hands: [0.15, 1.1] },
    ],
  },
  {
    catalogId: 'burpee',
    frames: 60,
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.84] },
      { t: 0.15, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06] },
      { t: 0.3, hip: [-0.2, 0.35], lean: [75, 0], feet: [0.5, 0.06], foot: 0 },
      { t: 0.45, hip: [-0.2, 0.35], lean: [75, 0] },
      { t: 0.6, hip: [0.12, 0.52], lean: [25, 10], hands: [-0.35, 0.06], feet: [0.15, 0.09] },
      { t: 0.75, hip: [0, 0.98], lean: [0, 0], hands: [-0.05, 1.95], feet: [0, 0.18] },
      { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [0.05, 0.84], feet: [0, 0.09] },
    ],
  },
  {
    catalogId: 'kettlebell-swing',
    frames: 36,
    load: 'kettlebell',
    // Hand targets sit past the arm's reach so the elbows stay straight through
    // the whole swing; the IK clamps to the full arm length.
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [5, 0], feet: [0, 0.09], hands: [-0.8, 1.1] },
      { t: 0.45, hip: [0.1, 0.7], lean: [40, 10], hands: [0.3, 0.2] },
      { t: 0.47000000000000003, hip: [0.1, 0.7], lean: [40, 10], hands: [0.3, 0.2] },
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
    frames: 60,
    props: [{ kind: 'ball' }],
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
    frames: 24,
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
    frames: 72,
    props: [{ kind: 'box', at: [-0.5, 0], height: 0.45 }],
    keys: [
      { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.84] },
      { t: 0.12, hip: [0.06, 0.6], lean: [22, 8], hands: [0.05, 0.55] },
      { t: 0.25, hip: [-0.08, 1.0], lean: [8, 4], feet: [-0.08, 0.3], hands: [-0.1, 1.1] },
      { t: 0.38, hip: [-0.3, 1.32], lean: [4, 0], feet: [-0.32, 0.66], hands: [-0.1, 1.35] },
      { t: 0.48, hip: [-0.45, 1.2], lean: [16, 6], feet: [-0.45, 0.45], hands: [-0.3, 1.2] },
      { t: 0.58, hip: [-0.45, 1.28], lean: [0, 0], hands: [-0.2, 1.3] },
      { t: 0.7, hip: [-0.38, 1.0], lean: [18, 6], hands: [-0.18, 1.1] },
      { t: 0.8, hip: [-0.1, 1.1], lean: [6, 2], feet: [-0.05, 0.42], hands: [-0.1, 1.03] },
      { t: 0.9, hip: [0.06, 0.6], lean: [20, 6], feet: [0, 0.09], hands: [0.05, 0.55] },
    ],
  },
]

import { equipmentIds, type EquipmentId, type MovementPatternId, type MuscleId } from './exercises'

/** What the generated plan is for. */
export const generatorGoalIds = ['strength', 'muscle', 'fitness', 'conditioning', 'sport'] as const

export type GeneratorGoal = (typeof generatorGoalIds)[number]

export const experienceLevelIds = ['beginner', 'intermediate', 'advanced'] as const

export type ExperienceLevel = (typeof experienceLevelIds)[number]

/** Areas the user asked to go easy on; optional, multiple. */
export const easeOnAreaIds = ['knees', 'lower-back', 'shoulders', 'wrists'] as const

export type EaseOnArea = (typeof easeOnAreaIds)[number]

export type EquipmentPresetId = 'none' | 'home' | 'full-gym'

export const equipmentPresetIds = ['none', 'home', 'full-gym'] as const

/** One-tap equipment answers; every list can still be edited afterwards. */
export const equipmentPresets: Record<EquipmentPresetId, EquipmentId[]> = {
  none: ['bodyweight', 'wall', 'stairs'],
  home: ['bodyweight', 'wall', 'stairs', 'dumbbell', 'resistance-band', 'pull-up-bar', 'jump-rope'],
  // Most gyms have no pool; whoever has one can tick it.
  'full-gym': equipmentIds.filter((id) => id !== 'pool'),
}

export function equipmentForPreset(id: EquipmentPresetId): EquipmentId[] {
  return [...equipmentPresets[id]]
}

/** Equipment preset that exactly matches a selection, or null for a custom one. */
export function presetForEquipment(equipment: readonly EquipmentId[]): EquipmentPresetId | null {
  const selected = new Set(equipment)
  const match = equipmentPresetIds.find((id) => {
    const preset = equipmentPresets[id]
    return preset.length === selected.size && preset.every((item) => selected.has(item))
  })

  return match ?? null
}

export type SlotRole = 'main' | 'secondary' | 'accessory'

/** One movement asked of a day; the generator picks a catalog exercise for it. */
export type Slot = {
  patterns: MovementPatternId[]
  role: SlotRole
  /** Muscles the slot is meant to train, when it is an accessory. */
  focus?: MuscleId[]
}

export type FinisherKind = 'amrap' | 'interval'

export type DayTemplate = {
  key: string
  slots: Slot[]
  finisher: FinisherKind | null
  /** Longest steady cardio, in seconds, that closes the day when the session has room for it. */
  steady?: { beginner: number; experienced: number }
  /** A full-body day, used when a split is too long for the session. */
  fullBody?: boolean
  /** Strength work is done as one circuit instead of straight sets. */
  style?: 'circuit'
}

export const dayTemplates: Record<string, DayTemplate> = {
  'full-body-a': {
    key: 'full-body-a',
    fullBody: true,
    slots: [
      { patterns: ['squat'], role: 'main' },
      { patterns: ['h-push'], role: 'main' },
      { patterns: ['h-pull'], role: 'main' },
      { patterns: ['hinge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
  'full-body-b': {
    key: 'full-body-b',
    fullBody: true,
    slots: [
      { patterns: ['hinge'], role: 'main' },
      { patterns: ['v-push'], role: 'main' },
      { patterns: ['v-pull'], role: 'main' },
      { patterns: ['lunge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
  'full-body-c': {
    key: 'full-body-c',
    fullBody: true,
    slots: [
      { patterns: ['lunge'], role: 'main' },
      { patterns: ['h-push'], role: 'secondary' },
      { patterns: ['h-pull'], role: 'main' },
      { patterns: ['hinge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
  upper: {
    key: 'upper',
    slots: [
      { patterns: ['h-push'], role: 'main' },
      { patterns: ['v-pull'], role: 'main' },
      { patterns: ['v-push'], role: 'secondary' },
      { patterns: ['h-pull'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['biceps', 'triceps'] },
    ],
    finisher: null,
  },
  lower: {
    key: 'lower',
    slots: [
      { patterns: ['squat'], role: 'main' },
      { patterns: ['hinge'], role: 'secondary' },
      { patterns: ['lunge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
  push: {
    key: 'push',
    slots: [
      { patterns: ['h-push'], role: 'main' },
      { patterns: ['v-push'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['triceps'] },
    ],
    finisher: null,
  },
  pull: {
    key: 'pull',
    slots: [
      { patterns: ['v-pull'], role: 'main' },
      { patterns: ['h-pull'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['biceps'] },
    ],
    finisher: null,
  },
  legs: {
    key: 'legs',
    slots: [
      { patterns: ['squat'], role: 'main' },
      { patterns: ['hinge'], role: 'secondary' },
      { patterns: ['lunge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
  mobility: {
    key: 'mobility',
    slots: [
      { patterns: ['mobility'], role: 'accessory' },
      { patterns: ['mobility'], role: 'accessory' },
      { patterns: ['mobility'], role: 'accessory' },
    ],
    finisher: null,
  },
  'conditioning-circuit': {
    key: 'conditioning-circuit',
    style: 'circuit',
    slots: [
      { patterns: ['squat'], role: 'secondary' },
      { patterns: ['h-push'], role: 'secondary' },
      { patterns: ['h-pull'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: 'amrap',
  },
  'conditioning-intervals': {
    key: 'conditioning-intervals',
    slots: [],
    finisher: 'interval',
    steady: { beginner: 20 * 60, experienced: 30 * 60 },
  },
  'easy-cardio': {
    key: 'easy-cardio',
    slots: [],
    finisher: null,
    steady: { beginner: 40 * 60, experienced: 60 * 60 },
  },
  sport: {
    key: 'sport',
    fullBody: true,
    slots: [
      { patterns: ['squat'], role: 'main' },
      { patterns: ['h-push'], role: 'main' },
      { patterns: ['h-pull'], role: 'main' },
      { patterns: ['hinge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
    ],
    finisher: null,
  },
}

/**
 * Lifts that can get heavier for years, per movement pattern. Strength and muscle plans build
 * their main slots on these: a few reps of a wall ball or a box jump build neither.
 */
export const heavyLiftIds: Partial<Record<MovementPatternId, string[]>> = {
  squat: [
    'back-squat',
    'front-squat',
    'goblet-squat',
    'leg-press',
    'hack-squat',
    'kettlebell-front-squat',
  ],
  hinge: [
    'deadlift',
    'sumo-deadlift',
    'romanian-deadlift',
    'hip-thrust',
    'dumbbell-romanian-deadlift',
    'kettlebell-deadlift',
  ],
  lunge: ['bulgarian-split-squat', 'reverse-lunge'],
  'h-push': [
    'bench-press',
    'incline-bench-press',
    'decline-bench-press',
    'floor-press',
    'dumbbell-bench-press',
    'incline-dumbbell-press',
    'dumbbell-floor-press',
    'machine-chest-press',
  ],
  'v-push': [
    'overhead-press',
    'landmine-press',
    'dumbbell-shoulder-press',
    'half-kneeling-dumbbell-press',
    'machine-shoulder-press',
  ],
  'h-pull': [
    'barbell-row',
    't-bar-row',
    'chest-supported-row',
    'single-arm-dumbbell-row',
    'seated-cable-row',
    'seated-machine-row',
    'kettlebell-row',
  ],
  'v-pull': ['pull-up', 'chin-up', 'lat-pulldown'],
}

/** Cardio that can be held at one easy pace for a long time, unlike sprints or jump rope. */
export const steadyCardioIds = ['walking', 'elliptical', 'cycling', 'rowing', 'swimming', 'running']

/** Too hard to keep easy for someone who is starting. */
export const steadyCardioForExperienced = ['running']

type SplitRow = { beginner: string[]; experienced: string[] }

/** Standard rotation per training-day count, with a beginner override. */
const standardSplits: Record<number, SplitRow> = {
  1: { beginner: ['full-body-a'], experienced: ['full-body-a'] },
  2: { beginner: ['full-body-a', 'full-body-b'], experienced: ['full-body-a', 'full-body-b'] },
  3: {
    beginner: ['full-body-a', 'full-body-b', 'full-body-c'],
    experienced: ['push', 'pull', 'legs'],
  },
  4: {
    beginner: ['upper', 'lower', 'upper', 'lower'],
    experienced: ['upper', 'lower', 'upper', 'lower'],
  },
  5: {
    beginner: ['upper', 'lower', 'upper', 'lower', 'full-body-a'],
    experienced: ['push', 'pull', 'legs', 'upper', 'lower'],
  },
  6: {
    beginner: ['upper', 'lower', 'upper', 'lower', 'upper', 'lower'],
    experienced: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
  },
  7: {
    beginner: ['upper', 'lower', 'upper', 'lower', 'upper', 'lower', 'mobility'],
    experienced: ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'mobility'],
  },
}

/** Circuits and intervals take turns; from four days on, the fourth one is easy. */
function conditioningSplit(dayCount: number): string[] {
  return Array.from({ length: dayCount }, (_, index) => {
    if (index === 3) {
      return 'easy-cardio'
    }
    return index % 2 === 1 ? 'conditioning-intervals' : 'conditioning-circuit'
  })
}

function sportSplit(dayCount: number): string[] {
  if (dayCount < 3) {
    return Array.from({ length: dayCount }, () => 'sport')
  }

  return Array.from({ length: dayCount }, (_, index) =>
    index === dayCount - 1 ? 'mobility' : 'sport',
  )
}

/** Rotation of day template keys for the answers. */
export function splitFor(
  goal: GeneratorGoal,
  experience: ExperienceLevel,
  dayCount: number,
): string[] {
  const count = Math.min(7, Math.max(1, dayCount))

  if (goal === 'conditioning') {
    return conditioningSplit(count)
  }

  if (goal === 'sport') {
    return sportSplit(count)
  }

  const row = standardSplits[count] ?? standardSplits[3]
  if (!row) {
    return ['full-body-a']
  }

  return experience === 'beginner' ? [...row.beginner] : [...row.experienced]
}

export type Prescription = { sets: number; reps: number | null; restSeconds: number }

/** Sets and reps per goal and slot role; experience adjusts the set count. */
export const prescriptions: Record<GeneratorGoal, Record<SlotRole, Prescription>> = {
  strength: {
    main: { sets: 4, reps: 5, restSeconds: 150 },
    secondary: { sets: 3, reps: 6, restSeconds: 120 },
    accessory: { sets: 3, reps: 10, restSeconds: 60 },
  },
  muscle: {
    main: { sets: 4, reps: 8, restSeconds: 90 },
    secondary: { sets: 3, reps: 10, restSeconds: 75 },
    accessory: { sets: 3, reps: 12, restSeconds: 60 },
  },
  fitness: {
    main: { sets: 3, reps: 10, restSeconds: 75 },
    secondary: { sets: 3, reps: 10, restSeconds: 60 },
    accessory: { sets: 2, reps: 12, restSeconds: 45 },
  },
  conditioning: {
    main: { sets: 3, reps: 10, restSeconds: 45 },
    secondary: { sets: 3, reps: 12, restSeconds: 30 },
    accessory: { sets: 2, reps: 15, restSeconds: 30 },
  },
  sport: {
    main: { sets: 3, reps: 6, restSeconds: 120 },
    secondary: { sets: 3, reps: 8, restSeconds: 90 },
    accessory: { sets: 2, reps: 12, restSeconds: 45 },
  },
}

export function prescriptionFor(
  goal: GeneratorGoal,
  role: SlotRole,
  experience: ExperienceLevel,
): Prescription {
  const base = prescriptions[goal][role]
  const sets =
    experience === 'beginner'
      ? Math.max(1, base.sets - 1)
      : experience === 'advanced' && role === 'main'
        ? base.sets + 1
        : base.sets

  return { ...base, sets }
}

/**
 * Warm-up mobility per movement pattern. The first three matching ids make
 * the warm-up circuit, so lower days open the hips and ankles and upper days
 * the shoulders and spine.
 */
export const warmupByPattern: Partial<Record<MovementPatternId, string[]>> = {
  squat: ['ankle-rock', 'deep-squat-hold', 'leg-swings'],
  lunge: ['hip-90-90-switch', 'hip-flexor-stretch', 'ankle-rock'],
  hinge: ['cat-cow', 'glute-bridge', 'hamstring-stretch'],
  'h-push': ['arm-circles', 'wall-slide', 'cat-cow'],
  'v-push': ['wall-slide', 'shoulder-dislocate', 'thoracic-rotation'],
  'h-pull': ['cat-cow', 'band-pull-apart', 'thoracic-rotation'],
  'v-pull': ['shoulder-dislocate', 'wall-slide', 'cat-cow'],
  core: ['cat-cow', 'thoracic-rotation', 'hip-circles'],
  carry: ['inchworm', 'cat-cow', 'arm-circles'],
  isolation: ['arm-circles', 'wall-slide', 'cross-body-shoulder-stretch'],
  cardio: ['leg-swings', 'arm-circles', 'hip-circles'],
  mobility: ['cat-cow', 'hip-90-90-switch', 'shoulder-dislocate'],
}

/** Fallback warm-up, used when no pattern matches. */
export const defaultWarmupIds = ['arm-circles', 'cat-cow', 'leg-swings']

/** The three mobility ids for a day's patterns. */
export function warmupIdsForPatterns(patterns: readonly MovementPatternId[]): string[] {
  const ids: string[] = []

  for (const pattern of patterns) {
    for (const id of warmupByPattern[pattern] ?? []) {
      if (!ids.includes(id)) {
        ids.push(id)
      }
    }
    if (ids.length >= 3) {
      return ids.slice(0, 3)
    }
  }

  for (const id of defaultWarmupIds) {
    if (!ids.includes(id)) {
      ids.push(id)
    }
    if (ids.length >= 3) {
      break
    }
  }

  return ids.slice(0, 3)
}

/** What "go easy on" avoids: explicit ids plus caps or allowlists per pattern. */
export type LimitationRule = {
  excludeIds: string[]
  /** Highest exercise level allowed for a pattern. */
  patternCaps?: Partial<Record<MovementPatternId, number>>
  /** When set, only these ids are allowed for the pattern. */
  patternAllowIds?: Partial<Record<MovementPatternId, string[]>>
  /** Steady cardio to choose first when the user can do any of it. */
  preferSteadyIds?: string[]
}

export const limitationRules: Record<EaseOnArea, LimitationRule> = {
  knees: {
    excludeIds: [
      'box-jump',
      'jump-lunge',
      'burpee',
      'burpee-pull-up',
      'wall-ball',
      'jump-rope',
      'double-unders',
      'box-shuffle',
      'stair-sprints',
      'bike-sprints',
      'pistol-squat',
      'shrimp-squat',
      'jumping-jack',
      'high-knees',
      'nordic-curl',
      'running',
    ],
    patternCaps: { lunge: 1 },
    preferSteadyIds: ['elliptical', 'swimming'],
  },
  'lower-back': {
    excludeIds: [
      'deadlift',
      'sumo-deadlift',
      'rack-pull',
      'snatch',
      'clean',
      'kettlebell-windmill',
      'rowing',
    ],
    patternAllowIds: {
      hinge: ['glute-bridge', 'single-leg-glute-bridge', 'hip-thrust', 'back-extension'],
    },
    patternCaps: { carry: 1 },
  },
  shoulders: {
    excludeIds: [
      'overhead-press',
      'chest-dip',
      'triceps-dip',
      'bench-dip',
      'handstand-push-up',
      'handstand-hold',
      'pike-push-up',
      'pike-hold',
      'upright-row',
      'crab-walk',
      'kettlebell-halo',
      'kettlebell-windmill',
      'swimming',
    ],
    patternCaps: { 'v-push': 1 },
  },
  wrists: {
    excludeIds: [
      'push-up',
      'incline-push-up',
      'decline-push-up',
      'diamond-push-up',
      'archer-push-up',
      'pseudo-planche-push-up',
      'handstand-push-up',
      'handstand-hold',
      'pike-push-up',
      'front-squat',
      'plank-shoulder-tap',
      'crab-walk',
      'mountain-climber',
    ],
  },
}

import {
  equipmentIds,
  type EquipmentId,
  type MovementPatternId,
  type MuscleId,
  type SportId,
} from './exercises'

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
  /** The only exercises that suit the slot, when patterns and muscles cannot tell them apart. */
  onlyIds?: string[]
  /** Exercises left for another slot of the day. */
  exceptIds?: string[]
  /** When no exercise fits, the slot disappears without a note: it is a bonus, not a gap. */
  optional?: boolean
  /** The reason for the day: the last accessory to go when the session is short. */
  keep?: boolean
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
  /** Opens with a power block after the warm-up, when an exercise fits. */
  power?: boolean
}

const sportSlots: Slot[] = [
  { patterns: ['squat'], role: 'main' },
  { patterns: ['h-push'], role: 'main' },
  { patterns: ['h-pull'], role: 'main' },
  { patterns: ['hinge'], role: 'secondary' },
  { patterns: ['core'], role: 'accessory' },
]

/** Sideways leg work for skiers. The focus of its slot favors the lunges over the band and floor. */
const skiLateralIds = [
  'lateral-lunge',
  'cossack-squat',
  'skater-jump',
  'line-hop',
  'lateral-band-walk',
  'clamshell',
]

/** Long isometric leg work, like holding a turn. */
const skiHoldIds = ['wall-sit', 'tuck-hold']

/** Shoulder care for surfers, the muscles that paddle all day. Isolation moves and light rows. */
const surfShoulderCareIds = [
  'external-rotation',
  'internal-rotation',
  'y-t-w-raise',
  'face-pull',
  'band-pull-apart',
  'reverse-snow-angel',
]

/**
 * Slots of the sport days for sports with needs of their own; the others use `sportSlots`.
 * Runners get single-leg, calf and shin work instead of a heavy press. Skiers get single-leg and
 * sideways work and a leg hold, and upper body only when there is time left. Surfers get vertical
 * pulling for the paddle, the pop-up, shoulder care and obliques, with the press last.
 */
export const slotsBySport: Partial<Record<SportId, Slot[]>> = {
  running: [
    { patterns: ['squat'], role: 'main' },
    { patterns: ['hinge'], role: 'secondary' },
    { patterns: ['lunge'], role: 'secondary' },
    { patterns: ['isolation'], role: 'accessory', focus: ['calves'], optional: true, keep: true },
    { patterns: ['isolation'], role: 'accessory', focus: ['ankles'], optional: true, keep: true },
    { patterns: ['h-pull'], role: 'accessory' },
    { patterns: ['core'], role: 'accessory' },
  ],
  skiing: [
    { patterns: ['squat'], role: 'main', exceptIds: skiHoldIds },
    { patterns: ['hinge'], role: 'secondary' },
    { patterns: ['lunge'], role: 'secondary', exceptIds: skiLateralIds },
    {
      patterns: ['lunge', 'isolation', 'cardio'],
      role: 'accessory',
      focus: ['adductors', 'glutes', 'quads'],
      onlyIds: skiLateralIds,
      optional: true,
      keep: true,
    },
    { patterns: ['squat'], role: 'accessory', onlyIds: skiHoldIds, optional: true, keep: true },
    { patterns: ['core'], role: 'accessory' },
    { patterns: ['h-push', 'h-pull'], role: 'accessory' },
  ],
  surfing: [
    { patterns: ['v-pull'], role: 'main' },
    { patterns: ['squat'], role: 'main', exceptIds: skiHoldIds },
    { patterns: ['hinge'], role: 'secondary' },
    {
      patterns: ['h-push'],
      role: 'accessory',
      onlyIds: ['surf-pop-up'],
      optional: true,
      keep: true,
    },
    {
      patterns: ['isolation', 'h-pull'],
      role: 'accessory',
      onlyIds: surfShoulderCareIds,
      optional: true,
      keep: true,
    },
    { patterns: ['core'], role: 'accessory', focus: ['obliques'] },
    { patterns: ['h-push'], role: 'accessory' },
  ],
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
      { patterns: ['carry'], role: 'accessory', optional: true },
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
      { patterns: ['carry'], role: 'accessory', optional: true },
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
      { patterns: ['isolation'], role: 'accessory', focus: ['side-delts'], optional: true },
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
      { patterns: ['isolation'], role: 'accessory', focus: ['calves'], optional: true },
    ],
    finisher: null,
  },
  push: {
    key: 'push',
    slots: [
      { patterns: ['h-push'], role: 'main' },
      { patterns: ['v-push'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['triceps'] },
      { patterns: ['isolation'], role: 'accessory', focus: ['side-delts'], optional: true },
    ],
    finisher: null,
  },
  pull: {
    key: 'pull',
    slots: [
      { patterns: ['v-pull'], role: 'main' },
      { patterns: ['h-pull'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['biceps'] },
      { patterns: ['isolation'], role: 'accessory', focus: ['rear-delts'], optional: true },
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
      { patterns: ['isolation'], role: 'accessory', focus: ['calves'], optional: true },
    ],
    finisher: null,
  },
  'upper-b': {
    key: 'upper-b',
    slots: [
      { patterns: ['v-push'], role: 'main' },
      { patterns: ['h-pull'], role: 'main' },
      { patterns: ['h-push'], role: 'secondary' },
      { patterns: ['v-pull'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['biceps', 'triceps'] },
      { patterns: ['isolation'], role: 'accessory', focus: ['rear-delts'], optional: true },
    ],
    finisher: null,
  },
  'lower-b': {
    key: 'lower-b',
    slots: [
      { patterns: ['hinge'], role: 'main' },
      { patterns: ['squat'], role: 'secondary' },
      { patterns: ['lunge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
      { patterns: ['isolation'], role: 'accessory', focus: ['hamstrings'], optional: true },
    ],
    finisher: null,
  },
  'push-b': {
    key: 'push-b',
    slots: [
      { patterns: ['v-push'], role: 'main' },
      { patterns: ['h-push'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['triceps'] },
      { patterns: ['isolation'], role: 'accessory', focus: ['side-delts'], optional: true },
    ],
    finisher: null,
  },
  'pull-b': {
    key: 'pull-b',
    slots: [
      { patterns: ['h-pull'], role: 'main' },
      { patterns: ['v-pull'], role: 'secondary' },
      { patterns: ['isolation'], role: 'accessory', focus: ['biceps'] },
      { patterns: ['isolation'], role: 'accessory', focus: ['rear-delts'], optional: true },
    ],
    finisher: null,
  },
  'legs-b': {
    key: 'legs-b',
    slots: [
      { patterns: ['hinge'], role: 'main' },
      { patterns: ['squat'], role: 'secondary' },
      { patterns: ['lunge'], role: 'secondary' },
      { patterns: ['core'], role: 'accessory' },
      { patterns: ['isolation'], role: 'accessory', focus: ['hamstrings'], optional: true },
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
    power: true,
    slots: sportSlots,
    finisher: null,
  },
  // Sport days beyond the two that carry power, or right next to one.
  'sport-b': {
    key: 'sport-b',
    fullBody: true,
    slots: sportSlots,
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
    'dumbbell-front-squat',
    'dumbbell-sumo-squat',
  ],
  hinge: [
    'deadlift',
    'sumo-deadlift',
    'romanian-deadlift',
    'hip-thrust',
    'dumbbell-romanian-deadlift',
    'kettlebell-deadlift',
    'staggered-dumbbell-romanian-deadlift',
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
    'single-arm-floor-press',
  ],
  'v-push': [
    'overhead-press',
    'landmine-press',
    'dumbbell-shoulder-press',
    'half-kneeling-dumbbell-press',
    'machine-shoulder-press',
    'push-press',
  ],
  'h-pull': [
    'barbell-row',
    't-bar-row',
    'chest-supported-row',
    'single-arm-dumbbell-row',
    'seated-cable-row',
    'seated-machine-row',
    'kettlebell-row',
    'pendlay-row',
  ],
  'v-pull': ['pull-up', 'chin-up', 'lat-pulldown', 'neutral-grip-pulldown'],
}

/**
 * Technical or unstable lifts that suit a few quality reps, not straight sets of 8-12, and the ski
 * tuck and the surf pop-up, which are no substitute for a squat or a push-up. Slots skip them
 * unless they name them (`onlyIds`) or nothing else is left; a starred exercise is never skipped.
 */
export const skillLiftIds = [
  'snatch',
  'clean',
  'kettlebell-clean-and-jerk',
  'dumbbell-snatch',
  'dumbbell-clean',
  'clean-and-press',
  'muscle-up',
  'handstand-push-up',
  'handstand-hold',
  'front-lever',
  'turkish-get-up',
  'kettlebell-windmill',
  'one-arm-inverted-row',
  'archer-pull-up',
  'overhead-squat',
  'tuck-hold',
  'surf-pop-up',
]

/**
 * What a power block draws from: a few fast reps while fresh, with a full rest. Never a slot
 * exercise, where the sets and reps would turn them into tired jumping.
 */
export const powerIds = [
  'box-jump',
  'squat-jump',
  'broad-jump',
  'hop-and-hold',
  'fast-sit-to-stand',
  'drop-jump',
  'jump-turn',
  'plyometric-push-up',
  'medicine-ball-chest-pass',
]

/** Power work only for the sports it is tagged with; the other jumps carry over to any sport. */
export const sportSpecificPowerIds = ['jump-turn', 'plyometric-push-up', 'medicine-ball-chest-pass']

/** Sets of a power block, the same for every level: power comes from fast reps, not from volume. */
export const powerPrescription = { sets: 3, reps: 5, repsPerSide: 3, restSeconds: 90 }

/** Explosive work that is safe enough when tired for conditioning circuits; other goals skip it. */
export const jumpIds = ['jump-lunge', 'wall-ball', 'squat-jump']

/** Cardio that can be held at one easy pace for a long time, unlike sprints or jump rope. */
export const steadyCardioIds = [
  'walking',
  'elliptical',
  'cycling',
  'rowing',
  'swimming',
  'running',
  'incline-walk',
]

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
    beginner: ['upper', 'lower', 'upper-b', 'lower-b'],
    experienced: ['upper', 'lower', 'upper-b', 'lower-b'],
  },
  5: {
    beginner: ['upper', 'lower', 'upper-b', 'lower-b', 'full-body-a'],
    experienced: ['push', 'pull', 'legs', 'upper-b', 'lower-b'],
  },
  6: {
    beginner: ['upper', 'lower', 'upper-b', 'lower-b', 'upper', 'lower'],
    experienced: ['push', 'pull', 'legs', 'push-b', 'pull-b', 'legs-b'],
  },
  7: {
    beginner: ['upper', 'lower', 'upper-b', 'lower-b', 'upper', 'lower', 'mobility'],
    experienced: ['push', 'pull', 'legs', 'push-b', 'pull-b', 'legs-b', 'mobility'],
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
 * Warm-up mobility options per movement pattern. A day's warm-up draws one per each of its first
 * patterns (the seed decides which), so lower days open the hips and ankles and upper days the
 * shoulders and spine.
 */
export const warmupByPattern: Partial<Record<MovementPatternId, string[]>> = {
  squat: [
    'ankle-rock',
    'deep-squat-hold',
    'leg-swings',
    'band-ankle-mobility',
    'calf-stretch',
    'world-greatest-stretch',
  ],
  lunge: [
    'hip-90-90-switch',
    'hip-flexor-stretch',
    'couch-stretch',
    'ankle-rock',
    'world-greatest-stretch',
    'pigeon-stretch',
  ],
  hinge: [
    'cat-cow',
    'glute-bridge',
    'hamstring-stretch',
    'world-greatest-stretch',
    'inchworm',
    'childs-pose',
  ],
  'h-push': [
    'arm-circles',
    'wall-slide',
    'cat-cow',
    'wall-angel',
    'wall-chest-stretch',
    'thoracic-rotation',
  ],
  'v-push': [
    'wall-slide',
    'shoulder-dislocate',
    'thoracic-rotation',
    'wall-angel',
    'bench-thoracic-extension',
    'cross-body-shoulder-stretch',
  ],
  'h-pull': [
    'cat-cow',
    'band-pull-apart',
    'thoracic-rotation',
    'bench-thoracic-extension',
    'cobra-press-up',
    'childs-pose',
  ],
  'v-pull': [
    'shoulder-dislocate',
    'wall-slide',
    'cat-cow',
    'wall-angel',
    'childs-pose',
    'bench-thoracic-extension',
  ],
  core: [
    'cat-cow',
    'thoracic-rotation',
    'hip-circles',
    'cobra-press-up',
    'childs-pose',
    'inchworm',
  ],
  carry: ['inchworm', 'cat-cow', 'arm-circles', 'world-greatest-stretch', 'hip-circles'],
  isolation: [
    'arm-circles',
    'wall-slide',
    'cross-body-shoulder-stretch',
    'wall-angel',
    'shoulder-dislocate',
    'wrist-stretch',
  ],
  cardio: [
    'leg-swings',
    'arm-circles',
    'hip-circles',
    'inchworm',
    'world-greatest-stretch',
    'calf-stretch',
  ],
  mobility: [
    'cat-cow',
    'hip-90-90-switch',
    'shoulder-dislocate',
    'pigeon-stretch',
    'world-greatest-stretch',
    'childs-pose',
  ],
}

/** Fallback warm-up, used when no pattern matches. */
export const defaultWarmupIds = ['arm-circles', 'cat-cow', 'leg-swings']

export type FinisherStation = { id: string; reps?: number; seconds?: number }

/** Finisher stations: one cardio effort and one strength effort, drawn by the seed. */
export const finisherStations: { cardio: FinisherStation[]; strength: FinisherStation[] } = {
  cardio: [
    { id: 'burpee', reps: 5 },
    { id: 'jumping-jack', reps: 20 },
    { id: 'high-knees', seconds: 30 },
    { id: 'mountain-climber', seconds: 30 },
    { id: 'jump-rope', seconds: 30 },
    { id: 'medicine-ball-slam', reps: 10 },
    { id: 'skater-jump', reps: 20 },
    { id: 'shadow-boxing', seconds: 30 },
  ],
  strength: [
    { id: 'air-squat', reps: 10 },
    { id: 'push-up', reps: 8 },
    { id: 'kettlebell-swing', reps: 10 },
    { id: 'walking-lunge', reps: 10 },
    { id: 'bear-crawl', seconds: 30 },
  ],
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
      'squat-jump',
      'skater-jump',
      'broad-jump',
      'hop-and-hold',
      'incline-walk',
      'sprint',
      'hill-sprint',
      'running-intervals',
      'shuttle-run',
      'lateral-shuffle',
      'a-skip',
      'pogo-jump',
      'drop-jump',
      'line-hop',
      'jump-turn',
      'reverse-nordic',
      'surf-pop-up',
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
      'pendlay-row',
    ],
    patternAllowIds: {
      hinge: [
        'glute-bridge',
        'single-leg-glute-bridge',
        'hip-thrust',
        'back-extension',
        'hamstring-walkout',
      ],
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
      'push-press',
      'hindu-push-up',
      'plyometric-push-up',
      'reverse-plank',
      'dead-hang',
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
      'hindu-push-up',
      'renegade-row',
      'bodyweight-triceps-extension',
      'plyometric-push-up',
      'reverse-plank',
      'sun-salutation',
      'surf-pop-up',
    ],
  },
}

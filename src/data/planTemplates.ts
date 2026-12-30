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
export const easeOnAreaIds = ['knees', 'lower-back', 'shoulders', 'wrists', 'jumping'] as const

export type EaseOnArea = (typeof easeOnAreaIds)[number]

export type EquipmentPresetId = 'none' | 'home' | 'full-gym'

export const equipmentPresetIds = ['none', 'home', 'full-gym'] as const

/** One-tap equipment answers; every list can still be edited afterwards. */
export const equipmentPresets: Record<EquipmentPresetId, EquipmentId[]> = {
  none: ['bodyweight', 'wall', 'stairs'],
  home: ['bodyweight', 'wall', 'stairs', 'dumbbell', 'resistance-band', 'pull-up-bar', 'jump-rope'],
  // Most gyms have no pool, and nobody rows on a door there; whoever has one can tick it.
  'full-gym': equipmentIds.filter((id) => id !== 'pool' && id !== 'door'),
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
  /** Exercises drawn only when nothing else is left for the slot. */
  lastResortIds?: string[]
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
  /**
   * What a coach would add next when a single routine has time left, best first. Plans never read
   * it: their limit is the week, not the session.
   */
  extras?: Slot[]
  finisher: FinisherKind | null
  /** Longest steady cardio, in seconds, that closes the day when the session has room for it. */
  steady?: { beginner: number; experienced: number }
  /** A full-body day, used when a split is too long for the session. */
  fullBody?: boolean
  /**
   * `circuit`: strength work is done as one circuit instead of straight sets. `flow`: one easy
   * circuit at the catalog targets, without a warm-up.
   */
  style?: 'circuit' | 'flow'
  /** Opens with a power block after the warm-up, when an exercise fits. */
  power?: boolean
  /** The power block is one of `groundedPowerIds` instead. */
  groundedPower?: boolean
  /** With `groundedPower`: jumps instead, when one of the user's step fits. */
  jumps?: boolean
  /** With `groundedPower`: quick feet instead, when an exercise fits. */
  agility?: boolean
  /** The balance exercise takes the place of the last one of the warm-up. */
  balanceInWarmup?: boolean
}

const sportSlots: Slot[] = [
  { patterns: ['squat'], role: 'main' },
  { patterns: ['h-push'], role: 'main' },
  { patterns: ['h-pull'], role: 'main' },
  { patterns: ['hinge'], role: 'secondary' },
  { patterns: ['core'], role: 'accessory' },
]

/** The trunk turning, resisting a turn, or held from the side. */
export const rotationAndSideIds = [
  'side-plank',
  'pallof-press',
  'wood-chop',
  'band-wood-chop',
  'half-kneeling-lift',
  'russian-twist',
  'plank-shoulder-tap',
  'copenhagen-plank',
  'saxon-side-bend',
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
const skiHoldIds = ['wall-sit', 'tuck-hold', 'split-squat-hold']

/** Shoulder care for surfers, the muscles that paddle all day. Isolation moves and light rows. */
const surfShoulderCareIds = [
  'external-rotation',
  'side-lying-external-rotation',
  'internal-rotation',
  'y-t-w-raise',
  'face-pull',
  'band-pull-apart',
  'reverse-snow-angel',
]

/** The back of the thigh working long or lowering slowly: what sprints ask of it. */
const hamstringIds = ['nordic-curl', 'sliding-leg-curl', 'leg-curl', 'hamstring-walkout']

/** The inner thigh, for kicks and changes of direction. */
const adductorIds = ['copenhagen-plank', 'hip-adduction-machine', 'cossack-squat', 'lateral-lunge']

/** Calves and the sides of the ankle, for jumps and landings. */
const ankleIds = [
  'ankle-eversion',
  'single-leg-calf-raise',
  'standing-calf-raise',
  'seated-calf-raise',
  'calf-raise-hold',
]

/** Shoulder care against a lot of pulling or hitting: the back of the shoulder. */
const shoulderCareIds = [
  'external-rotation',
  'side-lying-external-rotation',
  'y-t-w-raise',
  'face-pull',
  'band-pull-apart',
  'reverse-snow-angel',
]

/** Sideways leg work for the court. The focus of its slot favors the lunges over the band and floor. */
const courtLateralIds = ['lateral-lunge', 'cossack-squat', 'lateral-band-walk', 'clamshell']

/** Calves, and the forearms that hold the racket: with the elbow, where padel players get sore. */
const racketTendonIds = [
  'single-leg-calf-raise',
  'standing-calf-raise',
  'seated-calf-raise',
  'calf-raise-hold',
  'reverse-wrist-curl',
]

/** Holding on. Not hard finger work, which needs its own plan and rest. */
const gripIds = ['dead-hang', 'farmer-carry', 'suitcase-carry', 'wrist-curl', 'reverse-wrist-curl']

const courtLateral: Omit<Slot, 'role'> = {
  patterns: ['lunge', 'isolation'],
  focus: ['adductors', 'glutes', 'quads'],
  onlyIds: courtLateralIds,
}

const shoulderCareSlot: Slot = {
  patterns: ['isolation', 'h-pull'],
  role: 'accessory',
  onlyIds: shoulderCareIds,
  optional: true,
  keep: true,
}

const trunkSideSlot: Slot = {
  patterns: ['core'],
  role: 'accessory',
  onlyIds: rotationAndSideIds,
  keep: true,
}

const racketTendonSlot: Slot = {
  patterns: ['isolation'],
  role: 'accessory',
  onlyIds: racketTendonIds,
  optional: true,
}

/**
 * Padel and tennis ask for much the same: sideways legs, a trunk that turns, and shoulder care. Why, and
 * how thin the evidence is: docs/routine-criteria.md, "Padel and tennis".
 */
const racketSlots: Slot[] = [
  { patterns: ['squat'], role: 'main' },
  { patterns: ['hinge'], role: 'secondary' },
  { ...courtLateral, role: 'secondary' },
  shoulderCareSlot,
  trunkSideSlot,
  racketTendonSlot,
  { patterns: ['h-pull'], role: 'accessory' },
]

/**
 * For beginners, who do fewer exercises: a row would take the place of the trunk, because a session
 * protects its only pull. Shoulder care works the upper back too. The hinge comes after the sideways
 * work, so that a short session gives it up first.
 */
const beginnerRacketSlots: Slot[] = [
  { patterns: ['squat'], role: 'main' },
  { ...courtLateral, role: 'secondary' },
  { patterns: ['hinge'], role: 'secondary' },
  shoulderCareSlot,
  trunkSideSlot,
  racketTendonSlot,
]

/** Short sessions drop what is not a main lift, so here the sideways work is one, as for skiers. */
const shortRacketSlots: Slot[] = [
  { patterns: ['squat'], role: 'main' },
  { ...courtLateral, role: 'main' },
  shoulderCareSlot,
  trunkSideSlot,
  { patterns: ['hinge'], role: 'secondary' },
]

/**
 * Slots of the sport days for sports with needs of their own; the others use `sportSlots`.
 * Runners get single-leg, calf and shin work instead of a heavy press. Skiers get single-leg and
 * sideways work and a leg hold, and upper body only when there is time left. Surfers get vertical
 * pulling for the paddle, the pop-up, shoulder care and obliques, with the press last. Footballers
 * get hamstrings and adductors, basketball players calves and ankles, and climbers a press and
 * shoulder care against all the pulling, and grip. Padel and tennis share `racketSlots`.
 */
export const slotsBySport: Partial<Record<SportId, Slot[]>> = {
  tennis: racketSlots,
  padel: racketSlots,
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
    {
      patterns: ['squat', 'lunge'],
      role: 'accessory',
      onlyIds: skiHoldIds,
      optional: true,
      keep: true,
    },
    { patterns: ['core'], role: 'accessory' },
    { patterns: ['h-push', 'h-pull'], role: 'accessory' },
  ],
  football: [
    { patterns: ['squat'], role: 'main' },
    { patterns: ['hinge'], role: 'secondary', exceptIds: hamstringIds },
    { patterns: ['lunge'], role: 'secondary', exceptIds: adductorIds },
    {
      patterns: ['isolation', 'hinge'],
      role: 'accessory',
      onlyIds: hamstringIds,
      optional: true,
      keep: true,
    },
    {
      patterns: ['core', 'isolation', 'lunge'],
      role: 'accessory',
      onlyIds: adductorIds,
      optional: true,
      keep: true,
    },
    { patterns: ['h-push', 'h-pull'], role: 'accessory' },
    { patterns: ['core'], role: 'accessory' },
  ],
  basketball: [
    { patterns: ['squat'], role: 'main' },
    { patterns: ['lunge'], role: 'secondary' },
    { patterns: ['hinge'], role: 'secondary' },
    { patterns: ['h-pull'], role: 'accessory', keep: true },
    { patterns: ['isolation'], role: 'accessory', onlyIds: ankleIds, optional: true, keep: true },
    { patterns: ['h-push', 'v-push'], role: 'accessory' },
    { patterns: ['core'], role: 'accessory' },
  ],
  climbing: [
    { patterns: ['v-pull'], role: 'main' },
    { patterns: ['h-push'], role: 'main' },
    { patterns: ['squat'], role: 'secondary' },
    shoulderCareSlot,
    {
      patterns: ['isolation', 'carry'],
      role: 'accessory',
      onlyIds: gripIds,
      optional: true,
      keep: true,
    },
    { patterns: ['h-pull'], role: 'accessory' },
    { patterns: ['core'], role: 'accessory' },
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

/**
 * Short ski sessions: the time limit drops what is not a main lift, so here one leg or sideways is
 * one, in place of the slot of each. Beginners do fewer sets, so theirs fit as they are. The numbers
 * are in docs/plan-generator.md, with the sport days.
 */
const shortSkiSlots: Slot[] = [
  { patterns: ['squat'], role: 'main', exceptIds: skiHoldIds },
  { patterns: ['lunge'], role: 'main', exceptIds: ['pistol-squat', 'shrimp-squat'] },
  { patterns: ['hinge'], role: 'secondary' },
  {
    patterns: ['squat', 'lunge'],
    role: 'accessory',
    onlyIds: skiHoldIds,
    optional: true,
    keep: true,
  },
  { patterns: ['core'], role: 'accessory' },
]

/** The slots a sport has of its own, for the length of the session. */
export function sportSlotsFor(
  sport: SportId,
  sessionMinutes: number,
  experience: ExperienceLevel,
): Slot[] | undefined {
  if (sport === 'padel' || sport === 'tennis') {
    if (experience === 'beginner') {
      return beginnerRacketSlots
    }
    return sessionMinutes < 45 ? shortRacketSlots : racketSlots
  }
  return sport === 'skiing' && sessionMinutes < 30 && experience !== 'beginner'
    ? shortSkiSlots
    : slotsBySport[sport]
}

/**
 * A core day names its exercises: the catalog has one `core` pattern, so only ids can tell holding
 * the trunk still from resisting rotation or bending at the hip. Skill holds are left out.
 */
const antiExtensionIds = [
  'plank',
  'dead-bug',
  'hollow-hold',
  'hollow-body-rock',
  'ab-wheel-rollout',
  'bear-crawl',
]

/**
 * The trunk against a pull from the side. It gets harder with load, not skill, so it suits any level,
 * for few repetitions: docs/plan-generator.md, "Slots and exercise selection".
 */
export const trunkTurnIds = ['pallof-press', 'wood-chop', 'band-wood-chop', 'half-kneeling-lift']

/** The most repetitions of `trunkTurnIds`, on each side: the set ends before control is lost. */
export const TRUNK_TURN_REPS = 10

const flexionAndLowerBackIds = [
  'hanging-knee-raise',
  'hanging-leg-raise',
  'toes-to-bar',
  'reverse-crunch',
  'cable-crunch',
  'bicycle-crunch',
  'l-sit',
  'back-extension',
  'bird-dog',
  'superman',
  'reverse-plank',
]

/** One area of a mobility flow. The lists share no exercise, so a flow never repeats one. */
function flowSlot(onlyIds: string[], optional = false): Slot {
  return { patterns: ['mobility'], role: 'accessory', onlyIds, optional }
}

function compound(...patterns: MovementPatternId[]): Slot {
  return { patterns, role: 'secondary' }
}

function isolation(...focus: MuscleId[]): Slot {
  return { patterns: ['isolation'], role: 'accessory', focus }
}

function accessory(onlyIds?: string[], ...patterns: MovementPatternId[]): Slot {
  return { patterns: patterns.length > 0 ? patterns : ['core'], role: 'accessory', onlyIds }
}

const mobilityDay: DayTemplate = {
  key: 'mobility',
  slots: [
    { patterns: ['mobility'], role: 'accessory' },
    { patterns: ['mobility'], role: 'accessory' },
    { patterns: ['mobility'], role: 'accessory' },
  ],
  finisher: null,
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
    extras: [
      compound('v-pull'),
      compound('v-push'),
      compound('lunge'),
      isolation('biceps'),
      isolation('triceps'),
      isolation('calves'),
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
    extras: [
      compound('h-push'),
      compound('h-pull'),
      compound('squat'),
      isolation('biceps'),
      isolation('triceps'),
      isolation('calves'),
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
    extras: [
      compound('squat'),
      compound('v-pull'),
      compound('v-push'),
      isolation('biceps'),
      isolation('triceps'),
      isolation('calves'),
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
    extras: [
      isolation('rear-delts'),
      isolation('triceps'),
      isolation('biceps'),
      accessory(),
      compound('h-push'),
      compound('h-pull'),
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
    extras: [
      { patterns: ['hinge'], role: 'accessory', focus: ['glutes'] },
      isolation('hamstrings'),
      isolation('calves'),
      accessory(),
      isolation('quads', 'adductors', 'glutes'),
      compound('lunge', 'squat'),
      accessory(undefined, 'core', 'carry'),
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
    extras: [
      compound('h-push'),
      isolation('side-delts'),
      isolation('triceps'),
      accessory(),
      isolation('chest'),
      compound('v-push'),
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
    extras: [
      compound('h-pull'),
      isolation('rear-delts'),
      isolation('biceps'),
      accessory(undefined, 'core', 'carry'),
      compound('v-pull'),
      isolation('upper-back', 'lats'),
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
    extras: [
      isolation('side-delts'),
      isolation('biceps'),
      isolation('triceps'),
      accessory(),
      compound('v-pull'),
      compound('h-push'),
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
    extras: [
      compound('lunge', 'squat'),
      isolation('calves'),
      isolation('hamstrings'),
      isolation('quads'),
      accessory(),
      isolation('glutes', 'adductors'),
      accessory(undefined, 'core', 'carry'),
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
    extras: [
      compound('h-push'),
      isolation('side-delts'),
      isolation('triceps'),
      isolation('chest'),
      accessory(),
      compound('v-push'),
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
    extras: [
      compound('v-pull'),
      isolation('rear-delts'),
      isolation('biceps'),
      accessory(undefined, 'core', 'carry'),
      compound('h-pull'),
      isolation('upper-back', 'lats'),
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
  mobility: mobilityDay,
  'mobility-b': { ...mobilityDay, key: 'mobility-b' },
  core: {
    key: 'core',
    slots: [
      { patterns: ['core'], role: 'accessory', onlyIds: antiExtensionIds, keep: true },
      { patterns: ['core'], role: 'accessory', onlyIds: rotationAndSideIds },
      // Back extensions count as a hinge in the catalog.
      { patterns: ['core', 'hinge'], role: 'accessory', onlyIds: flexionAndLowerBackIds },
      { patterns: ['carry'], role: 'accessory', optional: true },
    ],
    extras: [
      accessory(antiExtensionIds),
      accessory(rotationAndSideIds),
      accessory(flexionAndLowerBackIds, 'core', 'hinge'),
      accessory(undefined, 'carry'),
      accessory(antiExtensionIds),
      accessory(rotationAndSideIds),
    ],
    finisher: null,
  },
  // A full session of its own, unlike the short `mobility` day of a weekly plan.
  'mobility-flow': {
    key: 'mobility-flow',
    style: 'flow',
    slots: [
      // Whole body, to get moving.
      flowSlot(['world-greatest-stretch', 'inchworm', 'sun-salutation']),
      // Spine.
      flowSlot(['cat-cow', 'thoracic-rotation', 'cobra-press-up', 'bench-thoracic-extension']),
      // Hips.
      flowSlot(['hip-90-90-switch', 'hip-flexor-stretch', 'couch-stretch', 'hip-circles']),
      // Ankles.
      flowSlot(['ankle-rock', 'calf-stretch', 'band-ankle-mobility', 'deep-squat-hold']),
      // Shoulders.
      flowSlot(['wall-slide', 'wall-angel', 'shoulder-dislocate', 'arm-circles']),
      // Back of the legs.
      flowSlot(['hamstring-stretch', 'band-hamstring-stretch', 'downward-dog'], true),
      // Wind down.
      flowSlot(['childs-pose', 'supine-twist', 'pigeon-stretch', 'butterfly-stretch'], true),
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
    extras: [
      compound('lunge'),
      compound('v-pull'),
      compound('v-push'),
      isolation('calves'),
      isolation('rear-delts'),
    ],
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
 * The same work as another exercise, for when that one is ruled out: a push-up on the fists for sore
 * wrists. Next to the original it adds nothing, and it is no harder.
 */
export const standInIds = ['fist-push-up']

/** What rows better than a table or a door. */
const rowingGear: readonly EquipmentId[] = [
  'barbell',
  'dumbbell',
  'kettlebell',
  'cable',
  'machine',
  'pull-up-bar',
]

/** What trains a vertical pull better than a towel or a door. */
export const pulldownGear: readonly EquipmentId[] = [
  'pull-up-bar',
  'resistance-band',
  'cable',
  'machine',
]

/** What isolates the back of the shoulders. */
const rearDeltGear: readonly EquipmentId[] = ['dumbbell', 'resistance-band', 'cable', 'machine']

/** Good without machines, but a poor pick for whoever has any of this gear for the same movement. */
export const betterGear: ReadonlyMap<string, readonly EquipmentId[]> = new Map([
  ['straight-leg-table-row', rowingGear],
  ['door-row', rowingGear],
  ['door-pulldown', pulldownGear],
  ['raised-pike-push-up', ['barbell', 'dumbbell', 'kettlebell', 'machine', 'resistance-band']],
  ['wall-push-up', ['barbell', 'dumbbell', 'bench', 'machine']],
  ['knee-push-up', ['barbell', 'dumbbell', 'bench', 'machine']],
  ['floor-dip', ['dumbbell', 'cable']],
  ['band-wood-chop', ['cable']],
])

/**
 * Presses and rows that also fill the accessory slot of one muscle, for whoever has none of the gear
 * that isolates it: without equipment those slots have one or two exercises of their own.
 */
export const accessoryStandIns: ReadonlyMap<
  string,
  { muscle: MuscleId; gear: readonly EquipmentId[] }
> = new Map<string, { muscle: MuscleId; gear: readonly EquipmentId[] }>([
  ['diamond-push-up', { muscle: 'triceps', gear: ['dumbbell', 'cable'] }],
  ['prone-row', { muscle: 'rear-delts', gear: rearDeltGear }],
  ['reverse-snow-angel', { muscle: 'rear-delts', gear: rearDeltGear }],
])

/** Too easy for anyone past the first months. */
export const beginnerIds = ['wall-push-up', 'knee-push-up']

/** An exercise held still: no substitute for its repetitions, and no lead of a session. */
export const stillHoldIds = [
  'chin-over-bar-hold',
  'split-squat-hold',
  'calf-raise-hold',
  'single-leg-bridge-hold',
]

/**
 * Technical or unstable lifts that suit a few quality reps, not straight sets of 8-12, and the ski
 * tuck and the surf pop-up, which are no substitute for a squat or a push-up. Slots skip them
 * unless they name them (`onlyIds`) or nothing else is left; a starred exercise is never skipped.
 * `standInIds` and `stillHoldIds` wait in the same way.
 */
export const skillLiftIds = [
  ...standInIds,
  ...stillHoldIds,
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
  'banded-squat-jump',
  'broad-jump',
  'hop-and-hold',
  'fast-sit-to-stand',
  'snap-down',
  'depth-drop',
  'drop-jump',
  'jump-turn',
  'plyometric-push-up',
  'medicine-ball-chest-pass',
  'medicine-ball-rotational-throw',
]

/** Good training for the sport, but its power work is for the legs. */
export const powerExceptBySport: Partial<Record<SportId, string[]>> = {
  skiing: ['medicine-ball-rotational-throw'],
}

/** Power work only for the sports it is tagged with; the other jumps carry over to any sport. */
export const sportSpecificPowerIds = [
  'jump-turn',
  'plyometric-push-up',
  'medicine-ball-chest-pass',
  'medicine-ball-rotational-throw',
]

/** Sets of a power block, the same for every level: power comes from fast reps, not from volume. */
export const powerPrescription = { sets: 3, reps: 5, repsPerSide: 3, restSeconds: 90 }

/** Explosive work that is safe enough when tired for conditioning circuits; other goals skip it. */
export const jumpIds = ['jump-lunge', 'wall-ball', 'squat-jump', 'kettlebell-swing']

/**
 * Power without leaving the floor, for the skill block of a full-body routine: anyone can do it,
 * also who has never trained jumps. Why: docs/routine-generator.md, "Skill block".
 */
export const groundedPowerIds = [
  'fast-sit-to-stand',
  'medicine-ball-chest-pass',
  'medicine-ball-rotational-throw',
  'kettlebell-swing',
]

/** What power work leaves out for sore areas, on top of `limitationRules`. */
export const powerExcept: Partial<Record<EaseOnArea, string[]>> = {
  'lower-back': ['medicine-ball-rotational-throw', 'kettlebell-swing'],
  shoulders: ['medicine-ball-chest-pass', 'medicine-ball-rotational-throw', 'kettlebell-swing'],
}

/**
 * Quick feet and changes of direction, with one bout of each. Line hops are not here: a few bouts
 * have more landings than the first step of `jumpLadder` allows.
 */
export const agilityDoses: Record<string, { seconds?: number; meters?: number }> = {
  'lateral-shuffle': { seconds: 15 },
  'box-shuffle': { seconds: 15 },
  'shuttle-run': { meters: 40 },
}

/** Of the skill blocks, how many are agility. The same at any age: it still helps past 60. */
export const AGILITY_SHARE = 0.25

/** Rests long enough to be quick again. Beginners do the short one: never over three sets. */
export const skillAgility = { sets: 4, shortSets: 3, shortBelowMinutes: 45, restSeconds: 45 }

/** Less than in a sport plan, whose power work is the point of the day. */
export const skillPower = { sets: 3, shortSets: 2, shortBelowMinutes: 45, restSeconds: 60 }

/** From this length on, a full-body routine for general fitness has a skill block. */
export const SKILL_BLOCK_MINUTES = 30

/**
 * Jumps from the smallest bounce, and the landing without one, to rebounds, with the dose of a set in a skill block: about 10 to 15
 * landings on the first step, fewer after it. Jump rope, jumping jacks and the like are cardio, and not here. Why these steps:
 * docs/routine-criteria.md, "The jump ladder". `restSeconds` is for a jump that needs a longer rest than
 * the block gives.
 */
export const jumpLadder: Record<
  string,
  { step: number; reps?: number; seconds?: number; meters?: number; restSeconds?: number }
> = {
  'pogo-jump': { step: 1, reps: 10 },
  'line-hop': { step: 1, seconds: 5 },
  'a-skip': { step: 1, meters: 10 },
  'snap-down': { step: 1, reps: 5 },
  'squat-jump': { step: 2, reps: 5 },
  'box-jump': { step: 2, reps: 5 },
  'hop-and-hold': { step: 2, reps: 3 },
  'depth-drop': { step: 2, reps: 4 },
  'broad-jump': { step: 3, reps: 5 },
  'skater-jump': { step: 3, reps: 6 },
  'jump-turn': { step: 3, reps: 5 },
  'banded-squat-jump': { step: 3, reps: 4 },
  'drop-jump': { step: 4, reps: 3, restSeconds: 90 },
  'jump-lunge': { step: 4, reps: 3 },
}

/** The first step without a history of jumps, and the last one, for each level. */
export const jumpClimb: Record<ExperienceLevel, { first: number; last: number }> = {
  beginner: { first: 0, last: 1 },
  intermediate: { first: 2, last: 3 },
  advanced: { first: 2, last: 4 },
}

/**
 * Sports whose power is jumps whenever they are due, for the evidence on them or on landings. The
 * others take turns as in `JUMP_SHARE`. Why: docs/routine-criteria.md, "Sport by sport".
 */
export const jumpSports: SportId[] = ['running', 'basketball', 'football', 'tennis', 'padel']

/** Of the skill blocks for power, how many are jumps, for who is ready for them. */
export const JUMP_SHARE = 0.5

/** A value that moves in a straight line between two ages, flat outside them. */
export type AgeCurve = { from: { age: number; value: number }; to: { age: number; value: number } }

/** Why these ages, and what is our choice: docs/routine-criteria.md, "Age, gradually". */
export const ageCurves = {
  power: { from: { age: 40, value: 0.5 }, to: { age: 70, value: 1 } },
  balance: { from: { age: 40, value: 0.25 }, to: { age: 65, value: 1 } },
  /** Sessions without a skill block: nothing until it starts to fade, and in all of them by 65. */
  balanceElsewhere: { from: { age: 40, value: 0 }, to: { age: 65, value: 1 } },
  /** Of the repetitions in `jumpLadder`. */
  landings: { from: { age: 45, value: 1 }, to: { age: 70, value: 0.6 } },
  sessionsPerJumpStep: { from: { age: 45, value: 4 }, to: { age: 70, value: 8 } },
  firstJumpStep: { from: { age: 40, value: 4 }, to: { age: 70, value: 1 } },
} satisfies Record<string, AgeCurve>

/**
 * How often the skill block of a general fitness routine is for agility or balance, for the sports
 * that need more than the usual quarter of each. Balance is the share at 40, and age adds to it.
 * Why, and what is our choice: docs/routine-generator.md, "Sports".
 */
export const skillSharesBySport: Partial<Record<SportId, { agility?: number; balance?: number }>> =
  {
    basketball: { agility: 0.4 },
    football: { agility: 0.4 },
    tennis: { agility: 0.4 },
    padel: { agility: 0.4 },
    skiing: { agility: 0.4, balance: 0.5 },
    hiking: { balance: 0.5 },
    surfing: { balance: 0.5 },
  }

/** Sports with slots of their own that still want legs, a push and a pull in a short routine. */
export const fullBodySports: SportId[] = ['climbing']

/**
 * Sports whose own routines and plan days always have balance work, unless the user never wants it:
 * it went with fewer ankle sprains, and weak balance with ski injuries.
 */
export const balanceSports: SportId[] = ['basketball', 'football', 'skiing']

/** From this length on, power and balance have a block each. Below it, balance goes in the warm-up. */
export const TWO_SKILL_BLOCKS_MINUTES = 60

export type IntervalPrescription = { rounds: number; workSeconds: number; restSeconds: number }

/**
 * Hard efforts of an interval day, the preferred one first and the next for a session it does not
 * fit in. Why: docs/plan-generator.md, "Intervals".
 */
export const intervalsByLevel: Record<ExperienceLevel, IntervalPrescription[]> = {
  beginner: [{ rounds: 6, workSeconds: 30, restSeconds: 60 }],
  intermediate: [
    { rounds: 4, workSeconds: 120, restSeconds: 120 },
    { rounds: 8, workSeconds: 30, restSeconds: 30 },
  ],
  advanced: [
    { rounds: 4, workSeconds: 180, restSeconds: 120 },
    { rounds: 10, workSeconds: 30, restSeconds: 30 },
  ],
}

/** From this length on, an effort needs pacing, and the texts say so. */
export const LONG_EFFORT_SECONDS = 120

/** Easy minutes of the same movement before the hard ones, instead of floor mobility. */
export const INTERVAL_EASY_START_SECONDS = 5 * 60

/** How much cardio the user already does outside the app. */
export const otherCardioIds = ['little', 'some', 'plenty'] as const
export type OtherCardio = (typeof otherCardioIds)[number]

/**
 * Easy cardio that a full-body routine for general fitness keeps, in seconds by session length:
 * docs/routine-generator.md, "Cardio in general fitness". Its weekly plans keep it on the days
 * without power: docs/plan-generator.md, "General fitness".
 */
export function fitnessCardioSeconds(sessionMinutes: number, other?: OtherCardio): number {
  if (other === 'plenty') return 0
  if (other === 'some') return sessionMinutes < 30 ? 0 : sessionMinutes < 60 ? 5 * 60 : 10 * 60
  if (sessionMinutes < 30) return 0
  if (sessionMinutes < 45) return 5 * 60
  if (sessionMinutes < 60) return 10 * 60
  return sessionMinutes < 75 ? 15 * 60 : 20 * 60
}

/** Up to this length there is no time for cardio of its own, so the strength work is a circuit. */
export const FITNESS_CIRCUIT_MINUTES = 20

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

/** The routines that take turns per training-day count, each once, with a beginner override. */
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
    beginner: ['upper', 'lower', 'upper-b', 'lower-b'],
    experienced: ['push', 'pull', 'legs', 'push-b', 'pull-b', 'legs-b'],
  },
  7: {
    beginner: ['upper', 'lower', 'upper-b', 'lower-b', 'mobility'],
    experienced: ['push', 'pull', 'legs', 'push-b', 'pull-b', 'legs-b', 'mobility'],
  },
}

/** Circuits and intervals take turns; from four days on, an easy session joins them. */
function conditioningSplit(dayCount: number): string[] {
  return ['conditioning-circuit', 'conditioning-intervals', 'easy-cardio'].slice(
    0,
    dayCount === 3 ? 2 : dayCount,
  )
}

/**
 * Strength for the sport and mobility. From four days on they alternate, so that two hard sessions
 * never follow each other. Three days leave rest between them, so two of the three are strength.
 */
function sportSplit(dayCount: number): string[] {
  if (dayCount < 3) {
    return ['sport']
  }
  if (dayCount === 3) {
    return ['sport', 'sport-b', 'mobility']
  }
  return dayCount === 4 ? ['sport', 'mobility'] : ['sport', 'mobility', 'sport-b', 'mobility-b']
}

/** The day template keys that take turns for the answers, each of them once. */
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

// Why each one is avoided: docs/routine-generator.md, "Go easy on: review of the lists".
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
      'knee-push-up',
      'running',
      'squat-jump',
      'banded-squat-jump',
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
      'snap-down',
      'depth-drop',
      'drop-jump',
      'line-hop',
      'jump-turn',
      'reverse-nordic',
      'surf-pop-up',
      'thruster',
      'devil-press',
      'man-maker',
      'stair-climbing',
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
      'barbell-row',
      't-bar-row',
      'kettlebell-row',
      'rowing-intervals',
      'medicine-ball-slam',
      'banded-squat-jump',
      'devil-press',
      'man-maker',
      'russian-twist',
    ],
    patternAllowIds: {
      hinge: [
        'glute-bridge',
        'single-leg-glute-bridge',
        'single-leg-bridge-hold',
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
      'floor-dip',
      'handstand-push-up',
      'handstand-hold',
      'pike-push-up',
      'raised-pike-push-up',
      'pike-hold',
      'upright-row',
      'crab-walk',
      'kettlebell-halo',
      'kettlebell-windmill',
      'swimming',
      'push-press',
      'hindu-push-up',
      'plyometric-push-up',
      'banded-squat-jump',
      'reverse-plank',
      'dead-hang',
      'cuban-press',
      'dumbbell-fly',
      'pec-deck',
      'dumbbell-pullover',
      'overhead-carry',
      'thruster',
      'wall-ball',
      'lunge-to-press',
      'snatch',
      'devil-press',
      'man-maker',
      'burpee-pull-up',
    ],
    patternCaps: { 'v-push': 1 },
  },
  wrists: {
    excludeIds: [
      'push-up',
      'incline-push-up',
      'wall-push-up',
      'knee-push-up',
      'decline-push-up',
      'diamond-push-up',
      'archer-push-up',
      'pseudo-planche-push-up',
      'handstand-push-up',
      'handstand-hold',
      'pike-push-up',
      'raised-pike-push-up',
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
      'burpee',
      'burpee-pull-up',
      'bear-crawl',
      'scapular-push-up',
      'pike-hold',
      'bench-dip',
      'floor-dip',
      'l-sit',
      'downward-dog',
      'clean',
    ],
  },
  // Every exercise with jumps, hops or both feet leaving or landing. Running stays.
  jumping: {
    excludeIds: [
      'box-jump',
      'jump-lunge',
      'burpee',
      'burpee-pull-up',
      'jump-rope',
      'double-unders',
      'jumping-jack',
      'high-knees',
      'box-shuffle',
      'squat-jump',
      'banded-squat-jump',
      'skater-jump',
      'broad-jump',
      'hop-and-hold',
      'a-skip',
      'pogo-jump',
      'snap-down',
      'depth-drop',
      'drop-jump',
      'line-hop',
      'jump-turn',
      'devil-press',
      'man-maker',
      'surf-pop-up',
    ],
  },
}

/** What a balance block draws from: docs/routine-generator.md, "Balance work". */
export const balanceIds = ['tandem-stance', 'single-leg-balance', 'single-leg-reach', 'tree-pose']

/** The still and easier ones, the only ones a beginner draws. */
export const beginnerBalanceIds = ['tandem-stance', 'single-leg-balance']

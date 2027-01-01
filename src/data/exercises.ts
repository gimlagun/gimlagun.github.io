import type { Metric } from '@/lib/routines'

export const exerciseCategoryIds = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
  'cardio',
  'mobility',
  'fullBody',
] as const

export type ExerciseCategoryId = (typeof exerciseCategoryIds)[number]

export const muscleIds = [
  'chest',
  'lats',
  'upper-back',
  'lower-back',
  'front-delts',
  'side-delts',
  'rear-delts',
  'rotator-cuff',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'hip-flexors',
  'calves',
  'ankles',
  'wrists',
  'neck',
] as const

export type MuscleId = (typeof muscleIds)[number]

export const sportIds = [
  'running',
  'cycling',
  'swimming',
  'rowing',
  'hiking',
  'climbing',
  'basketball',
  'football',
  'tennis',
  'padel',
  'skiing',
  'surfing',
  'martial-arts',
  'yoga',
] as const

export type SportId = (typeof sportIds)[number]

export const equipmentIds = [
  'bodyweight',
  'barbell',
  'dumbbell',
  'kettlebell',
  'bench',
  'pull-up-bar',
  'parallel-bars',
  'resistance-band',
  'cable',
  'machine',
  'medicine-ball',
  'ab-wheel',
  'jump-rope',
  'box',
  'bike',
  'rower',
  'elliptical',
  'pool',
  'stairs',
  'wall',
  'door',
] as const

export type EquipmentId = (typeof equipmentIds)[number]

export const movementPatternIds = [
  'squat', // knee-dominant bilateral: squats, leg press
  'lunge', // single-leg knee-dominant: lunges, split squats, step-ups
  'hinge', // hip-dominant: deadlifts, hip thrusts, swings, good mornings
  'h-push', // horizontal press: push-ups, bench press, dips
  'v-push', // vertical press: overhead press, pike and handstand push-ups
  'h-pull', // horizontal pull: rows, face pulls, inverted rows
  'v-pull', // vertical pull: pull-ups, chin-ups, lat pulldown
  'core', // trunk: anti-extension, anti-rotation and flexion
  'carry', // loaded carries
  'isolation', // single-joint accessories: curls, raises, flys, calf raises
  'cardio', // conditioning: running, rowing, jump rope, burpees, bike
  'mobility', // stretches, mobility drills, warm-up movements
] as const

export type MovementPatternId = (typeof movementPatternIds)[number]

export const exerciseLevels = [1, 2, 3] as const

export type ExerciseLevel = (typeof exerciseLevels)[number]

/**
 * How well an exercise trains a muscle, compared with the best exercises for
 * it: 4 among the best choices, 3 strong, 2 real but secondary work, 1 light
 * work or stabilizing, 0 stretched or moved but not trained. A training
 * judgment, not a measurement: several muscles can share a level, and many
 * exercises have no 4.
 */
export type MuscleLevel = 0 | 1 | 2 | 3 | 4

export type LocalizedText = {
  en: string
  es: string
  eu: string
}

/** Each item has its three languages, so none can lack a step. How to write them: docs/workout-model.md, "Instructions". */
export type ExerciseInstructions = {
  /** What to do, in order. One action each, with the cue that belongs to it. */
  steps: LocalizedText[]
  /** What goes wrong most often, one each, with the fix when there is one. */
  mistakes?: LocalizedText[]
  /** How to make it easier or harder, or another way to do it. */
  options?: LocalizedText[]
}

export type CatalogExercise = {
  id: string
  name: LocalizedText
  description: LocalizedText
  category: ExerciseCategoryId
  metric: Metric
  defaultValue: number
  /**
   * Conservative pace for distance targets, used by the time estimate. Every
   * distance exercise sets one: walking carries and rowing are slower per meter
   * than running, cycling is faster.
   */
  paceSecondsPerMeter?: number
  /** The target is per side (unilateral exercise); the workout logs each side. */
  perSide?: boolean
  /** The weight is help, not load: more of it makes the exercise easier. */
  assisted?: boolean
  /** What you need to do it; `bodyweight` when nothing else is required. */
  equipment: EquipmentId[]
  /** What can add load to it. Nobody needs it, so it never decides who can do the exercise. */
  optionalEquipment?: EquipmentId[]
  /** The primary movement pattern, exactly one per exercise. */
  pattern: MovementPatternId
  /**
   * False for a drill nobody loads, or an easier variant (with a load, do the full one instead), so
   * no weight is asked for. Only needed where the rule in
   * `exerciseTakesWeight` (equipment, plus unloaded mobility and cardio) would ask for one.
   */
  takesWeight?: false
  /**
   * Whether lighter warm-up sets before the working sets make sense. Only set where the rule in
   * `exerciseTakesWarmup` (free weights, cables and machines) gets it wrong.
   */
  warmupSets?: boolean
  /**
   * How much skill and load it asks for: 1 beginner (low skill or load),
   * 2 intermediate (compound lifts, pull-ups) or 3 advanced (high skill or
   * risk).
   */
  level: ExerciseLevel
  /** Why the exercise is useful. */
  benefits?: LocalizedText
  /** Who should be careful with it, when that applies. */
  risks?: LocalizedText
  /** Step-by-step technique, with what goes wrong and other ways to do it. */
  instructions: ExerciseInstructions
  /**
   * How well it trains each muscle, from primary to supporting. Mobility work
   * lists what it stretches or moves, all at 0.
   */
  muscles: Partial<Record<MuscleId, MuscleLevel>>
  /** Sports where the exercise is useful. */
  sports: SportId[]
}

/** Picks the catalog text for a language, falling back to English. */
export function localizedText(text: LocalizedText, language: string): string {
  const base = language.split('-')[0]
  return base === 'es' || base === 'eu' ? text[base] : text.en
}

export type MuscleWork = {
  muscle: MuscleId
  level: MuscleLevel
}

/** The muscles of an exercise with their levels, from primary to supporting. */
export function muscleWork(exercise: Pick<CatalogExercise, 'muscles'>): MuscleWork[] {
  return (Object.entries(exercise.muscles) as [MuscleId, MuscleLevel][]).map(([muscle, level]) => ({
    muscle,
    level,
  }))
}

/**
 * Variants of one exercise in steps from easy to hard, by the main exercise. Those of a step are about
 * as hard and differ in their aim. `level` is too coarse to order them; it still says who may be given
 * each. An exercise is in one family at most. Why this order: docs/routine-tailoring.md, "Families".
 */
export const exerciseFamilies: Readonly<Record<string, readonly (readonly string[])[]>> = {
  'push-up': [
    ['wall-push-up'],
    ['incline-push-up'],
    ['knee-push-up'],
    ['push-up', 'fist-push-up'],
    ['decline-push-up', 'diamond-push-up', 'hindu-push-up'],
    ['archer-push-up', 'pseudo-planche-push-up'],
  ],
  'pull-up': [
    ['band-assisted-pull-up', 'assisted-pull-up-machine'],
    ['negative-pull-up'],
    ['pull-up', 'chin-up'],
    ['archer-pull-up'],
  ],
  'inverted-row': [['door-row'], ['table-row'], ['inverted-row', 'straight-leg-table-row']],
  'split-squat': [['split-squat'], ['bulgarian-split-squat'], ['shrimp-squat', 'pistol-squat']],
  'glute-bridge': [['glute-bridge'], ['single-leg-glute-bridge']],
  'pike-push-up': [['pike-push-up'], ['raised-pike-push-up'], ['handstand-push-up']],
}

/**
 * Groups of exercises that can replace each other: the same movement with
 * different equipment, or a variation that is easier, harder or safer.
 * Every id must belong to the catalog, and an exercise can appear in more than
 * one group.
 */
export const exerciseAlternativeGroups: readonly (readonly string[])[] = [
  // Presses
  [
    'bench-press',
    'incline-bench-press',
    'decline-bench-press',
    'dumbbell-bench-press',
    'incline-dumbbell-press',
    'machine-chest-press',
    'floor-press',
    'push-up',
    'incline-push-up',
    'decline-push-up',
    'diamond-push-up',
    'chest-dip',
    'archer-push-up',
    'pseudo-planche-push-up',
    'dumbbell-floor-press',
    'single-arm-floor-press',
    'hindu-push-up',
    'fist-push-up',
    'wall-push-up',
    'knee-push-up',
  ],
  ['plyometric-push-up', 'medicine-ball-chest-pass'],
  ['chest-dip', 'triceps-dip'],
  ['dumbbell-fly', 'cable-fly', 'pec-deck'],
  ['dumbbell-pullover', 'cable-fly'],
  // Pulls
  [
    'pull-up',
    'chin-up',
    'lat-pulldown',
    'inverted-row',
    'muscle-up',
    'negative-pull-up',
    'band-assisted-pull-up',
    'assisted-pull-up-machine',
    'band-lat-pulldown',
    'archer-pull-up',
    'towel-floor-pulldown',
    'neutral-grip-pulldown',
    'door-pulldown',
  ],
  [
    'barbell-row',
    'single-arm-dumbbell-row',
    't-bar-row',
    'chest-supported-row',
    'seated-cable-row',
    'band-row',
    'prone-row',
    'seated-machine-row',
    'kettlebell-row',
    'table-row',
    'straight-leg-table-row',
    'pendlay-row',
    'renegade-row',
    'bird-dog-row',
    'door-row',
  ],
  ['inverted-row', 'one-arm-inverted-row', 'table-row', 'straight-leg-table-row', 'door-row'],
  ['straight-arm-pulldown', 'lat-pulldown'],
  ['scapular-pull-up', 'pull-up'],
  ['chin-over-bar-hold', 'negative-pull-up', 'chin-up', 'band-assisted-pull-up', 'dead-hang'],
  // Hinge
  [
    'deadlift',
    'sumo-deadlift',
    'rack-pull',
    'romanian-deadlift',
    'kettlebell-swing',
    'single-leg-romanian-deadlift',
    'dumbbell-romanian-deadlift',
    'kettlebell-deadlift',
    'good-morning',
    'staggered-dumbbell-romanian-deadlift',
  ],
  ['hip-thrust', 'glute-bridge', 'single-leg-glute-bridge'],
  ['single-leg-bridge-hold', 'single-leg-glute-bridge', 'glute-bridge', 'reverse-plank'],
  ['back-extension', 'glute-bridge', 'single-leg-glute-bridge'],
  ['superman', 'back-extension', 'bird-dog', 'reverse-plank'],
  // Squats
  [
    'back-squat',
    'front-squat',
    'overhead-squat',
    'leg-press',
    'hack-squat',
    'air-squat',
    'goblet-squat',
    'sit-to-stand',
    'band-squat',
    'kettlebell-front-squat',
    'dumbbell-front-squat',
    'dumbbell-sumo-squat',
    'squat-jump',
  ],
  [
    'walking-lunge',
    'reverse-lunge',
    'lateral-lunge',
    'bulgarian-split-squat',
    'pistol-squat',
    'step-up',
    'dumbbell-box-step-over',
    'step-down',
    'lunge-to-press',
    'split-squat',
    'curtsy-lunge',
    'shrimp-squat',
    'jump-lunge',
    'cossack-squat',
  ],
  [
    'squat-jump',
    'banded-squat-jump',
    'broad-jump',
    'box-jump',
    'depth-drop',
    'drop-jump',
    'jump-turn',
    'jump-lunge',
    'fast-sit-to-stand',
  ],
  ['snap-down', 'depth-drop', 'hop-and-hold', 'squat-jump'],
  ['fast-sit-to-stand', 'sit-to-stand'],
  ['leg-extension', 'hack-squat'],
  ['leg-extension', 'reverse-nordic'],
  ['wall-sit', 'tuck-hold', 'split-squat-hold'],
  ['split-squat-hold', 'split-squat'],
  [
    'leg-curl',
    'romanian-deadlift',
    'dumbbell-romanian-deadlift',
    'nordic-curl',
    'sliding-leg-curl',
    'hamstring-walkout',
  ],
  ['standing-calf-raise', 'seated-calf-raise', 'single-leg-calf-raise', 'calf-raise-hold'],
  ['hip-abduction-machine', 'lateral-band-walk', 'clamshell'],
  ['hip-adduction-machine', 'copenhagen-plank'],
  // Shoulders
  [
    'overhead-press',
    'dumbbell-shoulder-press',
    'arnold-press',
    'landmine-press',
    'pike-push-up',
    'half-kneeling-dumbbell-press',
    'band-overhead-press',
    'handstand-push-up',
    'kettlebell-press',
    'machine-shoulder-press',
    'push-press',
    'raised-pike-push-up',
  ],
  ['pike-hold', 'pike-push-up', 'raised-pike-push-up', 'handstand-hold', 'handstand-push-up'],
  [
    'reverse-fly',
    'face-pull',
    'band-pull-apart',
    'y-t-w-raise',
    'rear-delt-machine',
    'cuban-press',
    'reverse-snow-angel',
  ],
  ['external-rotation', 'side-lying-external-rotation', 'face-pull', 'cuban-press'],
  ['external-rotation', 'internal-rotation'],
  ['lateral-raise', 'cable-lateral-raise', 'lean-away-lateral-raise'],
  ['front-raise', 'upright-row'],
  // Arms
  [
    'barbell-curl',
    'hammer-curl',
    'preacher-curl',
    'band-curl',
    'incline-dumbbell-curl',
    'concentration-curl',
    'cable-curl',
    'spider-curl',
    'reverse-curl',
    'wrist-curl',
  ],
  ['wrist-curl', 'reverse-wrist-curl', 'dead-hang'],
  [
    'triceps-pushdown',
    'overhead-triceps-extension',
    'skull-crusher',
    'dumbbell-kickback',
    'overhead-cable-extension',
    'bench-dip',
    'floor-dip',
    'close-grip-bench-press',
    'bodyweight-triceps-extension',
  ],
  // Core
  ['plank', 'side-plank', 'copenhagen-plank', 'plank-shoulder-tap'],
  ['bird-dog-row', 'renegade-row', 'bird-dog'],
  ['bird-dog', 'dead-bug', 'plank-shoulder-tap'],
  ['plank', 'hollow-hold', 'ab-wheel-rollout', 'l-sit'],
  ['hollow-hold', 'hollow-body-rock'],
  [
    'dead-bug',
    'hanging-leg-raise',
    'hanging-knee-raise',
    'hanging-windshield-wiper',
    'toes-to-bar',
  ],
  ['pallof-press', 'dead-bug', 'wood-chop', 'band-wood-chop', 'russian-twist'],
  ['wood-chop', 'band-wood-chop', 'half-kneeling-lift', 'medicine-ball-rotational-throw'],
  ['kettlebell-windmill', 'saxon-side-bend', 'turkish-get-up'],
  ['bear-crawl', 'crab-walk'],
  ['cable-crunch', 'reverse-crunch', 'bicycle-crunch'],
  ['bicycle-crunch', 'russian-twist'],
  ['saxon-side-bend', 'standing-side-bend'],
  // Carries
  ['farmer-carry', 'overhead-carry', 'bottoms-up-carry', 'suitcase-carry', 'front-rack-carry'],
  // Cardio
  [
    'running',
    'rowing',
    'cycling',
    'assault-bike',
    'stair-climbing',
    'jump-rope',
    'stair-sprints',
    'rowing-intervals',
    'bike-sprints',
    'double-unders',
    'box-shuffle',
    'walking',
    'swimming',
    'elliptical',
    'incline-walk',
  ],
  ['sprint', 'hill-sprint', 'stair-sprints', 'shuttle-run'],
  ['running-intervals', 'rowing-intervals', 'bike-sprints'],
  ['lateral-shuffle', 'box-shuffle', 'skater-jump', 'line-hop'],
  ['a-skip', 'high-knees', 'band-hip-flexor-march'],
  ['pogo-jump', 'jump-rope', 'line-hop'],
  // Mobility
  ['pigeon-stretch', 'butterfly-stretch', 'hip-90-90-switch', 'couch-stretch'],
  ['hip-flexor-stretch', 'quad-stretch', 'world-greatest-stretch', 'couch-stretch'],
  ['cat-cow', 'thoracic-rotation', 'supine-twist', 'cobra-press-up', 'bench-thoracic-extension'],
  [
    'shoulder-dislocate',
    'wall-slide',
    'wall-angel',
    'cross-body-shoulder-stretch',
    'arm-circles',
    'wall-chest-stretch',
    'kettlebell-halo',
  ],
  ['hamstring-stretch', 'downward-dog', 'inchworm', 'band-hamstring-stretch'],
  ['ankle-rock', 'calf-stretch', 'band-ankle-mobility'],
  ['leg-swings', 'hip-circles'],
  ['childs-pose', 'downward-dog'],
  ['sun-salutation', 'inchworm', 'world-greatest-stretch'],
  ['warrior-two', 'butterfly-stretch'],
  // Balance
  ['single-leg-balance', 'tandem-stance', 'single-leg-reach', 'tree-pose', 'hop-and-hold'],
  // Conditioning
  ['thruster', 'wall-ball', 'medicine-ball-slam'],
  ['burpee', 'burpee-pull-up', 'devil-press', 'man-maker'],
  ['surf-pop-up', 'burpee'],
  [
    'jumping-jack',
    'high-knees',
    'mountain-climber',
    'jump-rope',
    'burpee',
    'skater-jump',
    'shadow-boxing',
  ],
  ['squat-jump', 'jump-lunge', 'skater-jump'],
  ['tibialis-raise', 'single-leg-calf-raise'],
  ['ankle-eversion', 'tibialis-raise'],
  ['snatch', 'dumbbell-snatch'],
  ['clean', 'dumbbell-clean', 'kettlebell-clean', 'kettlebell-clean-and-jerk', 'clean-and-press'],
]

export const exerciseCatalog: CatalogExercise[] = [
  {
    id: 'bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: { en: 'Bench press', es: 'Press de banca', eu: 'Bankuko press-a' },
    description: {
      en: 'Lying on a flat bench, lower a barbell to the chest and push it back up.',
      es: 'Tumbado en un banco plano, baja la barra al pecho y empújala hacia arriba.',
      eu: 'Banku lauan etzanda, jaitsi barra bularreraino eta bultzatu gora.',
    },
    benefits: {
      en: 'Builds pushing strength in the chest, triceps and front of the shoulders, and makes it easy to add weight little by little.',
      es: 'Desarrolla la fuerza de empuje en pecho, tríceps y parte delantera del hombro, y permite subir el peso poco a poco.',
      eu: 'Bultzatzeko indarra lantzen du bularrean, trizepsean eta sorbaldaren aurrealdean, eta pisua pixkanaka igotzeko aukera ematen du.',
    },
    risks: {
      en: 'The bar can trap you if you fail a rep: use safety bars or ask someone to watch you. Change the grip width or lower the weight if a shoulder hurts.',
      es: 'La barra puede atraparte si fallas una repetición: usa barras de seguridad o pide a alguien que te vigile. Cambia el ancho del agarre o baja el peso si te duele un hombro.',
      eu: 'Barrak harrapa zaitzake errepikapen batean huts egiten baduzu: erabili segurtasun-barrak edo eskatu norbaiti zaintzeko. Aldatu heldulekuaren zabalera edo jaitsi pisua sorbaldak min ematen badizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie with the eyes under the bar and the feet flat on the floor.',
          es: 'Túmbate con los ojos bajo la barra y los pies apoyados en el suelo.',
          eu: 'Etzan begiak barraren azpian eta oinak lurrean dituzula.',
        },
        {
          en: 'Hold the bar a little wider than the shoulders and pull the shoulder blades together.',
          es: 'Agarra la barra algo más ancho que los hombros y junta las escápulas.',
          eu: 'Heldu barrari sorbaldak baino pixka bat zabalago eta elkartu omoplatoak.',
        },
        {
          en: 'Lower it slowly to the middle of the chest, then push up until the arms are straight.',
          es: 'Bájala despacio al centro del pecho y empuja hasta estirar los brazos.',
          eu: 'Jaitsi poliki bularraren erdiraino, eta bultzatu gora besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Opening the elbows straight out to the sides. Keep them about halfway to the body.',
          es: 'Abrir los codos del todo hacia los lados. Llévalos a medio camino del cuerpo.',
          eu: 'Ukondoak alboetara guztiz irekitzea. Eraman gorputzerako erdibidean.',
        },
        {
          en: 'Bouncing the bar off the chest.',
          es: 'Rebotar la barra en el pecho.',
          eu: 'Barra bularrean errebotaraztea.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 2, 'front-delts': 2 },
    sports: ['basketball', 'football', 'martial-arts'],
  },
  {
    id: 'incline-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Incline bench press',
      es: 'Press de banca inclinado',
      eu: 'Bankuko press inklinatua',
    },
    description: {
      en: 'Barbell press on a bench tilted up, which works the upper chest more.',
      es: 'Press con barra en un banco inclinado hacia arriba, que trabaja más la parte alta del pecho.',
      eu: 'Barra-press-a gorantz inklinatutako bankuan, bularraren goiko aldea gehiago lantzeko.',
    },
    benefits: {
      en: 'Works the upper chest and the front of the shoulders more than the flat bench press.',
      es: 'Trabaja la parte alta del pecho y la parte delantera del hombro más que el press plano.',
      eu: 'Bularraren goiko aldea eta sorbaldaren aurrealdea press lauak baino gehiago lantzen ditu.',
    },
    risks: {
      en: 'Use safety bars or ask someone to watch you with heavy weights. You will lift less than on a flat bench, so start lighter.',
      es: 'Usa barras de seguridad o pide a alguien que te vigile con pesos altos. Levantarás menos que en banco plano, así que empieza con menos peso.',
      eu: 'Erabili segurtasun-barrak edo eskatu norbaiti zaintzeko pisu handiekin. Banku lauan baino gutxiago altxatuko duzu; hasi pisu txikiagoarekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Tilt the bench slightly, about 15 to 30 degrees, and keep the feet flat on the floor.',
          es: 'Inclina el banco un poco, entre 15 y 30 grados, y apoya los pies en el suelo.',
          eu: 'Inklinatu bankua pixka bat, 15-30 gradu, eta jarri oinak lurrean.',
        },
        {
          en: 'Lower the bar slowly to the upper chest with the elbows about halfway to the body, then push up until the arms are straight.',
          es: 'Baja la barra despacio a la parte alta del pecho con los codos a medio camino del cuerpo y empuja hasta estirar los brazos.',
          eu: 'Jaitsi barra poliki bularraren goiko aldera, ukondoak gorputzerako erdibidean dituzula, eta bultzatu gora besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Setting the bench too steep, which moves the work to the shoulders.',
          es: 'Inclinar demasiado el banco, porque el trabajo pasa a los hombros.',
          eu: 'Bankua gehiegi inklinatzea, lana sorbaldetara pasatzen baita.',
        },
      ],
    },
    muscles: { chest: 4, 'front-delts': 3, triceps: 2 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'dumbbell-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Dumbbell bench press',
      es: 'Press de banca con mancuernas',
      eu: 'Bankuko press-a mankuernekin',
    },
    description: {
      en: 'Lying on a flat bench, push two dumbbells up from the sides of the chest.',
      es: 'Tumbado en un banco plano, empuja dos mancuernas hacia arriba desde los lados del pecho.',
      eu: 'Banku lauan etzanda, bultzatu bi mankuerna gora bularraren alboetatik.',
    },
    benefits: {
      en: 'Each arm does its own share, the arms move more freely than with a bar, and you can train without someone watching you.',
      es: 'Cada brazo hace su parte, los brazos se mueven con más libertad que con la barra y puedes entrenar sin que nadie te vigile.',
      eu: 'Beso bakoitzak bere lana egiten du, besoak barrarekin baino askeago mugitzen dira eta inork zaindu gabe entrena dezakezu.',
    },
    risks: {
      en: 'Getting heavy dumbbells into place is the awkward part: rest them on the thighs and use the knees to help as you lie back.',
      es: 'Lo más incómodo es colocar mancuernas pesadas: apóyalas en los muslos y ayúdate con las rodillas al tumbarte.',
      eu: 'Mankuerna astunak posizioan jartzea da zailena: jarri izterren gainean eta lagundu belaunekin etzatean.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie down with the dumbbells above the chest, arms straight and palms facing your feet.',
          es: 'Túmbate con las mancuernas sobre el pecho, los brazos estirados y las palmas hacia los pies.',
          eu: 'Etzan mankuernak bularraren gainean, besoak luzatuta eta esku-ahurrak oinetara begira.',
        },
        {
          en: 'Lower them slowly to the sides of the chest until the elbows are level with the bench or slightly below, then push up.',
          es: 'Bájalas despacio a los lados del pecho hasta que los codos queden a la altura del banco o algo por debajo, y empuja.',
          eu: 'Jaitsi poliki bularraren alboetara, ukondoak bankuaren parean edo pixka bat beherago egon arte, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the weights drift out to the sides. Keep each wrist above its elbow.',
          es: 'Dejar que las mancuernas se vayan hacia fuera. Mantén cada muñeca encima de su codo.',
          eu: 'Pisuak kanpora joaten uztea. Mantendu eskumutur bakoitza bere ukondoaren gainean.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 2, 'front-delts': 2 },
    sports: ['basketball', 'football'],
  },
  {
    id: 'push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 1,
    name: { en: 'Push-up', es: 'Flexión', eu: 'Flexioa' },
    description: {
      en: 'Face down on the hands and toes, lower the chest to the floor and push back up.',
      es: 'Boca abajo sobre manos y pies, baja el pecho al suelo y vuelve a subir.',
      eu: 'Ahoz behera, eskuen eta oin-punten gainean, jaitsi bularra lurrera eta bultzatu gora.',
    },
    benefits: {
      en: 'Trains the chest, triceps and shoulders anywhere, while the belly works to keep the body straight.',
      es: 'Entrena pecho, tríceps y hombros en cualquier sitio, mientras el abdomen mantiene el cuerpo recto.',
      eu: 'Bularra, trizepsa eta sorbaldak edonon lantzen ditu, sabelak gorputza zuzen mantentzen duen bitartean.',
    },
    risks: {
      en: 'Low risk. If your wrists bother you, hold dumbbells or push-up handles so that they stay straight.',
      es: 'Riesgo bajo. Si te molestan las muñecas, agarra unas mancuernas o soportes para mantenerlas rectas.',
      eu: 'Arrisku txikia. Eskumuturrek gogaitzen bazaituzte, heldu mankuerna edo euskarri batzuei, zuzen mantentzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the hands a little wider than the shoulders and make one straight line from head to heels. Tighten the belly and glutes.',
          es: 'Apoya las manos algo más separadas que los hombros y forma una línea recta de la cabeza a los talones. Aprieta abdomen y glúteos.',
          eu: 'Jarri eskuak sorbaldak baino pixka bat zabalago eta egin lerro zuzena burutik orpoetara. Estutu sabela eta gluteoak.',
        },
        {
          en: 'Lower until the chest is almost on the floor, with the elbows pointing diagonally back, then push up.',
          es: 'Baja hasta que el pecho casi toque el suelo, con los codos en diagonal hacia atrás, y sube.',
          eu: 'Jaitsi bularrak lurra ia ukitu arte, ukondoak diagonalean atzera begira, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Doing only half the way down.',
          es: 'Bajar solo a medias.',
          eu: 'Erdiraino bakarrik jaistea.',
        },
      ],
      options: [
        {
          en: 'If it is too hard, put the knees on the floor or the hands on a bench.',
          es: 'Si te cuesta, apoya las rodillas o pon las manos en un banco.',
          eu: 'Zailegia bada, jarri belaunak lurrean edo eskuak banku batean.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 2, 'front-delts': 2, abs: 1 },
    sports: ['martial-arts', 'basketball', 'surfing'],
  },
  {
    id: 'fist-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 2,
    name: { en: 'Fist push-up', es: 'Flexión sobre los puños', eu: 'Ukabilen gaineko flexioa' },
    description: {
      en: 'A push-up on closed fists over a mat, so that the wrists stay straight.',
      es: 'Una flexión con los puños cerrados sobre una esterilla, para mantener las muñecas rectas.',
      eu: 'Flexioa ukabilak itxita eta esterilla baten gainean, eskumuturrak zuzen mantentzeko.',
    },
    benefits: {
      en: 'Trains the chest, triceps and shoulders like a push-up, without bending the wrists back.',
      es: 'Entrena pecho, tríceps y hombros como una flexión, sin doblar las muñecas hacia atrás.',
      eu: 'Bularra, trizepsa eta sorbaldak flexio batek bezala lantzen ditu, eskumuturrak atzera tolestu gabe.',
    },
    risks: {
      en: 'Stop if the wrists or the knuckles hurt, and ask a professional if the pain goes on. Always use a soft surface, and do not do it every day.',
      es: 'Para si te duelen las muñecas o los nudillos, y consulta a un profesional si el dolor sigue. Hazla siempre sobre algo blando y no todos los días.',
      eu: 'Gelditu eskumuturretan edo koskoetan mina baduzu, eta galdetu profesional bati minak jarraitzen badu. Egin beti gainazal bigun batean, eta ez egunero.',
    },
    instructions: {
      steps: [
        {
          en: 'On a mat or a folded towel, close the fists and place them a little wider than the shoulders.',
          es: 'Sobre una esterilla o una toalla doblada, cierra los puños y apóyalos algo más separados que los hombros.',
          eu: 'Esterilla edo eskuoihal tolestu baten gainean, itxi ukabilak eta jarri sorbaldak baino pixka bat zabalago.',
        },
        {
          en: 'Keep the back of each hand in line with the forearm.',
          es: 'Mantén el dorso de cada mano en línea con el antebrazo.',
          eu: 'Mantendu esku bakoitzaren gainaldea besaurrearekin lerroan.',
        },
        {
          en: 'Make a straight line from head to heels and tighten the belly and glutes.',
          es: 'Forma una línea recta de la cabeza a los talones y aprieta abdomen y glúteos.',
          eu: 'Egin lerro zuzena burutik orpoetara eta estutu sabela eta gluteoak.',
        },
        {
          en: 'Lower with the elbows pointing diagonally back and push up.',
          es: 'Baja con los codos en diagonal hacia atrás y empuja.',
          eu: 'Jaitsi ukondoak diagonalean atzera begira dituzula, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the wrists tip to one side.',
          es: 'Dejar que las muñecas se tuerzan.',
          eu: 'Eskumuturrak okertzen uztea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'Start with the knees on the floor until the wrists stay steady.',
          es: 'Empieza con las rodillas en el suelo hasta que las muñecas estén firmes.',
          eu: 'Hasi belaunak lurrean dituzula, eskumuturrak irmo egon arte.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 2, 'front-delts': 2, abs: 1, forearms: 1 },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'cable-fly',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Cable fly', es: 'Aperturas en polea', eu: 'Kableko irekitzeak' },
    description: {
      en: 'Standing between two pulleys, bring the handles together in front of the chest with a hugging motion.',
      es: 'De pie entre dos poleas, junta los agarres delante del pecho con un gesto de abrazo.',
      eu: 'Bi polearen artean zutik, elkartu heldulekuak bularraren aurrean, besarkada bat emango bazenu bezala.',
    },
    benefits: {
      en: 'Works the chest almost on its own, with the same resistance from start to finish.',
      es: 'Trabaja el pecho casi en solitario, con la misma resistencia de principio a fin.',
      eu: 'Bularra ia bakarrik lantzen du, hasieratik amaierara erresistentzia berarekin.',
    },
    risks: {
      en: 'Low risk with a light weight. Do not let the cables pull your hands behind your shoulders if that feels uncomfortable.',
      es: 'Riesgo bajo con poco peso. No dejes que los cables lleven las manos por detrás de los hombros si te resulta incómodo.',
      eu: 'Arrisku txikia pisu gutxirekin. Ez utzi kableei eskuak sorbalden atzera eramaten, deserosoa bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Set both pulleys at shoulder height, hold a handle in each hand and take a step forward with one foot in front.',
          es: 'Coloca las dos poleas a la altura de los hombros, coge un agarre en cada mano y da un paso adelante.',
          eu: 'Jarri bi poleak sorbalden altueran, heldu helduleku bati esku bakoitzarekin eta eman urrats bat aurrera.',
        },
        {
          en: 'With the elbows slightly bent, bring the hands together in front of the chest as if hugging a tree, then open slowly until you feel a stretch.',
          es: 'Con los codos algo doblados, junta las manos delante del pecho como si abrazaras un árbol y abre despacio hasta notar un estiramiento.',
          eu: 'Ukondoak pixka bat tolestuta, elkartu eskuak bularraren aurrean zuhaitz bat besarkatuko bazenu bezala, eta ireki poliki luzaketa sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Bending and straightening the elbows, which turns it into a press.',
          es: 'Doblar y estirar los codos, porque se convierte en un press.',
          eu: 'Ukondoak tolestu eta luzatzea, press bihurtzen baita.',
        },
      ],
    },
    muscles: { chest: 4 },
    sports: ['swimming'],
  },
  {
    id: 'chest-dip',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['parallel-bars'],
    pattern: 'h-push',
    warmupSets: true,
    level: 2,
    name: { en: 'Chest dip', es: 'Fondos en paralelas', eu: 'Bularreko dip-a' },
    description: {
      en: 'Holding yourself up on two parallel bars, lean forward, bend the arms to lower the body and push back up.',
      es: 'Sostenido en dos barras paralelas, inclínate hacia delante, dobla los brazos para bajar el cuerpo y empuja para subir.',
      eu: 'Bi barra paraleloren gainean eutsita, makurtu aurrera, tolestu besoak gorputza jaisteko eta bultzatu gora.',
    },
    benefits: {
      en: 'Builds a lot of strength in the lower chest and triceps with your own body weight.',
      es: 'Desarrolla mucha fuerza en la parte baja del pecho y el tríceps con tu propio peso.',
      eu: 'Indar handia lantzen du bularraren behealdean eta trizepsean, zure gorputz-pisuarekin.',
    },
    risks: {
      en: 'Going very deep stretches the front of the shoulder a lot; go only as low as feels comfortable. An assisted machine or a band helps while you build strength.',
      es: 'Bajar mucho estira bastante la parte delantera del hombro; baja solo hasta donde estés cómodo. Una máquina asistida o una banda ayudan mientras ganas fuerza.',
      eu: 'Asko jaisteak sorbaldaren aurrealdea nabarmen luzatzen du; jaitsi eroso zauden arte bakarrik. Makina lagunduak edo banda batek laguntzen dute indarra hartu bitartean.',
    },
    instructions: {
      steps: [
        {
          en: 'Start with the arms straight and the shoulders away from the ears.',
          es: 'Empieza con los brazos estirados y los hombros lejos de las orejas.',
          eu: 'Hasi besoak luzatuta eta sorbaldak belarrietatik urrun.',
        },
        {
          en: 'Lean the chest forward, bend the elbows and lower slowly until the upper arms are about parallel to the floor, then push up.',
          es: 'Inclina el pecho hacia delante, dobla los codos y baja despacio hasta que la parte alta del brazo quede casi paralela al suelo, y empuja.',
          eu: 'Makurtu bularra aurrera, tolestu ukondoak eta jaitsi poliki goiko besoak lurrarekiko ia paralelo egon arte, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
        {
          en: 'Swinging the legs.',
          es: 'Balancear las piernas.',
          eu: 'Hankak kulunkatzea.',
        },
        {
          en: 'Dropping fast.',
          es: 'Dejarse caer.',
          eu: 'Azkar erortzea.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 3, 'front-delts': 2 },
    sports: ['climbing', 'basketball'],
  },
  {
    id: 'pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    warmupSets: true,
    level: 2,
    name: { en: 'Pull-up', es: 'Dominada', eu: 'Dominada' },
    description: {
      en: 'Hang from a bar with the palms facing away and pull yourself up until the chin passes it.',
      es: 'Cuélgate de una barra con las palmas hacia delante y sube hasta pasar la barbilla.',
      eu: 'Zintzilikatu barra batetik esku-ahurrak aurrera begira eta igo kokotsak barra gainditu arte.',
    },
    benefits: {
      en: 'One of the best exercises for the back and the grip, with nothing more than a bar.',
      es: 'Uno de los mejores ejercicios para la espalda y el agarre, con solo una barra.',
      eu: 'Bizkarra eta heltze-indarra lantzeko ariketarik onenetakoa, barra bat besterik gabe.',
    },
    risks: {
      en: 'Doing many more than you are used to can leave the elbows sore; add repetitions gradually.',
      es: 'Hacer muchas más de las habituales puede dejarte los codos doloridos; añade repeticiones poco a poco.',
      eu: 'Ohi baino askoz gehiago egiteak ukondoetako mina eragin dezake; gehitu errepikapenak pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar a little wider than the shoulders and hang with straight arms.',
          es: 'Agarra la barra algo más ancho que los hombros y cuélgate con los brazos estirados.',
          eu: 'Heldu barrari sorbaldak baino pixka bat zabalago eta zintzilikatu besoak luzatuta.',
        },
        {
          en: 'First pull the shoulders down away from the ears, then drive the elbows toward the ribs until the chin is over the bar.',
          es: 'Primero baja los hombros, lejos de las orejas, y después lleva los codos hacia las costillas hasta pasar la barbilla.',
          eu: 'Lehenik jaitsi sorbaldak belarrietatik urrun, eta gero eraman ukondoak saihetsetarantz kokotsak barra gainditu arte.',
        },
        {
          en: 'Lower slowly until the arms are straight.',
          es: 'Baja despacio hasta estirar los brazos.',
          eu: 'Jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Kicking with the legs.',
          es: 'Patalear.',
          eu: 'Hankekin bultzada hartzea.',
        },
        {
          en: 'Stretching the neck to reach the bar.',
          es: 'Estirar el cuello para llegar.',
          eu: 'Lepoa luzatzea iristeko.',
        },
        {
          en: 'Not going all the way down.',
          es: 'No bajar del todo.',
          eu: 'Guztiz ez jaistea.',
        },
      ],
    },
    muscles: { lats: 4, 'upper-back': 3, biceps: 2, forearms: 2 },
    sports: ['climbing', 'swimming', 'rowing', 'surfing'],
  },
  {
    id: 'chin-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    warmupSets: true,
    level: 2,
    name: { en: 'Chin-up', es: 'Dominada supina', eu: 'Dominada supinua' },
    description: {
      en: 'Pull-up with the palms facing you, which uses the biceps more.',
      es: 'Dominada con las palmas hacia ti, que usa más el bíceps.',
      eu: 'Dominada esku-ahurrak zuri begira, bizepsa gehiago erabiltzen duena.',
    },
    benefits: {
      en: 'Trains the back and biceps together, and most people find it easier than a pull-up.',
      es: 'Entrena la espalda y el bíceps a la vez, y a la mayoría le resulta más fácil que la dominada normal.',
      eu: 'Bizkarra eta bizepsa batera lantzen ditu, eta gehienei dominada arrunta baino errazagoa zaie.',
    },
    risks: {
      en: 'The palms-up grip can bother the wrists or elbows; bring the hands closer or use parallel handles if it does.',
      es: 'El agarre con las palmas hacia ti puede molestar en muñecas o codos; junta más las manos o usa agarres paralelos.',
      eu: 'Esku-ahurrak zuri begira edukitzeak eskumuturretan edo ukondoetan gogait eragin dezake; hurbildu eskuak edo erabili helduleku paraleloak.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar at shoulder width with the palms facing you and hang with straight arms.',
          es: 'Agarra la barra al ancho de los hombros con las palmas hacia ti y cuélgate con los brazos estirados.',
          eu: 'Heldu barrari sorbalden zabaleran, esku-ahurrak zuri begira, eta zintzilikatu besoak luzatuta.',
        },
        {
          en: 'Pull the shoulders down, then bring the elbows to the ribs until the chin is over the bar.',
          es: 'Baja los hombros y lleva los codos a las costillas hasta pasar la barbilla.',
          eu: 'Jaitsi sorbaldak eta eraman ukondoak saihetsetara kokotsak barra gainditu arte.',
        },
        {
          en: 'Lower slowly until the arms are straight.',
          es: 'Baja despacio hasta estirar los brazos.',
          eu: 'Jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the body.',
          es: 'Balancear el cuerpo.',
          eu: 'Gorputza kulunkatzea.',
        },
        {
          en: 'Stopping halfway down.',
          es: 'Quedarse a medio bajar.',
          eu: 'Erdibidean gelditzea jaistean.',
        },
      ],
    },
    muscles: { lats: 4, biceps: 3, 'upper-back': 2, forearms: 2 },
    sports: ['climbing', 'rowing', 'surfing'],
  },
  {
    id: 'lat-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'v-pull',
    level: 1,
    name: { en: 'Lat pulldown', es: 'Jalón al pecho', eu: 'Lat tiraketa' },
    description: {
      en: 'Seated at a high pulley, pull a wide bar down to the upper chest.',
      es: 'Sentado en una polea alta, tira de una barra ancha hasta la parte alta del pecho.',
      eu: 'Polea altuan eserita, tira barra zabal bati bularraren goiko alderaino.',
    },
    benefits: {
      en: 'Trains the same muscles as a pull-up, with a weight you can choose.',
      es: 'Entrena los mismos músculos que la dominada, con el peso que tú elijas.',
      eu: 'Dominadaren muskulu berak lantzen ditu, zuk aukeratutako pisuarekin.',
    },
    risks: {
      en: 'Low risk. Pull the bar in front of you: behind the neck it is harder on the shoulders and gives nothing extra.',
      es: 'Riesgo bajo. Tira de la barra por delante: por detrás del cuello exige más a los hombros y no aporta nada extra.',
      eu: 'Arrisku txikia. Ekarri barra aurretik: lepoaren atzetik eramateak sorbaldei gehiago eskatzen die eta ez du ezer gehitzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the thighs firmly under the pads and hold the bar a little wider than the shoulders.',
          es: 'Siéntate con los muslos bien sujetos bajo los rodillos y agarra la barra algo más ancho que los hombros.',
          eu: 'Eseri izterrak euskarrien azpian ondo finkatuta eta heldu barrari sorbaldak baino pixka bat zabalago.',
        },
        {
          en: 'Lean back very slightly, lift the chest and pull the elbows down until the bar reaches the upper chest.',
          es: 'Inclínate muy poco hacia atrás, saca el pecho y lleva los codos abajo hasta que la barra llegue a la parte alta del pecho.',
          eu: 'Makurtu oso gutxi atzera, atera bularra eta eraman ukondoak behera barra bularraren goiko aldera iritsi arte.',
        },
        {
          en: 'Let it rise slowly until the arms are straight.',
          es: 'Deja que suba despacio hasta estirar los brazos.',
          eu: 'Utzi poliki igotzen besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing the body back to move more weight.',
          es: 'Echar el cuerpo atrás para mover más peso.',
          eu: 'Gorputza atzera botatzea pisu gehiago mugitzeko.',
        },
      ],
    },
    muscles: { lats: 4, 'upper-back': 2, biceps: 2 },
    sports: ['swimming', 'climbing', 'surfing'],
  },
  {
    id: 'barbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    pattern: 'h-pull',
    level: 2,
    name: { en: 'Barbell row', es: 'Remo con barra', eu: 'Arrauna barrarekin' },
    description: {
      en: 'Leaning forward with a flat back, pull a barbell up to the belly.',
      es: 'Inclinado hacia delante con la espalda recta, tira de una barra hasta el abdomen.',
      eu: 'Bizkarra zuzen duzula aurrera makurtuta, ekarri barra sabeleraino.',
    },
    benefits: {
      en: 'Strengthens the whole back, the rear of the shoulders and the arms.',
      es: 'Fortalece toda la espalda, la parte trasera del hombro y los brazos.',
      eu: 'Bizkar osoa, sorbaldaren atzealdea eta besoak indartzen ditu.',
    },
    risks: {
      en: 'The lower back works hard to hold the position. If it tires before the upper back, use less weight or a row with the chest on a bench.',
      es: 'La zona lumbar trabaja mucho para mantener la postura. Si se cansa antes que la espalda alta, usa menos peso o un remo con el pecho apoyado.',
      eu: 'Gerrialdeak lan handia egiten du jarrerari eusteko. Goiko bizkarra baino lehenago nekatzen bada, erabili pisu gutxiago edo egin arrauna bularra bankuan bermatuta.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the bar in your hands.',
          es: 'De pie con la barra en las manos.',
          eu: 'Zutik, barra eskuetan duzula.',
        },
        {
          en: 'Bend the knees a little, push the hips back and lean forward with a flat back until the bar hangs below the knees.',
          es: 'Dobla un poco las rodillas, lleva la cadera atrás e inclínate con la espalda recta hasta que la barra quede por debajo de las rodillas.',
          eu: 'Tolestu belaunak pixka bat, eraman aldakak atzera eta makurtu bizkarra zuzen, barra belaunen azpitik zintzilik gelditu arte.',
        },
        {
          en: 'Pull it to the belly just below the ribs, squeeze the shoulder blades and lower it slowly.',
          es: 'Tira de ella hacia el abdomen, justo bajo las costillas, junta las escápulas y baja despacio.',
          eu: 'Ekarri sabelera, saihetsen azpi-azpira, elkartu omoplatoak eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Standing up a little on every rep to help.',
          es: 'Levantar el tronco en cada repetición para ayudarte.',
          eu: 'Enborra altxatzea errepikapen bakoitzean laguntzeko.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, 'rear-delts': 2, biceps: 2, 'lower-back': 2, forearms: 1 },
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Deadlift',
      es: 'Peso muerto',
      eu: 'Pisu hila',
    },
    description: {
      en: 'Lift a barbell from the floor by standing up, with a flat back and the bar close to the legs.',
      es: 'Levanta una barra del suelo poniéndote de pie, con la espalda recta y la barra pegada a las piernas.',
      eu: 'Jaso barra bat lurretik zutituz, bizkarra zuzen eta barra hanketatik gertu duzula.',
    },
    benefits: {
      en: 'Strengthens the glutes, the back of the thighs, the whole back and the grip in one exercise, and teaches you to lift heavy things from the floor.',
      es: 'Fortalece glúteos, parte trasera del muslo, toda la espalda y el agarre en un solo ejercicio, y enseña a levantar cosas pesadas del suelo.',
      eu: 'Gluteoak, izterren atzealdea, bizkar osoa eta heltze-indarra ariketa bakarrean lantzen ditu, eta gauza astunak lurretik jasotzen irakasten du.',
    },
    risks: {
      en: 'Safe when the weight goes up gradually. Learn it with a light bar, and end the set when you can no longer keep the back flat.',
      es: 'Es seguro si subes el peso poco a poco. Apréndelo con una barra ligera y termina la serie cuando ya no puedas mantener la espalda recta.',
      eu: 'Segurua da pisua pixkanaka igotzen bada. Ikasi barra arinarekin, eta amaitu seriea bizkarra zuzen mantendu ezin duzunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the bar over the middle of the feet.',
          es: 'Colócate con la barra sobre la mitad de los pies.',
          eu: 'Jarri barra oinen erdiaren gainean duzula.',
        },
        {
          en: 'Push the hips back, bend the knees until the shins touch the bar and hold it just outside the legs.',
          es: 'Lleva la cadera atrás, dobla las rodillas hasta que las espinillas toquen la barra y agárrala por fuera de las piernas.',
          eu: 'Eraman aldakak atzera, tolestu belaunak bernek barra ukitu arte eta heldu hanken kanpoaldetik.',
        },
        {
          en: 'Flatten the back, tighten the belly and push the floor away until you stand tall.',
          es: 'Pon la espalda recta, aprieta el abdomen y empuja el suelo hasta quedar de pie.',
          eu: 'Jarri bizkarra zuzen, estutu sabela eta bultzatu lurra zutik jarri arte.',
        },
        {
          en: 'Lower it the same way, hips back first.',
          es: 'Baja igual, primero la cadera atrás.',
          eu: 'Jaitsi era berean, aldakak atzera lehenik.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Letting the bar drift away from the legs.',
          es: 'Separar la barra de las piernas.',
          eu: 'Barra hanketatik urruntzea.',
        },
        {
          en: 'Jerking it up or leaning back at the top.',
          es: 'Dar un tirón o inclinarse atrás al final.',
          eu: 'Tiratze bortitza egitea edo goian atzera makurtzea.',
        },
      ],
    },
    muscles: { glutes: 4, 'lower-back': 4, hamstrings: 3, 'upper-back': 3, quads: 2, forearms: 2 },
    sports: ['football', 'running', 'martial-arts', 'rowing', 'cycling'],
  },
  {
    id: 'back-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Back squat', es: 'Sentadilla trasera', eu: 'Squata' },
    description: {
      en: 'With a barbell on the upper back, sit down until the thighs are level and stand back up.',
      es: 'Con una barra sobre la espalda alta, baja como para sentarte y vuelve a ponerte de pie.',
      eu: 'Barra goiko bizkarrean duzula, jaitsi izterrak lurrarekiko paralelo egon arte eta zutitu berriro.',
    },
    benefits: {
      en: 'One of the best exercises for strong legs: it trains the thighs, glutes and inner thighs at once.',
      es: 'Uno de los mejores ejercicios para tener piernas fuertes: trabaja a la vez los muslos, también por dentro, y los glúteos.',
      eu: 'Hanka indartsuak lortzeko ariketarik onenetakoa: izterrak, gluteoak eta izterren barrualdea batera lantzen ditu.',
    },
    risks: {
      en: 'Use a rack with safety bars at the height of your lowest point, so you can leave the bar there if you get stuck. Add weight little by little.',
      es: 'Usa un rack con barras de seguridad a la altura de tu punto más bajo, para poder dejar la barra ahí si te quedas atascado. Sube el peso poco a poco.',
      eu: 'Erabili segurtasun-barrak dituen rack-a, zure punturik baxuenaren altueran jarrita, trabatuz gero barra bertan uzteko. Igo pisua pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Rest the bar on the muscles of the upper back, not on the neck.',
          es: 'Apoya la barra en los músculos de la espalda alta, no en el cuello.',
          eu: 'Jarri barra goiko bizkarreko muskuluetan, ez lepoan.',
        },
        {
          en: 'Stand with the feet at shoulder width and the toes slightly out.',
          es: 'Pies al ancho de los hombros y puntas algo hacia fuera.',
          eu: 'Oinak sorbalden zabaleran eta behatz-puntak pixka bat kanpora.',
        },
        {
          en: 'Breathe in, tighten the belly and sit down between the heels, with the knees pointing the same way as the toes, until the thighs are about level.',
          es: 'Coge aire, aprieta el abdomen y baja entre los talones, con las rodillas en la dirección de los pies, hasta que los muslos queden casi horizontales.',
          eu: 'Hartu arnasa, estutu sabela eta jaitsi orpoen artean, belaunak oinen norabidean, izterrak ia horizontal egon arte.',
        },
        {
          en: 'Push through the whole foot to stand.',
          es: 'Empuja con todo el pie para subir.',
          eu: 'Bultzatu oin osoarekin zutitzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Knees falling inward.',
          es: 'Rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Heels lifting.',
          es: 'Talones que se levantan.',
          eu: 'Orpoak altxatzea.',
        },
        {
          en: 'The back rounding at the bottom.',
          es: 'Espalda redondeada abajo.',
          eu: 'Behean bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { quads: 4, glutes: 3, adductors: 2, 'lower-back': 2, hamstrings: 1, abs: 1 },
    sports: [
      'running',
      'basketball',
      'football',
      'skiing',
      'rowing',
      'cycling',
      'tennis',
      'martial-arts',
      'padel',
    ],
  },
  {
    id: 'front-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Front squat', es: 'Sentadilla frontal', eu: 'Aurreko squata' },
    description: {
      en: 'Squat with the barbell resting on the front of the shoulders, which keeps the body more upright.',
      es: 'Sentadilla con la barra apoyada en la parte delantera de los hombros, que mantiene el cuerpo más erguido.',
      eu: 'Squata barra sorbalden aurrealdean jarrita, gorputza zutago mantentzeko.',
    },
    benefits: {
      en: 'Works the front of the thighs hard, and the upper back learns to stay tall. It usually needs less weight than a back squat.',
      es: 'Trabaja mucho la parte delantera del muslo y enseña a la espalda alta a mantenerse erguida. Suele necesitar menos peso que la sentadilla trasera.',
      eu: 'Izterren aurrealdea asko lantzen du, eta goiko bizkarrak zuzen egoten ikasten du. Squat arruntak baino pisu gutxiago behar izaten du.',
    },
    risks: {
      en: 'The wrists may feel tight at first; cross the arms over the bar or loop straps around it. If you cannot finish a rep, drop the bar forward or onto safety bars.',
      es: 'Al principio puedes notar tirantez en las muñecas; cruza los brazos sobre la barra o usa unas correas. Si no puedes subir, suelta la barra hacia delante o sobre las barras de seguridad.',
      eu: 'Hasieran eskumuturrak tenkatuta senti ditzakezu; gurutzatu besoak barraren gainean edo erabili uhalak. Igo ezin baduzu, utzi barra aurrera edo segurtasun-barretan erortzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Rest the bar on the front of the shoulders, close to the neck, with the fingers under it and the elbows pointing forward. Feet at shoulder width.',
          es: 'Apoya la barra en la parte delantera de los hombros, cerca del cuello, con los dedos debajo y los codos hacia delante. Pies al ancho de los hombros.',
          eu: 'Jarri barra sorbalden aurrealdean, lepotik gertu, behatzak azpian eta ukondoak aurrera begira. Oinak sorbalden zabaleran.',
        },
        {
          en: 'Tighten the belly, sit straight down with the chest tall and stand up through the whole foot.',
          es: 'Aprieta el abdomen, baja recto con el pecho alto y sube empujando con todo el pie.',
          eu: 'Estutu sabela, jaitsi zuzen bularra goian duzula eta igo oin osoarekin bultzatuz.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows drop, which rounds the back and makes the bar roll forward.',
          es: 'Dejar caer los codos, porque la espalda se redondea y la barra rueda hacia delante.',
          eu: 'Ukondoak erortzen uztea, bizkarra biribildu eta barrak aurrera egiten baitu.',
        },
      ],
    },
    muscles: { quads: 4, glutes: 3, 'upper-back': 2, adductors: 1, abs: 1 },
    sports: ['basketball', 'skiing', 'football', 'rowing', 'cycling'],
  },
  {
    id: 'romanian-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Romanian deadlift',
      es: 'Peso muerto rumano',
      eu: 'Pisu hil errumaniarra',
    },
    description: {
      en: 'Standing with a barbell, push the hips back to lower it along the legs, then stand up again.',
      es: 'De pie con una barra, lleva la cadera atrás para bajarla pegada a las piernas y vuelve a subir.',
      eu: 'Zutik barrarekin, eraman aldakak atzera barra hanketan behera jaisteko, eta zutitu berriro.',
    },
    benefits: {
      en: 'One of the best exercises for the back of the thighs and the glutes, which work while they stretch.',
      es: 'Uno de los mejores ejercicios para la parte trasera del muslo y los glúteos, que trabajan mientras se estiran.',
      eu: 'Izterren atzealdea eta gluteoak lantzeko ariketarik onenetakoa, luzatzen diren bitartean lan egiten baitute.',
    },
    risks: {
      en: 'Expect sore thighs the first days. Start light and stop going down when the back would have to round.',
      es: 'Es normal tener agujetas detrás del muslo los primeros días. Empieza con poco peso y deja de bajar cuando la espalda tendría que redondearse.',
      eu: 'Normala da lehen egunetan izterren atzealdean giharretako mina izatea. Hasi pisu gutxirekin eta gelditu bizkarra biribildu beharko litzatekeen puntuan.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall holding the bar against the thighs. Bend the knees slightly and keep them there.',
          es: 'De pie, con la barra contra los muslos, dobla un poco las rodillas y mantenlas así.',
          eu: 'Zutik, barra izterren kontra, tolestu belaunak pixka bat eta mantendu horrela.',
        },
        {
          en: 'Push the hips straight back, as if closing a door with them. Slide the bar down the legs with a flat back.',
          es: 'Lleva la cadera atrás, como si cerraras una puerta con ella. Desliza la barra por las piernas con la espalda recta.',
          eu: 'Eraman aldakak atzera, haiekin ate bat itxiko bazenu bezala. Irristatu barra hanketan behera bizkarra zuzen duzula.',
        },
        {
          en: 'Stop when you feel the back of the thighs stretch, usually just below the knees.',
          es: 'Para cuando notes que se estira la parte trasera del muslo, normalmente justo bajo la rodilla.',
          eu: 'Gelditu izterren atzealdea luzatzen sentitzean, normalean belaunen azpian.',
        },
        {
          en: 'Squeeze the glutes to stand.',
          es: 'Aprieta los glúteos para subir.',
          eu: 'Estutu gluteoak igotzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Turning it into a squat.',
          es: 'Convertirlo en una sentadilla.',
          eu: 'Squat bihurtzea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Trying to reach the floor.',
          es: 'Querer llegar al suelo.',
          eu: 'Lurreraino iritsi nahi izatea.',
        },
      ],
    },
    muscles: { hamstrings: 4, glutes: 4, 'lower-back': 2 },
    sports: ['running', 'cycling', 'skiing', 'rowing', 'football', 'basketball', 'tennis', 'padel'],
  },
  {
    id: 'leg-press',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'squat',
    level: 1,
    name: { en: 'Leg press', es: 'Prensa de piernas', eu: 'Hanketako press-a' },
    description: {
      en: 'Seated in a machine, push a heavy platform away with the legs.',
      es: 'Sentado en una máquina, empuja una plataforma pesada con las piernas.',
      eu: 'Makinan eserita, bultzatu plataforma astun bat hankekin.',
    },
    benefits: {
      en: 'Works the thighs and glutes hard with the back supported and no need to balance.',
      es: 'Trabaja mucho los muslos y los glúteos con la espalda apoyada y sin tener que mantener el equilibrio.',
      eu: 'Izterrak eta gluteoak asko lantzen ditu, bizkarra bermatuta eta orekari eutsi beharrik gabe.',
    },
    risks: {
      en: 'Do not go so deep that the hips and lower back lift off the seat. Do not slam the knees straight at the top.',
      es: 'No bajes tanto que la cadera y la zona lumbar se despeguen del asiento. No estires las rodillas de golpe arriba.',
      eu: 'Ez jaitsi aldakak eta gerrialdea eserlekutik altxatzeraino. Ez luzatu belaunak kolpean goian.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the back and hips against the pad and place the feet at shoulder width in the middle of the platform.',
          es: 'Siéntate con la espalda y la cadera contra el respaldo y los pies al ancho de los hombros en el centro de la plataforma.',
          eu: 'Eseri bizkarra eta aldakak euskarrian, oinak sorbalden zabaleran plataformaren erdian.',
        },
        {
          en: 'Release the safety, lower slowly until the knees are bent to about 90 degrees, then push through the whole foot until the legs are almost straight.',
          es: 'Quita el seguro, baja despacio hasta doblar las rodillas unos 90 grados y empuja con todo el pie hasta casi estirar las piernas.',
          eu: 'Askatu segurtasuna, jaitsi poliki belaunak 90 gradu inguru tolestu arte eta bultzatu oin osoarekin hankak ia luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the heels.',
          es: 'Levantar los talones.',
          eu: 'Orpoak altxatzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Loading so much that you only move a few centimeters.',
          es: 'Poner tanto peso que solo te mueves unos centímetros.',
          eu: 'Zentimetro gutxi batzuk bakarrik mugitzeko adina pisu jartzea.',
        },
      ],
    },
    muscles: { quads: 4, glutes: 3, adductors: 1, hamstrings: 1 },
    sports: ['basketball', 'skiing', 'rowing', 'cycling'],
  },
  {
    id: 'walking-lunge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    warmupSets: true,
    level: 1,
    name: {
      en: 'Walking lunge',
      es: 'Zancadas caminando',
      eu: 'Aurrerapausoak ibiliz',
    },
    description: {
      en: 'Walk forward with long steps, lowering the back knee toward the floor on each one.',
      es: 'Avanza con pasos largos, bajando la rodilla de atrás hacia el suelo en cada uno.',
      eu: 'Egin aurrera urrats luzeekin, bakoitzean atzeko belauna lurrerantz jaitsiz.',
    },
    benefits: {
      en: 'Strengthens the thighs and glutes one leg at a time and improves balance, with no equipment.',
      es: 'Fortalece muslos y glúteos con una pierna cada vez y mejora el equilibrio, sin material.',
      eu: 'Izterrak eta gluteoak hanka banaka indartzen ditu eta oreka hobetzen du, materialik gabe.',
    },
    risks: {
      en: 'Low risk. If the front knee hurts, go less deep or try stepping backward instead.',
      es: 'Riesgo bajo. Si te duele la rodilla de delante, baja menos o prueba con el paso hacia atrás.',
      eu: 'Arrisku txikia. Aurreko belaunak min ematen badizu, jaitsi gutxiago edo probatu urratsa atzera eginez.',
    },
    instructions: {
      steps: [
        {
          en: 'Take a long step forward and lower straight down until both knees are bent to about 90 degrees and the back knee almost touches the floor.',
          es: 'Da un paso largo adelante y baja recto hasta doblar las dos rodillas unos 90 grados, con la de atrás casi en el suelo.',
          eu: 'Eman urrats luze bat aurrera eta jaitsi zuzen bi belaunak 90 gradu inguru tolestu arte, atzekoa ia lurrean.',
        },
        {
          en: 'Push through the front foot and step straight into the next one with the other leg. Keep the chest tall.',
          es: 'Empuja con el pie de delante y pasa directamente al siguiente paso con la otra pierna. Mantén el pecho alto.',
          eu: 'Bultzatu aurreko oinarekin eta egin zuzenean hurrengo urratsa beste hankarekin. Mantendu bularra goian.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter la rodilla de delante hacia dentro.',
          eu: 'Aurreko belauna barrura erortzea.',
        },
        {
          en: 'Stepping as if on a tightrope. Keep the feet hip-width apart.',
          es: 'Caminar como sobre una cuerda. Deja los pies al ancho de la cadera.',
          eu: 'Soka baten gainean bezala ibiltzea. Eduki oinak aldaken zabaleran.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en cada mano a los lados.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1 },
    sports: ['running', 'hiking', 'tennis', 'football', 'basketball', 'padel'],
  },
  {
    id: 'bulgarian-split-squat',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bench'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    warmupSets: true,
    level: 2,
    name: {
      en: 'Bulgarian split squat',
      es: 'Sentadilla búlgara',
      eu: 'Squat bulgariarra',
    },
    description: {
      en: 'One-legged squat with the back foot resting on a bench behind you.',
      es: 'Sentadilla a una pierna con el pie de atrás apoyado en un banco.',
      eu: 'Hanka bakarreko squata, atzeko oina banku batean jarrita.',
    },
    benefits: {
      en: 'Trains one leg at a time very hard with little or no weight, and evens out differences between legs.',
      es: 'Exige mucho a cada pierna con poco o ningún peso y ayuda a igualar diferencias entre ellas.',
      eu: 'Hanka bakoitzari asko eskatzen dio pisu gutxirekin edo pisurik gabe, eta hanken arteko aldeak berdintzen laguntzen du.',
    },
    risks: {
      en: 'Balance is the hardest part at first; hold a wall or a rack. It leaves strong muscle soreness, so begin with few reps.',
      es: 'Al principio lo más difícil es el equilibrio; agárrate a una pared o un rack. Deja bastantes agujetas, así que empieza con pocas repeticiones.',
      eu: 'Hasieran oreka da zailena; heldu horma bati edo rack bati. Giharretako min handia uzten du; hasi errepikapen gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand a long step in front of a bench and rest the top of the back foot on it.',
          es: 'Colócate a un paso largo delante de un banco y apoya en él el empeine del pie de atrás.',
          eu: 'Jarri bankuaren aurrean, urrats luze batera, eta bermatu atzeko oinaren gainaldea bertan.',
        },
        {
          en: 'Lower straight down until the front thigh is about level, keeping the whole front foot on the floor, then push up with the front leg.',
          es: 'Baja recto hasta que el muslo de delante quede casi horizontal, con todo el pie de delante en el suelo, y sube con esa pierna.',
          eu: 'Jaitsi zuzen aurreko izterra ia horizontal egon arte, aurreko oin osoa lurrean duzula, eta igo hanka horrekin.',
        },
        {
          en: 'Finish all the reps and switch.',
          es: 'Termina las repeticiones y cambia.',
          eu: 'Amaitu errepikapenak eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Standing too close to the bench.',
          es: 'Ponerse demasiado cerca del banco.',
          eu: 'Bankutik gertuegi jartzea.',
        },
        {
          en: 'Pushing with the back leg.',
          es: 'Empujar con la pierna de atrás.',
          eu: 'Atzeko hankarekin bultzatzea.',
        },
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Aurreko belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en cada mano a los lados.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 4, glutes: 4, adductors: 1, hamstrings: 1 },
    sports: [
      'running',
      'basketball',
      'tennis',
      'skiing',
      'surfing',
      'football',
      'cycling',
      'padel',
    ],
  },
  {
    id: 'overhead-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Overhead press',
      es: 'Press militar',
      eu: 'Burutik gorako press-a',
    },
    description: {
      en: 'Standing, push a barbell from the shoulders to above the head.',
      es: 'De pie, empuja una barra desde los hombros hasta encima de la cabeza.',
      eu: 'Zutik, bultzatu barra sorbaldetatik buruaren gainera.',
    },
    benefits: {
      en: 'Builds strong shoulders and triceps, while the belly and glutes work to keep you steady.',
      es: 'Desarrolla hombros y tríceps fuertes, mientras abdomen y glúteos trabajan para mantenerte firme.',
      eu: 'Sorbalda eta trizeps indartsuak lantzen ditu, sabelak eta gluteoek irmo eusten zaituzten bitartean.',
    },
    risks: {
      en: 'If you cannot raise the arms straight up without pain or without arching the back, try dumbbells or an incline press.',
      es: 'Si no puedes subir los brazos rectos sin dolor o sin arquear la espalda, prueba con mancuernas o con un press inclinado.',
      eu: 'Besoak minik gabe edo bizkarra arkuatu gabe zuzen igo ezin badituzu, probatu mankuernekin edo press inklinatuarekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar at the collarbones, hands just outside the shoulders and forearms vertical. Squeeze the glutes and belly.',
          es: 'Sujeta la barra sobre las clavículas, con las manos justo por fuera de los hombros y los antebrazos verticales. Aprieta glúteos y abdomen.',
          eu: 'Eutsi barrari klabikulen gainean, eskuak sorbalden kanpoaldean eta besaurreak bertikal. Estutu gluteoak eta sabela.',
        },
        {
          en: 'Push straight up, moving the head back slightly to let the bar pass, and finish with straight arms and the bar above the middle of the feet. Lower slowly.',
          es: 'Empuja recto hacia arriba, apartando un poco la cabeza para que pase la barra, y termina con los brazos estirados y la barra sobre la mitad de los pies. Baja despacio.',
          eu: 'Bultzatu zuzen gora, burua pixka bat atzera eramanez barrari pasatzen uzteko, eta amaitu besoak luzatuta eta barra oinen erdiaren gainean. Jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back to push.',
          es: 'Inclinarse atrás para empujar.',
          eu: 'Atzera makurtzea bultzatzeko.',
        },
        {
          en: 'Moving the bar around the face instead of straight up.',
          es: 'Rodear la cara con la barra.',
          eu: 'Barra aurpegiaren inguruan mugitzea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, triceps: 2, 'side-delts': 2, abs: 1 },
    sports: ['swimming', 'basketball', 'martial-arts'],
  },
  {
    id: 'dumbbell-shoulder-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Dumbbell shoulder press',
      es: 'Press de hombros con mancuernas',
      eu: 'Sorbaldako press-a mankuernekin',
    },
    description: {
      en: 'Sitting or standing, push two dumbbells from the shoulders to above the head.',
      es: 'Sentado o de pie, empuja dos mancuernas desde los hombros hasta encima de la cabeza.',
      eu: 'Eserita edo zutik, bultzatu bi mankuerna sorbaldetatik buruaren gainera.',
    },
    benefits: {
      en: 'Trains the shoulders and triceps, and lets each arm follow the path that suits it best.',
      es: 'Entrena hombros y tríceps, y deja que cada brazo siga el recorrido que mejor le va.',
      eu: 'Sorbaldak eta trizepsa lantzen ditu, eta beso bakoitzari ondoen datorkion ibilbidea uzten dio.',
    },
    risks: {
      en: 'Low risk with a weight you control. If a shoulder pinches, turn the palms toward each other.',
      es: 'Riesgo bajo con un peso que controles. Si notas un pinchazo en el hombro, gira las palmas una hacia la otra.',
      eu: 'Arrisku txikia kontrolatzen duzun pisuarekin. Sorbaldan ziztada sentitzen baduzu, biratu esku-ahurrak elkarri begira.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbells beside the shoulders with the palms facing forward and the wrists above the elbows.',
          es: 'Sujeta las mancuernas junto a los hombros con las palmas hacia delante y las muñecas encima de los codos.',
          eu: 'Eutsi mankuernei sorbalden ondoan, esku-ahurrak aurrera eta eskumuturrak ukondoen gainean.',
        },
        {
          en: 'Tighten the belly and push up until the arms are straight, then lower slowly to the shoulders.',
          es: 'Aprieta el abdomen, empuja hasta estirar los brazos y baja despacio hasta los hombros.',
          eu: 'Estutu sabela, bultzatu gora besoak luzatu arte eta jaitsi poliki sorbaldetaraino.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back.',
          es: 'Arquear la zona lumbar.',
          eu: 'Gerrialdea arkuatzea.',
        },
        {
          en: 'Stopping halfway down.',
          es: 'Bajar solo a medias.',
          eu: 'Erdiraino bakarrik jaistea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, triceps: 2, 'side-delts': 2 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'lateral-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Lateral raise',
      es: 'Elevaciones laterales',
      eu: 'Alboko jasotzeak',
    },
    description: {
      en: 'Standing with light dumbbells, lift the arms out to the sides up to shoulder height.',
      es: 'De pie con mancuernas ligeras, sube los brazos hacia los lados hasta la altura de los hombros.',
      eu: 'Zutik mankuerna arinekin, altxatu besoak alboetara sorbalden altueraraino.',
    },
    benefits: {
      en: 'The most direct way to train the side of the shoulder, which makes the shoulders look wider.',
      es: 'La forma más directa de entrenar el lateral del hombro, que hace que los hombros se vean más anchos.',
      eu: 'Sorbaldaren alboa lantzeko modurik zuzenena, sorbaldak zabalago ikusarazten dituena.',
    },
    risks: {
      en: 'Low risk. If it pinches near the top, stop just below shoulder height or lift the arms slightly in front of the body.',
      es: 'Riesgo bajo. Si pincha cerca de arriba, para justo por debajo del hombro o sube los brazos un poco por delante del cuerpo.',
      eu: 'Arrisku txikia. Goialdean ziztada sentitzen baduzu, gelditu sorbaldaren azpian edo altxatu besoak gorputzaren aurrerago pixka bat.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbells at your sides with the elbows slightly bent.',
          es: 'Sujeta las mancuernas a los lados con los codos algo doblados.',
          eu: 'Eutsi mankuernei alboetan, ukondoak pixka bat tolestuta.',
        },
        {
          en: 'Lift the arms out to the sides until they reach shoulder height, leading with the elbows, then lower slowly.',
          es: 'Sube los brazos hacia los lados hasta la altura de los hombros, guiando con los codos, y baja despacio.',
          eu: 'Altxatu besoak alboetara sorbalden altueraraino, ukondoekin gidatuz, eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the body and lifting the shoulders toward the ears. Both mean the weight is too heavy.',
          es: 'Balancear el cuerpo y subir los hombros hacia las orejas. Los dos indican que pesa demasiado.',
          eu: 'Gorputza kulunkatzea eta sorbaldak belarrietarantz igotzea. Biek pisu gehiegi dagoela adierazten dute.',
        },
      ],
    },
    muscles: { 'side-delts': 4 },
    sports: ['swimming', 'basketball', 'tennis'],
  },
  {
    id: 'front-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Front raise', es: 'Elevaciones frontales', eu: 'Aurreko jasotzeak' },
    description: {
      en: 'Standing with light dumbbells, lift the arms straight ahead up to shoulder height.',
      es: 'De pie con mancuernas ligeras, sube los brazos al frente hasta la altura de los hombros.',
      eu: 'Zutik mankuerna arinekin, altxatu besoak aurrera sorbalden altueraraino.',
    },
    benefits: {
      en: 'Trains the front of the shoulder on its own. If you already do a lot of presses, that area gets plenty of work.',
      es: 'Entrena la parte delantera del hombro por separado. Si ya haces muchos presses, esa zona recibe trabajo de sobra.',
      eu: 'Sorbaldaren aurrealdea bakarrik lantzen du. Press asko egiten badituzu, gune horrek nahikoa lan jasotzen du jada.',
    },
    risks: {
      en: 'Low risk with light weights. Stop at shoulder height if going higher feels uncomfortable.',
      es: 'Riesgo bajo con poco peso. Para a la altura del hombro si subir más te resulta incómodo.',
      eu: 'Arrisku txikia pisu gutxirekin. Gelditu sorbaldaren altueran gorago igotzea deserosoa bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with the dumbbells in front of the thighs and the elbows slightly bent.',
          es: 'De pie, con las mancuernas delante de los muslos y los codos algo doblados.',
          eu: 'Zutik, mankuernak izterren aurrean eta ukondoak pixka bat tolestuta.',
        },
        {
          en: 'Lift them straight ahead to shoulder height and lower slowly.',
          es: 'Súbelas al frente hasta la altura de los hombros y baja despacio.',
          eu: 'Altxatu aurrera sorbalden altueraraino eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back or swinging to get the weight up. Use a lighter one.',
          es: 'Inclinarse atrás o balancearse para subir el peso. Usa uno más ligero.',
          eu: 'Atzera makurtzea edo kulunkatzea pisua igotzeko. Erabili arinago bat.',
        },
      ],
    },
    muscles: { 'front-delts': 3 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'reverse-fly',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Reverse fly', es: 'Pájaros', eu: 'Atzerako irekitzeak' },
    description: {
      en: 'Leaning forward, open the arms out to the sides with light dumbbells, like spreading wings.',
      es: 'Inclinado hacia delante, abre los brazos hacia los lados con mancuernas ligeras, como si abrieras las alas.',
      eu: 'Aurrera makurtuta, zabaldu besoak alboetara mankuerna arinekin, hegoak irekiko bazenitu bezala.',
    },
    benefits: {
      en: 'Strengthens the back of the shoulders and the upper back, which presses and push-ups barely train.',
      es: 'Fortalece la parte trasera de los hombros y la espalda alta, que los presses y las flexiones apenas trabajan.',
      eu: 'Sorbalden atzealdea eta goiko bizkarra indartzen ditu, press-ek eta flexioek ia lantzen ez dituztenak.',
    },
    risks: {
      en: 'Low risk. If holding the bent position tires the lower back, rest the chest on an incline bench.',
      es: 'Riesgo bajo. Si mantener la postura cansa la zona lumbar, apoya el pecho en un banco inclinado.',
      eu: 'Arrisku txikia. Jarrerari eusteak gerrialdea nekatzen badizu, bermatu bularra banku inklinatu batean.',
    },
    instructions: {
      steps: [
        {
          en: 'Bend the knees slightly, push the hips back and lean forward with a flat back, the dumbbells hanging under the shoulders.',
          es: 'Dobla un poco las rodillas, lleva la cadera atrás e inclínate con la espalda recta, con las mancuernas colgando bajo los hombros.',
          eu: 'Tolestu belaunak pixka bat, eraman aldakak atzera eta makurtu bizkarra zuzen, mankuernak sorbalden azpian zintzilik.',
        },
        {
          en: 'With the elbows slightly bent, open the arms out to the sides until they are in line with the shoulders, then lower slowly.',
          es: 'Con los codos algo doblados, abre los brazos hacia los lados hasta la altura de los hombros y baja despacio.',
          eu: 'Ukondoak pixka bat tolestuta, zabaldu besoak alboetara sorbalden altueraraino eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Using too much weight.',
          es: 'Usar demasiado peso.',
          eu: 'Pisu gehiegi erabiltzea.',
        },
        {
          en: 'Jerking the body up.',
          es: 'Dar tirones con el cuerpo.',
          eu: 'Gorputzarekin tiraka aritzea.',
        },
      ],
    },
    muscles: { 'rear-delts': 4, 'upper-back': 2 },
    sports: ['swimming', 'tennis', 'rowing', 'padel'],
  },
  {
    id: 'face-pull',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['cable'],
    pattern: 'h-pull',
    warmupSets: false,
    level: 1,
    name: { en: 'Face pull', es: 'Tirón a la cara', eu: 'Aurpegirako tiraketa' },
    description: {
      en: 'Pull a rope from a pulley toward the face, opening the elbows out to the sides.',
      es: 'Tira de una cuerda en una polea hacia la cara, abriendo los codos hacia los lados.',
      eu: 'Tira poleako soka bati aurpegirantz, ukondoak alboetara irekiz.',
    },
    benefits: {
      en: 'Strengthens the back of the shoulders and the small muscles that steady the joint; a good balance to all the pushing.',
      es: 'Fortalece la parte trasera de los hombros y los músculos pequeños que dan estabilidad a la articulación; compensa bien los empujes.',
      eu: 'Sorbalden atzealdea eta artikulazioa egonkortzen duten muskulu txikiak indartzen ditu; bultzadak ondo orekatzen ditu.',
    },
    risks: {
      en: 'Very low risk. Pick a weight you can hold for a second at the end.',
      es: 'Riesgo muy bajo. Elige un peso que puedas aguantar un segundo al final.',
      eu: 'Arrisku oso txikia. Aukeratu amaieran segundo batez eutsi diezaiokezun pisua.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the pulley at face height and hold one end of the rope in each hand.',
          es: 'Coloca la polea a la altura de la cara y coge un extremo de la cuerda en cada mano.',
          eu: 'Jarri polea aurpegiaren altueran eta heldu sokaren mutur bati esku bakoitzarekin.',
        },
        {
          en: 'Step back until the arms are straight.',
          es: 'Retrocede hasta estirar los brazos.',
          eu: 'Egin atzera besoak luzatu arte.',
        },
        {
          en: 'Pull toward the face with the elbows high, separating the hands so they end beside the ears, then return slowly.',
          es: 'Tira hacia la cara con los codos altos, separando las manos para que acaben junto a las orejas, y vuelve despacio.',
          eu: 'Tira aurpegirantz ukondoak goian dituzula, eskuak bananduz belarrien ondoan amai daitezen, eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back with the body.',
          es: 'Echar el cuerpo atrás.',
          eu: 'Gorputza atzera botatzea.',
        },
        {
          en: 'Dropping the elbows, which turns it into a row.',
          es: 'Bajar los codos, porque se convierte en un remo.',
          eu: 'Ukondoak jaistea, arraun bihurtzen baita.',
        },
      ],
    },
    muscles: { 'rear-delts': 3, 'rotator-cuff': 2, 'upper-back': 2 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'barbell-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['barbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Barbell curl',
      es: 'Curl con barra',
      eu: 'Beso-tolestura barrarekin',
    },
    description: {
      en: 'Standing with a barbell, bend the elbows to bring it up to the chest.',
      es: 'De pie con una barra, dobla los codos para subirla hasta el pecho.',
      eu: 'Zutik barrarekin, tolestu ukondoak bularreraino igotzeko.',
    },
    benefits: {
      en: 'Trains both biceps with more weight than dumbbells usually allow, and strengthens the grip.',
      es: 'Entrena los dos bíceps con más peso del que suelen permitir las mancuernas y refuerza el agarre.',
      eu: 'Bi bizepsak mankuernekin baino pisu gehiagorekin lantzen ditu, eta heltze-indarra handitzen du.',
    },
    risks: {
      en: 'Low risk. If a straight bar bothers the wrists, use a zigzag (EZ) bar or dumbbells.',
      es: 'Riesgo bajo. Si la barra recta te molesta en las muñecas, usa una barra en zigzag (EZ) o mancuernas.',
      eu: 'Arrisku txikia. Barra zuzenak eskumuturrak gogaitzen badizkizu, erabili sigi-saga formako barra (EZ) edo mankuernak.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar with the palms facing up, hands at shoulder width and elbows at your sides.',
          es: 'Agarra la barra con las palmas hacia arriba, las manos al ancho de los hombros y los codos junto al cuerpo.',
          eu: 'Heldu barrari esku-ahurrak gora, eskuak sorbalden zabaleran eta ukondoak gorputzaren ondoan.',
        },
        {
          en: 'Bend the elbows to bring the bar to the chest, then lower slowly until the arms are straight.',
          es: 'Dobla los codos para llevarla al pecho y baja despacio hasta estirar los brazos.',
          eu: 'Tolestu ukondoak barra bularrera eramateko eta jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the back to lift it.',
          es: 'Balancear la espalda para subirla.',
          eu: 'Bizkarra kulunkatzea igotzeko.',
        },
        {
          en: 'Moving the elbows forward.',
          es: 'Adelantar los codos.',
          eu: 'Ukondoak aurreratzea.',
        },
        {
          en: 'Stopping before the arms are straight.',
          es: 'No estirar del todo.',
          eu: 'Besoak guztiz ez luzatzea.',
        },
      ],
    },
    muscles: { biceps: 4, forearms: 2 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'hammer-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Hammer curl', es: 'Curl martillo', eu: 'Mailu-tolestura' },
    description: {
      en: 'Bend the elbows to lift two dumbbells with the palms facing each other, as if holding hammers.',
      es: 'Dobla los codos para subir dos mancuernas con las palmas enfrentadas, como si sujetaras martillos.',
      eu: 'Tolestu ukondoak bi mankuerna igotzeko, esku-ahurrak elkarri begira, mailuei eutsiko bazenie bezala.',
    },
    benefits: {
      en: 'Trains the biceps, a muscle under it that makes the arm thicker, and the forearms.',
      es: 'Entrena el bíceps, un músculo que hay debajo y da grosor al brazo, y los antebrazos.',
      eu: 'Bizepsa, haren azpian dagoen eta besoari lodiera ematen dion muskulua, eta besaurreak lantzen ditu.',
    },
    risks: {
      en: 'Low risk, and usually the most comfortable curl for the wrists.',
      es: 'Riesgo bajo, y suele ser el curl más cómodo para las muñecas.',
      eu: 'Arrisku txikia, eta eskumuturrentzat beso-tolesturarik erosoena izan ohi da.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with a dumbbell in each hand, palms facing your body and elbows at your sides.',
          es: 'De pie, con una mancuerna en cada mano, las palmas hacia el cuerpo y los codos pegados.',
          eu: 'Zutik, mankuerna bana eskuetan, esku-ahurrak gorputzera begira eta ukondoak alboetan.',
        },
        {
          en: 'Lift them toward the shoulders without turning the wrists, then lower slowly until the arms are straight.',
          es: 'Súbelas hacia los hombros sin girar las muñecas y baja despacio hasta estirar los brazos.',
          eu: 'Igo sorbaldetarantz eskumuturrak biratu gabe, eta jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the body.',
          es: 'Balancear el cuerpo.',
          eu: 'Gorputza kulunkatzea.',
        },
        {
          en: 'Moving the elbows forward.',
          es: 'Adelantar los codos.',
          eu: 'Ukondoak aurreratzea.',
        },
      ],
    },
    muscles: { biceps: 3, forearms: 3 },
    sports: ['climbing', 'tennis'],
  },
  {
    id: 'triceps-pushdown',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Triceps pushdown',
      es: 'Extensión de tríceps en polea',
      eu: 'Trizeps beheratzea',
    },
    description: {
      en: 'Standing at a high pulley, push the bar or rope down by straightening the elbows.',
      es: 'De pie ante una polea alta, empuja la barra o la cuerda hacia abajo estirando los codos.',
      eu: 'Polea altuaren aurrean zutik, bultzatu barra edo soka behera ukondoak luzatuz.',
    },
    benefits: {
      en: 'Trains the back of the upper arm on its own, with a weight that is easy to adjust.',
      es: 'Entrena la parte trasera del brazo por separado, con un peso fácil de ajustar.',
      eu: 'Besoaren atzealdea bakarrik lantzen du, erraz doitzen den pisuarekin.',
    },
    risks: {
      en: 'Very low risk. If the elbows ache, use a rope and a lighter weight for more reps.',
      es: 'Riesgo muy bajo. Si te molestan los codos, usa una cuerda y menos peso con más repeticiones.',
      eu: 'Arrisku oso txikia. Ukondoek gogaitzen bazaituzte, erabili soka eta pisu gutxiago errepikapen gehiagorekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand close to the pulley with the elbows bent and against your sides.',
          es: 'Colócate cerca de la polea con los codos doblados y pegados al cuerpo.',
          eu: 'Jarri poleatik gertu, ukondoak tolestuta eta gorputzaren kontra.',
        },
        {
          en: 'Push the handle down until the arms are straight, then let it rise slowly to chest height. Only the forearms move.',
          es: 'Empuja el agarre hacia abajo hasta estirar los brazos y deja que suba despacio hasta el pecho. Solo se mueven los antebrazos.',
          eu: 'Bultzatu heldulekua behera besoak luzatu arte, eta utzi poliki igotzen bularreraino. Besaurreak bakarrik mugitzen dira.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows travel forward.',
          es: 'Dejar que los codos se adelanten.',
          eu: 'Ukondoak aurreratzen uztea.',
        },
        {
          en: 'Leaning your body weight over the handle.',
          es: 'Cargar el peso del cuerpo sobre el agarre.',
          eu: 'Gorputzaren pisua heldulekuaren gainera botatzea.',
        },
      ],
    },
    muscles: { triceps: 4 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'overhead-triceps-extension',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Overhead triceps extension',
      es: 'Extensión de tríceps sobre la cabeza',
      eu: 'Trizeps luzapena buru gainetik',
    },
    description: {
      en: 'Hold one dumbbell above the head with both hands, lower it behind the head and lift it again.',
      es: 'Sujeta una mancuerna sobre la cabeza con las dos manos, bájala por detrás y vuelve a subirla.',
      eu: 'Eutsi mankuerna bati buruaren gainean bi eskuekin, jaitsi buruaren atzetik eta igo berriro.',
    },
    benefits: {
      en: 'Works the triceps while it is stretched, one of the best ways to make it grow.',
      es: 'Trabaja el tríceps mientras está estirado, una de las mejores formas de hacerlo crecer.',
      eu: 'Trizepsa luzatuta dagoela lantzen du, hazarazteko modurik onenetakoa.',
    },
    risks: {
      en: 'Make sure the dumbbell plates are tight and start light. If raising the arms overhead hurts, do pushdowns instead.',
      es: 'Comprueba que los discos de la mancuerna están bien apretados y empieza con poco peso. Si te duele subir los brazos, haz extensiones en polea.',
      eu: 'Egiaztatu mankuernaren diskoak ondo estututa daudela eta hasi pisu gutxirekin. Besoak igotzeak min ematen badizu, egin luzapenak polean.',
    },
    instructions: {
      steps: [
        {
          en: 'Sitting or standing, hold one end of a dumbbell with both hands above the head.',
          es: 'Sentado o de pie, sujeta un extremo de la mancuerna con las dos manos sobre la cabeza.',
          eu: 'Eserita edo zutik, eutsi mankuernaren mutur bati bi eskuekin buruaren gainean.',
        },
        {
          en: 'Keep the elbows pointing up and close to the head, lower the weight behind the head until you feel a stretch, then straighten the arms.',
          es: 'Con los codos hacia arriba y cerca de la cabeza, baja el peso por detrás hasta notar un estiramiento y estira los brazos.',
          eu: 'Ukondoak gora begira eta burutik gertu dituzula, jaitsi pisua buruaren atzetik luzaketa sentitu arte, eta luzatu besoak.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
        {
          en: 'Letting the elbows open wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
      ],
    },
    muscles: { triceps: 4 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'skull-crusher',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'isolation',
    level: 2,
    name: {
      en: 'Skull crusher',
      es: 'Extensión de tríceps tumbado',
      eu: 'Trizeps luzapena etzanda',
    },
    description: {
      en: 'Lying on a bench, bend only the elbows to lower a bar toward the forehead, then straighten the arms.',
      es: 'Tumbado en un banco, dobla solo los codos para bajar una barra hacia la frente y estira los brazos.',
      eu: 'Bankuan etzanda, tolestu ukondoak soilik barra bekokirantz jaisteko, eta luzatu besoak.',
    },
    benefits: {
      en: 'Trains the triceps almost on its own, and lets you use more weight than most arm exercises.',
      es: 'Entrena el tríceps casi en solitario y permite usar más peso que otros ejercicios de brazo.',
      eu: 'Trizepsa ia bakarrik lantzen du, eta beste beso-ariketa askok baino pisu gehiago erabiltzen uzten du.',
    },
    risks: {
      en: 'The bar passes over your face: use a weight you control and stop the set before you fail. If the elbows ache, use dumbbells or pushdowns.',
      es: 'La barra pasa por encima de la cara: usa un peso que controles y termina la serie antes de fallar. Si te molestan los codos, usa mancuernas o polea.',
      eu: 'Barra aurpegiaren gainetik pasatzen da: erabili kontrolatzen duzun pisua eta amaitu seriea huts egin aurretik. Ukondoek gogaitzen bazaituzte, erabili mankuernak edo polea.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie down holding the bar above the chest with straight arms and hands at shoulder width.',
          es: 'Túmbate con la barra sobre el pecho, los brazos estirados y las manos al ancho de los hombros.',
          eu: 'Etzan barra bularraren gainean, besoak luzatuta eta eskuak sorbalden zabaleran.',
        },
        {
          en: 'Keep the upper arms still, bend the elbows and lower the bar slowly to the forehead or just behind it, then straighten the arms.',
          es: 'Sin mover la parte alta del brazo, dobla los codos y baja la barra despacio a la frente o justo detrás, y estira los brazos.',
          eu: 'Goiko besoak mugitu gabe, tolestu ukondoak eta jaitsi barra poliki bekokira edo haren atzera, eta luzatu besoak.',
        },
      ],
      mistakes: [
        {
          en: 'Moving the upper arms, which turns it into a press.',
          es: 'Mover la parte alta del brazo, porque se convierte en un press.',
          eu: 'Goiko besoak mugitzea, press bihurtzen baita.',
        },
        {
          en: 'Letting the elbows open wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
      ],
    },
    muscles: { triceps: 4 },
    sports: ['swimming'],
  },
  {
    id: 'preacher-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Preacher curl',
      es: 'Curl en banco Scott',
      eu: 'Beso-tolestura Scott bankuan',
    },
    description: {
      en: 'Biceps curl with the backs of the arms resting on a sloping pad.',
      es: 'Curl de bíceps con la parte trasera de los brazos apoyada en un soporte inclinado.',
      eu: 'Beso-tolestura, besoen atzealdea euskarri inklinatu batean bermatuta.',
    },
    benefits: {
      en: 'The pad stops you from swinging, so the biceps does the work.',
      es: 'El soporte impide balancearse, así que el trabajo lo hace el bíceps.',
      eu: 'Euskarriak kulunkatzea galarazten du; beraz, bizepsak egiten du lana.',
    },
    risks: {
      en: 'The hardest moment is with the arms almost straight. Lower slowly and never let the weight drop there.',
      es: 'El momento más duro es con los brazos casi estirados. Baja despacio y no dejes caer el peso ahí.',
      eu: 'Unerik gogorrena besoak ia luzatuta daudenean da. Jaitsi poliki eta ez utzi pisua hor erortzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Adjust the seat so the armpits rest on the top edge of the pad and the arms lie flat on it.',
          es: 'Ajusta el asiento para que las axilas queden en el borde superior del soporte y los brazos apoyados.',
          eu: 'Doitu eserlekua besapeak euskarriaren goiko ertzean eta besoak haren gainean egon daitezen.',
        },
        {
          en: 'Bend the elbows to bring the bar toward the shoulders, then lower slowly until the arms are almost straight.',
          es: 'Dobla los codos para llevar la barra hacia los hombros y baja despacio hasta casi estirar los brazos.',
          eu: 'Tolestu ukondoak barra sorbaldetarantz eramateko eta jaitsi poliki besoak ia luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the elbows off the pad.',
          es: 'Despegar los codos.',
          eu: 'Ukondoak euskarritik altxatzea.',
        },
        {
          en: 'Leaning back to finish.',
          es: 'Echarse atrás para terminar.',
          eu: 'Atzera botatzea amaitzeko.',
        },
      ],
    },
    muscles: { biceps: 4 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'band-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Band biceps curl',
      es: 'Curl de bíceps con banda',
      eu: 'Beso-tolestura bandarekin',
    },
    description: {
      en: 'Stand on a resistance band and bend the elbows to pull its ends up to the shoulders.',
      es: 'Pisa una banda elástica y dobla los codos para subir los extremos hasta los hombros.',
      eu: 'Zapaldu banda elastiko bat eta tolestu ukondoak muturrak sorbaldetara igotzeko.',
    },
    benefits: {
      en: 'Trains the biceps at home. The band gets harder toward the top, and a wider stance makes it harder still.',
      es: 'Entrena el bíceps en casa. La banda cuesta más cuanto más subes, y separar los pies la endurece aún más.',
      eu: 'Bizepsa etxean lantzen du. Bandak gero eta gehiago kostatzen du igo ahala, eta oinak gehiago bereizteak are gogorrago bihurtzen du.',
    },
    risks: {
      en: 'Very low risk. Check the band for small tears before you use it.',
      es: 'Riesgo muy bajo. Revisa que la banda no tenga pequeños cortes antes de usarla.',
      eu: 'Arrisku oso txikia. Begiratu bandak urratu txikirik ez duela erabili aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on the middle of the band with the feet hip-width apart and hold one end in each hand, palms up.',
          es: 'Pisa el centro de la banda con los pies al ancho de la cadera y coge un extremo en cada mano, con las palmas hacia arriba.',
          eu: 'Zapaldu bandaren erdia oinak aldaken zabaleran dituzula eta heldu mutur bati esku bakoitzarekin, esku-ahurrak gora.',
        },
        {
          en: 'Keep the elbows at your sides, bring the hands to the shoulders and lower slowly.',
          es: 'Con los codos pegados al cuerpo, lleva las manos a los hombros y baja despacio.',
          eu: 'Ukondoak gorputzaren ondoan, eraman eskuak sorbaldetara eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the band pull your hands down fast.',
          es: 'Dejar que la banda te baje las manos de golpe.',
          eu: 'Bandari eskuak kolpean jaisten uztea.',
        },
      ],
    },
    muscles: { biceps: 3, forearms: 1 },
    sports: ['climbing'],
  },
  {
    id: 'plank',
    category: 'core',
    metric: 'time',
    defaultValue: 60,
    equipment: ['bodyweight'],
    pattern: 'core',
    level: 1,
    name: { en: 'Plank', es: 'Plancha', eu: 'Ohola' },
    description: {
      en: 'Hold the body straight and still, resting on the forearms and toes.',
      es: 'Mantén el cuerpo recto y quieto, apoyado en los antebrazos y las puntas de los pies.',
      eu: 'Mantendu gorputza zuzen eta geldi, besaurreen eta oin-punten gainean.',
    },
    benefits: {
      en: 'Teaches the belly to keep the back steady, which helps in almost every other exercise.',
      es: 'Enseña al abdomen a mantener la espalda firme, algo que ayuda en casi todos los demás ejercicios.',
      eu: 'Sabelari bizkarra irmo eusten irakasten dio, ia beste ariketa guztietan laguntzen duena.',
    },
    risks: {
      en: 'Low risk. Stop when the hips begin to sag; a short, tight hold is worth more than a long, loose one.',
      es: 'Riesgo bajo. Para cuando la cadera empiece a caer; vale más poco tiempo bien apretado que mucho sin tensión.',
      eu: 'Arrisku txikia. Gelditu aldakak erortzen hasten direnean; hobe da denbora gutxi tinko, asko lasai baino.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the elbows under the shoulders and step the feet back until the body is one straight line.',
          es: 'Pon los codos bajo los hombros y lleva los pies atrás hasta que el cuerpo forme una línea recta.',
          eu: 'Jarri ukondoak sorbalden azpian eta eraman oinak atzera gorputzak lerro zuzena egin arte.',
        },
        {
          en: 'Squeeze the glutes, tighten the belly as if someone were about to poke it and keep breathing.',
          es: 'Aprieta los glúteos, tensa el abdomen como si fueran a tocártelo y sigue respirando.',
          eu: 'Estutu gluteoak, tenkatu sabela norbaitek ukitu behar balizu bezala eta jarraitu arnasa hartzen.',
        },
      ],
      mistakes: [
        {
          en: 'Hips sagging or sticking up.',
          es: 'Cadera caída o demasiado alta.',
          eu: 'Aldakak eroritzea edo goregi edukitzea.',
        },
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
      ],
      options: [
        {
          en: 'Rest the knees on the floor to make it easier.',
          es: 'Apoya las rodillas para hacerla más fácil.',
          eu: 'Jarri belaunak lurrean errazteko.',
        },
      ],
    },
    muscles: { abs: 2, obliques: 1 },
    sports: [
      'running',
      'swimming',
      'martial-arts',
      'climbing',
      'rowing',
      'football',
      'cycling',
      'hiking',
      'basketball',
    ],
  },
  {
    id: 'side-plank',
    perSide: true,
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'core',
    level: 1,
    name: { en: 'Side plank', es: 'Plancha lateral', eu: 'Alboko ohola' },
    description: {
      en: 'Hold the body straight on one side, resting on the forearm and the edge of the foot.',
      es: 'Mantén el cuerpo recto de lado, apoyado en el antebrazo y el borde del pie.',
      eu: 'Mantendu gorputza zuzen alboz, besaurrearen eta oinaren ertzaren gainean.',
    },
    benefits: {
      en: 'Strengthens the side of the waist and the hips, which keep you steady when you walk, run or carry something.',
      es: 'Fortalece el lateral de la cintura y las caderas, que te dan estabilidad al caminar, correr o cargar algo.',
      eu: 'Gerriaren alboa eta aldakak indartzen ditu, ibiltzean, korrika egitean edo zerbait garraiatzean egonkor eusten zaituztenak.',
    },
    risks: {
      en: 'Low risk. If the shoulder tires first, bend the knees and rest on the lower one.',
      es: 'Riesgo bajo. Si se cansa antes el hombro, dobla las rodillas y apóyate en la de abajo.',
      eu: 'Arrisku txikia. Sorbalda lehenago nekatzen bada, tolestu belaunak eta bermatu behekoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on one side with the elbow under the shoulder and the feet together.',
          es: 'Túmbate de lado con el codo bajo el hombro y los pies juntos.',
          eu: 'Etzan alboz, ukondoa sorbaldaren azpian eta oinak elkarrekin.',
        },
        {
          en: 'Lift the hips until the body is straight from head to feet and hold while you breathe, then switch sides.',
          es: 'Sube la cadera hasta que el cuerpo quede recto de la cabeza a los pies, aguanta respirando y cambia de lado.',
          eu: 'Altxatu aldakak gorputza burutik oinetara zuzen egon arte, eutsi arnasa hartuz eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Rolling the chest toward the floor.',
          es: 'Girar el pecho hacia el suelo.',
          eu: 'Bularra lurrerantz biratzea.',
        },
      ],
    },
    muscles: { obliques: 3, glutes: 1, abs: 1 },
    sports: [
      'running',
      'tennis',
      'martial-arts',
      'skiing',
      'surfing',
      'rowing',
      'football',
      'cycling',
      'hiking',
      'basketball',
      'climbing',
      'padel',
    ],
  },
  {
    id: 'hanging-leg-raise',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    pattern: 'core',
    level: 2,
    name: {
      en: 'Hanging leg raise',
      es: 'Elevación de piernas colgado',
      eu: 'Zintzilik hankak jasotzea',
    },
    description: {
      en: 'Hanging from a bar, lift the straight legs in front of you.',
      es: 'Colgado de una barra, sube las piernas estiradas por delante.',
      eu: 'Barra batetik zintzilik, altxatu hankak luzatuta aurretik.',
    },
    benefits: {
      en: 'One of the hardest-working exercises for the abs, and it trains the grip too.',
      es: 'Uno de los ejercicios que más hacen trabajar los abdominales, y además entrena el agarre.',
      eu: 'Sabelaldea gehien lanarazten duten ariketetako bat, eta heltze-indarra ere lantzen du.',
    },
    risks: {
      en: 'Low risk. If the lower back or the front of the hips bothers you, bend the knees.',
      es: 'Riesgo bajo. Si te molesta la zona lumbar o la parte delantera de la cadera, dobla las rodillas.',
      eu: 'Arrisku txikia. Gerrialdeak edo aldaken aurrealdeak gogaitzen bazaitu, tolestu belaunak.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang with straight arms and the shoulders away from the ears.',
          es: 'Cuélgate con los brazos estirados y los hombros lejos de las orejas.',
          eu: 'Zintzilikatu besoak luzatuta eta sorbaldak belarrietatik urrun.',
        },
        {
          en: 'Lift the legs to hip height or higher, curling the hips up at the end, and lower them slowly.',
          es: 'Sube las piernas a la altura de la cadera o más, enrollando la pelvis hacia arriba al final, y baja despacio.',
          eu: 'Altxatu hankak aldaken altueraraino edo gorago, amaieran pelbisa gorantz bilduz, eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
        {
          en: 'Only lifting the thighs without curling the hips, which leaves the abs out.',
          es: 'Subir solo los muslos sin enrollar la pelvis, porque el abdomen casi no trabaja.',
          eu: 'Izterrak bakarrik igotzea pelbisa bildu gabe, sabelak ia lanik egiten ez baitu.',
        },
      ],
      options: [
        {
          en: 'If it is too hard, bend the knees.',
          es: 'Si cuesta mucho, dobla las rodillas.',
          eu: 'Zailegia bada, tolestu belaunak.',
        },
      ],
    },
    muscles: { abs: 4, 'hip-flexors': 3, obliques: 2, forearms: 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'dead-bug',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: { en: 'Dead bug', es: 'Bicho muerto', eu: 'Dead bug-a' },
    description: {
      en: 'Lying on the back, slowly stretch out one arm and the opposite leg while the lower back stays on the floor.',
      es: 'Tumbado boca arriba, estira despacio un brazo y la pierna contraria sin despegar la zona lumbar del suelo.',
      eu: 'Ahoz gora etzanda, luzatu poliki beso bat eta kontrako hanka, gerrialdea lurretik altxatu gabe.',
    },
    benefits: {
      en: 'Teaches the belly to hold the back still while the arms and legs move. Gentle enough for beginners.',
      es: 'Enseña al abdomen a mantener la espalda quieta mientras se mueven brazos y piernas. Apto para principiantes.',
      eu: 'Sabelari bizkarra geldi eusten irakasten dio besoak eta hankak mugitzen diren bitartean. Hasiberrientzat egokia.',
    },
    risks: {
      en: 'Very low risk. If the lower back lifts off the floor, stretch the leg less far.',
      es: 'Riesgo muy bajo. Si la zona lumbar se despega del suelo, estira menos la pierna.',
      eu: 'Arrisku oso txikia. Gerrialdea lurretik altxatzen bada, luzatu hanka gutxiago.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the arms pointing at the ceiling and the knees bent above the hips.',
          es: 'Túmbate boca arriba con los brazos hacia el techo y las rodillas dobladas sobre la cadera.',
          eu: 'Etzan ahoz gora, besoak sabairantz eta belaunak aldaken gainean tolestuta.',
        },
        {
          en: 'Press the lower back into the floor.',
          es: 'Pega la zona lumbar al suelo.',
          eu: 'Itsatsi gerrialdea lurrera.',
        },
        {
          en: 'Breathe out as you lower one arm behind your head and stretch the opposite leg close to the floor, come back and change sides.',
          es: 'Suelta el aire mientras bajas un brazo por detrás de la cabeza y estiras la pierna contraria cerca del suelo, vuelve y cambia de lado.',
          eu: 'Bota arnasa beso bat buruaren atzera jaitsi eta kontrako hanka lurretik gertu luzatzen duzun bitartean, itzuli eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Going fast.',
          es: 'Ir deprisa.',
          eu: 'Azkar egitea.',
        },
        {
          en: 'Letting the back arch.',
          es: 'Dejar que la espalda se arquee.',
          eu: 'Bizkarra arkuatzen uztea.',
        },
      ],
    },
    muscles: { abs: 2, obliques: 1 },
    sports: ['running', 'hiking', 'rowing', 'cycling'],
  },
  {
    id: 'hollow-hold',
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'core',
    level: 2,
    name: { en: 'Hollow hold', es: 'Hollow hold', eu: 'Hollow hold-a' },
    description: {
      en: 'Lying on the back, hold the shoulders and legs just off the floor, with the body shaped like a shallow bowl.',
      es: 'Tumbado boca arriba, mantén hombros y piernas algo despegados del suelo, con el cuerpo en forma de cuenco.',
      eu: 'Ahoz gora etzanda, eutsi sorbaldak eta hankak lurretik pixka bat altxatuta, gorputza ontzi baten forman.',
    },
    benefits: {
      en: 'Builds strong abs that hold the body tight, a base for hanging and handstand exercises.',
      es: 'Desarrolla un abdomen fuerte que mantiene el cuerpo firme, base para los ejercicios colgado o haciendo el pino.',
      eu: 'Gorputza tinko eusten duen sabel indartsua lantzen du, zintzilikako eta eskuen gaineko ariketen oinarria.',
    },
    risks: {
      en: 'Low risk. If the lower back lifts off the floor, bend the knees or raise the legs higher.',
      es: 'Riesgo bajo. Si la zona lumbar se despega del suelo, dobla las rodillas o sube más las piernas.',
      eu: 'Arrisku txikia. Gerrialdea lurretik altxatzen bada, tolestu belaunak edo igo hankak gorago.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back and press the lower back into the floor.',
          es: 'Túmbate boca arriba y pega la zona lumbar al suelo.',
          eu: 'Etzan ahoz gora eta itsatsi gerrialdea lurrera.',
        },
        {
          en: 'Lift the shoulders and the straight legs a little, with the arms beside the ears or along the body, and hold while breathing.',
          es: 'Sube un poco los hombros y las piernas estiradas, con los brazos junto a las orejas o a lo largo del cuerpo, y aguanta respirando.',
          eu: 'Altxatu pixka bat sorbaldak eta hankak luzatuta, besoak belarrien ondoan edo gorputzaren alboetan, eta eutsi arnasa hartuz.',
        },
      ],
      mistakes: [
        {
          en: 'Lowering the legs so far that the back arches. Go only as low as you can keep it flat.',
          es: 'Bajar tanto las piernas que la espalda se arquea. Baja solo hasta donde puedas mantenerla pegada.',
          eu: 'Hankak bizkarra arkuatzeraino jaistea. Jaitsi bizkarra itsatsita mantentzen duzuneraino bakarrik.',
        },
      ],
    },
    muscles: { abs: 3, 'hip-flexors': 2, quads: 1 },
    sports: ['swimming', 'climbing', 'martial-arts', 'rowing'],
  },
  {
    id: 'ab-wheel-rollout',
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['ab-wheel'],
    pattern: 'core',
    level: 2,
    name: { en: 'Ab wheel rollout', es: 'Rueda abdominal', eu: 'Sabel-gurpila' },
    description: {
      en: 'Kneeling, roll a small wheel forward with the arms and pull it back without letting the back sag.',
      es: 'De rodillas, haz rodar una rueda hacia delante con los brazos y vuelve sin que la espalda se hunda.',
      eu: 'Belauniko, eraman gurpil txiki bat aurrera besoekin eta itzuli bizkarra hondoratu gabe.',
    },
    benefits: {
      en: 'One of the best exercises for strong abs, because they have to stop the back from arching.',
      es: 'Uno de los mejores ejercicios para un abdomen fuerte, porque tiene que impedir que la espalda se arquee.',
      eu: 'Sabel indartsua lortzeko ariketarik onenetakoa, bizkarra arkuatzea galarazi behar baitu.',
    },
    risks: {
      en: 'Going too far too soon can leave the lower back sore. Start with short rolls, for example toward a wall that stops the wheel.',
      es: 'Ir demasiado lejos demasiado pronto puede dejarte la zona lumbar dolorida. Empieza con recorridos cortos, por ejemplo hacia una pared que frene la rueda.',
      eu: 'Goizegi urrunegi joateak gerrialdeko mina utz dezake. Hasi ibilbide laburrekin, adibidez gurpila geldituko duen horma baterantz.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on something soft with the wheel under the shoulders.',
          es: 'Arrodíllate sobre algo blando con la rueda bajo los hombros.',
          eu: 'Belaunikatu zerbait bigunen gainean, gurpila sorbalden azpian.',
        },
        {
          en: 'Squeeze the glutes and belly and round the back very slightly.',
          es: 'Aprieta glúteos y abdomen y redondea muy poco la espalda.',
          eu: 'Estutu gluteoak eta sabela, eta biribildu oso gutxi bizkarra.',
        },
        {
          en: 'Roll forward slowly, moving hips and arms together, as far as you can without the back sagging, then pull back with the belly.',
          es: 'Rueda despacio hacia delante, moviendo cadera y brazos a la vez, hasta donde puedas sin que la espalda se hunda, y vuelve tirando con el abdomen.',
          eu: 'Eraman gurpila poliki aurrera, aldakak eta besoak batera mugituz, bizkarra hondoratu gabe iritsi zaitezkeen tokiraino, eta itzuli sabelarekin tiraka.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Coming back by sitting on the heels.',
          es: 'Volver sentándote en los talones.',
          eu: 'Orpoen gainean eseriz itzultzea.',
        },
      ],
    },
    muscles: { abs: 4, obliques: 2, lats: 2 },
    sports: ['climbing', 'martial-arts', 'swimming'],
  },
  {
    id: 'running',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 5000,
    paceSecondsPerMeter: 0.36,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Running', es: 'Carrera', eu: 'Korrika' },
    description: {
      en: 'Run outdoors or on a treadmill at an even pace.',
      es: 'Corre al aire libre o en cinta a un ritmo constante.',
      eu: 'Egin korrika kanpoan edo zintan, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Strengthens the heart and lungs, the legs and the bones, with only a pair of shoes.',
      es: 'Fortalece el corazón y los pulmones, las piernas y los huesos, con solo unas zapatillas.',
      eu: 'Bihotza eta birikak, hankak eta hezurrak indartzen ditu, zapatila pare batekin bakarrik.',
    },
    risks: {
      en: 'Most running aches come from doing too much too soon. Add distance little by little and alternate with walking at the start.',
      es: 'La mayoría de las molestias al correr vienen de hacer demasiado demasiado pronto. Aumenta la distancia poco a poco y al principio alterna con caminar.',
      eu: 'Korrika egiteko min gehienak goizegi gehiegi egitetik datoz. Handitu distantzia pixkanaka eta hasieran tartekatu ibiltzearekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Run tall with loose shoulders and the arms swinging at your sides.',
          es: 'Corre erguido, con los hombros sueltos y los brazos moviéndose a los lados.',
          eu: 'Egin korrika zuzen, sorbaldak lasai eta besoak alboetan mugituz.',
        },
        {
          en: 'Take short, light steps that land under the body.',
          es: 'Da pasos cortos y ligeros que caigan debajo del cuerpo.',
          eu: 'Eman urrats labur eta arinak, gorputzaren azpian lurreratuz.',
        },
        {
          en: 'On easy days, go slowly enough to talk in full sentences.',
          es: 'En los días suaves, ve lo bastante despacio para hablar con frases completas.',
          eu: 'Egun lasaietan, joan esaldi osoak esateko bezain poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Starting too fast.',
          es: 'Salir demasiado rápido.',
          eu: 'Azkarregi irtetea.',
        },
        {
          en: 'Reaching far ahead with each step.',
          es: 'Alargar mucho la zancada.',
          eu: 'Urratsa gehiegi luzatzea.',
        },
      ],
    },
    muscles: { quads: 2, calves: 2, hamstrings: 1, glutes: 1 },
    sports: ['running', 'football', 'basketball'],
  },
  {
    id: 'rowing',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 2000,
    paceSecondsPerMeter: 0.27,
    equipment: ['rower'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Rowing', es: 'Remo', eu: 'Arrauna' },
    description: {
      en: 'Row on a rowing machine at an even pace.',
      es: 'Rema en una máquina de remo a un ritmo constante.',
      eu: 'Egin arraun arraun-makinan, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Trains the heart, legs and back together, with very little impact on the joints.',
      es: 'Entrena el corazón, las piernas y la espalda a la vez, con muy poco impacto en las articulaciones.',
      eu: 'Bihotza, hankak eta bizkarra batera lantzen ditu, artikulazioetan oso talka txikiarekin.',
    },
    risks: {
      en: 'Low risk. Slow down when you can no longer sit tall, since a slumped back tires sooner.',
      es: 'Riesgo bajo. Baja el ritmo cuando ya no puedas ir erguido, porque una espalda encorvada se cansa antes.',
      eu: 'Arrisku txikia. Moteldu zuzen egon ezin duzunean, bizkar okertua lehenago nekatzen baita.',
    },
    instructions: {
      steps: [
        {
          en: 'Strap in the feet and hold the handle with straight arms.',
          es: 'Sujeta los pies y coge el agarre con los brazos estirados.',
          eu: 'Lotu oinak eta heldu heldulekuari besoak luzatuta.',
        },
        {
          en: 'Push with the legs first, then lean back slightly and finally pull the handle to the lower ribs.',
          es: 'Empuja primero con las piernas, después inclínate un poco atrás y al final tira del agarre a las costillas bajas.',
          eu: 'Bultzatu lehenik hankekin, gero makurtu pixka bat atzera eta azkenik ekarri heldulekua beheko saihetsetara.',
        },
        {
          en: 'Return in reverse: arms, body, then knees. Take about twice as long to return as to push.',
          es: 'Vuelve al revés: brazos, tronco y rodillas, tardando el doble que al empujar.',
          eu: 'Itzuli alderantziz: besoak, enborra eta belaunak, bultzatzean halako bi denbora hartuta.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling with the arms first.',
          es: 'Tirar primero con los brazos.',
          eu: 'Lehenik besoekin tiratzea.',
        },
        {
          en: 'Bending the knees before the handle has passed them.',
          es: 'Doblar las rodillas antes de que pase el agarre.',
          eu: 'Belaunak heldulekua pasatu aurretik tolestea.',
        },
      ],
    },
    muscles: { 'upper-back': 2, lats: 2, quads: 2, glutes: 2, hamstrings: 1, biceps: 1 },
    sports: ['rowing', 'swimming', 'surfing'],
  },
  {
    id: 'cycling',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 10000,
    paceSecondsPerMeter: 0.15,
    equipment: ['bike'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Cycling', es: 'Ciclismo', eu: 'Bizikleta' },
    description: {
      en: 'Ride a bike, outdoors or indoors, at an even pace.',
      es: 'Pedalea en bici, en la calle o en interior, a un ritmo constante.',
      eu: 'Ibili bizikletan, kalean edo barruan, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Trains the heart and the thighs with almost no impact, and it is easy to go softer or harder.',
      es: 'Entrena el corazón y los muslos casi sin impacto, y es fácil hacerlo más suave o más duro.',
      eu: 'Bihotza eta izterrak ia talkarik gabe lantzen ditu, eta erraza da leunago edo gogorrago egitea.',
    },
    risks: {
      en: 'Knee discomfort often comes from a badly set saddle: raise it a little if the front of the knee hurts, lower it if the back does.',
      es: 'Las molestias de rodilla suelen venir de un sillín mal ajustado: súbelo un poco si duele por delante y bájalo si duele por detrás.',
      eu: 'Belauneko gogaitak gaizki doitutako selatik etortzen dira askotan: igo pixka bat aurrealdeak min ematen badu, eta jaitsi atzealdeak ematen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the saddle so that the knee stays slightly bent when the pedal is at the bottom.',
          es: 'Ajusta el sillín para que la rodilla quede un poco doblada con el pedal abajo.',
          eu: 'Doitu sela belauna pixka bat tolestuta gera dadin pedala behean dagoenean.',
        },
        {
          en: 'Pedal smoothly with loose shoulders and hands, and use a gear that lets the legs turn quickly without bouncing.',
          es: 'Pedalea de forma fluida, con hombros y manos sueltos, y con un desarrollo que te deje mover las piernas con agilidad sin botar.',
          eu: 'Eman pedalei leun, sorbaldak eta eskuak lasai, eta erabili hankak arin mugitzen uzten dizun martxa, jauzirik egin gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing a very heavy gear slowly.',
          es: 'Mover despacio una marcha muy dura.',
          eu: 'Oso martxa gogorra poliki mugitzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 1, hamstrings: 1, calves: 1 },
    sports: ['cycling', 'running'],
  },
  {
    id: 'jump-rope',
    category: 'cardio',
    metric: 'time',
    defaultValue: 120,
    equipment: ['jump-rope'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Jump rope', es: 'Comba', eu: 'Sokasaltoa' },
    description: {
      en: 'Jump over a turning rope with small, quick hops.',
      es: 'Salta la comba con botes pequeños y rápidos.',
      eu: 'Egin sokasaltoan jauzi txiki eta azkarrekin.',
    },
    benefits: {
      en: 'Trains the heart, the calves and coordination in very little space.',
      es: 'Entrena el corazón, los gemelos y la coordinación en muy poco espacio.',
      eu: 'Bihotza, bikiak eta koordinazioa oso leku gutxian lantzen ditu.',
    },
    risks: {
      en: 'The calves and shins need time to adapt; begin with sets of 20 to 30 seconds, better on wood or rubber than on concrete.',
      es: 'Los gemelos y las espinillas necesitan tiempo para adaptarse; empieza con series de 20 a 30 segundos, mejor sobre madera o goma que sobre cemento.',
      eu: 'Bikiek eta bernek denbora behar dute egokitzeko; hasi 20-30 segundoko serieekin, hobe zuraren edo gomaren gainean hormigoiaren gainean baino.',
    },
    instructions: {
      steps: [
        {
          en: 'Keep the elbows close to the body and turn the rope with the wrists.',
          es: 'Mantén los codos cerca del cuerpo y gira la cuerda con las muñecas.',
          eu: 'Mantendu ukondoak gorputzetik gertu eta biratu soka eskumuturrekin.',
        },
        {
          en: 'Jump only a couple of centimeters, with both feet, and land softly on the balls of the feet with the knees slightly bent.',
          es: 'Salta solo un par de centímetros, con los dos pies, y cae suave sobre la parte delantera del pie con las rodillas algo dobladas.',
          eu: 'Egin zentimetro pare bateko jauziak bi oinekin, eta lurreratu leun oinaren aurrealdean, belaunak pixka bat tolestuta.',
        },
      ],
      mistakes: [
        {
          en: 'Jumping too high.',
          es: 'Saltar demasiado alto.',
          eu: 'Altuegi salto egitea.',
        },
        {
          en: 'Turning the rope with the whole arm.',
          es: 'Girar la cuerda con todo el brazo.',
          eu: 'Soka beso osoarekin biratzea.',
        },
      ],
    },
    muscles: { calves: 2, ankles: 2, forearms: 1 },
    sports: ['running', 'basketball', 'tennis', 'padel'],
  },
  {
    id: 'assault-bike',
    category: 'cardio',
    metric: 'calories',
    defaultValue: 15,
    equipment: ['bike'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Assault bike', es: 'Bicicleta de aire', eu: 'Aire-bizikleta' },
    description: {
      en: 'Bike with a big fan and moving handles: the harder you push, the harder it gets.',
      es: 'Bicicleta con un gran ventilador y manillares móviles: cuanto más empujas, más cuesta.',
      eu: 'Haizagailu handia eta helduleku mugikorrak dituen bizikleta: zenbat eta gogorrago bultzatu, orduan eta gehiago kostatzen da.',
    },
    benefits: {
      en: 'Arms and legs work together, so the heart rate goes up very quickly without any impact.',
      es: 'Brazos y piernas trabajan juntos, así que el pulso sube muy rápido sin ningún impacto.',
      eu: 'Besoek eta hankek batera egiten dute lan; beraz, pultsua oso azkar igotzen da talkarik gabe.',
    },
    risks: {
      en: 'It is easy to start too hard and feel dizzy. Hold back in the first rounds, and check with a doctor before hard intervals if you have a heart condition.',
      es: 'Es fácil salir demasiado fuerte y marearse. Guarda fuerzas en las primeras rondas y consulta al médico antes de hacer intervalos duros si tienes un problema de corazón.',
      eu: 'Erraza da gogorregi hastea eta zorabiatzea. Gorde indarrak lehen txandetan, eta galdetu medikuari tarte gogorrak egin aurretik bihotzeko arazorik baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so the knee is slightly bent with the pedal at the bottom.',
          es: 'Ajusta el sillín para que la rodilla quede algo doblada con el pedal abajo.',
          eu: 'Doitu sela belauna pixka bat tolestuta gera dadin pedala behean dagoenean.',
        },
        {
          en: 'Sit tall and push and pull the handles in time with the pedals.',
          es: 'Siéntate erguido y empuja y tira de los manillares al ritmo de los pedales.',
          eu: 'Eseri zuzen, eta bultzatu eta tira heldulekuei pedalen erritmoan.',
        },
        {
          en: 'For intervals, go hard for a short time and then pedal gently to recover.',
          es: 'En los intervalos, ve fuerte poco tiempo y después pedalea suave para recuperar.',
          eu: 'Tarteetan, egin gogor denbora laburrez eta gero eman pedalei leun, indarberritzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Pedaling only with the legs and letting the arms go along for the ride.',
          es: 'Pedalear solo con las piernas y dejar que los brazos se dejen llevar.',
          eu: 'Hankekin bakarrik egitea eta besoak eramaten uztea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 1, hamstrings: 1, 'upper-back': 1, abs: 1 },
    sports: ['cycling', 'running'],
  },
  {
    id: 'stair-climbing',
    category: 'cardio',
    metric: 'time',
    defaultValue: 300,
    equipment: ['stairs'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Stair climbing',
      es: 'Subir escaleras',
      eu: 'Eskailerak igotzea',
    },
    description: {
      en: 'Climb stairs, or use a stair machine, at an even pace.',
      es: 'Sube escaleras, o usa una máquina de escaleras, a un ritmo constante.',
      eu: 'Igo eskailerak, edo erabili eskailera-makina, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Trains the heart, glutes, thighs and calves with a movement you use every day.',
      es: 'Entrena el corazón, los glúteos, los muslos y los gemelos con un movimiento del día a día.',
      eu: 'Bihotza, gluteoak, izterrak eta bikiak eguneroko mugimendu batekin lantzen ditu.',
    },
    risks: {
      en: 'Going down is harder on the knees than going up; take it slowly and keep a hand near the rail.',
      es: 'Bajar exige más a las rodillas que subir; hazlo despacio y con la mano cerca de la barandilla.',
      eu: 'Jaisteak belaunei igotzeak baino gehiago eskatzen die; egin poliki, eskua eskudelaren ondoan duzula.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the whole foot on each step and push through it to stand up, leaning forward just slightly.',
          es: 'Apoya todo el pie en cada escalón y empuja para subir, con el cuerpo solo un poco inclinado hacia delante.',
          eu: 'Jarri oin osoa maila bakoitzean eta bultzatu igotzeko, gorputza oso gutxi aurrera makurtuta.',
        },
        {
          en: 'Keep a pace at which you can still talk.',
          es: 'Lleva un ritmo que te deje hablar.',
          eu: 'Eraman hitz egiten uzten dizun erritmoa.',
        },
      ],
      mistakes: [
        {
          en: 'Resting your weight on the rails, which takes the work off the legs. Touch them only for balance.',
          es: 'Apoyar el peso en las barandillas, porque quita trabajo a las piernas. Tócalas solo para mantener el equilibrio.',
          eu: 'Pisua eskudeletan bermatzea, hankei lana kentzen baitie. Ukitu orekarako bakarrik.',
        },
      ],
    },
    muscles: { glutes: 2, quads: 2, calves: 2 },
    sports: ['hiking', 'running', 'skiing'],
  },
  {
    id: 'world-greatest-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: "World's greatest stretch",
      es: 'Estiramiento global',
      eu: 'Luzaketa konbinatua',
    },
    description: {
      en: 'A long lunge in which you turn the chest and reach one arm to the ceiling.',
      es: 'Una zancada larga en la que giras el pecho y llevas un brazo hacia el techo.',
      eu: 'Aurrerapauso luze bat, bularra biratuz eta beso bat sabairantz eramanez.',
    },
    benefits: {
      en: 'Loosens the hips, the back of the thighs and the upper back in one go, ideal before training.',
      es: 'Suelta las caderas, la parte trasera del muslo y la espalda alta de una vez, ideal antes de entrenar.',
      eu: 'Aldakak, izterren atzealdea eta goiko bizkarra aldi berean askatzen ditu, entrenatu aurretik aproposa.',
    },
    risks: {
      en: 'Very low risk. Put a cushion under the back knee if it bothers you.',
      es: 'Riesgo muy bajo. Pon un cojín bajo la rodilla de atrás si te molesta.',
      eu: 'Arrisku oso txikia. Jarri kuxin bat atzeko belaunaren azpian gogaitzen bazaitu.',
    },
    instructions: {
      steps: [
        {
          en: 'Take a long step forward with one foot and lower the back knee to the floor.',
          es: 'Da un paso largo adelante con un pie y baja la rodilla de atrás al suelo.',
          eu: 'Eman urrats luze bat aurrera oin batekin eta jaitsi atzeko belauna lurrera.',
        },
        {
          en: 'Put the opposite hand on the floor beside the front foot.',
          es: 'Apoya la mano contraria junto al pie de delante.',
          eu: 'Jarri kontrako eskua aurreko oinaren ondoan.',
        },
        {
          en: 'Turn the chest toward the front leg and reach the other arm to the ceiling, following the hand with the eyes.',
          es: 'Gira el pecho hacia la pierna de delante y lleva el otro brazo hacia el techo, siguiendo la mano con la mirada.',
          eu: 'Biratu bularra aurreko hankarantz eta eraman beste besoa sabairantz, eskuari begiekin jarraituz.',
        },
        {
          en: 'Breathe, bring the arm down and repeat gently; then switch sides.',
          es: 'Respira, baja el brazo y repite con suavidad; después cambia de lado.',
          eu: 'Hartu arnasa, jaitsi besoa eta errepikatu leun; gero aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Turning only the arm and not the chest.',
          es: 'Girar solo el brazo y no el pecho.',
          eu: 'Besoa bakarrik biratzea, ez bularra.',
        },
      ],
    },
    muscles: { 'hip-flexors': 0, hamstrings: 0, glutes: 0, 'upper-back': 0 },
    sports: ['running', 'cycling', 'hiking', 'surfing'],
  },
  {
    id: 'hip-flexor-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Hip flexor stretch',
      es: 'Estiramiento de flexores de cadera',
      eu: 'Aldakako flexoreen luzaketa',
    },
    description: {
      en: 'Kneeling on one knee, move the hips forward to stretch the front of the hip.',
      es: 'Con una rodilla en el suelo, adelanta la cadera para estirar su parte delantera.',
      eu: 'Belaun bat lurrean duzula, eraman aldaka aurrera haren aurrealdea luzatzeko.',
    },
    benefits: {
      en: 'Loosens the front of the hip, which often feels tight after sitting, cycling or running.',
      es: 'Suelta la parte delantera de la cadera, que suele notarse tensa tras estar sentado, pedalear o correr.',
      eu: 'Aldakaren aurrealdea askatzen du, eserita egon, pedalei eman edo korrika egin ondoren tenkatuta egon ohi dena.',
    },
    risks: {
      en: 'Very low risk. Pad the knee on the floor.',
      es: 'Riesgo muy bajo. Pon algo blando bajo la rodilla.',
      eu: 'Arrisku oso txikia. Jarri zerbait bigun belaunaren azpian.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on one knee with the other foot flat in front.',
          es: 'Apoya una rodilla y pon el otro pie plano delante.',
          eu: 'Jarri belaun bat lurrean eta beste oina lau aurrean.',
        },
        {
          en: 'Squeeze the glute of the kneeling leg so the pelvis tucks under, then move the hips slightly forward until you feel the stretch at the front of that hip.',
          es: 'Aprieta el glúteo de la pierna arrodillada para meter la pelvis y adelanta un poco la cadera hasta notar el estiramiento por delante.',
          eu: 'Estutu belauniko dagoen hankaren gluteoa pelbisa barrura sartzeko, eta eraman aldaka pixka bat aurrera, haren aurrealdean luzaketa sentitu arte.',
        },
        {
          en: 'Hold while breathing and switch sides.',
          es: 'Aguanta respirando y cambia de lado.',
          eu: 'Eutsi arnasa hartuz eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back to go further, which removes the stretch.',
          es: 'Arquear la zona lumbar para ir más lejos, porque el estiramiento desaparece.',
          eu: 'Gerrialdea arkuatzea urrunago joateko, luzaketa galtzen baita.',
        },
      ],
    },
    muscles: { 'hip-flexors': 0, quads: 0 },
    sports: ['running', 'cycling', 'hiking', 'surfing'],
  },
  {
    id: 'cat-cow',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Cat-cow', es: 'Gato-vaca', eu: 'Katu-behia' },
    description: {
      en: 'On hands and knees, slowly round the back and then arch it.',
      es: 'A cuatro patas, redondea la espalda despacio y después arquéala.',
      eu: 'Lau hanketan, biribildu bizkarra poliki eta gero arkuatu.',
    },
    benefits: {
      en: 'A gentle way to wake up a stiff back before training or after sitting.',
      es: 'Una forma suave de soltar la espalda rígida antes de entrenar o tras estar sentado.',
      eu: 'Bizkar zurruna leunki askatzeko modua, entrenatu aurretik edo eserita egon ondoren.',
    },
    risks: {
      en: 'Very low risk. Rest on the forearms if the wrists bother you.',
      es: 'Riesgo muy bajo. Apóyate en los antebrazos si te molestan las muñecas.',
      eu: 'Arrisku oso txikia. Bermatu besaurreetan eskumuturrek gogaitzen bazaituzte.',
    },
    instructions: {
      steps: [
        {
          en: 'Start with the hands under the shoulders and the knees under the hips.',
          es: 'Empieza con las manos bajo los hombros y las rodillas bajo la cadera.',
          eu: 'Hasi eskuak sorbalden azpian eta belaunak aldaken azpian.',
        },
        {
          en: 'Breathe out and push the floor away, rounding the back like an angry cat and letting the head hang.',
          es: 'Suelta el aire y empuja el suelo, redondeando la espalda como un gato enfadado y dejando caer la cabeza.',
          eu: 'Bota arnasa eta bultzatu lurra, bizkarra katu haserre bat bezala biribilduz eta burua erortzen utziz.',
        },
        {
          en: 'Breathe in and let the belly drop, lifting the chest and the hips.',
          es: 'Coge aire y deja bajar la barriga, subiendo el pecho y la cadera.',
          eu: 'Hartu arnasa eta utzi sabela jaisten, bularra eta aldakak igoz.',
        },
        {
          en: 'Move slowly from one to the other.',
          es: 'Pasa despacio de una postura a otra.',
          eu: 'Pasatu poliki batetik bestera.',
        },
      ],
      mistakes: [
        {
          en: 'Moving only the head or the hips instead of the whole back.',
          es: 'Mover solo la cabeza o la cadera en vez de toda la espalda.',
          eu: 'Burua edo aldakak bakarrik mugitzea, bizkar osoaren ordez.',
        },
      ],
    },
    muscles: { 'lower-back': 0, 'upper-back': 0 },
    sports: ['yoga', 'hiking'],
  },
  {
    id: 'thoracic-rotation',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Thoracic rotation',
      es: 'Rotación torácica',
      eu: 'Bizkar torazikoaren biraketa',
    },
    description: {
      en: 'On hands and knees, turn the chest toward the floor and then up toward the ceiling.',
      es: 'A cuatro patas, gira el pecho hacia el suelo y después hacia el techo.',
      eu: 'Lau hanketan, biratu bularra lurrerantz eta gero sabairantz.',
    },
    benefits: {
      en: 'Loosens the upper back so that it turns more freely in racket sports, swimming or climbing.',
      es: 'Suelta la espalda alta para que gire con más libertad en deportes de raqueta, natación o escalada.',
      eu: 'Goiko bizkarra askatzen du, erraketa-kiroletan, igerian edo eskaladan askeago biratzeko.',
    },
    risks: {
      en: 'Very low risk. Turn only as far as feels comfortable.',
      es: 'Riesgo muy bajo. Gira solo hasta donde estés cómodo.',
      eu: 'Arrisku oso txikia. Biratu eroso zauden arte bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'On hands and knees, lift one hand and slide it under the chest, letting that shoulder come toward the floor.',
          es: 'A cuatro patas, levanta una mano y pásala por debajo del pecho, dejando que ese hombro se acerque al suelo.',
          eu: 'Lau hanketan, altxatu esku bat eta pasatu bularraren azpitik, sorbalda hori lurrera hurbiltzen utziz.',
        },
        {
          en: 'Then open the arm toward the ceiling, turning the chest and following the hand with the eyes. Pause at each end.',
          es: 'Después abre el brazo hacia el techo, girando el pecho y siguiendo la mano con la mirada. Haz una pausa en cada extremo.',
          eu: 'Gero ireki besoa sabairantz, bularra biratuz eta eskuari begiekin jarraituz. Egin pausa mutur bakoitzean.',
        },
        {
          en: 'Finish the reps and switch sides.',
          es: 'Termina las repeticiones y cambia de lado.',
          eu: 'Amaitu errepikapenak eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the hips to the side. Keep them over the knees so the upper back does the turning.',
          es: 'Desplazar la cadera. Mantenla sobre las rodillas para que gire la espalda alta.',
          eu: 'Aldakak albora mugitzea. Mantendu belaunen gainean, goiko bizkarrak bira dezan.',
        },
      ],
    },
    muscles: { 'upper-back': 0, obliques: 0 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'hamstring-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Hamstring stretch',
      es: 'Estiramiento de isquiotibiales',
      eu: 'Iskiotibialen luzaketa',
    },
    description: {
      en: 'With one heel in front and that leg straight, lean forward from the hips to stretch the back of the thigh.',
      es: 'Con un talón delante y esa pierna estirada, inclínate desde la cadera para estirar la parte trasera del muslo.',
      eu: 'Orpo bat aurrean eta hanka hori luzatuta, makurtu aldaketatik izterraren atzealdea luzatzeko.',
    },
    benefits: {
      en: 'Loosens the back of the thigh, which makes it easier to bend forward with a straight back.',
      es: 'Suelta la parte trasera del muslo, lo que facilita inclinarse con la espalda recta.',
      eu: 'Izterraren atzealdea askatzen du, eta errazago egiten du bizkarra zuzen makurtzea.',
    },
    risks: {
      en: 'Very low risk. Do not bounce, and ease off if you feel tingling or pain behind the knee.',
      es: 'Riesgo muy bajo. No rebotes y afloja si notas hormigueo o dolor detrás de la rodilla.',
      eu: 'Arrisku oso txikia. Ez egin errebote, eta arindu belaunaren atzean inurridura edo mina sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand and put one heel on the floor a short step in front, with that leg straight and the toes up. Bend the other knee slightly.',
          es: 'De pie, apoya un talón un paso corto por delante, con esa pierna estirada y la punta hacia arriba. Dobla un poco la otra rodilla.',
          eu: 'Zutik, jarri orpo bat lurrean urrats labur bat aurrerago, hanka hori luzatuta eta behatz-puntak gora. Tolestu pixka bat beste belauna.',
        },
        {
          en: 'Push the hips back and lean the chest forward with a flat back until you feel a clear but comfortable pull behind the thigh.',
          es: 'Lleva la cadera atrás e inclina el pecho con la espalda recta hasta notar un tirón claro pero cómodo detrás del muslo.',
          eu: 'Eraman aldakak atzera eta makurtu bularra bizkarra zuzen, izterraren atzealdean tiratze argi baina erosoa sentitu arte.',
        },
        {
          en: 'Hold, breathe slowly and switch legs.',
          es: 'Aguanta, respira despacio y cambia de pierna.',
          eu: 'Eutsi, hartu arnasa poliki eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back to touch the toes, which stretches the back and not the leg.',
          es: 'Redondear la espalda para tocarse los pies, porque se estira la espalda y no la pierna.',
          eu: 'Bizkarra biribiltzea oinak ukitzeko, bizkarra luzatzen baitu eta ez hanka.',
        },
      ],
    },
    muscles: { hamstrings: 0, 'lower-back': 0, calves: 0 },
    sports: ['running', 'cycling', 'hiking'],
  },
  {
    id: 'shoulder-dislocate',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['resistance-band'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Shoulder dislocate',
      es: 'Dislocaciones de hombro',
      eu: 'Sorbaldak makilarekin irekitzea',
    },
    description: {
      en: 'Holding a band or stick very wide, pass it over the head and behind the back with straight arms. Despite the name, nothing is dislocated.',
      es: 'Sujeta una banda o un palo muy ancho y pásalo por encima de la cabeza hasta detrás de la espalda con los brazos estirados. Pese al nombre, no se disloca nada.',
      eu: 'Eutsi banda edo makila bati oso zabal eta pasatu buruaren gainetik bizkarraren atzera, besoak luzatuta.',
    },
    benefits: {
      en: 'Loosens the chest and shoulders and helps you raise the arms overhead with ease.',
      es: 'Suelta el pecho y los hombros y ayuda a subir los brazos por encima de la cabeza con soltura.',
      eu: 'Bularra eta sorbaldak askatzen ditu, eta besoak buruaren gainera erraz igotzen laguntzen du.',
    },
    risks: {
      en: 'Low risk with a wide grip. Skip it if a shoulder has ever come out of place.',
      es: 'Riesgo bajo con un agarre ancho. No lo hagas si alguna vez se te ha salido un hombro.',
      eu: 'Arrisku txikia heldulekua zabala bada. Ez egin sorbaldaren bat inoiz lekutik atera bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the band in front of the thighs with the hands much wider than the shoulders.',
          es: 'Sujeta la banda delante de los muslos con las manos mucho más separadas que los hombros.',
          eu: 'Eutsi bandari izterren aurrean, eskuak sorbaldak baino askoz zabalago.',
        },
        {
          en: 'With straight arms, raise it slowly overhead and take it behind you as far as is comfortable, then come back the same way.',
          es: 'Con los brazos estirados, súbela despacio por encima de la cabeza y llévala atrás hasta donde estés cómodo, y vuelve por el mismo camino.',
          eu: 'Besoak luzatuta, igo poliki buruaren gainetik eta eraman atzera eroso zauden arte, eta itzuli bide beretik.',
        },
      ],
      mistakes: [
        {
          en: 'Gripping too narrow. If the elbows bend or the back arches, move the hands further apart.',
          es: 'Agarrar demasiado estrecho. Si se doblan los codos o se arquea la espalda, separa más las manos.',
          eu: 'Estuegi heltzea. Ukondoak tolesten badira edo bizkarra arkuatzen bada, bereizi eskuak gehiago.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 0, 'front-delts': 0, 'side-delts': 0 },
    sports: ['swimming', 'climbing', 'tennis', 'surfing', 'padel'],
  },
  {
    id: 'inchworm',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Inchworm', es: 'Oruga', eu: 'Harra' },
    description: {
      en: 'Bend down, walk the hands forward to a plank and walk them back to stand up.',
      es: 'Inclínate, camina con las manos hasta la plancha y vuelve hasta ponerte de pie.',
      eu: 'Makurtu, ibili eskuekin aurrera oholeraino eta itzuli zutitu arte.',
    },
    benefits: {
      en: 'Warms up the back of the legs, the shoulders and the belly together.',
      es: 'Calienta a la vez la parte trasera de las piernas, los hombros y el abdomen.',
      eu: 'Hanken atzealdea, sorbaldak eta sabela batera berotzen ditu.',
    },
    risks: {
      en: 'Very low risk. Bend the knees as much as you need to reach the floor.',
      es: 'Riesgo muy bajo. Dobla las rodillas todo lo que necesites para llegar al suelo.',
      eu: 'Arrisku oso txikia. Tolestu belaunak behar beste lurrera iristeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall, bend forward and put the hands on the floor, with the knees bent if needed.',
          es: 'De pie, inclínate y apoya las manos en el suelo, con las rodillas dobladas si hace falta.',
          eu: 'Zutik, makurtu eta jarri eskuak lurrean, belaunak tolestuta behar izanez gero.',
        },
        {
          en: 'Walk the hands forward until the body is straight, with the hands under the shoulders.',
          es: 'Camina con las manos hasta que el cuerpo quede recto y las manos bajo los hombros.',
          eu: 'Ibili eskuekin aurrera gorputza zuzen eta eskuak sorbalden azpian egon arte.',
        },
        {
          en: 'Pause with the belly tight, walk the hands back to the feet and stand up.',
          es: 'Haz una pausa con el abdomen firme, vuelve con las manos hasta los pies y levántate.',
          eu: 'Egin pausa sabela tinko duzula, itzuli eskuekin oinetaraino eta zutitu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag at the far end. Do not walk out further than you can hold.',
          es: 'Hundir la cadera al final. No vayas más lejos de lo que puedas sostener.',
          eu: 'Aldakak hondoratzea amaieran. Ez joan eutsi dezakezuna baino urrunago.',
        },
      ],
    },
    muscles: { hamstrings: 0, abs: 0, 'front-delts': 0 },
    sports: ['running', 'basketball', 'hiking'],
  },
  {
    id: 'ankle-rock',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['wall'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Ankle rock', es: 'Balanceo de tobillo', eu: 'Orkatilaren kulunka' },
    description: {
      en: 'Facing a wall, move the knee forward to touch it while the heel stays on the floor.',
      es: 'Frente a una pared, lleva la rodilla hasta tocarla sin levantar el talón.',
      eu: 'Hormaren aurrean, eraman belauna aurrera hura ukitu arte orpoa altxatu gabe.',
    },
    benefits: {
      en: 'Helps the ankle bend further, which makes squats deeper and landings steadier.',
      es: 'Ayuda a que el tobillo doble más, lo que hace las sentadillas más profundas y las caídas más estables.',
      eu: 'Orkatila gehiago tolesten laguntzen du; horrela squatak sakonagoak eta lurreratzeak egonkorragoak dira.',
    },
    risks: {
      en: 'Very low risk. Come closer to the wall if you feel a pinch at the front of the ankle.',
      es: 'Riesgo muy bajo. Acércate a la pared si notas un pinchazo en la parte delantera del tobillo.',
      eu: 'Arrisku oso txikia. Hurbildu hormara orkatilaren aurrealdean ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand facing a wall with one foot about a hand’s width away from it.',
          es: 'Ponte frente a una pared con un pie a un palmo de ella.',
          eu: 'Jarri hormaren aurrean oin bat arra betera duzula.',
        },
        {
          en: 'Bend that knee straight over the toes until it touches the wall, then come back.',
          es: 'Dobla esa rodilla recta por encima de los dedos hasta tocar la pared y vuelve.',
          eu: 'Tolestu belaun hori zuzen, behatzen gainetik, horma ukitu arte eta itzuli.',
        },
        {
          en: 'Do all the reps and switch.',
          es: 'Haz todas las repeticiones y cambia.',
          eu: 'Egin errepikapen guztiak eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the heel lift.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
        {
          en: 'Letting the knee or the arch of the foot fall inward.',
          es: 'Dejar que la rodilla o el arco del pie caigan hacia dentro.',
          eu: 'Belauna edo oinaren arkua barrura erortzen uztea.',
        },
      ],
      options: [
        {
          en: 'Move the foot back a little when it gets easy.',
          es: 'Aleja un poco el pie cuando te resulte fácil.',
          eu: 'Urrundu oina pixka bat erraza zaizunean.',
        },
      ],
    },
    muscles: { ankles: 0, calves: 0 },
    sports: ['running', 'basketball', 'skiing', 'tennis', 'padel'],
  },
  {
    id: 'hip-90-90-switch',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: '90/90 hip switch',
      es: 'Cambio de cadera 90/90',
      eu: '90/90 aldaka-aldaketa',
    },
    description: {
      en: 'Sitting on the floor with the knees bent, swing both knees from one side to the other.',
      es: 'Sentado en el suelo con las rodillas dobladas, lleva las dos rodillas de un lado al otro.',
      eu: 'Lurrean eserita belaunak tolestuta, eraman bi belaunak alde batetik bestera.',
    },
    benefits: {
      en: 'Teaches the hips to turn inward and outward, something most exercises leave out.',
      es: 'Enseña a las caderas a girar hacia dentro y hacia fuera, algo que casi ningún ejercicio trabaja.',
      eu: 'Aldakei barrura eta kanpora biratzen irakasten die, ariketa gehienek lantzen ez dutena.',
    },
    risks: {
      en: 'Very low risk. Sit on a cushion or bring the feet closer if the knees feel twisted.',
      es: 'Riesgo muy bajo. Siéntate en un cojín o acerca los pies si notas que las rodillas se retuercen.',
      eu: 'Arrisku oso txikia. Eseri kuxin batean edo hurbildu oinak belaunak bihurritzen direla sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the knees bent and the feet wider than the hips, hands on the floor behind you.',
          es: 'Siéntate con las rodillas dobladas, los pies más separados que la cadera y las manos en el suelo detrás.',
          eu: 'Eseri belaunak tolestuta, oinak aldakak baino zabalago eta eskuak atzean lurrean.',
        },
        {
          en: 'Let both knees fall to one side until each leg makes an L on the floor.',
          es: 'Deja caer las dos rodillas a un lado hasta que cada pierna forme una L en el suelo.',
          eu: 'Utzi bi belaunak alde batera erortzen, hanka bakoitzak L bat egin arte lurrean.',
        },
        {
          en: 'Lift the knees and let them fall slowly to the other side, with the heels staying in place. Sit tall.',
          es: 'Súbelas y déjalas caer despacio al otro lado, sin mover los talones del sitio. Mantente erguido.',
          eu: 'Igo belaunak eta utzi poliki beste aldera erortzen, orpoak lekutik mugitu gabe. Egon zuzen.',
        },
      ],
      mistakes: [
        {
          en: 'Rushing and bouncing on the knees.',
          es: 'Ir deprisa y rebotar con las rodillas.',
          eu: 'Presaka ibiltzea eta belaunekin errebote egitea.',
        },
      ],
      options: [
        {
          en: 'When it gets easy, do it without the hands.',
          es: 'Cuando sea fácil, hazlo sin manos.',
          eu: 'Erraza zaizunean, egin eskurik gabe.',
        },
      ],
    },
    muscles: { glutes: 0, 'hip-flexors': 0, adductors: 0 },
    sports: ['tennis', 'basketball', 'martial-arts', 'surfing', 'padel'],
  },
  {
    id: 'deep-squat-hold',
    category: 'mobility',
    metric: 'time',
    defaultValue: 60,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Deep squat hold',
      es: 'Sentadilla profunda mantenida',
      eu: 'Squat sakon eutsia',
    },
    description: {
      en: 'Sit into a deep squat and stay there, breathing.',
      es: 'Baja a una sentadilla profunda y quédate ahí respirando.',
      eu: 'Jaitsi squat sakon batera eta geratu hor arnasa hartuz.',
    },
    benefits: {
      en: 'Loosens the ankles, hips and inner thighs, and helps you feel at ease at the bottom of a squat.',
      es: 'Suelta los tobillos, las caderas y la cara interna de los muslos, y ayuda a sentirse cómodo en la parte baja de la sentadilla.',
      eu: 'Orkatilak, aldakak eta izterren barrualdea askatzen ditu, eta squataren behealdean eroso egoten laguntzen du.',
    },
    risks: {
      en: 'Low risk. If the knees or hips pinch, hold onto something and stay higher.',
      es: 'Riesgo bajo. Si notas un pinchazo en rodillas o caderas, agárrate a algo y baja menos.',
      eu: 'Arrisku txikia. Belaunetan edo aldaketan ziztada sentitzen baduzu, heldu zerbaiti eta jaitsi gutxiago.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet a bit wider than the shoulders and the toes slightly out.',
          es: 'Pies algo más separados que los hombros y puntas un poco hacia fuera.',
          eu: 'Oinak sorbaldak baino pixka bat zabalago eta behatz-puntak kanporantz.',
        },
        {
          en: 'Sit down as low as is comfortable, with the heels on the floor and the elbows gently pushing the knees out.',
          es: 'Baja todo lo que te resulte cómodo, con los talones en el suelo y los codos empujando con suavidad las rodillas hacia fuera.',
          eu: 'Jaitsi eroso zauden arte, orpoak lurrean eta ukondoekin belaunak leunki kanpora bultzatuz.',
        },
        {
          en: 'Keep the chest up and breathe slowly.',
          es: 'Mantén el pecho alto y respira despacio.',
          eu: 'Mantendu bularra goian eta hartu arnasa poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the heels. Hold a door frame or put a folded towel under them.',
          es: 'Levantar los talones. Agárrate al marco de una puerta o pon una toalla doblada debajo.',
          eu: 'Orpoak altxatzea. Heldu ate-markoari edo jarri eskuoihal tolestu bat azpian.',
        },
      ],
    },
    muscles: { adductors: 0, glutes: 0, ankles: 0, quads: 0 },
    sports: ['basketball', 'skiing', 'hiking', 'surfing', 'yoga'],
  },
  {
    id: 'pigeon-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Pigeon stretch', es: 'Estiramiento de paloma', eu: 'Uso-luzaketa' },
    description: {
      en: 'With one leg folded in front and the other stretched back, lower the hips to stretch the glute.',
      es: 'Con una pierna doblada delante y la otra estirada atrás, baja la cadera para estirar el glúteo.',
      eu: 'Hanka bat aurrean tolestuta eta bestea atzean luzatuta, jaitsi aldaka gluteoa luzatzeko.',
    },
    benefits: {
      en: 'Stretches the glute and the deep muscles of the hip after running or squatting.',
      es: 'Estira el glúteo y los músculos profundos de la cadera después de correr o hacer sentadillas.',
      eu: 'Gluteoa eta aldakako muskulu sakonak luzatzen ditu korrika edo squatak egin ondoren.',
    },
    risks: {
      en: 'You should feel it in the glute, never in the knee. If the knee complains, do it lying on your back with one ankle over the other knee.',
      es: 'Debes notarlo en el glúteo, nunca en la rodilla. Si la rodilla se queja, hazlo tumbado boca arriba con un tobillo sobre la otra rodilla.',
      eu: 'Gluteoan sentitu behar duzu, inoiz ez belaunean. Belauna kexatzen bada, egin ahoz gora etzanda, orkatila bat beste belaunaren gainean.',
    },
    instructions: {
      steps: [
        {
          en: 'From hands and knees, bring one knee forward behind the wrist, with that heel close to the opposite hip.',
          es: 'Desde cuadrupedia, lleva una rodilla detrás de la muñeca, con el talón cerca de la cadera contraria.',
          eu: 'Lau hanketatik, eraman belaun bat eskumuturraren atzera, orpoa kontrako aldakatik gertu duzula.',
        },
        {
          en: 'Slide the other leg straight back and let the hips sink, resting on a cushion if they do not reach the floor.',
          es: 'Desliza la otra pierna recta hacia atrás y deja bajar la cadera, sobre un cojín si no llega al suelo.',
          eu: 'Irristatu beste hanka zuzen atzera eta utzi aldaka jaisten, kuxin baten gainean lurrera iristen ez bada.',
        },
        {
          en: 'Lean forward, breathe and hold, then switch sides.',
          es: 'Inclínate, respira y aguanta, y cambia de lado.',
          eu: 'Makurtu aurrera, hartu arnasa, eutsi eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Rolling onto one hip.',
          es: 'Volcarse hacia un lado.',
          eu: 'Alde batera erortzea.',
        },
        {
          en: 'Forcing the front shin to lie across. The closer the heel is to the body, the easier on the knee.',
          es: 'Forzar la espinilla a quedar cruzada. Cuanto más cerca del cuerpo esté el talón, mejor para la rodilla.',
          eu: 'Bernea zeharka jartzera behartzea. Orpoa zenbat eta gorputzetik gertuago, orduan eta hobeto belaunarentzat.',
        },
      ],
    },
    muscles: { glutes: 0, 'hip-flexors': 0 },
    sports: ['running', 'cycling', 'yoga'],
  },
  {
    id: 'cobra-press-up',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Cobra press-up', es: 'Extensión de cobra', eu: 'Kobra luzatzea' },
    description: {
      en: 'Lying face down, push with the hands to lift the chest while the hips stay on the floor.',
      es: 'Tumbado boca abajo, empuja con las manos para subir el pecho sin despegar la cadera del suelo.',
      eu: 'Ahoz behera etzanda, bultzatu eskuekin bularra igotzeko aldaka lurretik altxatu gabe.',
    },
    benefits: {
      en: 'Bends the back the opposite way to sitting and opens the chest and belly.',
      es: 'Mueve la espalda al contrario que al estar sentado y abre el pecho y el abdomen.',
      eu: 'Bizkarra eserita egotearen kontrako noranzkoan mugitzen du eta bularra eta sabela irekitzen ditu.',
    },
    risks: {
      en: 'Low risk. If it brings on back pain, or pain that travels down a leg, stop.',
      es: 'Riesgo bajo. Si te provoca dolor de espalda, o un dolor que baja por la pierna, para.',
      eu: 'Arrisku txikia. Bizkarreko mina edo hankan behera doan mina eragiten badizu, gelditu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with the hands beside the chest and the legs relaxed.',
          es: 'Túmbate boca abajo con las manos junto al pecho y las piernas relajadas.',
          eu: 'Etzan ahoz behera, eskuak bularraren ondoan eta hankak lasai.',
        },
        {
          en: 'Push gently and lift the chest, breathing out, with the shoulders away from the ears.',
          es: 'Empuja con suavidad y sube el pecho soltando el aire, con los hombros lejos de las orejas.',
          eu: 'Bultzatu leun eta igo bularra arnasa botaz, sorbaldak belarrietatik urrun.',
        },
        {
          en: 'Stop when the hips want to leave the floor, pause and lower slowly.',
          es: 'Para cuando la cadera quiera despegarse, haz una pausa y baja despacio.',
          eu: 'Gelditu aldaka altxatu nahi duenean, egin pausa eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing the head back.',
          es: 'Echar la cabeza atrás.',
          eu: 'Burua atzera botatzea.',
        },
        {
          en: 'Locking the arms straight when the back does not reach that far.',
          es: 'Estirar los brazos del todo cuando la espalda no llega.',
          eu: 'Besoak guztiz luzatzea bizkarra horrenbeste iristen ez denean.',
        },
      ],
    },
    muscles: { 'upper-back': 0, chest: 0, abs: 0, 'hip-flexors': 0 },
    sports: ['swimming', 'cycling', 'yoga', 'surfing'],
  },
  {
    id: 'wall-slide',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['wall'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Wall slide', es: 'Deslizamiento en pared', eu: 'Horman irristatzea' },
    description: {
      en: 'With the back against a wall, slide the arms up and down along it.',
      es: 'Con la espalda contra una pared, desliza los brazos por ella hacia arriba y hacia abajo.',
      eu: 'Bizkarra hormaren kontra, irristatu besoak gora eta behera horman.',
    },
    benefits: {
      en: 'Teaches the shoulders to go overhead without the back arching.',
      es: 'Enseña a los hombros a subir por encima de la cabeza sin que se arquee la espalda.',
      eu: 'Sorbaldei buruaren gainera igotzen irakasten die, bizkarra arkuatu gabe.',
    },
    risks: {
      en: 'Very low risk. Stop where the arms no longer rise comfortably.',
      es: 'Riesgo muy bajo. Para donde los brazos ya no suban con comodidad.',
      eu: 'Arrisku oso txikia. Gelditu besoak eroso igotzen ez diren tokian.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the back against the wall and the feet a step in front.',
          es: 'Apoya la espalda en la pared con los pies un paso por delante.',
          eu: 'Jarri bizkarra hormaren kontra, oinak urrats bat aurrerago.',
        },
        {
          en: 'Bend the elbows at shoulder height and rest the backs of the arms on the wall.',
          es: 'Dobla los codos a la altura de los hombros y apoya los brazos en la pared.',
          eu: 'Tolestu ukondoak sorbalden altueran eta bermatu besoak horman.',
        },
        {
          en: 'Slide the arms straight up, with the forearms upright, as far as you can and slowly back down, keeping the lower back close to the wall.',
          es: 'Deslízalos en línea recta hacia arriba, con los antebrazos verticales, todo lo que puedas y baja despacio, con la zona lumbar cerca de la pared.',
          eu: 'Irristatu zuzen gora, besaurreak bertikal dituzula, ahal duzun guztia eta jaitsi poliki, gerrialdea hormatik gertu duzula.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the back to get the arms higher.',
          es: 'Arquear la espalda para subir más.',
          eu: 'Bizkarra arkuatzea gehiago igotzeko.',
        },
      ],
      options: [
        {
          en: 'It is fine if the hands do not touch the wall at first.',
          es: 'No pasa nada si al principio las manos no tocan la pared.',
          eu: 'Ez da ezer gertatzen hasieran eskuek horma ukitzen ez badute.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 0, 'upper-back': 0, 'front-delts': 0 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'childs-pose',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: "Child's pose", es: 'Postura del niño', eu: 'Haurraren jarrera' },
    description: {
      en: 'Kneeling, sit back on the heels and stretch the arms forward along the floor.',
      es: 'De rodillas, siéntate sobre los talones y estira los brazos hacia delante por el suelo.',
      eu: 'Belauniko, eseri orpoen gainean eta luzatu besoak aurrera lurrean.',
    },
    benefits: {
      en: 'A restful position that gently stretches the back and the sides of the body.',
      es: 'Una postura de descanso que estira con suavidad la espalda y los costados.',
      eu: 'Atsedenerako jarrera, bizkarra eta alboak leunki luzatzen dituena.',
    },
    risks: {
      en: 'Very low risk. Put a cushion between the hips and heels if the knees feel tight.',
      es: 'Riesgo muy bajo. Pon un cojín entre la cadera y los talones si notas tirantez en las rodillas.',
      eu: 'Arrisku oso txikia. Jarri kuxin bat aldaken eta orpoen artean belaunak tenkatuta sentitzen badituzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel with the big toes together and the knees apart.',
          es: 'Arrodíllate con los dedos gordos juntos y las rodillas separadas.',
          eu: 'Belaunikatu oin-behatz lodiak elkarrekin eta belaunak bereizita.',
        },
        {
          en: 'Sit back toward the heels, lower the chest between the thighs and walk the hands forward.',
          es: 'Siéntate hacia los talones, baja el pecho entre los muslos y camina con las manos hacia delante.',
          eu: 'Eseri orpoetarantz, jaitsi bularra izterren artera eta eraman eskuak aurrera.',
        },
        {
          en: 'Rest the forehead on the floor, relax the shoulders and breathe slowly into the back.',
          es: 'Apoya la frente en el suelo, relaja los hombros y respira despacio llevando el aire a la espalda.',
          eu: 'Jarri bekokia lurrean, lasaitu sorbaldak eta hartu arnasa poliki, airea bizkarrera eramanez.',
        },
      ],
      options: [
        {
          en: 'If the forehead does not reach, rest it on the hands.',
          es: 'Si la frente no llega, apóyala en las manos.',
          eu: 'Bekokia iristen ez bada, jarri eskuen gainean.',
        },
      ],
    },
    muscles: { lats: 0, 'lower-back': 0, glutes: 0 },
    sports: ['yoga', 'climbing', 'running'],
  },
  {
    id: 'arm-circles',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Arm circles', es: 'Círculos con los brazos', eu: 'Beso-zirkuluak' },
    description: {
      en: 'Small to large circles forward and back to warm up the shoulders.',
      es: 'Círculos de pequeños a grandes, hacia delante y atrás, para calentar los hombros.',
      eu: 'Zirkulu txikietatik handietara, aurrera eta atzera, sorbaldak berotzeko.',
    },
    benefits: {
      en: 'A quick way to warm up the shoulders before pushing, pulling or swimming.',
      es: 'Una forma rápida de calentar los hombros antes de empujar, tirar o nadar.',
      eu: 'Sorbaldak berotzeko modu azkarra bultzatu, tiratu edo igeri egin aurretik.',
    },
    risks: {
      en: 'Very low risk. Make the circles smaller if a shoulder pinches.',
      es: 'Riesgo muy bajo. Haz círculos más pequeños si notas un pinchazo en el hombro.',
      eu: 'Arrisku oso txikia. Egin zirkulu txikiagoak sorbaldan ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with the arms out to the sides.',
          es: 'De pie, con los brazos hacia los lados.',
          eu: 'Zutik, besoak alboetara.',
        },
        {
          en: 'Draw small circles forward and make them bigger little by little, until the arms pass close to the ears.',
          es: 'Dibuja círculos pequeños hacia delante y hazlos cada vez más grandes, hasta que los brazos pasen cerca de las orejas.',
          eu: 'Egin zirkulu txikiak aurrera eta handitu pixkanaka, besoak belarrien ondotik pasatu arte.',
        },
        {
          en: 'Then do the same backward.',
          es: 'Después haz lo mismo hacia atrás.',
          eu: 'Gero egin gauza bera atzera.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
        {
          en: 'Going so fast that the back moves too.',
          es: 'Ir tan rápido que se mueve también la espalda.',
          eu: 'Bizkarra ere mugitzeko bezain azkar egitea.',
        },
      ],
    },
    muscles: { 'front-delts': 0, 'side-delts': 0, 'rotator-cuff': 0 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'leg-swings',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Leg swings', es: 'Balanceos de pierna', eu: 'Hanka-kulunkak' },
    description: {
      en: 'Holding a support, swing one leg forward and back, and then from side to side.',
      es: 'Agarrado a un apoyo, balancea una pierna adelante y atrás, y después de lado a lado.',
      eu: 'Euskarri bati helduta, kulunkatu hanka bat aurrera eta atzera, eta gero alde batetik bestera.',
    },
    benefits: {
      en: 'Warms up the hips and thighs before running, jumping or kicking.',
      es: 'Calienta las caderas y los muslos antes de correr, saltar o chutar.',
      eu: 'Aldakak eta izterrak berotzen ditu korrika, jauzi edo jaurtiketak egin aurretik.',
    },
    risks: {
      en: 'Very low risk. Start small; it is a warm-up, not a test of how high you can kick.',
      es: 'Riesgo muy bajo. Empieza con poco recorrido; es un calentamiento, no una prueba de altura.',
      eu: 'Arrisku oso txikia. Hasi ibilbide txikiarekin; berotzea da, ez altuera-proba.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a wall or a rail and stand tall on one leg.',
          es: 'Agárrate a una pared o barandilla y ponte erguido sobre una pierna.',
          eu: 'Heldu horma edo eskudel bati eta jarri zuzen hanka baten gainean.',
        },
        {
          en: 'Swing the other leg forward and back, a little further each time.',
          es: 'Balancea la otra adelante y atrás, un poco más lejos cada vez.',
          eu: 'Kulunkatu bestea aurrera eta atzera, aldiro pixka bat urrunago.',
        },
        {
          en: 'Then turn to face the support and swing it across the body and out to the side.',
          es: 'Después ponte de cara al apoyo y balancéala por delante del cuerpo y hacia fuera.',
          eu: 'Gero jarri euskarriari begira eta kulunkatu gorputzaren aurretik eta kanpora.',
        },
        {
          en: 'Switch legs.',
          es: 'Cambia de pierna.',
          eu: 'Aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the back arch and round with each swing. Only the leg should move.',
          es: 'Arquear y redondear la espalda con cada balanceo. Solo debe moverse la pierna.',
          eu: 'Bizkarra kulunka bakoitzean arkuatzea eta biribiltzea. Hankak bakarrik mugitu behar du.',
        },
      ],
    },
    muscles: { 'hip-flexors': 0, hamstrings: 0, glutes: 0 },
    sports: ['running', 'basketball', 'martial-arts'],
  },
  {
    id: 'hip-circles',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Hip circles', es: 'Círculos de cadera', eu: 'Aldaka-zirkuluak' },
    description: {
      en: 'Standing on one leg, draw wide circles in the air with the other knee.',
      es: 'De pie sobre una pierna, dibuja círculos amplios en el aire con la otra rodilla.',
      eu: 'Hanka baten gainean zutik, egin zirkulu zabalak airean beste belaunarekin.',
    },
    benefits: {
      en: 'Warms up the hip in every direction before squats, running or team sports.',
      es: 'Calienta la cadera en todas las direcciones antes de hacer sentadillas, correr o jugar.',
      eu: 'Aldaka norabide guztietan berotzen du squatak, korrika edo jokoan aritu aurretik.',
    },
    risks: {
      en: 'Very low risk. Make the circle smaller if the hip pinches.',
      es: 'Riesgo muy bajo. Haz el círculo más pequeño si notas un pinchazo en la cadera.',
      eu: 'Arrisku oso txikia. Egin zirkulu txikiagoa aldakan ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a support and stand tall on one leg.',
          es: 'Agárrate a un apoyo y ponte erguido sobre una pierna.',
          eu: 'Heldu euskarri bati eta jarri zuzen hanka baten gainean.',
        },
        {
          en: 'Lift the other knee in front, open it out to the side, take it behind you and bring it back, in one slow circle.',
          es: 'Sube la otra rodilla por delante, ábrela hacia el lado, llévala atrás y vuelve, en un círculo lento.',
          eu: 'Igo beste belauna aurretik, ireki albora, eraman atzera eta itzuli, zirkulu geldo batean.',
        },
        {
          en: 'Do half the reps, then change direction, and then switch legs.',
          es: 'Haz la mitad de las repeticiones, cambia de sentido y después de pierna.',
          eu: 'Egin errepikapenen erdiak, aldatu noranzkoa eta gero hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the whole body with the leg. Keep the hips facing forward.',
          es: 'Girar todo el cuerpo con la pierna. Mantén la cadera mirando al frente.',
          eu: 'Gorputz osoa hankarekin biratzea. Mantendu aldakak aurrera begira.',
        },
      ],
    },
    muscles: { glutes: 0, 'hip-flexors': 0, adductors: 0 },
    sports: ['running', 'basketball'],
  },
  {
    id: 'standing-side-bend',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Standing side bend', es: 'Inclinación lateral de pie', eu: 'Albo-flexio zutik' },
    description: {
      en: 'Standing with one arm overhead, lean to the opposite side to stretch the side of the body.',
      es: 'De pie con un brazo arriba, inclínate hacia el lado contrario para estirar el costado.',
      eu: 'Zutik beso bat gora duzula, makurtu kontrako aldera gorputzaren alboa luzatzeko.',
    },
    benefits: {
      en: 'Stretches the side of the body, from the hip to the armpit, and makes raising the arms easier.',
      es: 'Estira el costado, de la cadera a la axila, y facilita subir los brazos.',
      eu: 'Alboa luzatzen du, aldakatik besaperaino, eta besoak igotzea errazten du.',
    },
    risks: {
      en: 'Very low risk. Rest the free hand on the hip for support if the lower back feels it.',
      es: 'Riesgo muy bajo. Apoya la mano libre en la cadera si lo notas en la zona lumbar.',
      eu: 'Arrisku oso txikia. Bermatu esku librea aldakan gerrialdean sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet hip-width apart and reach one arm up.',
          es: 'De pie, con los pies al ancho de la cadera, sube un brazo.',
          eu: 'Zutik, oinak aldaken zabaleran, igo beso bat.',
        },
        {
          en: 'Grow tall, then lean to the opposite side until you feel the stretch along the side of the body.',
          es: 'Alárgate hacia arriba e inclínate hacia el lado contrario hasta notar el estiramiento en el costado.',
          eu: 'Luzatu gora eta makurtu kontrako aldera, alboan luzaketa sentitu arte.',
        },
        {
          en: 'Hold, breathe slowly and switch sides.',
          es: 'Aguanta, respira despacio y cambia de lado.',
          eu: 'Eutsi, hartu arnasa poliki eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the chest turn toward the floor. Imagine you are between two walls.',
          es: 'Girar el pecho hacia el suelo. Imagina que estás entre dos paredes.',
          eu: 'Bularra lurrerantz biratzea. Imajinatu bi hormaren artean zaudela.',
        },
      ],
    },
    muscles: { obliques: 0, lats: 0 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'supine-twist',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Supine spinal twist',
      es: 'Torsión espinal tumbado',
      eu: 'Bizkarrezur-biraketa etzanda',
    },
    description: {
      en: 'Lying on the back, let both bent knees fall to one side and relax.',
      es: 'Tumbado boca arriba, deja caer las rodillas dobladas a un lado y relájate.',
      eu: 'Ahoz gora etzanda, utzi bi belaun tolestuak alde batera erortzen eta lasaitu.',
    },
    benefits: {
      en: 'Relaxes the lower back and the side of the hip, good for the end of a session.',
      es: 'Relaja la zona lumbar y el lateral de la cadera, ideal para terminar la sesión.',
      eu: 'Gerrialdea eta aldakaren alboa lasaitzen ditu, saioa amaitzeko ona.',
    },
    risks: {
      en: 'Very low risk. Put a cushion under the knees if they do not reach the floor.',
      es: 'Riesgo muy bajo. Pon un cojín bajo las rodillas si no llegan al suelo.',
      eu: 'Arrisku oso txikia. Jarri kuxin bat belaunen azpian lurrera iristen ez badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the arms out to the sides and the knees bent.',
          es: 'Túmbate boca arriba con los brazos abiertos y las rodillas dobladas.',
          eu: 'Etzan ahoz gora besoak zabalik eta belaunak tolestuta.',
        },
        {
          en: 'Let both knees fall slowly to one side and turn the head to the other.',
          es: 'Deja caer las dos rodillas despacio a un lado y gira la cabeza al otro.',
          eu: 'Utzi bi belaunak poliki alde batera erortzen eta biratu burua bestera.',
        },
        {
          en: 'Breathe slowly and let the weight of the legs do the work, then switch sides.',
          es: 'Respira despacio, deja que el peso de las piernas haga el trabajo y cambia de lado.',
          eu: 'Hartu arnasa poliki, utzi hanken pisuari lana egiten eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing the knees down so hard that the opposite shoulder lifts.',
          es: 'Empujar tanto las rodillas que se levanta el hombro contrario.',
          eu: 'Belaunak hainbeste bultzatzea non kontrako sorbalda altxatzen den.',
        },
      ],
    },
    muscles: { 'lower-back': 0, obliques: 0, glutes: 0 },
    sports: ['yoga', 'running'],
  },
  {
    id: 'downward-dog',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Downward dog', es: 'Perro boca abajo', eu: 'Txakurra buruz behera' },
    description: {
      en: 'On hands and feet with the hips high, make an upside-down V with the body.',
      es: 'Con manos y pies en el suelo y la cadera alta, forma una V invertida con el cuerpo.',
      eu: 'Eskuak eta oinak lurrean eta aldakak goian, egin alderantzizko V bat gorputzarekin.',
    },
    benefits: {
      en: 'Stretches the calves, the back of the thighs and the shoulders at once.',
      es: 'Estira a la vez los gemelos, la parte trasera del muslo y los hombros.',
      eu: 'Bikiak, izterren atzealdea eta sorbaldak batera luzatzen ditu.',
    },
    risks: {
      en: 'Low risk. If the wrists get tired, put the hands on a bench or step.',
      es: 'Riesgo bajo. Si se cansan las muñecas, pon las manos en un banco o escalón.',
      eu: 'Arrisku txikia. Eskumuturrak nekatzen bazaizkizu, jarri eskuak banku edo maila batean.',
    },
    instructions: {
      steps: [
        {
          en: 'From hands and knees, tuck the toes under and lift the hips up and back.',
          es: 'Desde cuadrupedia, apoya los dedos de los pies y sube la cadera hacia arriba y atrás.',
          eu: 'Lau hanketatik, bermatu oin-behatzak eta igo aldakak gora eta atzera.',
        },
        {
          en: 'Push the floor away with the hands and bring the chest toward the thighs, with the head hanging between the arms.',
          es: 'Empuja el suelo con las manos y lleva el pecho hacia los muslos, con la cabeza entre los brazos.',
          eu: 'Bultzatu lurra eskuekin eta eraman bularra izterretarantz, burua besoen artean zintzilik.',
        },
        {
          en: 'Keep the knees bent at first, then lower the heels little by little.',
          es: 'Empieza con las rodillas dobladas y baja los talones poco a poco.',
          eu: 'Hasi belaunak tolestuta eta jaitsi orpoak pixkanaka.',
        },
      ],
      mistakes: [
        {
          en: 'Straightening the legs at any cost. A long back matters more than straight legs.',
          es: 'Estirar las piernas a toda costa. Importa más tener la espalda larga.',
          eu: 'Hankak nola edo hala luzatzea. Bizkarra luze edukitzea garrantzitsuagoa da.',
        },
      ],
    },
    muscles: { hamstrings: 0, calves: 0, lats: 0, 'front-delts': 0 },
    sports: ['yoga', 'running', 'climbing'],
  },
  {
    id: 'butterfly-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Butterfly stretch', es: 'Estiramiento de mariposa', eu: 'Tximeleta-luzaketa' },
    description: {
      en: 'Sitting with the soles of the feet together, let the knees fall out to the sides.',
      es: 'Sentado con las plantas de los pies juntas, deja caer las rodillas hacia los lados.',
      eu: 'Eserita oin-zolak elkartuta, utzi belaunak alboetara erortzen.',
    },
    benefits: {
      en: 'Stretches the inner thighs, useful for squats, kicks and changes of direction.',
      es: 'Estira la cara interna de los muslos, útil para sentadillas, patadas y cambios de dirección.',
      eu: 'Izterren barrualdea luzatzen du, squatetarako, ostikoetarako eta norabide-aldaketetarako erabilgarria.',
    },
    risks: {
      en: 'Very low risk. Move the feet away from the body if the knees feel tight.',
      es: 'Riesgo muy bajo. Aleja los pies del cuerpo si notas tirantez en las rodillas.',
      eu: 'Arrisku oso txikia. Urrundu oinak gorputzetik belaunak tenkatuta sentitzen badituzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit tall, put the soles of the feet together and hold the ankles.',
          es: 'Siéntate erguido, junta las plantas de los pies y sujeta los tobillos.',
          eu: 'Eseri zuzen, elkartu oin-zolak eta heldu orkatilei.',
        },
        {
          en: 'Let the knees fall toward the floor by their own weight. Breathe and hold.',
          es: 'Deja que las rodillas caigan por su propio peso. Respira y aguanta.',
          eu: 'Utzi belaunak beren pisuz erortzen. Hartu arnasa eta eutsi.',
        },
      ],
      mistakes: [
        {
          en: 'Bouncing the knees.',
          es: 'Rebotar con las rodillas.',
          eu: 'Belaunekin errebote egitea.',
        },
        {
          en: 'Pushing the knees down with the hands.',
          es: 'Empujar las rodillas con las manos.',
          eu: 'Belaunak eskuekin bultzatzea.',
        },
      ],
      options: [
        {
          en: 'To feel it more, lean the chest forward with a long back.',
          es: 'Para notarlo más, inclina el pecho hacia delante con la espalda larga.',
          eu: 'Gehiago sentitzeko, makurtu bularra aurrera bizkarra luze duzula.',
        },
      ],
    },
    muscles: { adductors: 0, glutes: 0 },
    sports: ['basketball', 'martial-arts', 'tennis', 'yoga'],
  },
  {
    id: 'quad-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Quad stretch', es: 'Estiramiento de cuádriceps', eu: 'Koadrizeps-luzaketa' },
    description: {
      en: 'Standing on one leg, hold the other foot behind you to stretch the front of the thigh.',
      es: 'De pie sobre una pierna, sujeta el otro pie por detrás para estirar la parte delantera del muslo.',
      eu: 'Hanka baten gainean zutik, heldu beste oinari atzetik izterraren aurrealdea luzatzeko.',
    },
    benefits: {
      en: 'Loosens the front of the thigh after cycling, running or squats.',
      es: 'Suelta la parte delantera del muslo después de pedalear, correr o hacer sentadillas.',
      eu: 'Izterraren aurrealdea askatzen du pedalei eman, korrika egin edo squatak egin ondoren.',
    },
    risks: {
      en: 'Very low risk. If the knee bothers you, bring the heel less close to the glute.',
      es: 'Riesgo muy bajo. Si te molesta la rodilla, acerca menos el talón al glúteo.',
      eu: 'Arrisku oso txikia. Belaunak gogaitzen bazaitu, hurbildu orpoa gutxiago gluteora.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a wall with one hand.',
          es: 'Apoya una mano en la pared.',
          eu: 'Bermatu esku bat horman.',
        },
        {
          en: 'Bend one knee and hold that ankle behind you.',
          es: 'Dobla una rodilla y sujeta ese tobillo por detrás.',
          eu: 'Tolestu belaun bat eta heldu orkatila horri atzetik.',
        },
        {
          en: 'Keep the knees side by side, squeeze the glute and bring the heel gently toward it until you feel the front of the thigh.',
          es: 'Con las rodillas juntas, aprieta el glúteo y acerca el talón con suavidad hasta notar la parte delantera del muslo.',
          eu: 'Belaunak elkarren ondoan, estutu gluteoa eta hurbildu orpoa leunki izterraren aurrealdea sentitu arte.',
        },
        {
          en: 'Hold and switch legs.',
          es: 'Aguanta y cambia de pierna.',
          eu: 'Eutsi eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
        {
          en: 'Letting the knee drift out to the side.',
          es: 'Dejar que la rodilla se vaya hacia fuera.',
          eu: 'Belauna kanpora joaten uztea.',
        },
      ],
    },
    muscles: { quads: 0, 'hip-flexors': 0 },
    sports: ['running', 'cycling'],
  },
  {
    id: 'cross-body-shoulder-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Cross-body shoulder stretch',
      es: 'Estiramiento de hombro cruzado',
      eu: 'Sorbalda-luzaketa besoa bularretik zeharkatuz',
    },
    description: {
      en: 'Pull one arm across the chest to stretch the back of the shoulder.',
      es: 'Cruza un brazo por delante del pecho para estirar la parte trasera del hombro.',
      eu: 'Gurutzatu beso bat bularraren aurretik sorbaldaren atzealdea luzatzeko.',
    },
    benefits: {
      en: 'Loosens the back of the shoulder after throwing, swimming or pushing.',
      es: 'Suelta la parte trasera del hombro después de lanzar, nadar o empujar.',
      eu: 'Sorbaldaren atzealdea askatzen du jaurti, igeri egin edo bultzatu ondoren.',
    },
    risks: {
      en: 'Very low risk. Lower the arm a little if the front of the shoulder pinches.',
      es: 'Riesgo muy bajo. Baja un poco el brazo si notas un pinchazo delante del hombro.',
      eu: 'Arrisku oso txikia. Jaitsi besoa pixka bat sorbaldaren aurrealdean ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Bring one arm across the chest just below shoulder height.',
          es: 'Cruza un brazo por delante del pecho, justo por debajo del hombro.',
          eu: 'Gurutzatu beso bat bularraren aurretik, sorbalda baino apur bat beherago.',
        },
        {
          en: 'With the other hand, pull it gently toward you from above the elbow until you feel the back of the shoulder.',
          es: 'Con la otra mano, tira de él con suavidad por encima del codo hasta notar la parte trasera del hombro.',
          eu: 'Beste eskuarekin, ekarri leunki ukondoaren gainetik helduta, sorbaldaren atzealdea sentitu arte.',
        },
        {
          en: 'Hold, breathe and switch arms.',
          es: 'Aguanta, respira y cambia de brazo.',
          eu: 'Eutsi, hartu arnasa eta aldatu besoa.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the shoulder rise to the ear.',
          es: 'Subir el hombro hacia la oreja.',
          eu: 'Sorbalda belarrirantz igotzea.',
        },
        {
          en: 'Turning the whole body.',
          es: 'Girar todo el cuerpo.',
          eu: 'Gorputz osoa biratzea.',
        },
      ],
    },
    muscles: { 'rear-delts': 0, 'rotator-cuff': 0 },
    sports: ['swimming', 'tennis', 'padel'],
  },
  {
    id: 'wrist-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Wrist stretch', es: 'Estiramiento de muñeca', eu: 'Eskumuturreko luzaketa' },
    description: {
      en: 'On hands and knees, lean gently over the hands to stretch the wrists.',
      es: 'A cuatro patas, inclínate con suavidad sobre las manos para estirar las muñecas.',
      eu: 'Lau hanketan, makurtu leunki eskuen gainera eskumuturrak luzatzeko.',
    },
    benefits: {
      en: 'Prepares the wrists for planks, push-ups and handstands.',
      es: 'Prepara las muñecas para planchas, flexiones y pinos.',
      eu: 'Eskumuturrak prestatzen ditu oholetarako, flexioetarako eta eskuen gaineko ariketetarako.',
    },
    risks: {
      en: 'Low risk. Put little weight on the hands at first, above all with the palms facing up.',
      es: 'Riesgo bajo. Al principio carga poco peso en las manos, sobre todo con las palmas hacia arriba.',
      eu: 'Arrisku txikia. Hasieran jarri pisu gutxi eskuetan, batez ere esku-ahurrak gora dituzula.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel with the palms on the floor and the fingers pointing forward.',
          es: 'Arrodíllate con las palmas en el suelo y los dedos hacia delante.',
          eu: 'Belaunikatu esku-ahurrak lurrean eta behatzak aurrera begira.',
        },
        {
          en: 'Rock slowly forward and back with straight arms.',
          es: 'Balancéate despacio adelante y atrás con los brazos estirados.',
          eu: 'Kulunkatu poliki aurrera eta atzera besoak luzatuta.',
        },
        {
          en: 'For the other half of the time, turn the hands over so that the backs of the hands rest on the floor, fingers pointing at you, and rock very gently.',
          es: 'La otra mitad del tiempo, da la vuelta a las manos para apoyar el dorso, con los dedos hacia ti, y balancéate muy suave.',
          eu: 'Denboraren beste erdian, irauli eskuak eta bermatu esku-gainak, behatzak zuri begira, eta kulunkatu oso leun.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping all your weight onto the hands at once.',
          es: 'Cargar todo el peso en las manos de golpe.',
          eu: 'Pisu guztia kolpean eskuetan jartzea.',
        },
      ],
    },
    muscles: { wrists: 0, forearms: 0 },
    sports: ['climbing', 'yoga'],
  },
  {
    id: 'neck-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Neck stretch', es: 'Estiramiento de cuello', eu: 'Lepoko luzaketa' },
    description: {
      en: 'Slowly tilt the head to each side and turn it to look over each shoulder.',
      es: 'Inclina la cabeza despacio a cada lado y gírala para mirar por encima de cada hombro.',
      eu: 'Makurtu burua poliki alde bakoitzera eta biratu sorbalda bakoitzaren gainetik begiratzeko.',
    },
    benefits: {
      en: 'Eases a stiff neck after working at a screen or driving.',
      es: 'Alivia la rigidez del cuello tras trabajar con pantallas o conducir.',
      eu: 'Lepoko zurruntasuna arintzen du pantailekin lan egin edo gidatu ondoren.',
    },
    risks: {
      en: 'Low risk when done slowly. Stop if you feel dizzy or a tingling in the arm.',
      es: 'Riesgo bajo si se hace despacio. Para si te mareas o notas hormigueo en el brazo.',
      eu: 'Arrisku txikia poliki eginez gero. Gelditu zorabiatzen bazara edo besoan inurridura sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit or stand tall with the shoulders relaxed.',
          es: 'Sentado o de pie, erguido y con los hombros relajados.',
          eu: 'Eserita edo zutik, zuzen eta sorbaldak lasai.',
        },
        {
          en: 'Tilt one ear toward the shoulder on that side and hold for a few breaths, then do the other side.',
          es: 'Lleva una oreja hacia el hombro de ese lado, aguanta unas respiraciones y haz el otro lado.',
          eu: 'Eraman belarri bat alde horretako sorbaldarantz, eutsi arnasaldi batzuetan eta egin beste aldea.',
        },
        {
          en: 'Next, turn the chin slowly toward one shoulder, hold, and then toward the other.',
          es: 'Después gira despacio la barbilla hacia un hombro, aguanta, y hacia el otro.',
          eu: 'Gero biratu kokotsa poliki sorbalda baterantz, eutsi, eta bestera.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling the head with the hand.',
          es: 'Tirar de la cabeza con la mano.',
          eu: 'Buruari eskuarekin tiratzea.',
        },
        {
          en: 'Lifting the shoulder to meet the ear.',
          es: 'Subir el hombro hacia la oreja.',
          eu: 'Sorbalda belarrirantz igotzea.',
        },
      ],
    },
    muscles: { neck: 0, 'upper-back': 0 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'calf-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Calf stretch', es: 'Estiramiento de gemelos', eu: 'Biki-luzaketa' },
    description: {
      en: 'Leaning on a wall, press the back heel into the floor to stretch the calf.',
      es: 'Apoyado en una pared, aprieta el talón de atrás contra el suelo para estirar el gemelo.',
      eu: 'Horman bermatuta, estutu atzeko orpoa lurraren kontra bikia luzatzeko.',
    },
    benefits: {
      en: 'Loosens the calf and helps the ankle bend, good for runners and for squats.',
      es: 'Suelta el gemelo y ayuda a que el tobillo doble más, útil para correr y para la sentadilla.',
      eu: 'Bikia askatzen du eta orkatila gehiago tolesten laguntzen du, korrika egiteko eta squaterako ona.',
    },
    risks: {
      en: 'Very low risk. You should feel it in the middle of the calf; ease off if it pulls just above the heel.',
      es: 'Riesgo muy bajo. Debes notarlo en el centro del gemelo; afloja si tira justo encima del talón.',
      eu: 'Arrisku oso txikia. Bikiaren erdian sentitu behar duzu; arindu orpoaren gainean tiratzen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands on a wall and step one foot back.',
          es: 'Apoya las manos en la pared y lleva un pie atrás.',
          eu: 'Jarri eskuak horman eta eraman oin bat atzera.',
        },
        {
          en: 'Keep that leg straight, the toes pointing forward and the heel on the floor.',
          es: 'Mantén esa pierna estirada, la punta hacia delante y el talón en el suelo.',
          eu: 'Mantendu hanka hori luzatuta, oin-punta aurrera eta orpoa lurrean.',
        },
        {
          en: 'Lean toward the wall until you feel the calf stretch, hold and switch legs.',
          es: 'Inclínate hacia la pared hasta notar el gemelo, aguanta y cambia de pierna.',
          eu: 'Makurtu hormarantz bikia luzatzen sentitu arte, eutsi eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the heel lift.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
        {
          en: 'Letting the foot turn out.',
          es: 'Girar el pie hacia fuera.',
          eu: 'Oina kanpora biratzea.',
        },
      ],
      options: [
        {
          en: 'Bend the back knee slightly to reach the lower part of the calf.',
          es: 'Dobla un poco la rodilla de atrás para llegar a la parte baja.',
          eu: 'Tolestu pixka bat atzeko belauna bikiaren behealdera iristeko.',
        },
      ],
    },
    muscles: { calves: 0, hamstrings: 0 },
    sports: ['running', 'basketball', 'hiking', 'tennis', 'padel'],
  },
  {
    id: 'burpee',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Burpee', es: 'Burpee', eu: 'Burpeea' },
    description: {
      en: 'Go from standing to a push-up position on the floor and jump back up, without stopping.',
      es: 'Pasa de estar de pie a la posición de flexión en el suelo y vuelve a subir con un salto, sin parar.',
      eu: 'Zutik egotetik flexio-posiziora jaitsi eta jauzi batekin igo berriro, gelditu gabe.',
    },
    benefits: {
      en: 'Trains the whole body and raises the heart rate fast, with no equipment.',
      es: 'Entrena todo el cuerpo y sube el pulso rápido, sin material.',
      eu: 'Gorputz osoa lantzen du eta pultsua azkar igotzen du, materialik gabe.',
    },
    risks: {
      en: 'Tiring, so form slips easily. Stepping the feet back and leaving out the jump makes it much gentler.',
      es: 'Cansa mucho y es fácil perder la técnica. Llevar los pies atrás andando y quitar el salto lo hace mucho más suave.',
      eu: 'Asko nekatzen du, eta erraza da teknika galtzea. Oinak urratsez atzera eramateak eta jauzia kentzeak askoz leunagoa egiten du.',
    },
    instructions: {
      steps: [
        {
          en: 'Squat down and put the hands on the floor in front of the feet.',
          es: 'Agáchate y apoya las manos delante de los pies.',
          eu: 'Makurtu eta jarri eskuak oinen aurrean lurrean.',
        },
        {
          en: 'Jump or step the feet back until the body is straight, and do a push-up if you can.',
          es: 'Lleva los pies atrás con un salto o andando hasta que el cuerpo quede recto y haz una flexión si puedes.',
          eu: 'Eraman oinak atzera jauzi batez edo urratsez gorputza zuzen egon arte, eta egin flexio bat ahal baduzu.',
        },
        {
          en: 'Bring the feet back near the hands, stand up and finish with a small jump.',
          es: 'Vuelve con los pies cerca de las manos, levántate y termina con un salto pequeño.',
          eu: 'Itzuli oinak eskuen ondora, zutitu eta amaitu jauzi txiki batekin.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag when the feet go back.',
          es: 'Hundir la cadera al llevar los pies atrás.',
          eu: 'Aldakak hondoratzea oinak atzera joatean.',
        },
        {
          en: 'Starting so fast that you cannot keep going.',
          es: 'Empezar tan rápido que no puedas seguir.',
          eu: 'Jarraitu ezin izateko bezain azkar hastea.',
        },
      ],
    },
    muscles: { chest: 2, quads: 2, glutes: 1, abs: 1 },
    sports: ['running', 'martial-arts', 'basketball', 'surfing'],
  },
  {
    id: 'kettlebell-swing',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['kettlebell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Kettlebell swing',
      es: 'Swing con kettlebell',
      eu: 'Kettlebell kulunka',
    },
    description: {
      en: 'Swing a kettlebell between the legs and up to chest height, driving it with the hips.',
      es: 'Balancea una kettlebell entre las piernas y hasta la altura del pecho, impulsándola con la cadera.',
      eu: 'Kulunkatu kettlebell bat hanken artetik bularraren altueraraino, aldakekin bultzatuta.',
    },
    benefits: {
      en: 'Builds fast, strong hips and gets you out of breath at the same time.',
      es: 'Desarrolla una cadera fuerte y rápida, y a la vez te deja sin aliento.',
      eu: 'Aldaka indartsu eta azkarrak lantzen ditu, eta aldi berean arnasestuka uzten zaitu.',
    },
    risks: {
      en: 'Learn the Romanian deadlift first, since the movement is the same. If you feel it mostly in the lower back, use less weight and check that the hips do the work.',
      es: 'Aprende antes el peso muerto rumano, porque el movimiento es el mismo. Si lo notas sobre todo en la zona lumbar, baja el peso y comprueba que trabaja la cadera.',
      eu: 'Ikasi lehenik pisu hil errumaniarra, mugimendua bera baita. Batez ere gerrialdean sentitzen baduzu, jaitsi pisua eta egiaztatu aldakek egiten dutela lana.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the kettlebell a step in front of you.',
          es: 'Ponte de pie con la kettlebell un paso por delante.',
          eu: 'Jarri zutik kettlebella urrats bat aurrerago duzula.',
        },
        {
          en: 'Push the hips back with a flat back, hold it and swing it back between the thighs.',
          es: 'Lleva la cadera atrás con la espalda recta, agárrala y balancéala entre los muslos.',
          eu: 'Eraman aldakak atzera bizkarra zuzen, heldu eta kulunkatu izterren artera.',
        },
        {
          en: 'Stand up fast, squeezing the glutes, and let the bell float up to chest height.',
          es: 'Levántate rápido apretando los glúteos y deja que la pesa suba sola hasta el pecho.',
          eu: 'Zutitu azkar gluteoak estutuz eta utzi pisua bakarrik igotzen bularreraino.',
        },
        {
          en: 'Wait for it to fall and send the hips back again.',
          es: 'Espera a que caiga y vuelve a llevar la cadera atrás.',
          eu: 'Itxaron erortzeari eta eraman berriro aldakak atzera.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting it with the arms.',
          es: 'Subirla con los brazos.',
          eu: 'Besoekin igotzea.',
        },
        {
          en: 'Squatting instead of pushing the hips back.',
          es: 'Hacer una sentadilla en vez de llevar la cadera atrás.',
          eu: 'Squata egitea aldakak atzera eraman beharrean.',
        },
        {
          en: 'Leaning back at the top.',
          es: 'Inclinarse atrás arriba.',
          eu: 'Goian atzera makurtzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 3, 'lower-back': 2, abs: 1 },
    sports: ['running', 'martial-arts', 'football', 'rowing'],
  },
  {
    id: 'thruster',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Thruster', es: 'Thruster', eu: 'Thruster-a' },
    description: {
      en: 'Squat with a barbell on the shoulders and, as you stand up, push it overhead in one movement.',
      es: 'Haz una sentadilla con la barra en los hombros y, al subir, empújala sobre la cabeza en un solo movimiento.',
      eu: 'Egin squata barra sorbaldetan duzula eta, zutitzean, bultzatu buruaren gainera mugimendu bakarrean.',
    },
    benefits: {
      en: 'Trains legs, shoulders and lungs at the same time, so a few minutes go a long way.',
      es: 'Entrena piernas, hombros y pulmones a la vez, así que con pocos minutos cunde mucho.',
      eu: 'Hankak, sorbaldak eta birikak batera lantzen ditu; minutu gutxik asko ematen dute.',
    },
    risks: {
      en: 'Demanding, so choose a weight you can press comfortably even when tired.',
      es: 'Es exigente, así que elige un peso que puedas empujar con comodidad incluso cansado.',
      eu: 'Gogorra da; aukeratu nekatuta ere eroso bultza dezakezun pisua.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar on the front of the shoulders with the elbows in front of it and the feet at shoulder width.',
          es: 'Sujeta la barra en la parte delantera de los hombros, con los codos por delante y los pies al ancho de los hombros.',
          eu: 'Eutsi barrari sorbalden aurrealdean, ukondoak aurrerago eta oinak sorbalden zabaleran.',
        },
        {
          en: 'Squat down with the chest tall, stand up fast and use that push to send the bar overhead until the arms are straight.',
          es: 'Baja con el pecho alto, sube rápido y aprovecha ese impulso para llevar la barra sobre la cabeza hasta estirar los brazos.',
          eu: 'Jaitsi bularra goian duzula, igo azkar eta erabili bultzada hori barra buruaren gainera eramateko, besoak luzatu arte.',
        },
        {
          en: 'Lower it to the shoulders and go straight into the next one.',
          es: 'Bájala a los hombros y enlaza la siguiente.',
          eu: 'Jaitsi sorbaldetara eta lotu hurrengoa.',
        },
      ],
      mistakes: [
        {
          en: 'Pressing before the legs are straight.',
          es: 'Empujar antes de estirar las piernas.',
          eu: 'Hankak luzatu baino lehen bultzatzea.',
        },
        {
          en: 'Letting the elbows and chest drop in the squat.',
          es: 'Dejar caer codos y pecho en la sentadilla.',
          eu: 'Squatean ukondoak eta bularra erortzen uztea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, 'front-delts': 2, triceps: 2 },
    sports: ['basketball', 'swimming', 'martial-arts'],
  },
  {
    id: 'wall-ball',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['medicine-ball', 'wall'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Wall ball', es: 'Wall ball', eu: 'Wall ball-a' },
    description: {
      en: 'Squat holding a heavy ball and, as you stand up, throw it to a mark high on the wall.',
      es: 'Haz una sentadilla con un balón pesado y, al subir, lánzalo a una marca alta en la pared.',
      eu: 'Egin squata baloi astun batekin eta, zutitzean, jaurti hormako marka altu batera.',
    },
    benefits: {
      en: 'Trains legs, shoulders and lungs together with a simple rhythm.',
      es: 'Entrena piernas, hombros y pulmones a la vez con un ritmo sencillo.',
      eu: 'Hankak, sorbaldak eta birikak batera lantzen ditu, erritmo sinple batekin.',
    },
    risks: {
      en: 'Low risk. Keep your eyes on the ball and pick one light enough to catch every time.',
      es: 'Riesgo bajo. No pierdas de vista el balón y elige uno que puedas recoger siempre.',
      eu: 'Arrisku txikia. Ez kendu begirik baloiari, eta aukeratu beti hartzeko moduko pisua duena.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand an arm’s length from the wall, holding the ball at the chest with the elbows under it.',
          es: 'Colócate a un brazo de la pared con el balón en el pecho y los codos debajo.',
          eu: 'Jarri hormatik beso batera, baloia bularrean eta ukondoak azpian.',
        },
        {
          en: 'Squat down with the heels on the floor, stand up fast and throw the ball to the mark.',
          es: 'Baja con los talones en el suelo, sube rápido y lanza el balón a la marca.',
          eu: 'Jaitsi orpoak lurrean dituzula, igo azkar eta jaurti baloia markara.',
        },
        {
          en: 'Catch it with soft arms and go down into the next squat.',
          es: 'Recógelo con los brazos blandos y baja a la siguiente.',
          eu: 'Hartu besoak bigun eta jaitsi hurrengo squatera.',
        },
      ],
      mistakes: [
        {
          en: 'Standing too far from the wall.',
          es: 'Ponerse lejos de la pared.',
          eu: 'Hormatik urrun jartzea.',
        },
        {
          en: 'Throwing only with the arms.',
          es: 'Lanzar solo con los brazos.',
          eu: 'Besoekin bakarrik jaurtitzea.',
        },
        {
          en: 'Letting the chest fall forward.',
          es: 'Dejar caer el pecho hacia delante.',
          eu: 'Bularra aurrera erortzen uztea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, 'front-delts': 1, triceps: 1 },
    sports: ['basketball', 'running'],
  },
  {
    id: 'farmer-carry',
    category: 'fullBody',
    metric: 'distance',
    defaultValue: 40,
    paceSecondsPerMeter: 1,
    equipment: ['dumbbell'],
    pattern: 'carry',
    level: 1,
    name: { en: 'Farmer carry', es: 'Paseo del granjero', eu: 'Nekazariaren ibilaldia' },
    description: {
      en: 'Walk while holding a heavy weight in each hand.',
      es: 'Camina con un peso grande en cada mano.',
      eu: 'Ibili pisu astun bana esku bakoitzean duzula.',
    },
    benefits: {
      en: 'Strengthens the grip, shoulders and trunk, and makes carrying shopping or suitcases easier.',
      es: 'Fortalece el agarre, los hombros y el tronco, y hace más fácil llevar la compra o las maletas.',
      eu: 'Eskuak, sorbaldak eta enborra indartzen ditu, eta erosketak edo maletak eramatea errazten du.',
    },
    risks: {
      en: 'Low risk. Pick up and put down the weights with bent knees and a flat back, and clear the way first.',
      es: 'Riesgo bajo. Coge y deja los pesos con las rodillas dobladas y la espalda recta, y despeja antes el camino.',
      eu: 'Arrisku txikia. Hartu eta utzi pisuak belaunak tolestuta eta bizkarra zuzen, eta garbitu bidea aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand between the weights, bend the hips and knees and lift them with a flat back.',
          es: 'Colócate entre los pesos, dobla cadera y rodillas y levántalos con la espalda recta.',
          eu: 'Jarri pisuen artean, tolestu aldakak eta belaunak eta altxatu bizkarra zuzen duzula.',
        },
        {
          en: 'Walk tall, looking ahead, with short, steady steps and the shoulders away from the ears. Keep breathing.',
          es: 'Camina erguido, mirando al frente, con pasos cortos y firmes y los hombros lejos de las orejas. Sigue respirando.',
          eu: 'Ibili zuzen, aurrera begira, urrats labur eta irmoekin eta sorbaldak belarrietatik urrun. Jarraitu arnasa hartzen.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning forward.',
          es: 'Inclinarse hacia delante.',
          eu: 'Aurrera makurtzea.',
        },
        {
          en: 'Letting the weights swing.',
          es: 'Dejar que los pesos se balanceen.',
          eu: 'Pisuak kulunkatzen uztea.',
        },
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
      ],
    },
    muscles: { forearms: 4, 'upper-back': 3, abs: 2 },
    sports: ['hiking', 'climbing', 'rowing'],
  },
  {
    id: 'box-jump',
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['box'],
    pattern: 'squat',
    level: 2,
    name: {
      en: 'Box jump',
      es: 'Salto al cajón',
      eu: 'Kutxara jauzia',
    },
    description: {
      en: 'Jump with both feet onto a sturdy box and step back down.',
      es: 'Salta con los dos pies a un cajón firme y baja andando.',
      eu: 'Egin jauzi bi oinekin kutxa sendo baten gainera eta jaitsi oinez.',
    },
    benefits: {
      en: 'Trains the legs to push fast, with a softer landing than jumping on the floor.',
      es: 'Entrena las piernas para empujar rápido, con una caída más suave que al saltar en el suelo.',
      eu: 'Hankak azkar bultzatzeko lantzen ditu, lurrean jauzi egitean baino lurreratze leunagoarekin.',
    },
    risks: {
      en: 'The usual accident is scraping the shins on the edge. Choose a low box, stop when tired, and step down instead of jumping.',
      es: 'El accidente más habitual es rozarse la espinilla con el borde. Elige un cajón bajo, para al cansarte y baja andando en vez de saltar.',
      eu: 'Istripurik ohikoena bernea ertzarekin urratzea da. Aukeratu kutxa baxua, gelditu nekatzean eta jaitsi oinez, ez jauzika.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand a short step from the box with the feet at hip width.',
          es: 'Ponte a un paso corto del cajón con los pies al ancho de la cadera.',
          eu: 'Jarri kutxatik urrats labur batera, oinak aldaken zabaleran.',
        },
        {
          en: 'Bend the knees, swing the arms and jump.',
          es: 'Dobla las rodillas, balancea los brazos y salta.',
          eu: 'Tolestu belaunak, eragin besoei eta egin jauzi.',
        },
        {
          en: 'Land softly with both whole feet on the box and the knees over the toes, stand up tall and step down one foot at a time.',
          es: 'Cae suave con los dos pies enteros sobre el cajón y las rodillas sobre los pies, ponte de pie y baja de uno en uno.',
          eu: 'Lurreratu leun bi oin osoak kutxaren gainean eta belaunak oinen gainean, zutitu eta jaitsi oinez oinez.',
        },
      ],
      mistakes: [
        {
          en: 'Choosing a box so high that you land in a deep crouch.',
          es: 'Elegir un cajón tan alto que caes en cuclillas.',
          eu: 'Kukurtuta lurreratzeko bezain kutxa altua aukeratzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 2 },
    sports: ['basketball', 'running', 'skiing'],
  },
  {
    id: 'turkish-get-up',
    perSide: true,
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['kettlebell'],
    pattern: 'core',
    warmupSets: true,
    level: 3,
    name: { en: 'Turkish get-up', es: 'Levantamiento turco', eu: 'Turkiar jaikiera' },
    description: {
      en: 'From lying on your back, stand up step by step while holding a weight above you with one straight arm, then go back down.',
      es: 'Desde tumbado boca arriba, ponte de pie paso a paso con un peso en alto y el brazo estirado, y vuelve a bajar.',
      eu: 'Ahoz gora etzanda hasita, zutitu urratsez urrats pisu bat gora eutsita besoa luzatuta, eta jaitsi berriro.',
    },
    benefits: {
      en: 'Teaches the shoulder, hips and trunk to work together, and trains getting up from the floor.',
      es: 'Enseña a hombro, cadera y tronco a trabajar juntos, y entrena levantarse del suelo.',
      eu: 'Sorbaldari, aldakei eta enborrari batera lan egiten irakasten die, eta lurretik altxatzea lantzen du.',
    },
    risks: {
      en: 'It has many steps: learn it empty-handed or with a shoe balanced on the fist before you use a weight, and keep the space around you clear.',
      es: 'Tiene muchos pasos: apréndelo sin nada o con una zapatilla sobre el puño antes de usar peso, y deja libre el espacio alrededor.',
      eu: 'Urrats asko ditu: ikasi ezer gabe edo zapatila bat ukabilaren gainean duzula pisua erabili aurretik, eta utzi ingurua libre.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back, arm with the kettlebell straight up, the wrist straight and the bell resting on the back of the forearm. Bend the knee on that side and stretch the other leg out.',
          es: 'Túmbate boca arriba, con el brazo de la kettlebell estirado hacia arriba, la muñeca recta y la pesa apoyada en el dorso del antebrazo. Dobla la rodilla de ese lado y estira la otra pierna.',
          eu: 'Etzan ahoz gora, kettlebellaren besoa gora luzatuta, eskumuturra zuzen eta pisua besaurrearen atzealdean bermatuta. Tolestu alde horretako belauna eta luzatu beste hanka.',
        },
        {
          en: 'Roll up onto the free elbow, then the hand.',
          es: 'Rueda hasta el codo libre y luego la mano.',
          eu: 'Biratu ukondo libreraino eta gero eskuraino.',
        },
        {
          en: 'Lift the hips.',
          es: 'Sube la cadera.',
          eu: 'Igo aldakak.',
        },
        {
          en: 'Sweep the straight leg under you and kneel on it.',
          es: 'Pasa la pierna estirada por debajo y apoya la rodilla.',
          eu: 'Pasatu luzatutako hanka azpitik eta jarri belauna lurrean.',
        },
        {
          en: 'Stand up.',
          es: 'Ponte de pie.',
          eu: 'Zutitu.',
        },
        {
          en: 'Go back down in reverse.',
          es: 'Baja al revés.',
          eu: 'Jaitsi alderantziz.',
        },
      ],
      mistakes: [
        {
          en: 'Rushing.',
          es: 'Ir con prisa.',
          eu: 'Presaka ibiltzea.',
        },
        {
          en: 'Bending the arm.',
          es: 'Doblar el brazo.',
          eu: 'Besoa tolestea.',
        },
        {
          en: 'Taking the eyes off the weight before you are kneeling.',
          es: 'Dejar de mirar el peso antes de estar de rodillas.',
          eu: 'Belauniko egon aurretik pisuari begiratzeari uztea.',
        },
      ],
    },
    muscles: { abs: 2, obliques: 2, glutes: 2, 'rotator-cuff': 2 },
    sports: ['martial-arts', 'swimming', 'climbing', 'surfing'],
  },
  {
    id: 'incline-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bench'],
    pattern: 'h-push',
    takesWeight: false,
    level: 1,
    name: { en: 'Incline push-up', es: 'Flexión inclinada', eu: 'Flexio inklinatua' },
    description: {
      en: 'Push-up with the hands on a bench, a good way to learn the movement.',
      es: 'Flexión con las manos en un banco, una buena forma de aprender el movimiento.',
      eu: 'Flexioa eskuak banku batean jarrita, mugimendua ikasteko modu ona.',
    },
    benefits: {
      en: 'Lighter than a push-up on the floor, so you can do the whole movement well. Lower the hands little by little as you get stronger.',
      es: 'Más ligera que la flexión en el suelo, así que puedes hacer bien el recorrido completo. Baja la altura de las manos a medida que ganes fuerza.',
      eu: 'Lurreko flexioa baino arinagoa; beraz, mugimendu osoa ondo egin dezakezu. Jaitsi eskuen altuera indartu ahala.',
    },
    risks: {
      en: 'Very low risk. Check that the bench cannot slide or tip.',
      es: 'Riesgo muy bajo. Comprueba que el banco no pueda deslizarse ni volcar.',
      eu: 'Arrisku oso txikia. Egiaztatu bankua ezin dela irristatu edo irauli.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands on the bench a little wider than the shoulders and walk the feet back until the body is straight.',
          es: 'Apoya las manos en el banco algo más separadas que los hombros y lleva los pies atrás hasta que el cuerpo quede recto.',
          eu: 'Jarri eskuak bankuan sorbaldak baino pixka bat zabalago eta eraman oinak atzera gorputza zuzen egon arte.',
        },
        {
          en: 'Tighten the belly and glutes, lower the chest to the edge with the elbows pointing diagonally back, and push up.',
          es: 'Aprieta abdomen y glúteos, baja el pecho al borde con los codos en diagonal hacia atrás y empuja.',
          eu: 'Estutu sabela eta gluteoak, jaitsi bularra ertzera ukondoak diagonalean atzera begira, eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Bringing the face to the bench instead of the chest.',
          es: 'Llevar al banco la cara en vez del pecho.',
          eu: 'Bularraren ordez aurpegia bankura eramatea.',
        },
      ],
    },
    muscles: { chest: 2, triceps: 2, 'front-delts': 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'pike-push-up',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'v-push',
    level: 2,
    name: { en: 'Pike push-up', es: 'Flexión en pica', eu: 'Flexio pikuan' },
    description: {
      en: 'Push-up with the hips high in the air, so the shoulders do most of the work.',
      es: 'Flexión con la cadera alta, para que el trabajo lo hagan sobre todo los hombros.',
      eu: 'Flexioa aldakak goian dituzula, sorbaldek egin dezaten lan gehiena.',
    },
    benefits: {
      en: 'Trains the shoulders without weights and prepares you for handstand push-ups.',
      es: 'Entrena los hombros sin pesas y prepara para las flexiones haciendo el pino.',
      eu: 'Sorbaldak pisurik gabe lantzen ditu eta eskuen gaineko flexioetarako prestatzen du.',
    },
    risks: {
      en: 'Go slowly so that the head only touches the floor lightly. Put the hands on a bench to make it easier.',
      es: 'Baja despacio para que la cabeza solo roce el suelo. Pon las manos en un banco para hacerla más fácil.',
      eu: 'Jaitsi poliki, buruak lurra leunki bakarrik uki dezan. Jarri eskuak banku batean errazteko.',
    },
    instructions: {
      steps: [
        {
          en: 'From a push-up position, walk the feet in and lift the hips until the body makes an upside-down V.',
          es: 'Desde la posición de flexión, acerca los pies y sube la cadera hasta formar una V invertida.',
          eu: 'Flexio-posiziotik, hurbildu oinak eta igo aldakak alderantzizko V bat egin arte.',
        },
        {
          en: 'Bend the elbows and lower the top of the head to a point slightly in front of the hands, then push back up.',
          es: 'Dobla los codos y baja la coronilla a un punto algo por delante de las manos, y empuja.',
          eu: 'Tolestu ukondoak eta jaitsi buru-gaina eskuen aurretxoko puntu batera, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Lowering the hips, which turns it into a normal push-up.',
          es: 'Bajar la cadera, porque se convierte en una flexión normal.',
          eu: 'Aldakak jaistea, flexio arrunt bihurtzen baita.',
        },
        {
          en: 'Opening the elbows wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
      ],
    },
    muscles: { 'front-delts': 3, triceps: 2, 'upper-back': 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'handstand-hold',
    category: 'shoulders',
    metric: 'time',
    defaultValue: 30,
    equipment: ['wall'],
    pattern: 'v-push',
    level: 2,
    name: { en: 'Wall handstand', es: 'Pino en pared', eu: 'Handstand-a horman' },
    description: {
      en: 'Balance upside down on straight arms with the feet resting on a wall.',
      es: 'Mantente boca abajo con los brazos estirados y los pies apoyados en una pared.',
      eu: 'Egon buruz behera besoak luzatuta eta oinak horman bermatuta.',
    },
    benefits: {
      en: 'Builds shoulder strength and gets you used to being upside down.',
      es: 'Da fuerza a los hombros y te acostumbra a estar boca abajo.',
      eu: 'Sorbaldak indartzen ditu eta buruz behera egotera ohitzen zaitu.',
    },
    risks: {
      en: 'Clear the space around you and come down while you still have strength. Avoid it with high blood pressure or eye pressure problems unless your doctor agrees.',
      es: 'Despeja el espacio y baja cuando aún te quede fuerza. Evítalo con tensión alta o problemas de presión ocular salvo que tu médico lo apruebe.',
      eu: 'Garbitu ingurua eta jaitsi oraindik indarra duzunean. Saihestu tentsio altua edo begi-presioko arazoak badituzu, medikuak onartu ezean.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands on the floor at shoulder width, about a hand’s length from the wall, with straight arms.',
          es: 'Apoya las manos en el suelo al ancho de los hombros, a un palmo de la pared, con los brazos estirados.',
          eu: 'Jarri eskuak lurrean sorbalden zabaleran, hormatik arra betera, besoak luzatuta.',
        },
        {
          en: 'Kick one leg up and let the other follow until the heels touch the wall.',
          es: 'Lanza una pierna arriba y deja que la otra la siga hasta tocar la pared con los talones.',
          eu: 'Bota hanka bat gora eta utzi besteari jarraitzen, orpoek horma ukitu arte.',
        },
        {
          en: 'Push the floor away, squeeze the belly and glutes and look at the floor between the hands.',
          es: 'Empuja el suelo, aprieta abdomen y glúteos y mira al suelo entre las manos.',
          eu: 'Bultzatu lurra, estutu sabela eta gluteoak eta begiratu eskuen arteko lurrari.',
        },
        {
          en: 'Come down one leg at a time.',
          es: 'Baja una pierna cada vez.',
          eu: 'Jaitsi hanka bat aldiko.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the elbows.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
        {
          en: 'Arching the back like a banana.',
          es: 'Arquear la espalda como un plátano.',
          eu: 'Bizkarra platano bat bezala arkuatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 2, 'upper-back': 1, triceps: 1, abs: 1, wrists: 1 },
    sports: ['climbing', 'yoga'],
  },
  {
    id: 'triceps-dip',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['parallel-bars'],
    pattern: 'h-push',
    warmupSets: true,
    level: 2,
    name: { en: 'Triceps dip', es: 'Fondos de tríceps', eu: 'Trizeps dip-a' },
    description: {
      en: 'Holding yourself up on two parallel bars, lower and lift the body with the chest upright.',
      es: 'Sostenido en dos barras paralelas, baja y sube el cuerpo con el pecho erguido.',
      eu: 'Bi barra paraleloren gainean eutsita, jaitsi eta igo gorputza bularra zutik duzula.',
    },
    benefits: {
      en: 'One of the best triceps exercises without weights. Staying upright leaves more of the work to the arms than the chest version.',
      es: 'Uno de los mejores ejercicios de tríceps sin pesas. Al ir erguido, los brazos trabajan más que en la versión de pecho.',
      eu: 'Pisurik gabeko trizeps-ariketarik onenetakoa. Zutik egonda, besoek bularreko bertsioan baino lan gehiago egiten dute.',
    },
    risks: {
      en: 'Going very deep stretches the front of the shoulder a lot; go only as low as feels comfortable. Use a band or an assisted machine if you cannot lower slowly.',
      es: 'Bajar mucho estira bastante la parte delantera del hombro; baja solo hasta donde estés cómodo. Usa una banda o una máquina asistida si no puedes bajar despacio.',
      eu: 'Asko jaisteak sorbaldaren aurrealdea nabarmen luzatzen du; jaitsi eroso zauden arte bakarrik. Erabili banda edo makina lagundua poliki jaitsi ezin baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold yourself up with straight arms, the shoulders down and the body upright.',
          es: 'Sostente con los brazos estirados, los hombros bajos y el cuerpo erguido.',
          eu: 'Eutsi besoak luzatuta, sorbaldak behean eta gorputza zutik.',
        },
        {
          en: 'Bend the elbows straight back and lower slowly until the upper arms are about parallel to the floor, then push up until the arms are straight.',
          es: 'Dobla los codos hacia atrás y baja despacio hasta que la parte alta del brazo quede casi paralela al suelo, y empuja hasta estirar los brazos.',
          eu: 'Tolestu ukondoak atzerantz eta jaitsi poliki goiko besoak lurrarekiko ia paralelo egon arte, eta bultzatu gora besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the shoulders rise to the ears.',
          es: 'Subir los hombros hacia las orejas.',
          eu: 'Sorbaldak belarrietara igotzea.',
        },
        {
          en: 'Letting the elbows open out to the sides.',
          es: 'Abrir los codos hacia los lados.',
          eu: 'Ukondoak alboetara irekitzea.',
        },
      ],
    },
    muscles: { triceps: 4, chest: 3, 'front-delts': 2 },
    sports: ['climbing'],
  },
  {
    id: 'inverted-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    pattern: 'h-pull',
    level: 1,
    name: { en: 'Inverted row', es: 'Remo invertido', eu: 'Alderantzizko arrauna' },
    description: {
      en: 'Hang under a low bar with the heels on the floor and pull the chest up to it.',
      es: 'Cuélgate debajo de una barra baja con los talones en el suelo y sube el pecho hasta ella.',
      eu: 'Zintzilikatu barra baxu baten azpian orpoak lurrean dituzula eta igo bularra barrara.',
    },
    benefits: {
      en: 'Strengthens the back and arms and prepares you for pull-ups. The more upright you stand, the easier it is.',
      es: 'Fortalece la espalda y los brazos y prepara para las dominadas. Cuanto más erguido estés, más fácil es.',
      eu: 'Bizkarra eta besoak indartzen ditu eta dominadetarako prestatzen du. Zenbat eta zutago egon, orduan eta errazagoa da.',
    },
    risks: {
      en: 'Very low risk. Make sure the bar is fixed and cannot roll.',
      es: 'Riesgo muy bajo. Asegúrate de que la barra está fija y no puede rodar.',
      eu: 'Arrisku oso txikia. Ziurtatu barra finko dagoela eta ezin duela biratu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie under the bar, hold it a little wider than the shoulders and make a straight line from head to heels, arms straight.',
          es: 'Túmbate bajo la barra, agárrala algo más ancho que los hombros y forma una línea recta de la cabeza a los talones, con los brazos estirados.',
          eu: 'Etzan barraren azpian, heldu sorbaldak baino pixka bat zabalago eta egin lerro zuzena burutik orpoetara, besoak luzatuta.',
        },
        {
          en: 'Pull the chest to the bar, squeezing the shoulder blades, and lower slowly.',
          es: 'Lleva el pecho a la barra juntando las escápulas y baja despacio.',
          eu: 'Eraman bularra barrara omoplatoak elkartuz eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Pulling only halfway.',
          es: 'Subir solo a medias.',
          eu: 'Erdiraino bakarrik igotzea.',
        },
      ],
      options: [
        {
          en: 'Bend the knees or raise the bar to make it easier.',
          es: 'Dobla las rodillas o sube la barra para hacerlo más fácil.',
          eu: 'Tolestu belaunak edo igo barra errazteko.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 2, biceps: 2, 'rear-delts': 2 },
    sports: ['rowing', 'climbing', 'surfing'],
  },
  {
    id: 'muscle-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 3,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    level: 3,
    name: { en: 'Muscle-up', es: 'Muscle-up', eu: 'Muscle-up' },
    description: {
      en: 'Pull yourself up fast enough to get the chest over the bar, then push until the arms are straight.',
      es: 'Sube tirando tan rápido que el pecho pase por encima de la barra y empuja hasta estirar los brazos.',
      eu: 'Igo tiraka bularra barraren gainetik pasatzeko bezain azkar, eta bultzatu besoak luzatu arte.',
    },
    benefits: {
      en: 'Joins pulling and pushing strength in one movement and rewards good technique.',
      es: 'Une fuerza de tirón y de empuje en un solo movimiento y premia la buena técnica.',
      eu: 'Tiratzeko eta bultzatzeko indarra mugimendu bakarrean lotzen ditu eta teknika ona saritzen du.',
    },
    risks: {
      en: 'Tough on the elbows and shoulders. Wait until you can do about 8 to 10 clean pull-ups and dips, and practice with a band first.',
      es: 'Exige mucho a codos y hombros. Espera a poder hacer unas 8 o 10 dominadas y fondos limpios, y practica antes con una banda.',
      eu: 'Ukondoei eta sorbaldei asko eskatzen die. Itxaron 8-10 dominada eta fondo garbi egin arte, eta praktikatu lehenik banda batekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang from the bar with the thumbs over it.',
          es: 'Cuélgate con los pulgares por encima de la barra.',
          eu: 'Zintzilikatu erpuruak barraren gainetik dituzula.',
        },
        {
          en: 'Swing the body very slightly forward, then pull hard toward the lower chest.',
          es: 'Adelanta muy poco el cuerpo y tira fuerte hacia la parte baja del pecho.',
          eu: 'Eraman gorputza oso gutxi aurrera eta tira gogor bularraren behealderantz.',
        },
        {
          en: 'When the bar is at chest height, throw the chest over it and turn the wrists on top.',
          es: 'Cuando la barra esté a la altura del pecho, pasa el pecho por encima y gira las muñecas.',
          eu: 'Barra bularraren parean dagoenean, pasatu bularra haren gainetik eta biratu eskumuturrak.',
        },
        {
          en: 'Push until the arms are straight and lower slowly.',
          es: 'Empuja hasta estirar los brazos y baja despacio.',
          eu: 'Bultzatu besoak luzatu arte eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling straight up instead of slightly around the bar.',
          es: 'Tirar recto en vez de rodear un poco la barra.',
          eu: 'Zuzen gora tiratzea barra pixka bat inguratu beharrean.',
        },
        {
          en: 'Getting one elbow over before the other.',
          es: 'Pasar un codo antes que el otro.',
          eu: 'Ukondo bat bestea baino lehen pasatzea.',
        },
      ],
    },
    muscles: { lats: 4, 'upper-back': 3, chest: 2, triceps: 2, biceps: 2, forearms: 2, abs: 1 },
    sports: ['climbing'],
  },
  {
    id: 'front-lever',
    category: 'core',
    metric: 'time',
    defaultValue: 10,
    equipment: ['pull-up-bar'],
    pattern: 'core',
    level: 3,
    name: { en: 'Front lever', es: 'Front lever', eu: 'Front lever' },
    description: {
      en: 'Hang from a bar and hold the whole body straight and level with the floor.',
      es: 'Cuélgate de una barra y mantén todo el cuerpo recto y en horizontal.',
      eu: 'Zintzilikatu barra batetik eta mantendu gorputz osoa zuzen eta horizontal.',
    },
    benefits: {
      en: 'Builds very strong back and belly muscles that keep the body rigid.',
      es: 'Desarrolla una espalda y un abdomen muy fuertes, capaces de mantener el cuerpo rígido.',
      eu: 'Gorputza zurrun eusteko gai diren bizkar eta sabel oso indartsuak lantzen ditu.',
    },
    risks: {
      en: 'The elbows and shoulders need months to adapt. Start with the knees tucked to the chest and stretch the legs out only when that feels solid.',
      es: 'Codos y hombros necesitan meses para adaptarse. Empieza con las rodillas al pecho y estira las piernas solo cuando lo domines.',
      eu: 'Ukondoek eta sorbaldek hilabeteak behar dituzte egokitzeko. Hasi belaunak bularrean bilduta eta luzatu hankak hori menderatzean bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang with straight arms and tighten the whole body.',
          es: 'Cuélgate con los brazos estirados y tensa todo el cuerpo.',
          eu: 'Zintzilikatu besoak luzatuta eta tenkatu gorputz osoa.',
        },
        {
          en: 'Push the bar down toward the hips with straight arms while the legs and hips rise together, until the body is level. Hold and lower slowly.',
          es: 'Empuja la barra hacia la cadera con los brazos rectos mientras suben juntas piernas y cadera, hasta quedar en horizontal. Aguanta y baja despacio.',
          eu: 'Bultzatu barra aldaketarantz besoak zuzen dituzula, hankak eta aldakak batera igotzen diren bitartean, horizontal egon arte. Eutsi eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the elbows.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'To make it easier, keep one or both knees tucked to the chest.',
          es: 'Para hacerlo más fácil, lleva una o las dos rodillas al pecho.',
          eu: 'Errazteko, bildu belaun bat edo biak bularrera.',
        },
      ],
    },
    muscles: { abs: 4, lats: 4, 'upper-back': 2, 'lower-back': 1, glutes: 1 },
    sports: ['climbing'],
  },
  {
    id: 'l-sit',
    category: 'core',
    metric: 'time',
    defaultValue: 20,
    equipment: ['parallel-bars'],
    pattern: 'core',
    level: 2,
    name: { en: 'L-sit', es: 'L-sit', eu: 'L-sit' },
    description: {
      en: 'Hold yourself up on two bars with the legs straight out in front, making an L.',
      es: 'Sostente en dos barras con las piernas estiradas al frente, formando una L.',
      eu: 'Eutsi gorputzari bi barraren gainean, hankak aurrera luzatuta, L bat eginez.',
    },
    benefits: {
      en: 'Works the belly, the front of the hips and the triceps at the same time.',
      es: 'Trabaja a la vez el abdomen, la parte delantera de la cadera y el tríceps.',
      eu: 'Sabela, aldaken aurrealdea eta trizepsa batera lantzen ditu.',
    },
    risks: {
      en: 'Low risk. Cramps at the front of the thighs are normal at first; hold for less time.',
      es: 'Riesgo bajo. Al principio son normales los calambres en la parte delantera del muslo; aguanta menos tiempo.',
      eu: 'Arrisku txikia. Hasieran normalak dira izterren aurrealdeko karranpak; eutsi denbora gutxiagoz.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold yourself up with straight arms and push the shoulders down away from the ears.',
          es: 'Sostente con los brazos estirados y empuja los hombros hacia abajo, lejos de las orejas.',
          eu: 'Eutsi besoak luzatuta eta bultzatu sorbaldak behera, belarrietatik urrun.',
        },
        {
          en: 'Lift the straight legs until they are level with the hips and hold while breathing.',
          es: 'Sube las piernas estiradas hasta la altura de la cadera y aguanta respirando.',
          eu: 'Igo hankak luzatuta aldaken altueraraino eta eutsi arnasa hartuz.',
        },
      ],
      mistakes: [
        {
          en: 'Sinking between the shoulders.',
          es: 'Hundirse entre los hombros.',
          eu: 'Sorbalden artean hondoratzea.',
        },
        {
          en: 'Bending the elbows.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
      ],
      options: [
        {
          en: 'To make it easier, bend the knees or stretch only one leg.',
          es: 'Para hacerlo más fácil, dobla las rodillas o estira solo una pierna.',
          eu: 'Errazteko, tolestu belaunak edo luzatu hanka bakarra.',
        },
      ],
    },
    muscles: { abs: 3, 'hip-flexors': 3, triceps: 2, quads: 2 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'hanging-knee-raise',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Hanging knee raise',
      es: 'Elevación de rodillas colgado',
      eu: 'Zintzilik belaunak altxatzea',
    },
    description: {
      en: 'Hanging from a bar, lift the bent knees toward the chest.',
      es: 'Colgado de una barra, sube las rodillas dobladas hacia el pecho.',
      eu: 'Barra batetik zintzilik, igo belaun tolestuak bularrerantz.',
    },
    benefits: {
      en: 'Trains the abs and the grip, and prepares you for the straight-leg version.',
      es: 'Entrena el abdomen y el agarre, y prepara para la versión con piernas estiradas.',
      eu: 'Sabelaldea eta heltze-indarra lantzen ditu, eta hanka luzatuekiko bertsiorako prestatzen du.',
    },
    risks: {
      en: 'Very low risk. Step down when the grip gets tired.',
      es: 'Riesgo muy bajo. Baja cuando se te canse el agarre.',
      eu: 'Arrisku oso txikia. Jaitsi eskuak nekatzen zaizkizunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang with straight arms and the shoulders away from the ears.',
          es: 'Cuélgate con los brazos estirados y los hombros lejos de las orejas.',
          eu: 'Zintzilikatu besoak luzatuta eta sorbaldak belarrietatik urrun.',
        },
        {
          en: 'Bring the knees up toward the chest and curl the hips forward at the top, pause and lower slowly.',
          es: 'Sube las rodillas hacia el pecho y enrolla la pelvis hacia delante arriba, haz una pausa y baja despacio.',
          eu: 'Igo belaunak bularrerantz eta bildu pelbisa aurrerantz goian, egin pausa eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
        {
          en: 'Stopping when the thighs are level without curling the hips, which leaves the abs with little to do.',
          es: 'Parar con los muslos horizontales sin enrollar la pelvis, porque el abdomen apenas trabaja.',
          eu: 'Izterrak horizontal daudenean gelditzea pelbisa bildu gabe, sabelak ia lanik egiten ez baitu.',
        },
      ],
    },
    muscles: { abs: 3, 'hip-flexors': 3, forearms: 1 },
    sports: ['climbing'],
  },
  {
    id: 'hollow-body-rock',
    category: 'core',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'core',
    level: 2,
    name: { en: 'Hollow body rock', es: 'Balanceo hollow', eu: 'Hollow kulunka' },
    description: {
      en: 'Lying on the back with the body in a shallow bowl shape, rock back and forth.',
      es: 'Tumbado boca arriba con el cuerpo en forma de cuenco, balancéate adelante y atrás.',
      eu: 'Ahoz gora etzanda gorputza ontzi baten forman duzula, kulunkatu aurrera eta atzera.',
    },
    benefits: {
      en: 'Teaches the belly to keep the body in one solid piece while it moves.',
      es: 'Enseña al abdomen a mantener el cuerpo en una sola pieza mientras se mueve.',
      eu: 'Sabelari gorputza mugitzen den bitartean pieza bakarrean eusten irakasten dio.',
    },
    risks: {
      en: 'Low risk. Use a mat, and go back to the still hold if the lower back lifts and thumps on the floor.',
      es: 'Riesgo bajo. Usa una esterilla y vuelve a la versión sin balanceo si la zona lumbar se despega y golpea el suelo.',
      eu: 'Arrisku txikia. Erabili esterilla bat, eta itzuli kulunkarik gabeko bertsiora gerrialdea altxatu eta lurra jotzen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back, press the lower back into the floor and lift the shoulders and straight legs a little.',
          es: 'Túmbate boca arriba, pega la zona lumbar al suelo y sube un poco los hombros y las piernas estiradas.',
          eu: 'Etzan ahoz gora, itsatsi gerrialdea lurrera eta igo pixka bat sorbaldak eta hankak luzatuta.',
        },
        {
          en: 'Keep that shape and rock gently from the shoulders to the hips and back.',
          es: 'Sin perder la forma, balancéate suave de los hombros a la cadera y vuelve.',
          eu: 'Forma galdu gabe, kulunkatu leunki sorbaldetatik aldaketara eta itzuli.',
        },
      ],
      mistakes: [
        {
          en: 'Kicking the legs or throwing the arms to get the movement. The body should not change shape.',
          es: 'Patalear y lanzar los brazos para moverte. El cuerpo no debe cambiar de forma.',
          eu: 'Hankekin edo besoekin bultzada hartzea. Gorputzak ez du formaz aldatu behar.',
        },
      ],
      options: [
        {
          en: 'Bend the knees to make it easier.',
          es: 'Dobla las rodillas para hacerlo más fácil.',
          eu: 'Tolestu belaunak errazteko.',
        },
      ],
    },
    muscles: { abs: 3, 'hip-flexors': 2, quads: 1 },
    sports: ['swimming', 'climbing', 'martial-arts'],
  },
  {
    id: 'air-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Bodyweight squat',
      es: 'Sentadilla con peso corporal',
      eu: 'Gorputz-pisuko squata',
    },
    description: {
      en: 'Sit down as if onto a chair and stand back up, with no weight.',
      es: 'Baja como si fueras a sentarte en una silla y vuelve a subir, sin peso.',
      eu: 'Jaitsi aulki batean eseriko bazina bezala eta igo berriro, pisurik gabe.',
    },
    benefits: {
      en: 'The base for every other squat. Strengthens the thighs and glutes and warms up the legs.',
      es: 'La base de todas las sentadillas. Fortalece muslos y glúteos y calienta las piernas.',
      eu: 'Squat guztien oinarria. Izterrak eta gluteoak indartzen ditu eta hankak berotzen ditu.',
    },
    risks: {
      en: 'Very low risk. If the knees ache, go less deep or sit down to a chair.',
      es: 'Riesgo muy bajo. Si te molestan las rodillas, baja menos o siéntate en una silla.',
      eu: 'Arrisku oso txikia. Belaunek gogaitzen bazaituzte, jaitsi gutxiago edo eseri aulki batean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet at shoulder width and the toes slightly out.',
          es: 'Pies al ancho de los hombros y puntas algo hacia fuera.',
          eu: 'Oinak sorbalden zabaleran eta behatz-puntak pixka bat kanpora.',
        },
        {
          en: 'Send the hips back and down, with the arms in front for balance and the chest up, until the thighs are about level. It is fine if the knees go past the toes.',
          es: 'Lleva la cadera atrás y abajo, con los brazos delante para equilibrarte y el pecho alto, hasta que los muslos queden casi horizontales. No pasa nada si las rodillas sobrepasan los dedos.',
          eu: 'Eraman aldakak atzera eta behera, besoak aurrean orekarako eta bularra goian, izterrak ia horizontal egon arte. Ez da ezer gertatzen belaunek behatzak gainditzen badituzte.',
        },
        {
          en: 'Push through the whole foot to stand.',
          es: 'Empuja con todo el pie para subir.',
          eu: 'Bultzatu oin osoarekin igotzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the heels.',
          es: 'Levantar los talones.',
          eu: 'Orpoak altxatzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, hamstrings: 1 },
    sports: [
      'running',
      'skiing',
      'surfing',
      'rowing',
      'football',
      'cycling',
      'hiking',
      'tennis',
      'martial-arts',
      'padel',
    ],
  },
  {
    id: 'pistol-squat',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'lunge',
    level: 3,
    name: { en: 'Pistol squat', es: 'Sentadilla pistola', eu: 'Pistol squata' },
    description: {
      en: 'Squat all the way down on one leg with the other held straight in front.',
      es: 'Baja del todo sobre una pierna con la otra estirada al frente.',
      eu: 'Jaitsi guztiz hanka baten gainean, bestea aurrera luzatuta duzula.',
    },
    benefits: {
      en: 'Builds very strong legs and good balance without any weight.',
      es: 'Desarrolla piernas muy fuertes y buen equilibrio sin nada de peso.',
      eu: 'Hanka oso indartsuak eta oreka ona lantzen ditu, inolako pisurik gabe.',
    },
    risks: {
      en: 'Demanding for the knee and the ankle. Build up by sitting to a bench or box on one leg, and make it lower over time.',
      es: 'Exige mucho a la rodilla y al tobillo. Llega poco a poco sentándote en un banco o cajón con una pierna, cada vez más bajo.',
      eu: 'Belaunari eta orkatilari asko eskatzen die. Iritsi pixkanaka, banku edo kutxa batean hanka bakarrarekin eseriz, gero eta baxuago.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg with the other straight in front and the arms forward for balance.',
          es: 'Ponte sobre una pierna, con la otra estirada al frente y los brazos hacia delante para equilibrarte.',
          eu: 'Jarri hanka baten gainean, bestea aurrera luzatuta eta besoak aurrera orekarako.',
        },
        {
          en: 'Sit back and down slowly, keeping the whole foot on the floor and the knee over the toes, then push up.',
          es: 'Baja despacio con todo el pie en el suelo y la rodilla sobre los dedos, y empuja para subir.',
          eu: 'Jaitsi poliki oin osoa lurrean eta belauna behatzen gainean duzula, eta bultzatu igotzeko.',
        },
        {
          en: 'Finish the reps and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the heel.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
        {
          en: 'Dropping the last part.',
          es: 'Dejarse caer al final.',
          eu: 'Amaieran erortzen uztea.',
        },
        {
          en: 'Letting the knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Hold a door frame to make it easier.',
          es: 'Agárrate al marco de una puerta para hacerlo más fácil.',
          eu: 'Heldu ate-markoari errazteko.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1, abs: 1 },
    sports: ['skiing', 'martial-arts'],
  },
  {
    id: 'glute-bridge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'hinge',
    level: 1,
    name: { en: 'Glute bridge', es: 'Puente de glúteo', eu: 'Gluteo-zubia' },
    description: {
      en: 'Lying on the back with the knees bent, lift the hips until the body is straight.',
      es: 'Tumbado boca arriba con las rodillas dobladas, sube la cadera hasta que el cuerpo quede recto.',
      eu: 'Ahoz gora etzanda belaunak tolestuta, igo aldakak gorputza zuzen egon arte.',
    },
    benefits: {
      en: 'A gentle way to start strengthening the glutes, and a good warm-up for the legs.',
      es: 'Una forma suave de empezar a fortalecer los glúteos y un buen calentamiento para las piernas.',
      eu: 'Gluteoak indartzen hasteko modu leuna, eta hankentzako berotze ona.',
    },
    risks: {
      en: 'Very low risk. If the back of the thighs cramps, bring the feet closer to the hips.',
      es: 'Riesgo muy bajo. Si te dan calambres detrás del muslo, acerca los pies a la cadera.',
      eu: 'Arrisku oso txikia. Izterren atzealdean karranpak izanez gero, hurbildu oinak aldaketara.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the knees bent and the feet flat, close to the hips.',
          es: 'Túmbate boca arriba con las rodillas dobladas y los pies planos cerca de la cadera.',
          eu: 'Etzan ahoz gora belaunak tolestuta eta oinak lau, aldaketatik gertu.',
        },
        {
          en: 'Tighten the belly, push through the heels and lift the hips until knees, hips and shoulders make a line.',
          es: 'Aprieta el abdomen, empuja con los talones y sube la cadera hasta que rodillas, cadera y hombros formen una línea.',
          eu: 'Estutu sabela, bultzatu orpoekin eta igo aldakak belaunek, aldakek eta sorbaldek lerroa egin arte.',
        },
        {
          en: 'Squeeze the glutes for a second and lower slowly.',
          es: 'Aprieta los glúteos un segundo y baja despacio.',
          eu: 'Estutu gluteoak segundo batez eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing the hips so high that the lower back arches.',
          es: 'Subir tanto que se arquea la zona lumbar.',
          eu: 'Hainbeste igotzea non gerrialdea arkuatzen den.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, rest a dumbbell on the hips over a towel and hold it with both hands.',
          es: 'Cuando te resulte fácil, apoya una mancuerna en la cadera sobre una toalla y sujétala con las dos manos.',
          eu: 'Erraza egiten zaizunean, jarri mankuerna bat aldaken gainean, toalla batekin, eta eutsi bi eskuekin.',
        },
      ],
    },
    muscles: { glutes: 2, hamstrings: 1, 'lower-back': 1 },
    sports: ['running', 'cycling', 'rowing', 'hiking', 'martial-arts'],
  },
  {
    id: 'wall-sit',
    category: 'legs',
    metric: 'time',
    defaultValue: 60,
    equipment: ['wall'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Wall sit',
      es: 'Sentadilla isométrica en pared',
      eu: 'Squat isometrikoa horman',
    },
    description: {
      en: 'Lean the back on a wall and hold a sitting position without a chair.',
      es: 'Apoya la espalda en una pared y aguanta sentado sin silla.',
      eu: 'Bermatu bizkarra horman eta eutsi aulkirik gabe eserita.',
    },
    benefits: {
      en: 'Trains the thighs to work for longer, as in skiing or long descents.',
      es: 'Entrena los muslos para aguantar más tiempo, como al esquiar o en bajadas largas.',
      eu: 'Izterrak denbora luzeagoz eusteko lantzen ditu, eskian edo jaitsiera luzeetan bezala.',
    },
    risks: {
      en: 'Very low risk; the burning in the thighs is normal. Sit higher if the knees hurt.',
      es: 'Riesgo muy bajo; el ardor en los muslos es normal. Siéntate más alto si te duelen las rodillas.',
      eu: 'Arrisku oso txikia; izterretako erredura normala da. Eseri gorago belaunek min ematen badizute.',
    },
    instructions: {
      steps: [
        {
          en: 'Lean on the wall, walk the feet forward and slide down until the thighs are level and the knees are above the ankles.',
          es: 'Apóyate en la pared, adelanta los pies y deslízate hasta que los muslos queden horizontales y las rodillas sobre los tobillos.',
          eu: 'Bermatu horman, eraman oinak aurrera eta irristatu behera izterrak horizontal eta belaunak orkatilen gainean egon arte.',
        },
        {
          en: 'Keep the back flat on the wall and breathe. Slide up to finish.',
          es: 'Mantén la espalda pegada y respira. Sube deslizándote para terminar.',
          eu: 'Mantendu bizkarra itsatsita eta hartu arnasa. Igo irristatuz amaitzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing on the thighs with the hands.',
          es: 'Apoyar las manos en los muslos.',
          eu: 'Eskuak izterretan bermatzea.',
        },
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 1, adductors: 1 },
    sports: ['skiing', 'basketball'],
  },
  {
    id: 'band-pull-apart',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Band pull-apart', es: 'Apertura con banda', eu: 'Irekitzeak bandarekin' },
    description: {
      en: 'Hold a band in front of you and stretch it by opening the arms out to the sides.',
      es: 'Sujeta una banda delante de ti y estírala abriendo los brazos hacia los lados.',
      eu: 'Eutsi banda bati aurrean eta luzatu besoak alboetara irekiz.',
    },
    benefits: {
      en: 'An easy warm-up for the back of the shoulders and the upper back that you can do anywhere.',
      es: 'Un calentamiento fácil para la parte trasera de los hombros y la espalda alta, en cualquier sitio.',
      eu: 'Sorbalden atzealderako eta goiko bizkarrerako berotze erraza, edonon egiteko modukoa.',
    },
    risks: {
      en: 'Very low risk. Check the band for small tears first.',
      es: 'Riesgo muy bajo. Revisa antes que la banda no tenga cortes.',
      eu: 'Arrisku oso txikia. Begiratu lehenik bandak urraturik ez duela.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the band in front of you at shoulder height, hands at shoulder width and arms almost straight.',
          es: 'Sujeta la banda delante a la altura de los hombros, con las manos a su ancho y los brazos casi estirados.',
          eu: 'Eutsi bandari aurrean sorbalden altueran, eskuak haien zabaleran eta besoak ia luzatuta.',
        },
        {
          en: 'Open the arms until the band touches the chest, squeeze the shoulder blades and return slowly.',
          es: 'Abre los brazos hasta que la banda toque el pecho, junta las escápulas y vuelve despacio.',
          eu: 'Ireki besoak bandak bularra ukitu arte, elkartu omoplatoak eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
        {
          en: 'Leaning back.',
          es: 'Inclinarse atrás.',
          eu: 'Atzera makurtzea.',
        },
      ],
      options: [
        {
          en: 'Move the hands further apart on the band to make it easier.',
          es: 'Separa más las manos en la banda para hacerlo más fácil.',
          eu: 'Bereizi gehiago eskuak bandan errazteko.',
        },
      ],
    },
    muscles: { 'rear-delts': 2, 'upper-back': 2, 'rotator-cuff': 1 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'external-rotation',
    perSide: true,
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'External rotation', es: 'Rotación externa', eu: 'Kanpo-biraketa' },
    description: {
      en: 'With the elbow at your side, turn the forearm outward against a band.',
      es: 'Con el codo pegado al cuerpo, gira el antebrazo hacia fuera contra una banda.',
      eu: 'Ukondoa gorputzaren ondoan duzula, biratu besaurrea kanpora banda baten kontra.',
    },
    benefits: {
      en: 'Strengthens the small muscles that hold the shoulder in place, useful for throwing, swimming and pressing.',
      es: 'Fortalece los músculos pequeños que sujetan el hombro en su sitio, útil para lanzar, nadar y empujar.',
      eu: 'Sorbalda bere lekuan eusten duten muskulu txikiak indartzen ditu, jaurtitzeko, igeri egiteko eta bultzatzeko erabilgarria.',
    },
    risks: {
      en: 'Very low risk. Use a light band; you should feel it at the back of the shoulder, not in the neck.',
      es: 'Riesgo muy bajo. Usa una banda ligera; debes notarlo detrás del hombro, no en el cuello.',
      eu: 'Arrisku oso txikia. Erabili banda arina; sorbaldaren atzealdean sentitu behar duzu, ez lepoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band at elbow height and stand side-on, holding it with the hand furthest from the anchor.',
          es: 'Fija la banda a la altura del codo y ponte de lado, cogiéndola con la mano más alejada del anclaje.',
          eu: 'Finkatu banda ukondoaren altueran eta jarri alboz, ainguratik urrunen dagoen eskuarekin helduta.',
        },
        {
          en: 'Bend the elbow to 90 degrees and keep it against the ribs.',
          es: 'Dobla el codo 90 grados y mantenlo contra las costillas.',
          eu: 'Tolestu ukondoa 90 gradu eta mantendu saihetsen kontra.',
        },
        {
          en: 'Turn the forearm out as far as is comfortable and return slowly.',
          es: 'Gira el antebrazo hacia fuera hasta donde estés cómodo y vuelve despacio.',
          eu: 'Biratu besaurrea kanpora eroso zauden arte eta itzuli poliki.',
        },
        {
          en: 'Finish the reps and switch arms.',
          es: 'Termina y cambia de brazo.',
          eu: 'Amaitu eta aldatu besoa.',
        },
      ],
      mistakes: [
        {
          en: 'Moving the elbow away from the body.',
          es: 'Separar el codo del cuerpo.',
          eu: 'Ukondoa gorputzetik urruntzea.',
        },
        {
          en: 'Turning the trunk.',
          es: 'Girar el tronco.',
          eu: 'Enborra biratzea.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 4, 'rear-delts': 1, 'upper-back': 1 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'y-t-w-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'isolation',
    warmupSets: false,
    level: 1,
    name: { en: 'Y-T-W raise', es: 'Elevaciones Y-T-W', eu: 'Y-T-W jasotzeak' },
    description: {
      en: 'Lying face down, lift the arms in the shape of a Y, then a T and then a W.',
      es: 'Tumbado boca abajo, sube los brazos en forma de Y, después de T y después de W.',
      eu: 'Ahoz behera etzanda, igo besoak Y forman, gero T forman eta gero W forman.',
    },
    benefits: {
      en: 'Strengthens the middle of the back and the back of the shoulders from several angles, which helps you stand and lift the arms better.',
      es: 'Fortalece el centro de la espalda y la parte trasera de los hombros desde varios ángulos, lo que ayuda a la postura y a subir los brazos.',
      eu: 'Bizkarraren erdialdea eta sorbalden atzealdea hainbat angelutatik indartzen ditu, eta jarrera hobetzen eta besoak igotzen laguntzen du.',
    },
    risks: {
      en: 'Very low risk. Do it with empty hands or the lightest dumbbells.',
      es: 'Riesgo muy bajo. Hazlo sin peso o con las mancuernas más ligeras.',
      eu: 'Arrisku oso txikia. Egin pisurik gabe edo mankuernarik arinenekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with a light dumbbell in each hand, or no weight to start with, the forehead near the floor and the thumbs pointing up.',
          es: 'Túmbate boca abajo con una mancuerna ligera en cada mano, o sin peso para empezar, la frente cerca del suelo y los pulgares hacia arriba.',
          eu: 'Etzan ahoz behera mankuerna arin bat esku bakoitzean duzula, edo pisurik gabe hasteko, bekokia lurretik gertu eta erpuruak gora.',
        },
        {
          en: 'Lift the arms diagonally overhead to make a Y and lower them.',
          es: 'Sube los brazos en diagonal por encima de la cabeza formando una Y y bájalos.',
          eu: 'Igo besoak diagonalean burutik gora Y bat eginez, eta jaitsi.',
        },
        {
          en: 'Lift them straight out to the sides for a T and lower them.',
          es: 'Súbelos hacia los lados en T y bájalos.',
          eu: 'Igo alboetara T bat eginez, eta jaitsi.',
        },
        {
          en: 'Bend the elbows and squeeze the shoulder blades for a W, and lower them. That is one rep.',
          es: 'Dobla los codos y junta las escápulas en W, y bájalos. Eso es una repetición.',
          eu: 'Tolestu ukondoak eta elkartu omoplatoak W bat eginez, eta jaitsi. Hori errepikapen bat da.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging toward the ears.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak belarrietarantz igotzea.',
        },
        {
          en: 'Lifting the chest instead of the arms.',
          es: 'Subir el pecho en vez de los brazos.',
          eu: 'Besoen ordez bularra altxatzea.',
        },
      ],
    },
    muscles: { 'rear-delts': 2, 'upper-back': 2, 'rotator-cuff': 2 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
  {
    id: 'bottoms-up-carry',
    perSide: true,
    category: 'shoulders',
    metric: 'distance',
    defaultValue: 20,
    paceSecondsPerMeter: 1,
    equipment: ['kettlebell'],
    pattern: 'carry',
    warmupSets: false,
    level: 2,
    name: {
      en: 'Bottoms-up carry',
      es: 'Paseo con pesa invertida',
      eu: 'Pisu alderantzikatuarekin ibiltzea',
    },
    description: {
      en: 'Walk while holding a kettlebell upside down, with the round part above the fist.',
      es: 'Camina sujetando una kettlebell del revés, con la bola por encima del puño.',
      eu: 'Ibili kettlebell bati buruz behera eutsiz, zati biribila ukabilaren gainean duzula.',
    },
    benefits: {
      en: 'The weight wobbles, so the grip and the small muscles of the shoulder work hard with very little load.',
      es: 'El peso se tambalea, así que el agarre y los músculos pequeños del hombro trabajan mucho con muy poca carga.',
      eu: 'Pisua dantzan dabil; beraz, heldulekuak eta sorbaldako muskulu txikiek asko lan egiten dute karga oso txikiarekin.',
    },
    risks: {
      en: 'The bell can tip toward the face or forearm. Start very light, keep it in front of you and let it fall away if you lose it.',
      es: 'La pesa puede volcar hacia la cara o el antebrazo. Empieza con muy poco peso, mantenla delante y déjala caer lejos si la pierdes.',
      eu: 'Pisua aurpegirantz edo besaurrerantz irauli daiteke. Hasi oso arin, eduki aurrean eta utzi urrun erortzen kontrola galtzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the kettlebell by the handle with the round part pointing up.',
          es: 'Agarra la kettlebell por el asa con la bola hacia arriba.',
          eu: 'Heldu kettlebellari heldulekutik, zati biribila gora begira.',
        },
        {
          en: 'Bend the elbow in front of the ribs, keep the wrist straight and squeeze hard.',
          es: 'Dobla el codo delante de las costillas, mantén la muñeca recta y aprieta fuerte.',
          eu: 'Tolestu ukondoa saihetsen aurrean, mantendu eskumuturra zuzen eta estutu gogor.',
        },
        {
          en: 'Walk tall with slow, short steps, watching the bell.',
          es: 'Camina erguido con pasos lentos y cortos, mirando la pesa.',
          eu: 'Ibili zuzen, urrats geldo eta laburrekin, pisuari begira.',
        },
        {
          en: 'Then switch hands.',
          es: 'Después cambia de mano.',
          eu: 'Gero aldatu eskua.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the wrist bend back.',
          es: 'Doblar la muñeca hacia atrás.',
          eu: 'Eskumuturra atzera tolestea.',
        },
        {
          en: 'Walking too fast.',
          es: 'Caminar demasiado rápido.',
          eu: 'Azkarregi ibiltzea.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 3, forearms: 3, abs: 1, 'front-delts': 1 },
    sports: ['swimming', 'climbing', 'tennis'],
  },
  {
    id: 'wall-angel',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['wall'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Wall angel', es: 'Ángel en pared', eu: 'Aingerua horman' },
    description: {
      en: 'With the back, head and arms on a wall, slide the arms up and down like a snow angel.',
      es: 'Con la espalda, la cabeza y los brazos en la pared, desliza los brazos arriba y abajo como un ángel de nieve.',
      eu: 'Bizkarra, burua eta besoak horman dituzula, irristatu besoak gora eta behera elur-aingeru bat bezala.',
    },
    benefits: {
      en: 'Loosens the chest and upper back and trains you to raise the arms without arching the back. Harder than the wall slide.',
      es: 'Suelta el pecho y la espalda alta y enseña a subir los brazos sin arquear la espalda. Más difícil que el deslizamiento en pared.',
      eu: 'Bularra eta goiko bizkarra askatzen ditu, eta besoak bizkarra arkuatu gabe igotzen irakasten du. Horman irristatzea baino zailagoa da.',
    },
    risks: {
      en: 'Very low risk. Move only as far as the shoulders allow comfortably.',
      es: 'Riesgo muy bajo. Muévete solo hasta donde los hombros te dejen con comodidad.',
      eu: 'Arrisku oso txikia. Mugitu sorbaldek eroso uzten dizuten arte bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the hips, upper back and head on the wall and the feet a step in front.',
          es: 'Apoya la cadera, la espalda alta y la cabeza en la pared, con los pies un paso por delante.',
          eu: 'Bermatu aldakak, goiko bizkarra eta burua horman, oinak urrats bat aurrerago.',
        },
        {
          en: 'Bend the elbows to 90 degrees at shoulder height, with elbows and hands on the wall.',
          es: 'Dobla los codos 90 grados a la altura de los hombros, con codos y manos en la pared.',
          eu: 'Tolestu ukondoak 90 gradu sorbalden altueran, ukondoak eta eskuak horman.',
        },
        {
          en: 'Slide the arms up slowly, keeping them in contact, and slide them down again.',
          es: 'Desliza los brazos hacia arriba despacio sin perder el contacto y vuelve a bajar.',
          eu: 'Irristatu besoak poliki gora ukipena galdu gabe eta jaitsi berriro.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the lower back or the hands come off the wall. Make the movement smaller instead.',
          es: 'Despegar la zona lumbar o las manos. Mejor haz el movimiento más corto.',
          eu: 'Gerrialdea edo eskuak hormatik altxatzea. Hobe mugimendua laburtzea.',
        },
      ],
    },
    muscles: { 'upper-back': 0, 'rotator-cuff': 0, 'front-delts': 0 },
    sports: ['swimming', 'tennis', 'climbing', 'padel'],
  },
  {
    id: 'scapular-push-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 1,
    name: { en: 'Scapular push-up', es: 'Flexión escapular', eu: 'Eskapula-flexioa' },
    description: {
      en: 'In a push-up position with straight arms, move only the shoulder blades: together and apart.',
      es: 'En posición de flexión con los brazos estirados, mueve solo las escápulas: juntas y separadas.',
      eu: 'Flexio-posizioan besoak luzatuta, mugitu omoplatoak bakarrik: elkartu eta bereizi.',
    },
    benefits: {
      en: 'Teaches you to control the shoulder blades, which makes push-ups and handstands steadier.',
      es: 'Enseña a controlar las escápulas, lo que da estabilidad a las flexiones y al pino.',
      eu: 'Omoplatoak kontrolatzen irakasten du, flexioak eta eskuen gaineko ariketak egonkorrago eginez.',
    },
    risks: {
      en: 'Very low risk. Do it on the knees or against a wall if the wrists get tired.',
      es: 'Riesgo muy bajo. Hazlo de rodillas o contra una pared si se cansan las muñecas.',
      eu: 'Arrisku oso txikia. Egin belauniko edo hormaren kontra eskumuturrak nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a push-up position with straight arms and a straight body.',
          es: 'Mantén la posición de flexión con los brazos y el cuerpo rectos.',
          eu: 'Eutsi flexio-posizioari besoak eta gorputza zuzen.',
        },
        {
          en: 'Let the chest sink a few centimeters so the shoulder blades come together, then push the floor away until they spread apart and the upper back rounds slightly. The movement is small.',
          es: 'Deja bajar el pecho unos centímetros para que se junten las escápulas y empuja el suelo hasta que se separen y la espalda alta se redondee un poco. El movimiento es pequeño.',
          eu: 'Utzi bularra zentimetro batzuk jaisten omoplatoak elkartzeko, eta bultzatu lurra bereizi eta goiko bizkarra pixka bat biribildu arte. Mugimendua txikia da.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the elbows.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
        {
          en: 'Moving the hips instead of the shoulder blades.',
          es: 'Mover la cadera en vez de las escápulas.',
          eu: 'Aldakak mugitzea omoplatoen ordez.',
        },
      ],
    },
    muscles: { 'upper-back': 2, 'rotator-cuff': 1, 'front-delts': 1 },
    sports: ['swimming', 'climbing', 'martial-arts'],
  },
  {
    id: 'scapular-pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    level: 1,
    name: { en: 'Scapular pull-up', es: 'Dominada escapular', eu: 'Eskapula-dominada' },
    description: {
      en: 'Hanging from a bar with straight arms, pull only the shoulders down and let them rise again.',
      es: 'Colgado de una barra con los brazos estirados, baja solo los hombros y deja que vuelvan a subir.',
      eu: 'Barra batetik zintzilik besoak luzatuta, jaitsi sorbaldak bakarrik eta utzi berriro igotzen.',
    },
    benefits: {
      en: 'Practices the first part of a pull-up and makes hanging feel safer and stronger.',
      es: 'Practica la primera parte de la dominada y hace que te sientas más firme colgado.',
      eu: 'Dominadaren lehen zatia lantzen du eta zintzilik irmoago sentiarazten zaitu.',
    },
    risks: {
      en: 'Low risk. Keep some weight on the feet if hanging bothers the shoulders.',
      es: 'Riesgo bajo. Apoya algo de peso en los pies si colgarte te molesta en los hombros.',
      eu: 'Arrisku txikia. Utzi pisu pixka bat oinetan zintzilik egoteak sorbaldetan gogait eragiten badizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang with straight arms and let the shoulders rise toward the ears.',
          es: 'Cuélgate con los brazos estirados y deja que los hombros suban hacia las orejas.',
          eu: 'Zintzilikatu besoak luzatuta eta utzi sorbaldak belarrietarantz igotzen.',
        },
        {
          en: 'Without bending the elbows, pull the shoulders down and squeeze the shoulder blades, so the body rises a few centimeters.',
          es: 'Sin doblar los codos, baja los hombros y junta las escápulas, para que el cuerpo suba unos centímetros.',
          eu: 'Ukondoak tolestu gabe, jaitsi sorbaldak eta elkartu omoplatoak, gorputza zentimetro batzuk igotzeko.',
        },
        {
          en: 'Hold a second and let go slowly.',
          es: 'Aguanta un segundo y suelta despacio.',
          eu: 'Eutsi segundo batez eta askatu poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the arms to climb higher.',
          es: 'Doblar los brazos para subir más.',
          eu: 'Besoak tolestea gehiago igotzeko.',
        },
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
      ],
    },
    muscles: { 'upper-back': 2, lats: 2, forearms: 1 },
    sports: ['climbing', 'swimming', 'rowing'],
  },
  {
    id: 'copenhagen-plank',
    perSide: true,
    category: 'legs',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bench'],
    pattern: 'core',
    level: 2,
    name: { en: 'Copenhagen plank', es: 'Plancha Copenhague', eu: 'Kopenhageko ohola' },
    description: {
      en: 'Side plank with the top leg resting on a bench, so the inner thigh holds you up.',
      es: 'Plancha lateral con la pierna de arriba apoyada en un banco, sostenida por la cara interna del muslo.',
      eu: 'Alboko ohola goiko hanka banku batean jarrita, izterraren barrualdeak eusten dizula.',
    },
    benefits: {
      en: 'Strengthens the inner thigh, which helps prevent groin injuries in sports with kicks and turns.',
      es: 'Fortalece la cara interna del muslo, lo que ayuda a prevenir lesiones de ingle en deportes con chutes y giros.',
      eu: 'Izterraren barrualdea indartzen du, eta iztaiko lesioak saihesten laguntzen du jaurtiketak eta birak dituzten kiroletan.',
    },
    risks: {
      en: 'Leaves the inner thigh quite sore the first times. Start with the knee, not the foot, on the bench and hold for 10 to 15 seconds.',
      es: 'Las primeras veces deja bastantes agujetas en el interior del muslo. Empieza con la rodilla en el banco, no el pie, y aguanta de 10 a 15 segundos.',
      eu: 'Lehen aldietan giharretako mina uzten du izterraren barrualdean. Hasi belauna bankuan jarrita, ez oina, eta eutsi 10-15 segundoz.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your side with the elbow under the shoulder and the inside of the top foot on the bench.',
          es: 'Túmbate de lado con el codo bajo el hombro y el interior del pie de arriba sobre el banco.',
          eu: 'Etzan alboz, ukondoa sorbaldaren azpian eta goiko oinaren barrualdea bankuan.',
        },
        {
          en: 'Press that leg into the bench and lift the hips until the body is straight, with the lower leg under the bench or beside the other.',
          es: 'Aprieta esa pierna contra el banco y sube la cadera hasta quedar recto, con la otra pierna bajo el banco o junto a la de arriba.',
          eu: 'Estutu hanka hori bankuaren kontra eta igo aldakak zuzen egon arte, beste hanka bankuaren azpian edo goikoaren ondoan.',
        },
        {
          en: 'Hold, breathe and switch sides.',
          es: 'Aguanta, respira y cambia.',
          eu: 'Eutsi, hartu arnasa eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Rolling the chest to the floor.',
          es: 'Girar el pecho al suelo.',
          eu: 'Bularra lurrerantz biratzea.',
        },
      ],
      options: [
        {
          en: 'With the top knee on the bench it is much easier.',
          es: 'Con la rodilla en el banco es mucho más fácil.',
          eu: 'Goiko belauna bankuan jarrita askoz errazagoa da.',
        },
      ],
    },
    muscles: { adductors: 4, obliques: 2, abs: 1 },
    sports: ['football', 'running', 'tennis', 'skiing', 'padel'],
  },
  {
    id: 'pallof-press',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['resistance-band'],
    pattern: 'core',
    level: 1,
    name: { en: 'Pallof press', es: 'Press Pallof', eu: 'Pallof press-a' },
    description: {
      en: 'Standing side-on to a band, push it straight out from the chest without letting it turn you.',
      es: 'De lado a una banda, empújala al frente desde el pecho sin dejar que te gire.',
      eu: 'Bandari alboz jarrita, bultzatu bularretik aurrera biratzen utzi gabe.',
    },
    benefits: {
      en: 'Trains the waist to resist twisting, useful when you carry, throw or run.',
      es: 'Entrena la cintura para resistir los giros, útil al cargar, lanzar o correr.',
      eu: 'Gerriari birei eusten irakasten dio, zama eramatean, jaurtitzean edo korrika egitean erabilgarria.',
    },
    risks: {
      en: 'Very low risk. Check that the band is well anchored.',
      es: 'Riesgo muy bajo. Comprueba que la banda está bien anclada.',
      eu: 'Arrisku oso txikia. Egiaztatu banda ondo finkatuta dagoela.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band at chest height, stand side-on and step away until it pulls.',
          es: 'Fija la banda a la altura del pecho, ponte de lado y aléjate hasta que tire.',
          eu: 'Finkatu banda bularraren altueran, jarri alboz eta urrundu tiraka hasi arte.',
        },
        {
          en: 'Hold it at the chest with both hands, feet at shoulder width and knees soft.',
          es: 'Sujétala en el pecho con las dos manos, los pies al ancho de los hombros y las rodillas algo dobladas.',
          eu: 'Eutsi bularrean bi eskuekin, oinak sorbalden zabaleran eta belaunak pixka bat tolestuta.',
        },
        {
          en: 'Push the hands straight ahead, hold for a second or two and bring them back slowly.',
          es: 'Empuja las manos al frente, aguanta un segundo o dos y vuelve despacio.',
          eu: 'Bultzatu eskuak aurrera, eutsi segundo bat edo bi eta itzuli poliki.',
        },
        {
          en: 'Finish and turn around.',
          es: 'Termina y date la vuelta.',
          eu: 'Amaitu eta eman buelta.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hands drift toward the anchor. If that happens, stand closer.',
          es: 'Dejar que las manos se vayan hacia el anclaje. Si pasa, acércate.',
          eu: 'Eskuak aingurarantz joaten uztea. Gertatzen bada, hurbildu.',
        },
      ],
    },
    muscles: { obliques: 2, abs: 2 },
    sports: ['running', 'tennis', 'basketball', 'skiing', 'surfing', 'padel'],
  },
  {
    id: 'bear-crawl',
    category: 'fullBody',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: { en: 'Bear crawl', es: 'Gateo del oso', eu: 'Hartz-ibiltzea' },
    description: {
      en: 'Walk on hands and feet with the knees just above the floor.',
      es: 'Camina sobre manos y pies con las rodillas justo por encima del suelo.',
      eu: 'Ibili esku-oinen gainean, belaunak lurretik gertu-gertu dituzula.',
    },
    benefits: {
      en: 'Trains shoulders, belly, thighs and coordination together, and gets you out of breath quickly.',
      es: 'Entrena hombros, abdomen, muslos y coordinación a la vez, y te deja sin aliento rápido.',
      eu: 'Sorbaldak, sabela, izterrak eta koordinazioa batera lantzen ditu, eta azkar uzten zaitu arnasestuka.',
    },
    risks: {
      en: 'Low risk. Take breaks if the wrists get tired.',
      es: 'Riesgo bajo. Haz pausas si se cansan las muñecas.',
      eu: 'Arrisku txikia. Egin atsedenak eskumuturrak nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Start on hands and knees, tuck the toes under and lift the knees a few centimeters.',
          es: 'Empieza a cuatro patas, apoya los dedos de los pies y levanta las rodillas unos centímetros.',
          eu: 'Hasi lau hanketan, bermatu oin-behatzak eta altxatu belaunak zentimetro batzuk.',
        },
        {
          en: 'Move the right hand and left foot a small step forward, then the left hand and right foot.',
          es: 'Avanza un paso corto con la mano derecha y el pie izquierdo, y luego con la mano izquierda y el pie derecho.',
          eu: 'Eman urrats labur bat eskuineko eskuarekin eta ezkerreko oinarekin, eta gero ezkerreko eskuarekin eta eskuineko oinarekin.',
        },
        {
          en: 'Keep the back flat, as if carrying a glass of water on it.',
          es: 'Mantén la espalda plana, como si llevaras un vaso de agua encima.',
          eu: 'Mantendu bizkarra lau, gainean ur-edalontzi bat eramango bazenu bezala.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the hips high.',
          es: 'Subir mucho la cadera.',
          eu: 'Aldakak asko igotzea.',
        },
        {
          en: 'Taking big steps.',
          es: 'Dar pasos grandes.',
          eu: 'Urrats handiak ematea.',
        },
        {
          en: 'Rocking from side to side.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
      ],
    },
    muscles: { abs: 2, 'front-delts': 2, quads: 2 },
    sports: ['martial-arts', 'climbing', 'basketball'],
  },
  {
    id: 'overhead-carry',
    category: 'fullBody',
    metric: 'distance',
    defaultValue: 20,
    paceSecondsPerMeter: 1,
    equipment: ['dumbbell'],
    pattern: 'carry',
    level: 1,
    name: { en: 'Overhead carry', es: 'Paseo sobre la cabeza', eu: 'Buru gaineko ibilaldia' },
    description: {
      en: 'Walk while holding one or two weights above the head with straight arms.',
      es: 'Camina con uno o dos pesos por encima de la cabeza y los brazos estirados.',
      eu: 'Ibili pisu bat edo bi buruaren gainean eta besoak luzatuta dituzula.',
    },
    benefits: {
      en: 'Teaches the shoulders to stay strong overhead and the belly to keep the back straight while you move.',
      es: 'Enseña a los hombros a mantenerse firmes arriba y al abdomen a sujetar la espalda en movimiento.',
      eu: 'Sorbaldei goian irmo egoten irakasten die, eta sabelari bizkarra mugimenduan eusten.',
    },
    risks: {
      en: 'Clear the way before you start, and lower the weight before the arm gives in.',
      es: 'Despeja el camino antes de empezar y baja el peso antes de que el brazo ceda.',
      eu: 'Garbitu bidea hasi aurretik, eta jaitsi pisua besoak amore eman baino lehen.',
    },
    instructions: {
      steps: [
        {
          en: 'Push the weight overhead until the arm is straight, with the hand above the shoulder.',
          es: 'Sube el peso hasta estirar el brazo, con la mano sobre el hombro.',
          eu: 'Igo pisua besoa luzatu arte, eskua sorbaldaren gainean.',
        },
        {
          en: 'Tighten the belly and walk tall with short steps, looking ahead.',
          es: 'Aprieta el abdomen y camina erguido con pasos cortos, mirando al frente.',
          eu: 'Estutu sabela eta ibili zuzen urrats laburrekin, aurrera begira.',
        },
        {
          en: 'With one weight, change arms halfway.',
          es: 'Con un solo peso, cambia de brazo a mitad.',
          eu: 'Pisu bakarrarekin, aldatu besoa erdian.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back and letting the elbow bend. Both mean the weight is too heavy.',
          es: 'Arquear la zona lumbar y doblar el codo. Los dos indican que pesa demasiado.',
          eu: 'Gerrialdea arkuatzea eta ukondoa tolestea. Biek pisu gehiegi dagoela adierazten dute.',
        },
      ],
    },
    muscles: { 'front-delts': 2, abs: 2, 'rotator-cuff': 2, 'upper-back': 2 },
    sports: ['swimming', 'climbing', 'rowing'],
  },
  {
    id: 'dumbbell-snatch',
    perSide: true,
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Dumbbell snatch',
      es: 'Snatch con mancuerna',
      eu: 'Arrankada mankuernarekin',
    },
    description: {
      en: 'Lift a dumbbell from the floor to above the head in one fast movement with one arm.',
      es: 'Sube una mancuerna del suelo hasta encima de la cabeza en un solo movimiento rápido con un brazo.',
      eu: 'Igo mankuerna bat lurretik buruaren gainera mugimendu azkar bakarrean, beso batekin.',
    },
    benefits: {
      en: 'Trains the hips to push fast and works almost the whole body at once.',
      es: 'Entrena la cadera para empujar rápido y trabaja casi todo el cuerpo a la vez.',
      eu: 'Aldakei azkar bultzatzen irakasten die eta ia gorputz osoa batera lantzen du.',
    },
    risks: {
      en: 'Practice with a light dumbbell first, and leave space around you.',
      es: 'Practica primero con una mancuerna ligera y deja espacio a tu alrededor.',
      eu: 'Praktikatu lehenik mankuerna arin batekin, eta utzi lekua zure inguruan.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the dumbbell on the floor between the feet.',
          es: 'Ponte con la mancuerna en el suelo entre los pies.',
          eu: 'Jarri mankuerna lurrean oinen artean duzula.',
        },
        {
          en: 'Bend the hips and knees with a flat back and hold it with one hand.',
          es: 'Dobla cadera y rodillas con la espalda recta y agárrala con una mano.',
          eu: 'Tolestu aldakak eta belaunak bizkarra zuzen, eta heldu esku batekin.',
        },
        {
          en: 'Stand up fast and let it fly up close to the body, elbow high, then turn the hand and punch upward so it lands on a straight arm. Lower it with control.',
          es: 'Levántate rápido y deja que suba pegada al cuerpo, con el codo alto, y gira la mano empujando hacia arriba para recibirla con el brazo estirado. Bájala con control.',
          eu: 'Zutitu azkar eta utzi gorputzetik gertu igotzen, ukondoa goian, eta biratu eskua gora bultzatuz, besoa luzatuta hartzeko. Jaitsi kontrolarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling only with the arm.',
          es: 'Tirar solo con el brazo.',
          eu: 'Besoarekin bakarrik tiratzea.',
        },
        {
          en: 'Swinging it far from the body.',
          es: 'Alejarla del cuerpo.',
          eu: 'Gorputzetik urruntzea.',
        },
        {
          en: 'Rounding the back to pick it up.',
          es: 'Redondear la espalda al cogerla.',
          eu: 'Hartzean bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, 'front-delts': 2, 'upper-back': 2 },
    sports: ['martial-arts', 'basketball', 'football'],
  },
  {
    id: 'clean-and-press',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 2,
    name: { en: 'Clean & press', es: 'Cargada y press', eu: 'Clean eta press-a' },
    description: {
      en: 'Bring two dumbbells from the floor to the shoulders and then push them overhead.',
      es: 'Sube dos mancuernas del suelo a los hombros y después empújalas sobre la cabeza.',
      eu: 'Eraman bi mankuerna lurretik sorbaldetara eta gero bultzatu buruaren gainera.',
    },
    benefits: {
      en: 'Works legs, back and shoulders in one exercise, good when you have little time.',
      es: 'Trabaja piernas, espalda y hombros en un solo ejercicio, ideal con poco tiempo.',
      eu: 'Hankak, bizkarra eta sorbaldak ariketa bakarrean lantzen ditu, denbora gutxi duzunerako ona.',
    },
    risks: {
      en: 'Your shoulders set the limit, not your legs: choose a weight you can press overhead comfortably.',
      es: 'El límite lo ponen los hombros, no las piernas: elige un peso que puedas empujar sobre la cabeza con comodidad.',
      eu: 'Muga sorbaldek jartzen dute, ez hankek: aukeratu buruaren gainera eroso bultza dezakezun pisua.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the dumbbells beside the feet.',
          es: 'Colócate con las mancuernas junto a los pies.',
          eu: 'Jarri mankuernak oinen ondoan dituzula.',
        },
        {
          en: 'Bend the hips and knees with a flat back and hold them.',
          es: 'Dobla cadera y rodillas con la espalda recta y agárralas.',
          eu: 'Tolestu aldakak eta belaunak bizkarra zuzen eta heldu.',
        },
        {
          en: 'Stand up fast, letting them rise close to the body, and catch them on the shoulders with the elbows forward and the knees soft.',
          es: 'Levántate rápido para que suban pegadas al cuerpo y recíbelas en los hombros con los codos hacia delante y las rodillas algo dobladas.',
          eu: 'Zutitu azkar gorputzetik gertu igo daitezen, eta hartu sorbaldetan ukondoak aurrera eta belaunak pixka bat tolestuta.',
        },
        {
          en: 'Then press them overhead, lower to the shoulders and back to the floor.',
          es: 'Empújalas sobre la cabeza, baja a los hombros y al suelo.',
          eu: 'Bultzatu buruaren gainera, jaitsi sorbaldetara eta lurrera.',
        },
      ],
      mistakes: [
        {
          en: 'Curling them up with the arms.',
          es: 'Subirlas con los brazos como en un curl.',
          eu: 'Besoak tolestuz igotzea.',
        },
        {
          en: 'Leaning back in the press.',
          es: 'Inclinarse atrás al empujar.',
          eu: 'Bultzatzean atzera makurtzea.',
        },
      ],
    },
    muscles: { glutes: 3, 'front-delts': 3, triceps: 2, 'upper-back': 2 },
    sports: ['basketball', 'martial-arts', 'football'],
  },
  {
    id: 'single-leg-romanian-deadlift',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Single-leg Romanian deadlift',
      es: 'Peso muerto rumano a una pierna',
      eu: 'Hanka bateko pisu hil errumaniarra',
    },
    description: {
      en: 'Standing on one leg, lean forward with a flat back while the other leg rises behind you.',
      es: 'Sobre una pierna, inclínate con la espalda recta mientras la otra sube por detrás.',
      eu: 'Hanka baten gainean, makurtu aurrera bizkarra zuzen, bestea atzetik igotzen den bitartean.',
    },
    benefits: {
      en: 'Strengthens the back of the thigh and the glute one side at a time, and trains balance.',
      es: 'Fortalece la parte trasera del muslo y el glúteo de cada lado por separado, y entrena el equilibrio.',
      eu: 'Izterraren atzealdea eta gluteoa alde banaka indartzen ditu, eta oreka lantzen du.',
    },
    risks: {
      en: 'Low risk. Rest a hand on a wall or the back toe on the floor if you wobble.',
      es: 'Riesgo bajo. Apoya una mano en la pared o la punta del pie de atrás si te tambaleas.',
      eu: 'Arrisku txikia. Jarri esku bat horman edo atzeko oin-punta lurrean kulunkatzen bazara.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg, knee slightly bent, holding the dumbbell in the opposite hand.',
          es: 'Ponte sobre una pierna, con la rodilla algo doblada y la mancuerna en la mano contraria.',
          eu: 'Jarri hanka baten gainean, belauna pixka bat tolestuta eta mankuerna kontrako eskuan.',
        },
        {
          en: 'Push the hips back and lean forward as the free leg rises behind you, in one line with the back, until you feel the back of the thigh stretch. Return by squeezing the glute.',
          es: 'Lleva la cadera atrás e inclínate mientras la pierna libre sube por detrás, en línea con la espalda, hasta notar que se estira la parte trasera del muslo. Vuelve apretando el glúteo.',
          eu: 'Eraman aldakak atzera eta makurtu hanka librea atzetik igotzen den bitartean, bizkarrarekin lerroan, izterraren atzealdea luzatzen sentitu arte. Itzuli gluteoa estutuz.',
        },
        {
          en: 'Finish the reps and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Letting the hip of the free leg open to the side.',
          es: 'Abrir hacia el lado la cadera de la pierna libre.',
          eu: 'Hanka librearen aldaka albora irekitzea.',
        },
      ],
    },
    muscles: { hamstrings: 3, glutes: 3, 'lower-back': 1, abs: 1 },
    sports: [
      'running',
      'skiing',
      'basketball',
      'surfing',
      'football',
      'cycling',
      'martial-arts',
      'tennis',
      'padel',
    ],
  },
  {
    id: 'step-up',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['box'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    warmupSets: true,
    level: 1,
    name: {
      en: 'Step-up',
      es: 'Subida al cajón',
      eu: 'Kutxarako igoera',
    },
    description: {
      en: 'Step onto a box with one leg, stand tall and step back down slowly.',
      es: 'Sube a un cajón con una pierna, ponte erguido y baja despacio.',
      eu: 'Igo kutxa batera hanka batekin, jarri zuzen eta jaitsi poliki.',
    },
    benefits: {
      en: 'Strengthens thighs and glutes with a movement you use on stairs and hills.',
      es: 'Fortalece muslos y glúteos con un movimiento que usas en escaleras y cuestas.',
      eu: 'Izterrak eta gluteoak indartzen ditu, eskaileretan eta aldapetan erabiltzen duzun mugimenduarekin.',
    },
    risks: {
      en: 'Low risk. Use a box that does not move, knee-high at most, and a lower one if the knee aches.',
      es: 'Riesgo bajo. Usa un cajón que no se mueva, como mucho a la altura de la rodilla, y uno más bajo si te molesta.',
      eu: 'Arrisku txikia. Erabili mugitzen ez den kutxa, gehienez belaunaren altuerakoa, eta baxuagoa belaunak gogaitzen bazaitu.',
    },
    instructions: {
      steps: [
        {
          en: 'Place one whole foot on the box.',
          es: 'Apoya un pie entero en el cajón.',
          eu: 'Jarri oin osoa kutxaren gainean.',
        },
        {
          en: 'Lean slightly forward and push through that foot until the leg is straight, then lower yourself slowly with the same leg.',
          es: 'Inclínate un poco hacia delante, empuja con ese pie hasta estirar la pierna y baja despacio con la misma pierna.',
          eu: 'Makurtu pixka bat aurrera, bultzatu oin horrekin hanka luzatu arte eta jaitsi poliki hanka berarekin.',
        },
        {
          en: 'Finish the reps and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing off with the foot on the floor.',
          es: 'Impulsarse con el pie del suelo.',
          eu: 'Lurreko oinarekin bultzada hartzea.',
        },
        {
          en: 'Dropping down fast.',
          es: 'Dejarse caer.',
          eu: 'Azkar erortzea.',
        },
        {
          en: 'Letting the knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en cada mano a los lados.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1 },
    sports: ['running', 'hiking', 'basketball', 'skiing', 'football', 'cycling', 'climbing'],
  },
  {
    id: 'goblet-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'squat',
    level: 1,
    name: { en: 'Goblet squat', es: 'Sentadilla goblet', eu: 'Goblet squata' },
    description: {
      en: 'Squat while holding one dumbbell against the chest.',
      es: 'Sentadilla con una mancuerna sujeta contra el pecho.',
      eu: 'Squata mankuerna bat bularraren kontra duzula.',
    },
    benefits: {
      en: 'The weight in front helps you stay upright, so it is one of the easiest ways to learn to squat well.',
      es: 'El peso delante ayuda a mantenerte erguido, así que es una de las formas más fáciles de aprender a hacer bien la sentadilla.',
      eu: 'Aurreko pisuak zuzen egoten laguntzen du; beraz, squata ondo ikasteko modurik errazenetakoa da.',
    },
    risks: {
      en: 'Low risk. If the heels lift, put a thin book or plate under them.',
      es: 'Riesgo bajo. Si se levantan los talones, pon debajo un libro fino o un disco.',
      eu: 'Arrisku txikia. Orpoak altxatzen badira, jarri liburu mehe bat edo disko bat azpian.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the top end of the dumbbell with both hands, against the chest and with the elbows down.',
          es: 'Sujeta el extremo superior de la mancuerna con las dos manos, contra el pecho y con los codos hacia abajo.',
          eu: 'Eutsi mankuernaren goiko muturrari bi eskuekin, bularraren kontra eta ukondoak behera.',
        },
        {
          en: 'Feet a little wider than the shoulders, toes slightly out.',
          es: 'Pies algo más separados que los hombros y puntas un poco hacia fuera.',
          eu: 'Oinak sorbaldak baino pixka bat zabalago eta behatz-puntak kanporantz.',
        },
        {
          en: 'Sit down between the legs with the chest tall until the elbows are near the knees, then push through the whole foot to stand.',
          es: 'Baja entre las piernas con el pecho alto hasta que los codos lleguen cerca de las rodillas y empuja con todo el pie.',
          eu: 'Jaitsi hanken artean bularra goian duzula, ukondoak belaunetatik gertu egon arte, eta bultzatu oin osoarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the dumbbell drift away from the chest.',
          es: 'Separar la mancuerna del pecho.',
          eu: 'Mankuerna bularretik urruntzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, adductors: 2, abs: 1 },
    sports: [
      'running',
      'skiing',
      'basketball',
      'surfing',
      'rowing',
      'football',
      'cycling',
      'hiking',
      'tennis',
      'martial-arts',
      'padel',
    ],
  },
  {
    id: 'decline-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Decline bench press',
      es: 'Press de banca declinado',
      eu: 'Bankuko press deklinatua',
    },
    description: {
      en: 'Barbell press on a bench tilted down, with the head lower than the hips.',
      es: 'Press con barra en un banco inclinado hacia abajo, con la cabeza más baja que la cadera.',
      eu: 'Barra-press-a beherantz inklinatutako bankuan, burua aldakak baino beherago.',
    },
    benefits: {
      en: 'Works the lower chest more, with less effort from the shoulders than the flat press.',
      es: 'Trabaja más la parte baja del pecho, con menos esfuerzo de los hombros que el press plano.',
      eu: 'Bularraren behealdea gehiago lantzen du, sorbaldek press lauan baino ahalegin gutxiago eginda.',
    },
    risks: {
      en: 'Getting on and off with the bar is the awkward part, so ask someone to help. Having the head low can make you dizzy; sit up slowly.',
      es: 'Lo incómodo es colocarse y salir con la barra, así que pide ayuda. Tener la cabeza baja puede marear; incorpórate despacio.',
      eu: 'Barrarekin jartzea eta ateratzea da zailena; eskatu laguntza. Burua behean edukitzeak zorabia zaitzake; altxatu poliki.',
    },
    instructions: {
      steps: [
        {
          en: 'Hook the legs under the pads and lie back with the eyes under the bar.',
          es: 'Engancha las piernas en los rodillos y túmbate con los ojos bajo la barra.',
          eu: 'Finkatu hankak euskarrien azpian eta etzan begiak barraren azpian.',
        },
        {
          en: 'Hold it a little wider than the shoulders, lower it slowly to the lower chest and push up until the arms are straight.',
          es: 'Agárrala algo más ancho que los hombros, bájala despacio a la parte baja del pecho y empuja hasta estirar los brazos.',
          eu: 'Heldu sorbaldak baino pixka bat zabalago, jaitsi poliki bularraren behealdera eta bultzatu besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Lowering the bar toward the neck, which on this bench is easy to do. Aim for the bottom of the chest.',
          es: 'Bajar la barra hacia el cuello, algo fácil en este banco. Apunta a la parte baja del pecho.',
          eu: 'Barra leporantz jaistea, banku honetan erraz gertatzen dena. Zuzendu bularraren behealdera.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 2, 'front-delts': 1 },
    sports: ['basketball', 'football'],
  },
  {
    id: 'incline-dumbbell-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Incline dumbbell press',
      es: 'Press inclinado con mancuernas',
      eu: 'Press inklinatua mankuernekin',
    },
    description: {
      en: 'Dumbbell press on a bench tilted up, which works the upper chest more.',
      es: 'Press con mancuernas en un banco inclinado hacia arriba, que trabaja más la parte alta del pecho.',
      eu: 'Mankuerna-press-a gorantz inklinatutako bankuan, bularraren goiko aldea gehiago lantzeko.',
    },
    benefits: {
      en: 'Works the upper chest and the front of the shoulders, and each arm has to do its own share.',
      es: 'Trabaja la parte alta del pecho y la parte delantera del hombro, y cada brazo hace su parte.',
      eu: 'Bularraren goiko aldea eta sorbaldaren aurrealdea lantzen ditu, eta beso bakoitzak bere lana egin behar du.',
    },
    risks: {
      en: 'Low risk with a weight you control. Use the knees to help bring heavy dumbbells into place.',
      es: 'Riesgo bajo con un peso que controles. Ayúdate con las rodillas para colocar mancuernas pesadas.',
      eu: 'Arrisku txikia kontrolatzen duzun pisuarekin. Lagundu belaunekin mankuerna astunak jartzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Tilt the bench about 30 degrees and lie back with the dumbbells beside the upper chest, palms facing the feet.',
          es: 'Inclina el banco unos 30 grados y túmbate con las mancuernas junto a la parte alta del pecho, con las palmas hacia los pies.',
          eu: 'Inklinatu bankua 30 gradu inguru eta etzan mankuernak bularraren goiko aldearen ondoan, esku-ahurrak oinetara begira.',
        },
        {
          en: 'Push up and slightly inward until the arms are straight, then lower slowly until you feel the chest stretch.',
          es: 'Empuja hacia arriba y un poco hacia dentro hasta estirar los brazos y baja despacio hasta notar que se estira el pecho.',
          eu: 'Bultzatu gora eta pixka bat barrura besoak luzatu arte, eta jaitsi poliki bularra luzatzen sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Setting the bench too steep, which moves the work to the shoulders.',
          es: 'Inclinar demasiado el banco, porque el trabajo pasa a los hombros.',
          eu: 'Bankua gehiegi inklinatzea, lana sorbaldetara pasatzen baita.',
        },
        {
          en: 'Arching the lower back off the bench.',
          es: 'Arquear mucho la zona lumbar.',
          eu: 'Gerrialdea asko arkuatzea.',
        },
      ],
    },
    muscles: { chest: 4, 'front-delts': 3, triceps: 2 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'dumbbell-fly',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Dumbbell fly',
      es: 'Aperturas con mancuernas',
      eu: 'Irekitzeak mankuernekin',
    },
    description: {
      en: 'Lying on a bench, open the arms wide with a dumbbell in each hand and bring them back together.',
      es: 'Tumbado en un banco, abre los brazos con una mancuerna en cada mano y vuelve a juntarlos.',
      eu: 'Bankuan etzanda, ireki besoak mankuerna bana eskuetan duzula eta elkartu berriro.',
    },
    benefits: {
      en: 'Works the chest almost on its own while it stretches, good after the presses.',
      es: 'Trabaja el pecho casi en solitario mientras se estira, ideal después de los presses.',
      eu: 'Bularra ia bakarrik lantzen du luzatzen den bitartean, press-en ondoren ona.',
    },
    risks: {
      en: 'Use much less weight than for a press, and open only as far as the front of the shoulder feels comfortable.',
      es: 'Usa mucho menos peso que en el press y abre solo hasta donde la parte delantera del hombro esté cómoda.',
      eu: 'Erabili press-ean baino askoz pisu gutxiago, eta ireki sorbaldaren aurrealdea eroso dagoen arte bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie down with the dumbbells above the chest, palms facing each other and elbows slightly bent.',
          es: 'Túmbate con las mancuernas sobre el pecho, las palmas enfrentadas y los codos algo doblados.',
          eu: 'Etzan mankuernak bularraren gainean, esku-ahurrak elkarri begira eta ukondoak pixka bat tolestuta.',
        },
        {
          en: 'Open the arms slowly until the hands are about level with the chest, then bring them back up as if hugging a barrel.',
          es: 'Abre los brazos despacio hasta que las manos queden a la altura del pecho y vuelve como si abrazaras un barril.',
          eu: 'Ireki besoak poliki eskuak bularraren parean egon arte, eta itzuli upel bat besarkatuko bazenu bezala.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the elbows more and more until it becomes a press. Keep the same bend all the time.',
          es: 'Doblar cada vez más los codos hasta convertirlo en un press. Mantén siempre el mismo ángulo.',
          eu: 'Ukondoak gero eta gehiago tolestea press bihurtu arte. Mantendu beti angelu bera.',
        },
      ],
    },
    muscles: { chest: 4, 'front-delts': 1 },
    sports: ['swimming'],
  },
  {
    id: 'pec-deck',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Pec deck',
      es: 'Contractora de pecho',
      eu: 'Bularraren makina',
    },
    description: {
      en: 'Seated in a machine, bring two handles together in front of the chest.',
      es: 'Sentado en una máquina, junta dos agarres delante del pecho.',
      eu: 'Makinan eserita, elkartu bi helduleku bularraren aurrean.',
    },
    benefits: {
      en: 'Works the chest almost on its own and is easy to learn, because the machine guides the movement.',
      es: 'Trabaja el pecho casi en solitario y es fácil de aprender, porque la máquina guía el movimiento.',
      eu: 'Bularra ia bakarrik lantzen du eta ikasteko erraza da, makinak mugimendua gidatzen baitu.',
    },
    risks: {
      en: 'Low risk. Adjust the starting point so the handles do not begin far behind your shoulders.',
      es: 'Riesgo bajo. Ajusta el punto de inicio para que los agarres no empiecen muy por detrás de los hombros.',
      eu: 'Arrisku txikia. Doitu hasierako puntua heldulekuak sorbalden atzean urrun has ez daitezen.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so that the handles are at chest height and sit with the back against the pad.',
          es: 'Ajusta el asiento para que los agarres queden a la altura del pecho y apoya la espalda.',
          eu: 'Doitu eserlekua heldulekuak bularraren altueran egon daitezen eta bermatu bizkarra.',
        },
        {
          en: 'With the elbows slightly bent, bring the handles together, squeeze the chest for a second and open slowly.',
          es: 'Con los codos algo doblados, junta los agarres, aprieta el pecho un segundo y abre despacio.',
          eu: 'Ukondoak pixka bat tolestuta, elkartu heldulekuak, estutu bularra segundo batez eta ireki poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the shoulders toward the ears.',
          es: 'Subir los hombros hacia las orejas.',
          eu: 'Sorbaldak belarrietarantz igotzea.',
        },
        {
          en: 'Letting the weight pull the arms back fast.',
          es: 'Dejar que el peso lleve los brazos atrás de golpe.',
          eu: 'Pisuari besoak kolpean atzera eramaten uztea.',
        },
      ],
    },
    muscles: { chest: 4 },
    sports: ['swimming'],
  },
  {
    id: 'machine-chest-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'h-push',
    level: 1,
    name: {
      en: 'Machine chest press',
      es: 'Press de pecho en máquina',
      eu: 'Bularreko press-a makinan',
    },
    description: {
      en: 'Seated in a machine, push two handles straight out from the chest.',
      es: 'Sentado en una máquina, empuja dos agarres hacia delante desde el pecho.',
      eu: 'Makinan eserita, bultzatu bi helduleku bularretik aurrera.',
    },
    benefits: {
      en: 'An easy way to start training the chest: the machine guides the movement and you only have to push.',
      es: 'Una forma fácil de empezar a entrenar el pecho: la máquina guía el movimiento y tú solo empujas.',
      eu: 'Bularra lantzen hasteko modu erraza: makinak mugimendua gidatzen du eta zuk bultzatu besterik ez duzu egin behar.',
    },
    risks: {
      en: 'Very low risk. If a shoulder is uncomfortable, change the seat height before you change the weight.',
      es: 'Riesgo muy bajo. Si te molesta un hombro, cambia la altura del asiento antes que el peso.',
      eu: 'Arrisku oso txikia. Sorbalda batek gogaitzen bazaitu, aldatu eserlekuaren altuera pisua baino lehen.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so the handles are level with the middle of the chest, and sit with the back against the pad.',
          es: 'Ajusta el asiento para que los agarres queden a la altura del centro del pecho y apoya la espalda.',
          eu: 'Doitu eserlekua heldulekuak bularraren erdiaren parean egon daitezen eta bermatu bizkarra.',
        },
        {
          en: 'Push until the arms are almost straight, then return slowly until you feel the chest stretch.',
          es: 'Empuja hasta casi estirar los brazos y vuelve despacio hasta notar que se estira el pecho.',
          eu: 'Bultzatu besoak ia luzatu arte eta itzuli poliki bularra luzatzen sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the back come off the pad.',
          es: 'Despegar la espalda.',
          eu: 'Bizkarra euskarritik bereiztea.',
        },
        {
          en: 'Lifting the shoulders toward the ears.',
          es: 'Subir los hombros hacia las orejas.',
          eu: 'Sorbaldak belarrietarantz igotzea.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 2, 'front-delts': 2 },
    sports: ['basketball', 'football'],
  },
  {
    id: 'floor-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Floor press',
      es: 'Press en el suelo',
      eu: 'Lurreko press-a',
    },
    description: {
      en: 'Barbell press lying on the floor, which stops the elbows halfway down.',
      es: 'Press con barra tumbado en el suelo, que frena los codos a mitad de la bajada.',
      eu: 'Barra-press-a lurrean etzanda; lurrak ukondoak jaitsieraren erdian gelditzen ditu.',
    },
    benefits: {
      en: 'Trains the triceps and the final part of the press, and the shorter movement is often more comfortable for the shoulders.',
      es: 'Entrena el tríceps y la parte final del empuje, y el recorrido corto suele ser más cómodo para los hombros.',
      eu: 'Trizepsa eta bultzadaren azken zatia lantzen ditu, eta ibilbide laburragoa erosoagoa izan ohi da sorbaldentzat.',
    },
    risks: {
      en: 'Use a rack at the right height or ask someone to hand you the bar, since there is no bench to help you.',
      es: 'Usa un rack a la altura adecuada o pide que te pasen la barra, porque no tienes banco que te ayude.',
      eu: 'Erabili altuera egokiko rack-a edo eskatu norbaiti barra emateko, ez baitduzu laguntzeko bankurik.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on the floor with the knees bent and hold the bar above the chest, a little wider than the shoulders.',
          es: 'Túmbate en el suelo con las rodillas dobladas y sujeta la barra sobre el pecho, algo más ancho que los hombros.',
          eu: 'Etzan lurrean belaunak tolestuta eta eutsi barrari bularraren gainean, sorbaldak baino pixka bat zabalago.',
        },
        {
          en: 'Lower it slowly, with the elbows about halfway to the body, until the upper arms rest gently on the floor. Pause and push up.',
          es: 'Bájala despacio, con los codos a medio camino del cuerpo, hasta apoyar con suavidad los brazos en el suelo. Haz una pausa y empuja.',
          eu: 'Jaitsi poliki, ukondoak gorputzerako erdibidean, goiko besoak lurrean leunki bermatu arte. Egin pausa eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping the elbows onto the floor and bouncing.',
          es: 'Dejar caer los codos y rebotar.',
          eu: 'Ukondoak erortzen uztea eta errebote egitea.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 3, 'front-delts': 2 },
    sports: ['martial-arts'],
  },
  {
    id: 'diamond-push-up',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Diamond push-up',
      es: 'Flexión diamante',
      eu: 'Flexio diamantea',
    },
    description: {
      en: 'Push-up with the hands together under the chest, which makes the triceps work more.',
      es: 'Flexión con las manos juntas bajo el pecho, que hace trabajar más el tríceps.',
      eu: 'Flexioa eskuak bularraren azpian elkartuta, trizepsari lan gehiago eragiteko.',
    },
    benefits: {
      en: 'One of the hardest triceps exercises you can do with no equipment.',
      es: 'Uno de los ejercicios más exigentes para el tríceps sin material.',
      eu: 'Materialik gabe trizepserako egin daitekeen ariketarik zorrotzenetakoa.',
    },
    risks: {
      en: 'Low risk. If the wrists or elbows complain, move the hands a little further apart.',
      es: 'Riesgo bajo. Si se quejan las muñecas o los codos, separa un poco las manos.',
      eu: 'Arrisku txikia. Eskumuturrak edo ukondoak kexatzen badira, bereizi eskuak pixka bat.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the hands under the chest with thumbs and index fingers touching, and make a straight line from head to heels.',
          es: 'Apoya las manos bajo el pecho con pulgares e índices tocándose y forma una línea recta de la cabeza a los talones.',
          eu: 'Jarri eskuak bularraren azpian, erpuruak eta hatz erakusleak ukituz, eta egin lerro zuzena burutik orpoetara.',
        },
        {
          en: 'Lower the chest to the hands with the elbows close to the body, then push up.',
          es: 'Baja el pecho a las manos con los codos cerca del cuerpo y empuja.',
          eu: 'Jaitsi bularra eskuetara ukondoak gorputzetik gertu dituzula, eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows open to the sides.',
          es: 'Abrir los codos.',
          eu: 'Ukondoak irekitzea.',
        },
        {
          en: 'Putting the hands under the face.',
          es: 'Poner las manos bajo la cara.',
          eu: 'Eskuak aurpegiaren azpian jartzea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'Rest the knees on the floor to make it easier.',
          es: 'Apoya las rodillas para hacerla más fácil.',
          eu: 'Jarri belaunak lurrean errazteko.',
        },
      ],
    },
    muscles: { triceps: 3, chest: 3, 'front-delts': 2, abs: 1 },
    sports: ['martial-arts'],
  },
  {
    id: 'decline-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['box'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Decline push-up',
      es: 'Flexión declinada',
      eu: 'Flexio deklinatua',
    },
    description: {
      en: 'Push-up with the feet on a box, which puts more weight on the arms.',
      es: 'Flexión con los pies en un cajón, que carga más peso en los brazos.',
      eu: 'Flexioa oinak kutxa batean jarrita, besoetan pisu gehiago hartzeko.',
    },
    benefits: {
      en: 'A step up from the normal push-up that works the upper chest and shoulders more.',
      es: 'Un paso más que la flexión normal, con más trabajo para la parte alta del pecho y los hombros.',
      eu: 'Flexio arruntaren hurrengo urratsa, bularraren goiko aldea eta sorbaldak gehiago lantzen dituena.',
    },
    risks: {
      en: 'Low risk. Go back to the normal push-up when the hips begin to sag.',
      es: 'Riesgo bajo. Vuelve a la flexión normal cuando la cadera empiece a hundirse.',
      eu: 'Arrisku txikia. Itzuli flexio arruntera aldakak hondoratzen hasten direnean.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the feet on a box and the hands on the floor, a little wider than the shoulders.',
          es: 'Pon los pies en un cajón y las manos en el suelo, algo más separadas que los hombros.',
          eu: 'Jarri oinak kutxa batean eta eskuak lurrean, sorbaldak baino pixka bat zabalago.',
        },
        {
          en: 'Tighten the belly and glutes so the body is straight.',
          es: 'Aprieta abdomen y glúteos para estar recto.',
          eu: 'Estutu sabela eta gluteoak zuzen egoteko.',
        },
        {
          en: 'Lower the chest close to the floor with the elbows pointing diagonally back, then push up.',
          es: 'Baja el pecho cerca del suelo con los codos en diagonal hacia atrás y empuja.',
          eu: 'Jaitsi bularra lurretik gertu, ukondoak diagonalean atzera begira, eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the lower back sag.',
          es: 'Hundir la zona lumbar.',
          eu: 'Gerrialdea hondoratzea.',
        },
        {
          en: 'Lifting the hips to make it easier.',
          es: 'Subir la cadera para que cueste menos.',
          eu: 'Aldakak igotzea gutxiago kostatzeko.',
        },
      ],
      options: [
        {
          en: 'The higher the box, the harder it is.',
          es: 'Cuanto más alto el cajón, más difícil.',
          eu: 'Zenbat eta kutxa altuagoa, orduan eta zailagoa.',
        },
      ],
    },
    muscles: { chest: 3, 'front-delts': 2, triceps: 2, abs: 1 },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'dumbbell-pullover',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    level: 2,
    name: {
      en: 'Dumbbell pullover',
      es: 'Pullover con mancuerna',
      eu: 'Pullover-a mankuernarekin',
    },
    description: {
      en: 'Lying on a bench, move one dumbbell from above the chest to behind the head and back.',
      es: 'Tumbado en un banco, lleva una mancuerna desde encima del pecho hasta detrás de la cabeza y vuelve.',
      eu: 'Bankuan etzanda, eraman mankuerna bat bularraren gainetik buruaren atzera eta itzuli.',
    },
    benefits: {
      en: 'Works the chest and the sides of the back together through a long, stretched movement.',
      es: 'Trabaja a la vez el pecho y los laterales de la espalda con un recorrido largo y estirado.',
      eu: 'Bularra eta bizkarraren alboak batera lantzen ditu, ibilbide luze eta luzatu batean.',
    },
    risks: {
      en: 'The weight passes over your face: check that it is well assembled and start light. Stop where the shoulders feel comfortable.',
      es: 'El peso pasa por encima de la cara: comprueba que está bien montado y empieza ligero. Para donde los hombros estén cómodos.',
      eu: 'Pisua aurpegiaren gainetik pasatzen da: egiaztatu ondo muntatuta dagoela eta hasi arin. Gelditu sorbaldak eroso dauden tokian.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on the bench with the feet on the floor and hold the dumbbell by its inner plate with both hands above the chest.',
          es: 'Túmbate en el banco con los pies en el suelo y sujeta la mancuerna por el interior de un disco con las dos manos sobre el pecho.',
          eu: 'Etzan bankuan oinak lurrean dituzula eta eutsi mankuernari disko baten barrualdetik bi eskuekin, bularraren gainean.',
        },
        {
          en: 'With the elbows slightly bent, lower it slowly behind the head until you feel a stretch, then bring it back above the chest.',
          es: 'Con los codos algo doblados, bájala despacio por detrás de la cabeza hasta notar un estiramiento y vuelve.',
          eu: 'Ukondoak pixka bat tolestuta, jaitsi poliki buruaren atzetik luzaketa sentitu arte, eta itzuli.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back to go further.',
          es: 'Arquear la zona lumbar para ir más lejos.',
          eu: 'Gerrialdea arkuatzea urrunago joateko.',
        },
        {
          en: 'Bending the elbows more and more.',
          es: 'Doblar cada vez más los codos.',
          eu: 'Ukondoak gero eta gehiago tolestea.',
        },
      ],
    },
    muscles: { chest: 2, lats: 2, triceps: 1 },
    sports: ['swimming'],
  },
  {
    id: 't-bar-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    pattern: 'h-pull',
    level: 2,
    name: {
      en: 'T-bar row',
      es: 'Remo en T',
      eu: 'T formako arrauna',
    },
    description: {
      en: 'Leaning forward over a bar fixed to the floor at one end, pull the loaded end up to the chest.',
      es: 'Inclinado sobre una barra fijada al suelo por un extremo, tira del lado cargado hacia el pecho.',
      eu: 'Mutur batetik lurrera finkatutako barraren gainean makurtuta, ekarri zamatutako muturra bularrera.',
    },
    benefits: {
      en: 'Trains the whole back with heavy weights, and the bar is steadier than in a barbell row.',
      es: 'Entrena toda la espalda con pesos altos, y la barra es más estable que en el remo con barra.',
      eu: 'Bizkar osoa pisu handiekin lantzen du, eta barra egonkorragoa da barrarekiko arraunean baino.',
    },
    risks: {
      en: 'The lower back holds you up during the whole set; stop when you can no longer keep it flat.',
      es: 'La zona lumbar te sostiene toda la serie; para cuando ya no puedas mantenerla recta.',
      eu: 'Gerrialdeak eusten zaitu serie osoan; gelditu zuzen mantendu ezin duzunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with one foot on each side of the bar.',
          es: 'Colócate con un pie a cada lado de la barra.',
          eu: 'Jarri oin bana barraren alde bakoitzean.',
        },
        {
          en: 'Bend the knees a little, push the hips back and hold the handle with a flat back.',
          es: 'Dobla un poco las rodillas, lleva la cadera atrás y coge el agarre con la espalda recta.',
          eu: 'Tolestu belaunak pixka bat, eraman aldakak atzera eta heldu heldulekuari bizkarra zuzen duzula.',
        },
        {
          en: 'Pull it to the lower chest, squeeze the shoulder blades and lower it slowly until the arms are straight.',
          es: 'Tira hacia la parte baja del pecho, junta las escápulas y baja despacio hasta estirar los brazos.',
          eu: 'Ekarri bularraren behealdera, elkartu omoplatoak eta jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Standing up more with every rep.',
          es: 'Levantar el tronco cada vez más.',
          eu: 'Enborra gero eta gehiago altxatzea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, biceps: 2, 'rear-delts': 2, 'lower-back': 2 },
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'seated-cable-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Seated cable row',
      es: 'Remo sentado en polea',
      eu: 'Arrauna eserita kablean',
    },
    description: {
      en: 'Seated in front of a low pulley, pull the handle to the belly.',
      es: 'Sentado frente a una polea baja, tira del agarre hacia el abdomen.',
      eu: 'Polea baxuaren aurrean eserita, ekarri heldulekua sabelera.',
    },
    benefits: {
      en: 'Trains the whole back sitting down, with a weight that is easy to adjust.',
      es: 'Entrena toda la espalda sentado, con un peso fácil de ajustar.',
      eu: 'Bizkar osoa eserita lantzen du, erraz doitzen den pisuarekin.',
    },
    risks: {
      en: 'Low risk. Pick up and return the handle with the knees bent and the back straight.',
      es: 'Riesgo bajo. Coge y deja el agarre con las rodillas dobladas y la espalda recta.',
      eu: 'Arrisku txikia. Hartu eta utzi heldulekua belaunak tolestuta eta bizkarra zuzen dituzula.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit tall with the feet on the platform, the knees slightly bent and the arms straight.',
          es: 'Siéntate erguido con los pies en la plataforma, las rodillas algo dobladas y los brazos estirados.',
          eu: 'Eseri zuzen oinak plataforman, belaunak pixka bat tolestuta eta besoak luzatuta.',
        },
        {
          en: 'Pull the handle to the belly with the elbows close to the body and squeeze the shoulder blades.',
          es: 'Tira del agarre al abdomen con los codos cerca del cuerpo y junta las escápulas.',
          eu: 'Ekarri heldulekua sabelera ukondoak gorputzetik gertu eta elkartu omoplatoak.',
        },
        {
          en: 'Return slowly, letting the shoulders move forward while the back stays straight.',
          es: 'Vuelve despacio, dejando que los hombros avancen con la espalda recta.',
          eu: 'Itzuli poliki, sorbaldei aurrera joaten utziz bizkarra zuzen duzula.',
        },
      ],
      mistakes: [
        {
          en: 'Rocking back and forth to move more weight.',
          es: 'Balancearse adelante y atrás para mover más peso.',
          eu: 'Aurrera eta atzera kulunkatzea pisu gehiago mugitzeko.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, biceps: 2, 'rear-delts': 2 },
    sports: ['rowing', 'swimming', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'straight-arm-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Straight-arm pulldown',
      es: 'Jalón con brazos rectos',
      eu: 'Tiraketa beso zuzenekin',
    },
    description: {
      en: 'Standing at a high pulley, push the bar down to the thighs with straight arms.',
      es: 'De pie ante una polea alta, baja la barra hasta los muslos con los brazos estirados.',
      eu: 'Polea altuaren aurrean zutik, jaitsi barra izterretaraino besoak luzatuta.',
    },
    benefits: {
      en: 'Works the sides of the back without the biceps getting tired first.',
      es: 'Trabaja los laterales de la espalda sin que se canse antes el bíceps.',
      eu: 'Bizkarraren alboak lantzen ditu bizepsa lehenago nekatu gabe.',
    },
    risks: {
      en: 'Very low risk with a light weight.',
      es: 'Riesgo muy bajo con poco peso.',
      eu: 'Arrisku oso txikia pisu gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand a step away from the pulley and hold the bar with the hands at shoulder width.',
          es: 'Colócate a un paso de la polea y agarra la barra al ancho de los hombros.',
          eu: 'Jarri poleatik urrats batera eta heldu barrari sorbalden zabaleran.',
        },
        {
          en: 'Lean slightly forward from the hips with a flat back.',
          es: 'Inclínate un poco desde la cadera con la espalda recta.',
          eu: 'Makurtu pixka bat aldaketatik bizkarra zuzen duzula.',
        },
        {
          en: 'Keep the elbows almost straight, bring the bar down in an arc to the thighs and let it rise slowly to eye height.',
          es: 'Con los codos casi estirados, baja la barra en arco hasta los muslos y deja que suba despacio hasta los ojos.',
          eu: 'Ukondoak ia luzatuta, jaitsi barra arkuan izterretaraino eta utzi poliki igotzen begien altueraraino.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the elbows, which turns it into a triceps exercise.',
          es: 'Doblar los codos, porque se convierte en un ejercicio de tríceps.',
          eu: 'Ukondoak tolestea, trizeps-ariketa bihurtzen baita.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 1, triceps: 1 },
    sports: ['climbing', 'swimming', 'surfing'],
  },
  {
    id: 'single-arm-dumbbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['dumbbell', 'bench'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Single-arm dumbbell row',
      es: 'Remo unilateral con mancuerna',
      eu: 'Beso bakarreko arrauna mankuernarekin',
    },
    description: {
      en: 'With one hand on a bench, pull a dumbbell up to the hip with the other.',
      es: 'Con una mano en un banco, tira de una mancuerna hacia la cadera con la otra.',
      eu: 'Esku bat bankuan duzula, ekarri mankuerna bat aldakara bestearekin.',
    },
    benefits: {
      en: 'Trains the back one side at a time, and the bench takes the load off the lower back.',
      es: 'Entrena la espalda de un lado cada vez, y el banco descarga la zona lumbar.',
      eu: 'Bizkarra alde banaka lantzen du, eta bankuak gerrialdea arintzen du.',
    },
    risks: {
      en: 'Low risk. Use a weight you can lift without twisting the trunk.',
      es: 'Riesgo bajo. Usa un peso que puedas subir sin girar el tronco.',
      eu: 'Arrisku txikia. Erabili enborra biratu gabe igo dezakezun pisua.',
    },
    instructions: {
      steps: [
        {
          en: 'Put one knee and the hand on that side on the bench and the other foot on the floor, with a flat back.',
          es: 'Apoya una rodilla y la mano de ese lado en el banco y el otro pie en el suelo, con la espalda recta.',
          eu: 'Jarri belaun bat eta alde horretako eskua bankuan eta beste oina lurrean, bizkarra zuzen.',
        },
        {
          en: 'Let the dumbbell hang with a straight arm.',
          es: 'Deja colgar la mancuerna con el brazo estirado.',
          eu: 'Utzi mankuerna zintzilik besoa luzatuta.',
        },
        {
          en: 'Pull the elbow up and back toward the hip, then lower slowly until the arm is straight.',
          es: 'Lleva el codo arriba y atrás, hacia la cadera, y baja despacio hasta estirar el brazo.',
          eu: 'Eraman ukondoa gora eta atzera, aldakarantz, eta jaitsi poliki besoa luzatu arte.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the chest up to lift more.',
          es: 'Girar el pecho hacia arriba para subir más.',
          eu: 'Bularra gora biratzea gehiago igotzeko.',
        },
        {
          en: 'Pulling toward the shoulder instead of the hip.',
          es: 'Tirar hacia el hombro en vez de la cadera.',
          eu: 'Sorbaldarantz tiratzea aldakaren ordez.',
        },
      ],
    },
    muscles: { lats: 4, 'upper-back': 3, biceps: 2, 'rear-delts': 2 },
    sports: ['climbing', 'rowing', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'rack-pull',
    category: 'back',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Rack pull',
      es: 'Peso muerto desde rack',
      eu: 'Rack-etik jasotzea',
    },
    description: {
      en: 'Deadlift that starts with the bar on supports just below the knees.',
      es: 'Peso muerto que empieza con la barra en unos soportes, justo por debajo de las rodillas.',
      eu: 'Pisu hila, barra belaunen azpitxoko euskarrietan hasita.',
    },
    benefits: {
      en: 'Strengthens the back, glutes and grip with a shorter movement, handy if you cannot reach the floor with a flat back.',
      es: 'Fortalece espalda, glúteos y agarre con un recorrido más corto, útil si no llegas al suelo con la espalda recta.',
      eu: 'Bizkarra, gluteoak eta heltze-indarra ibilbide laburragoarekin lantzen ditu, bizkarra zuzen duzula lurrera iristen ez bazara erabilgarria.',
    },
    risks: {
      en: 'It lets you lift more than from the floor, so it is tempting to add too much. Increase the weight in small steps.',
      es: 'Permite levantar más que desde el suelo, y es tentador pasarse. Sube el peso a pasos pequeños.',
      eu: 'Lurretik baino gehiago altxatzen uzten du, eta erraza da gehiegi jartzea. Igo pisua urrats txikietan.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the supports so that the bar is just below the knees.',
          es: 'Coloca los soportes para que la barra quede justo bajo las rodillas.',
          eu: 'Jarri euskarriak barra belaunen azpi-azpian gera dadin.',
        },
        {
          en: 'Stand close, push the hips back, hold the bar and flatten the back.',
          es: 'Acércate, lleva la cadera atrás, agarra la barra y pon la espalda recta.',
          eu: 'Hurbildu, eraman aldakak atzera, heldu barrari eta jarri bizkarra zuzen.',
        },
        {
          en: 'Tighten the belly, push the floor away and stand tall, squeezing the glutes. Lower it slowly to the supports.',
          es: 'Aprieta el abdomen, empuja el suelo y ponte de pie apretando los glúteos. Baja despacio a los soportes.',
          eu: 'Estutu sabela, bultzatu lurra eta zutitu gluteoak estutuz. Jaitsi poliki euskarrietara.',
        },
      ],
      mistakes: [
        {
          en: 'Jerking the bar.',
          es: 'Dar un tirón.',
          eu: 'Tiratze bortitza egitea.',
        },
        {
          en: 'Leaning back at the top.',
          es: 'Inclinarse atrás arriba.',
          eu: 'Goian atzera makurtzea.',
        },
        {
          en: 'Rounding the upper back.',
          es: 'Redondear la espalda alta.',
          eu: 'Goiko bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { 'upper-back': 3, 'lower-back': 3, glutes: 3, hamstrings: 2, forearms: 2 },
    sports: ['football', 'martial-arts'],
  },
  {
    id: 'back-extension',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bench'],
    optionalEquipment: ['dumbbell'],
    pattern: 'hinge',
    level: 1,
    name: {
      en: 'Back extension',
      es: 'Extensión lumbar',
      eu: 'Gerrialdeko luzapena',
    },
    description: {
      en: 'With the hips on a padded bench and the feet held, lower the upper body and lift it until it is straight.',
      es: 'Con la cadera en un banco acolchado y los pies sujetos, baja el tronco y súbelo hasta quedar recto.',
      eu: 'Aldakak banku kuxindunean eta oinak helduta dituzula, jaitsi enborra eta igo zuzen egon arte.',
    },
    benefits: {
      en: 'One of the most direct ways to strengthen the lower back, together with the glutes and the back of the thighs.',
      es: 'Una de las formas más directas de fortalecer la zona lumbar, junto con los glúteos y la parte trasera del muslo.',
      eu: 'Gerrialdea indartzeko modurik zuzenenetakoa, gluteoekin eta izterren atzealdearekin batera.',
    },
    risks: {
      en: 'Low risk; moving the lower back under a light load is good for it. Start with few reps, because it can leave you sore.',
      es: 'Riesgo bajo; mover la zona lumbar con poca carga le sienta bien. Empieza con pocas repeticiones, porque puede dejar agujetas.',
      eu: 'Arrisku txikia; gerrialdea karga txikiarekin mugitzea ona da harentzat. Hasi errepikapen gutxirekin, giharretako mina utz baitezake.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the pad just below the hip bones so you can bend forward freely, and hook the feet.',
          es: 'Coloca el acolchado justo por debajo de los huesos de la cadera para poder doblarte libremente y sujeta los pies.',
          eu: 'Jarri kuxina aldaka-hezurren azpi-azpian libre makurtu ahal izateko, eta finkatu oinak.',
        },
        {
          en: 'Cross the arms on the chest and lower the upper body slowly.',
          es: 'Cruza los brazos en el pecho y baja el tronco despacio.',
          eu: 'Gurutzatu besoak bularrean eta jaitsi enborra poliki.',
        },
        {
          en: 'Lift until the body makes a straight line, squeezing the glutes, and pause.',
          es: 'Sube hasta quedar en línea recta apretando los glúteos y haz una pausa.',
          eu: 'Igo lerro zuzena egin arte gluteoak estutuz, eta egin pausa.',
        },
      ],
      mistakes: [
        {
          en: 'Going up past the straight line.',
          es: 'Subir más allá de la línea recta.',
          eu: 'Lerro zuzenetik gora igotzea.',
        },
        {
          en: 'Swinging up quickly.',
          es: 'Hacerlo con impulso.',
          eu: 'Bultzadaz egitea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy and controlled, hold a light dumbbell against the chest.',
          es: 'Cuando te resulte fácil y lo controles, sujeta una mancuerna ligera contra el pecho.',
          eu: 'Erraza egiten zaizunean eta ondo kontrolatzen duzunean, eutsi mankuerna arin bati bularraren kontra.',
        },
      ],
    },
    muscles: { 'lower-back': 4, glutes: 3, hamstrings: 3 },
    sports: ['running', 'hiking', 'surfing', 'rowing'],
  },
  {
    id: 'dumbbell-shrug',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Dumbbell shrug',
      es: 'Encogimiento de hombros con mancuernas',
      eu: 'Sorbaldak altxatzea mankuernekin',
    },
    description: {
      en: 'Holding a dumbbell in each hand, lift the shoulders toward the ears.',
      es: 'Con una mancuerna en cada mano, sube los hombros hacia las orejas.',
      eu: 'Mankuerna bana eskuetan, igo sorbaldak belarrietarantz.',
    },
    benefits: {
      en: 'Strengthens the muscles between the neck and the shoulders, which help you carry heavy things.',
      es: 'Fortalece los músculos que van del cuello a los hombros, que ayudan a cargar cosas pesadas.',
      eu: 'Lepotik sorbaldetara doazen muskuluak indartzen ditu, gauza astunak eramaten laguntzen dutenak.',
    },
    risks: {
      en: 'Very low risk. Keep the head still and looking forward so the neck stays relaxed.',
      es: 'Riesgo muy bajo. Mantén la cabeza quieta y mirando al frente para no tensar el cuello.',
      eu: 'Arrisku oso txikia. Mantendu burua geldi eta aurrera begira lepoa ez tenkatzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with the dumbbells at your sides and the arms straight.',
          es: 'De pie, con las mancuernas a los lados y los brazos estirados.',
          eu: 'Zutik, mankuernak alboetan eta besoak luzatuta.',
        },
        {
          en: 'Lift the shoulders straight up as high as you can, pause for a second and lower them slowly all the way down.',
          es: 'Sube los hombros rectos todo lo que puedas, haz una pausa de un segundo y bájalos despacio del todo.',
          eu: 'Igo sorbaldak zuzen ahal duzun guztia, egin segundo bateko pausa eta jaitsi poliki guztiz.',
        },
      ],
      mistakes: [
        {
          en: 'Rolling the shoulders in circles.',
          es: 'Hacer círculos con los hombros.',
          eu: 'Sorbaldekin zirkuluak egitea.',
        },
        {
          en: 'Bending the elbows.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
        {
          en: 'Jerking the weight up.',
          es: 'Dar tirones.',
          eu: 'Tiraka aritzea.',
        },
      ],
    },
    muscles: { 'upper-back': 3, forearms: 2, neck: 1 },
    sports: ['martial-arts', 'climbing'],
  },
  {
    id: 'band-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['resistance-band'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Band row',
      es: 'Remo con banda',
      eu: 'Arrauna bandarekin',
    },
    description: {
      en: 'Standing, pull a band fixed in front of you toward the ribs.',
      es: 'De pie, tira hacia las costillas de una banda fijada delante de ti.',
      eu: 'Zutik, ekarri saihetsetara aurrean finkatutako banda bat.',
    },
    benefits: {
      en: 'Trains the back and arms anywhere, and gets harder the further you stand from the anchor.',
      es: 'Entrena la espalda y los brazos en cualquier sitio, y cuesta más cuanto más te alejas del anclaje.',
      eu: 'Bizkarra eta besoak edonon lantzen ditu, eta aingurutik zenbat eta urrunago, orduan eta gogorragoa da.',
    },
    risks: {
      en: 'Low risk. Check that the band is well fixed and has no tears, so that it cannot snap back at you.',
      es: 'Riesgo bajo. Comprueba que la banda está bien fijada y sin cortes, para que no pueda soltarse hacia ti.',
      eu: 'Arrisku txikia. Egiaztatu banda ondo finkatuta eta urratu gabe dagoela, zugana jauzi egin ez dezan.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band at chest height, hold both ends and step back until it is tight, with one foot slightly in front.',
          es: 'Fija la banda a la altura del pecho, coge los extremos y retrocede hasta tensarla, con un pie algo adelantado.',
          eu: 'Finkatu banda bularraren altueran, heldu muturrei eta egin atzera tenkatu arte, oin bat pixka bat aurrerago.',
        },
        {
          en: 'Stand tall and pull the elbows back close to the body, squeeze the shoulder blades and return slowly until the arms are straight.',
          es: 'Erguido, lleva los codos atrás cerca del cuerpo, junta las escápulas y vuelve despacio hasta estirar los brazos.',
          eu: 'Zuzen egonda, eraman ukondoak atzera gorputzetik gertu, elkartu omoplatoak eta itzuli poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back.',
          es: 'Inclinarse atrás.',
          eu: 'Atzera makurtzea.',
        },
        {
          en: 'Letting the band pull your arms forward fast.',
          es: 'Dejar que la banda tire de golpe de los brazos.',
          eu: 'Bandari besoak kolpean aurrera eramaten uztea.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 2, biceps: 2, 'rear-delts': 2 },
    sports: ['rowing', 'tennis', 'surfing', 'padel'],
  },
  {
    id: 'chest-supported-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell', 'bench'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Chest-supported row',
      es: 'Remo apoyado en banco',
      eu: 'Bankuan babestutako arrauna',
    },
    description: {
      en: 'Lying face down on a tilted bench, pull two dumbbells up to the ribs.',
      es: 'Tumbado boca abajo en un banco inclinado, tira de dos mancuernas hacia las costillas.',
      eu: 'Banku inklinatuan ahoz behera etzanda, ekarri bi mankuerna saihetsetara.',
    },
    benefits: {
      en: 'The bench holds you up, so the upper back works hard and the lower back rests.',
      es: 'El banco te sostiene, así que la espalda alta trabaja mucho y la zona lumbar descansa.',
      eu: 'Bankuak eusten zaitu; beraz, goiko bizkarrak asko lan egiten du eta gerrialdeak atseden hartzen du.',
    },
    risks: {
      en: 'Very low risk. A folded towel under the chest makes the bench more comfortable.',
      es: 'Riesgo muy bajo. Una toalla doblada bajo el pecho hace el banco más cómodo.',
      eu: 'Arrisku oso txikia. Bularraren azpian eskuoihal tolestu bat jarrita, bankua erosoagoa da.',
    },
    instructions: {
      steps: [
        {
          en: 'Tilt the bench 30 to 45 degrees and lie with the chest on it and the feet on the floor.',
          es: 'Inclina el banco de 30 a 45 grados y túmbate con el pecho apoyado y los pies en el suelo.',
          eu: 'Inklinatu bankua 30-45 gradu eta etzan bularra bermatuta eta oinak lurrean.',
        },
        {
          en: 'Let the dumbbells hang with straight arms.',
          es: 'Deja colgar las mancuernas con los brazos estirados.',
          eu: 'Utzi mankuernak zintzilik besoak luzatuta.',
        },
        {
          en: 'Pull the elbows up and back, squeeze the shoulder blades for a second and lower slowly.',
          es: 'Lleva los codos arriba y atrás, junta las escápulas un segundo y baja despacio.',
          eu: 'Eraman ukondoak gora eta atzera, elkartu omoplatoak segundo batez eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the chest off the bench.',
          es: 'Despegar el pecho del banco.',
          eu: 'Bularra bankutik altxatzea.',
        },
        {
          en: 'Shrugging the shoulders toward the ears.',
          es: 'Subir los hombros hacia las orejas.',
          eu: 'Sorbaldak belarrietarantz igotzea.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, biceps: 2, 'rear-delts': 2 },
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'hip-thrust',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Hip thrust',
      es: 'Empuje de cadera',
      eu: 'Aldaka-bultzada',
    },
    description: {
      en: 'With the upper back on a bench and a barbell over the hips, lift the hips until the body is level.',
      es: 'Con la espalda alta en un banco y una barra sobre la cadera, sube la cadera hasta quedar en horizontal.',
      eu: 'Goiko bizkarra bankuan eta barra bat aldaken gainean, igo aldakak horizontal egon arte.',
    },
    benefits: {
      en: 'One of the best exercises for the glutes, with little work for the lower back.',
      es: 'Uno de los mejores ejercicios para los glúteos, con poco trabajo para la zona lumbar.',
      eu: 'Gluteoetarako ariketarik onenetakoa, gerrialdeari lan gutxi emanda.',
    },
    risks: {
      en: 'Put a thick pad on the bar to protect the hip bones, and push the bench against a wall so it does not slide.',
      es: 'Pon una almohadilla gruesa en la barra para proteger los huesos de la cadera y apoya el banco en la pared para que no se mueva.',
      eu: 'Jarri kuxin lodi bat barran aldaka-hezurrak babesteko, eta jarri bankua hormaren kontra mugi ez dadin.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit on the floor with the lower edge of the shoulder blades against the bench and the bar over the hips.',
          es: 'Siéntate en el suelo con la parte baja de las escápulas contra el banco y la barra sobre la cadera.',
          eu: 'Eseri lurrean omoplatoen behealdea bankuaren kontra eta barra aldaken gainean.',
        },
        {
          en: 'Place the feet flat at hip width, so that the shins are vertical at the top.',
          es: 'Pon los pies planos al ancho de la cadera, de modo que las espinillas queden verticales arriba.',
          eu: 'Jarri oinak lau aldaken zabaleran, bernak goian bertikal gera daitezen.',
        },
        {
          en: 'Tuck the chin, push through the heels and lift the hips until the body is level. Squeeze the glutes and lower slowly.',
          es: 'Mete la barbilla, empuja con los talones y sube la cadera hasta la horizontal. Aprieta los glúteos y baja despacio.',
          eu: 'Sartu kokotsa, bultzatu orpoekin eta igo aldakak horizontal egon arte. Estutu gluteoak eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back.',
          es: 'Arquear la zona lumbar.',
          eu: 'Gerrialdea arkuatzea.',
        },
        {
          en: 'Placing the feet too far away.',
          es: 'Poner los pies demasiado lejos.',
          eu: 'Oinak urrunegi jartzea.',
        },
      ],
    },
    muscles: { glutes: 4, hamstrings: 1, quads: 1, abs: 1 },
    sports: ['running', 'cycling'],
  },
  {
    id: 'leg-curl',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Leg curl',
      es: 'Curl femoral',
      eu: 'Hankako curl-a',
    },
    description: {
      en: 'On a machine, bend the knees against a pad to bring the heels toward the glutes.',
      es: 'En una máquina, dobla las rodillas contra un rodillo para llevar los talones hacia los glúteos.',
      eu: 'Makinan, tolestu belaunak arrabol baten kontra orpoak gluteoetarantz eramateko.',
    },
    benefits: {
      en: 'Trains the back of the thighs by bending the knee, something squats and deadlifts barely do.',
      es: 'Entrena la parte trasera del muslo doblando la rodilla, algo que sentadillas y pesos muertos apenas hacen.',
      eu: 'Izterren atzealdea belauna tolestuz lantzen du, squatek eta pisu hilek ia egiten ez dutena.',
    },
    risks: {
      en: 'Very low risk. Point the toes if the calves cramp.',
      es: 'Riesgo muy bajo. Estira la punta de los pies si te dan calambres en los gemelos.',
      eu: 'Arrisku oso txikia. Luzatu oin-puntak bikietan karranpak izanez gero.',
    },
    instructions: {
      steps: [
        {
          en: 'Line up the knees with the turning point of the machine and put the pad just above the heels.',
          es: 'Alinea las rodillas con el eje de la máquina y coloca el rodillo justo por encima de los talones.',
          eu: 'Lerrokatu belaunak makinaren ardatzarekin eta jarri arrabola orpoen gain-gainean.',
        },
        {
          en: 'Bend the knees as far as you can, pause and return slowly until the legs are almost straight.',
          es: 'Dobla las rodillas todo lo que puedas, haz una pausa y vuelve despacio hasta casi estirar las piernas.',
          eu: 'Tolestu belaunak ahal duzun guztia, egin pausa eta itzuli poliki hankak ia luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the hips off the pad.',
          es: 'Despegar la cadera.',
          eu: 'Aldakak euskarritik altxatzea.',
        },
        {
          en: 'Letting the weight drop on the way back.',
          es: 'Dejar caer el peso al volver.',
          eu: 'Itzultzean pisua erortzen uztea.',
        },
      ],
    },
    muscles: { hamstrings: 4, calves: 1 },
    sports: ['running', 'football'],
  },
  {
    id: 'leg-extension',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Leg extension',
      es: 'Extensión de cuádriceps',
      eu: 'Koadrizeps luzatzea',
    },
    description: {
      en: 'Seated in a machine, straighten the knees against a pad on the shins.',
      es: 'Sentado en una máquina, estira las rodillas contra un rodillo en las espinillas.',
      eu: 'Makinan eserita, luzatu belaunak bernen gaineko arrabol baten kontra.',
    },
    benefits: {
      en: 'Trains the front of the thighs on its own, with nothing to balance.',
      es: 'Entrena la parte delantera del muslo por separado, sin tener que mantener el equilibrio.',
      eu: 'Izterren aurrealdea bakarrik lantzen du, orekari eutsi beharrik gabe.',
    },
    risks: {
      en: 'Safe for healthy knees. If you feel pain under the kneecap, use less weight or stop a little before the legs are straight.',
      es: 'Es seguro para rodillas sanas. Si notas dolor bajo la rótula, usa menos peso o para un poco antes de estirar del todo.',
      eu: 'Segurua da belaun osasuntsuentzat. Belaun-hezurraren azpian mina sentitzen baduzu, erabili pisu gutxiago edo gelditu guztiz luzatu baino pixka bat lehenago.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the back against the pad, the knees in line with the turning point of the machine and the pad just above the feet.',
          es: 'Siéntate con la espalda apoyada, las rodillas alineadas con el eje de la máquina y el rodillo justo por encima de los pies.',
          eu: 'Eseri bizkarra bermatuta, belaunak makinaren ardatzarekin lerroan eta arrabola oinen gain-gainean.',
        },
        {
          en: 'Straighten the legs, squeeze the thighs for a second and lower slowly.',
          es: 'Estira las piernas, aprieta los muslos un segundo y baja despacio.',
          eu: 'Luzatu hankak, estutu izterrak segundo batez eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Kicking the weight up.',
          es: 'Lanzar el peso de una patada.',
          eu: 'Pisua ostiko batez igotzea.',
        },
        {
          en: 'Lifting the hips off the seat.',
          es: 'Levantar la cadera del asiento.',
          eu: 'Aldakak eserlekutik altxatzea.',
        },
      ],
    },
    muscles: { quads: 4 },
    sports: ['cycling', 'running'],
  },
  {
    id: 'standing-calf-raise',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Standing calf raise',
      es: 'Elevación de talones de pie',
      eu: 'Orpo-igoerak zutik',
    },
    description: {
      en: 'Standing with dumbbells, rise onto the toes and lower the heels slowly.',
      es: 'De pie con mancuernas, ponte de puntillas y baja los talones despacio.',
      eu: 'Zutik mankuernekin, igo behatz-puntetan eta jaitsi orpoak poliki.',
    },
    benefits: {
      en: 'The most direct way to strengthen the calves, which push you when you walk, run and jump.',
      es: 'La forma más directa de fortalecer los gemelos, que te impulsan al caminar, correr y saltar.',
      eu: 'Bikiak indartzeko modurik zuzenena; haiek bultzatzen zaituzte ibiltzean, korrika egitean eta jauzi egitean.',
    },
    risks: {
      en: 'Very low risk. The calves can be very sore the first times, so start with few sets.',
      es: 'Riesgo muy bajo. Las primeras veces puede dejar muchas agujetas en los gemelos, así que empieza con pocas series.',
      eu: 'Arrisku oso txikia. Lehen aldietan giharretako min handia utz dezake bikietan; hasi serie gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbells at your sides and stand with the balls of the feet on a step, or flat on the floor.',
          es: 'Con las mancuernas a los lados, apoya la parte delantera de los pies en un escalón, o ponte en el suelo.',
          eu: 'Mankuernak alboetan, jarri oinen aurrealdea maila batean, edo egin lurrean.',
        },
        {
          en: 'Lower the heels until you feel a stretch, rise as high as you can, pause for a second and lower slowly.',
          es: 'Baja los talones hasta notar un estiramiento, sube todo lo que puedas, haz una pausa de un segundo y baja despacio.',
          eu: 'Jaitsi orpoak luzaketa sentitu arte, igo ahal duzun guztia, egin segundo bateko pausa eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bouncing at the bottom.',
          es: 'Rebotar abajo.',
          eu: 'Behean errebote egitea.',
        },
        {
          en: 'Doing small, quick reps.',
          es: 'Hacer repeticiones cortas y rápidas.',
          eu: 'Errepikapen labur eta azkarrak egitea.',
        },
      ],
    },
    muscles: { calves: 4 },
    sports: ['running', 'hiking', 'tennis', 'padel'],
  },
  {
    id: 'seated-calf-raise',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Seated calf raise',
      es: 'Elevación de talones sentado',
      eu: 'Orpo-igoerak eserita',
    },
    description: {
      en: 'Sitting with a weight on the knees, rise onto the toes and lower the heels slowly.',
      es: 'Sentado con un peso sobre las rodillas, sube los talones y bájalos despacio.',
      eu: 'Eserita pisu bat belaunen gainean duzula, igo orpoak eta jaitsi poliki.',
    },
    benefits: {
      en: 'With the knees bent, the deep part of the calf does more of the work. It helps with long runs and walks.',
      es: 'Con las rodillas dobladas trabaja más la parte profunda de la pantorrilla, útil para correr y caminar mucho rato.',
      eu: 'Belaunak tolestuta, bernako muskulu sakonak gehiago lan egiten du, korrika eta ibilaldi luzeetarako erabilgarria.',
    },
    risks: {
      en: 'Very low risk. Start with few sets to avoid very sore calves.',
      es: 'Riesgo muy bajo. Empieza con pocas series para evitar muchas agujetas.',
      eu: 'Arrisku oso txikia. Hasi serie gutxirekin giharretako min handia saihesteko.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the pads on the lower thighs and the balls of the feet on the platform.',
          es: 'Siéntate con los rodillos sobre los muslos, cerca de las rodillas, y la parte delantera de los pies en la plataforma.',
          eu: 'Eseri arrabolak izterren gainean, belaunetatik gertu, eta oinen aurrealdea plataforman.',
        },
        {
          en: 'Release the safety, lower the heels until you feel a stretch, push up as high as you can and pause. Lower slowly.',
          es: 'Quita el seguro, baja los talones hasta notar un estiramiento, sube todo lo que puedas y haz una pausa. Baja despacio.',
          eu: 'Askatu segurtasuna, jaitsi orpoak luzaketa sentitu arte, igo ahal duzun guztia eta egin pausa. Jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bouncing with short, quick movements.',
          es: 'Rebotar con movimientos cortos y rápidos.',
          eu: 'Mugimendu labur eta azkarrekin errebote egitea.',
        },
      ],
    },
    muscles: { calves: 3 },
    sports: ['running', 'hiking', 'tennis', 'padel'],
  },
  {
    id: 'sumo-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Sumo deadlift',
      es: 'Peso muerto sumo',
      eu: 'Sumo pisu hila',
    },
    description: {
      en: 'Deadlift with the feet very wide and the hands between the knees.',
      es: 'Peso muerto con los pies muy separados y las manos entre las rodillas.',
      eu: 'Pisu hila oinak oso bereizita eta eskuak belaunen artean dituzula.',
    },
    benefits: {
      en: 'Works the glutes, thighs and inner thighs, with the back more upright than in the normal deadlift.',
      es: 'Trabaja glúteos y muslos, también la cara interna, con la espalda más erguida que en el peso muerto normal.',
      eu: 'Gluteoak eta izterrak lantzen ditu, bizkarra pisu hil arruntean baino zutago duzula.',
    },
    risks: {
      en: 'The inner thighs need time to get used to the wide stance; start with a light bar and bring the feet closer if the hips pinch.',
      es: 'La cara interna de los muslos necesita tiempo para acostumbrarse a la postura; empieza con poco peso y junta algo los pies si notas un pinchazo en la cadera.',
      eu: 'Izterren barrualdeak denbora behar du jarrera zabalera ohitzeko; hasi barra arinarekin eta hurbildu oinak aldakan ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand close to the bar with the feet wide and the toes turned out.',
          es: 'Ponte cerca de la barra con los pies muy separados y las puntas hacia fuera.',
          eu: 'Jarri barratik gertu oinak oso bereizita eta behatz-puntak kanpora.',
        },
        {
          en: 'Push the knees out over the toes, lower the hips and hold the bar between the legs with straight arms.',
          es: 'Lleva las rodillas hacia fuera, sobre los pies, baja la cadera y agarra la barra entre las piernas con los brazos estirados.',
          eu: 'Eraman belaunak kanpora, oinen gainera, jaitsi aldakak eta heldu barrari hanken artean besoak luzatuta.',
        },
        {
          en: 'Flatten the back, tighten the belly and push the floor apart until you stand tall. Lower with control.',
          es: 'Pon la espalda recta, aprieta el abdomen y empuja el suelo hasta quedar de pie. Baja con control.',
          eu: 'Jarri bizkarra zuzen, estutu sabela eta bultzatu lurra zutik egon arte. Jaitsi kontrolarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Knees falling inward.',
          es: 'Rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Hips shooting up first.',
          es: 'Subir primero la cadera.',
          eu: 'Aldakak lehenik igotzea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: {
      glutes: 4,
      quads: 3,
      adductors: 3,
      'lower-back': 3,
      hamstrings: 2,
      'upper-back': 2,
      forearms: 2,
    },
    sports: ['football', 'martial-arts'],
  },
  {
    id: 'hack-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['machine'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Hack squat',
      es: 'Hack squat',
      eu: 'Hack squata',
    },
    description: {
      en: 'Squat in a machine with the back against a sliding pad.',
      es: 'Sentadilla en una máquina con la espalda contra un respaldo que se desliza.',
      eu: 'Squata makina batean, bizkarra irristatzen den euskarri baten kontra.',
    },
    benefits: {
      en: 'Works the front of the thighs very hard without having to balance a bar.',
      es: 'Trabaja mucho la parte delantera del muslo sin tener que equilibrar una barra.',
      eu: 'Izterren aurrealdea asko lantzen du barrarik orekatu beharrik gabe.',
    },
    risks: {
      en: 'Go only as deep as you can with the hips on the pad, and learn how the safety stops work before you add weight.',
      es: 'Baja solo mientras la cadera siga en el respaldo y aprende a usar los seguros antes de añadir peso.',
      eu: 'Jaitsi aldakak euskarrian dauden bitartean bakarrik, eta ikasi segurtasunak erabiltzen pisua gehitu aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the shoulders under the pads, the back flat and the feet at shoulder width in the middle of the platform.',
          es: 'Coloca los hombros bajo las almohadillas, la espalda apoyada y los pies al ancho de los hombros en el centro de la plataforma.',
          eu: 'Jarri sorbaldak kuxinen azpian, bizkarra bermatuta eta oinak sorbalden zabaleran plataformaren erdian.',
        },
        {
          en: 'Release the safety and lower slowly until the thighs are about parallel to the platform, then push through the whole foot.',
          es: 'Quita el seguro y baja despacio hasta que los muslos queden casi paralelos a la plataforma, y empuja con todo el pie.',
          eu: 'Askatu segurtasuna eta jaitsi poliki izterrak plataformarekiko ia paralelo egon arte, eta bultzatu oin osoarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Lifting the heels.',
          es: 'Levantar los talones.',
          eu: 'Orpoak altxatzea.',
        },
        {
          en: 'Slamming the knees straight at the top.',
          es: 'Estirar las rodillas de golpe.',
          eu: 'Belaunak kolpean luzatzea.',
        },
      ],
    },
    muscles: { quads: 4, glutes: 3 },
    sports: ['skiing', 'cycling'],
  },
  {
    id: 'reverse-lunge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    warmupSets: true,
    pattern: 'lunge',
    level: 1,
    name: {
      en: 'Reverse lunge',
      es: 'Zancada inversa',
      eu: 'Atzerako urratsa',
    },
    description: {
      en: 'Step backward and lower the back knee toward the floor, then return to standing.',
      es: 'Da un paso atrás, baja la rodilla de atrás hacia el suelo y vuelve a ponerte de pie.',
      eu: 'Eman urrats bat atzera, jaitsi atzeko belauna lurrerantz eta itzuli zutik.',
    },
    benefits: {
      en: 'Strengthens thighs and glutes one leg at a time. Stepping back is steadier and usually more comfortable for the knee than stepping forward.',
      es: 'Fortalece muslos y glúteos con una pierna cada vez. El paso atrás da más estabilidad y suele ser más cómodo para la rodilla que el paso adelante.',
      eu: 'Izterrak eta gluteoak hanka banaka indartzen ditu. Atzerako urratsa egonkorragoa da, eta belaunarentzat aurrerakoa baino erosoagoa izan ohi da.',
    },
    risks: {
      en: 'Low risk. Learn it without weight first, near a wall if you lose your balance.',
      es: 'Riesgo bajo. Apréndelo primero sin peso, cerca de una pared si pierdes el equilibrio.',
      eu: 'Arrisku txikia. Ikasi lehenik pisurik gabe, horma baten ondoan oreka galtzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall. Take a long step back and lower straight down until both knees are bent to about 90 degrees.',
          es: 'De pie, con el cuerpo recto. Da un paso largo atrás y baja recto hasta doblar las dos rodillas unos 90 grados.',
          eu: 'Zutik, gorputza zuzen. Eman urrats luze bat atzera eta jaitsi zuzen bi belaunak 90 gradu inguru tolestu arte.',
        },
        {
          en: 'Push through the front foot to come back up.',
          es: 'Empuja con el pie de delante para volver.',
          eu: 'Bultzatu aurreko oinarekin itzultzeko.',
        },
        {
          en: 'Finish the reps and switch legs.',
          es: 'Termina las repeticiones y cambia de pierna.',
          eu: 'Amaitu errepikapenak eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Stepping back in line with the front foot, which costs you balance.',
          es: 'Poner el pie de atrás en línea con el de delante, porque se pierde el equilibrio.',
          eu: 'Atzeko oina aurrekoaren lerroan jartzea, oreka galtzen baita.',
        },
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Aurreko belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en cada mano a los lados.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1, abs: 1 },
    sports: ['running', 'basketball', 'football', 'cycling', 'hiking', 'tennis', 'padel'],
  },
  {
    id: 'lateral-lunge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    warmupSets: true,
    pattern: 'lunge',
    level: 1,
    name: {
      en: 'Lateral lunge',
      es: 'Zancada lateral',
      eu: 'Alboko aurrerapausoa',
    },
    description: {
      en: 'Step out to one side and sit into that leg while the other stays straight.',
      es: 'Da un paso hacia un lado y baja sobre esa pierna mientras la otra queda estirada.',
      eu: 'Eman urrats bat albora eta jaitsi hanka horren gainean, bestea luzatuta duzula.',
    },
    benefits: {
      en: 'Strengthens the inner thighs, glutes and thighs with a sideways movement that few exercises train.',
      es: 'Fortalece los glúteos y los muslos, también la cara interna, con un movimiento lateral que pocos ejercicios trabajan.',
      eu: 'Gluteoak eta izterrak indartzen ditu, barrualdea barne, ariketa gutxik lantzen duten alboko mugimenduarekin.',
    },
    risks: {
      en: 'Low risk. Start without weight and with a shallow bend, because the inner thighs get sore easily.',
      es: 'Riesgo bajo. Empieza sin peso y bajando poco, porque la cara interna de los muslos se resiente con facilidad.',
      eu: 'Arrisku txikia. Hasi pisurik gabe eta gutxi jaitsiz, izterren barrualdea erraz mintzen baita.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet together and take a wide step to one side.',
          es: 'De pie con los pies juntos, da un paso ancho hacia un lado.',
          eu: 'Zutik oinak elkarrekin, eman urrats zabal bat albora.',
        },
        {
          en: 'Push the hips back and bend that knee, keeping it over the toes, while the other leg stays straight with the foot flat. Push off the floor to return.',
          es: 'Lleva la cadera atrás y dobla esa rodilla, sobre los dedos del pie, mientras la otra pierna queda estirada con el pie plano. Empuja el suelo para volver.',
          eu: 'Eraman aldakak atzera eta tolestu belaun hori, behatzen gainean, beste hanka luzatuta eta oina lau dituzula. Bultzatu lurra itzultzeko.',
        },
        {
          en: 'Finish the reps and switch sides.',
          es: 'Termina y cambia de lado.',
          eu: 'Amaitu eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Bending only the knee without sending the hips back.',
          es: 'Doblar solo la rodilla sin llevar la cadera atrás.',
          eu: 'Belauna bakarrik tolestea aldakak atzera eraman gabe.',
        },
        {
          en: 'Lifting the heel.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
      ],
      options: [
        {
          en: 'Once you go deep with control, hold a dumbbell at the chest.',
          es: 'Cuando bajes mucho con control, sujeta una mancuerna junto al pecho.',
          eu: 'Kontrolarekin sakon jaisten zarenean, eutsi mankuerna bati bularraren kontra.',
        },
      ],
    },
    muscles: { adductors: 3, quads: 3, glutes: 3 },
    sports: ['martial-arts', 'tennis', 'skiing', 'surfing', 'football', 'padel'],
  },
  {
    id: 'arnold-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Arnold press',
      es: 'Press Arnold',
      eu: 'Arnold press-a',
    },
    description: {
      en: 'Dumbbell press that starts with the palms facing you and turns them forward on the way up.',
      es: 'Press con mancuernas que empieza con las palmas hacia ti y las gira hacia delante al subir.',
      eu: 'Mankuerna-press-a, esku-ahurrak zuri begira hasi eta igotzean aurrera biratuz.',
    },
    benefits: {
      en: 'Works the front and side of the shoulders and the triceps in one smooth movement.',
      es: 'Trabaja la parte delantera y lateral del hombro y el tríceps en un movimiento fluido.',
      eu: 'Sorbaldaren aurrealdea eta alboa eta trizepsa mugimendu jarraitu batean lantzen ditu.',
    },
    risks: {
      en: 'Use a bit less weight than in a normal dumbbell press. If a shoulder pinches while turning, do the normal version.',
      es: 'Usa algo menos de peso que en el press normal. Si notas un pinchazo en el hombro al girar, haz la versión normal.',
      eu: 'Erabili press arruntean baino pixka bat pisu gutxiago. Biratzean sorbaldan ziztada sentitzen baduzu, egin bertsio arrunta.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit tall with the dumbbells in front of the shoulders and the palms facing you.',
          es: 'Siéntate erguido con las mancuernas delante de los hombros y las palmas hacia ti.',
          eu: 'Eseri zuzen mankuernak sorbalden aurrean eta esku-ahurrak zuri begira.',
        },
        {
          en: 'Open the elbows to the sides and turn the palms forward as you push up, until the arms are straight. Reverse the same path slowly.',
          es: 'Abre los codos hacia los lados y gira las palmas al frente mientras empujas, hasta estirar los brazos. Vuelve despacio por el mismo camino.',
          eu: 'Ireki ukondoak alboetara eta biratu esku-ahurrak aurrera bultzatzen duzun bitartean, besoak luzatu arte. Itzuli poliki bide beretik.',
        },
      ],
      mistakes: [
        {
          en: 'Turning first and pressing later instead of doing both together.',
          es: 'Girar primero y empujar después en vez de hacerlo a la vez.',
          eu: 'Lehenik biratu eta gero bultzatzea, biak batera egin beharrean.',
        },
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, 'side-delts': 2, triceps: 2 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'upright-row',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['barbell'],
    pattern: 'isolation',
    level: 2,
    name: {
      en: 'Upright row',
      es: 'Remo al mentón',
      eu: 'Tiraketa kokotsera',
    },
    description: {
      en: 'Standing, pull a barbell up along the body to the lower chest, leading with the elbows.',
      es: 'De pie, sube una barra pegada al cuerpo hasta la parte baja del pecho, guiando con los codos.',
      eu: 'Zutik, igo barra gorputzetik gertu bularraren behealderaino, ukondoekin gidatuz.',
    },
    benefits: {
      en: 'Works the side of the shoulders and the muscles between neck and shoulders at once.',
      es: 'Trabaja a la vez el lateral de los hombros y los músculos entre el cuello y los hombros.',
      eu: 'Sorbalden alboa eta lepoaren eta sorbalden arteko muskuluak batera lantzen ditu.',
    },
    risks: {
      en: 'Some shoulders dislike this movement. A wider grip and stopping at chest height usually solve it; if not, do lateral raises.',
      es: 'A algunos hombros no les sienta bien. Suele bastar con un agarre más ancho y parar a la altura del pecho; si no, haz elevaciones laterales.',
      eu: 'Sorbalda batzuei ez zaie mugimendu hau ondo etortzen. Heldulekua zabalduta eta bularraren altueran geldituta konpondu ohi da; bestela, egin alboko jasotzeak.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar in front of the thighs with the hands at shoulder width or a little wider.',
          es: 'Sujeta la barra delante de los muslos con las manos al ancho de los hombros o algo más.',
          eu: 'Eutsi barrari izterren aurrean, eskuak sorbalden zabaleran edo pixka bat zabalago.',
        },
        {
          en: 'Lift the elbows out to the sides and let the bar follow close to the body until it reaches the lower chest, then lower slowly.',
          es: 'Sube los codos hacia los lados y deja que la barra siga pegada al cuerpo hasta la parte baja del pecho, y baja despacio.',
          eu: 'Igo ukondoak alboetara eta utzi barrari gorputzetik gertu jarraitzen bularraren behealderaino, eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Gripping with the hands close together.',
          es: 'Agarrar con las manos juntas.',
          eu: 'Eskuak elkarrengandik gertu jartzea.',
        },
        {
          en: 'Lifting the hands higher than the elbows.',
          es: 'Subir las manos más que los codos.',
          eu: 'Eskuak ukondoak baino gorago igotzea.',
        },
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
      ],
    },
    muscles: { 'side-delts': 3, 'upper-back': 3, biceps: 1 },
    sports: ['swimming', 'tennis'],
  },
  {
    id: 'landmine-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['barbell'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Landmine press',
      es: 'Press landmine',
      eu: 'Landmine press-a',
    },
    description: {
      en: 'Push up and forward the free end of a barbell whose other end is fixed to the floor.',
      es: 'Empuja hacia arriba y adelante el extremo libre de una barra fijada al suelo por el otro lado.',
      eu: 'Bultzatu gora eta aurrera beste muturretik lurrera finkatutako barra baten mutur librea.',
    },
    benefits: {
      en: 'Trains the shoulder, upper chest and triceps, a good choice if pushing straight overhead is uncomfortable.',
      es: 'Entrena el hombro, la parte alta del pecho y el tríceps, buena opción si empujar recto hacia arriba te incomoda.',
      eu: 'Sorbalda, bularraren goiko aldea eta trizepsa lantzen ditu, zuzen gora bultzatzea deserosoa bazaizu aukera ona.',
    },
    risks: {
      en: 'Low risk. Fix the other end of the bar in a corner or a holder so that it does not slip.',
      es: 'Riesgo bajo. Fija el otro extremo en una esquina o un soporte para que no resbale.',
      eu: 'Arrisku txikia. Finkatu beste muturra izkina batean edo euskarri batean irrista ez dadin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand facing the bar and hold its end at the shoulder with one hand.',
          es: 'Ponte de cara a la barra y sujeta el extremo junto al hombro con una mano.',
          eu: 'Jarri barrari begira eta eutsi muturrari sorbaldaren ondoan esku batekin.',
        },
        {
          en: 'Feet at hip width, belly and glutes tight.',
          es: 'Pies al ancho de la cadera, abdomen y glúteos apretados.',
          eu: 'Oinak aldaken zabaleran, sabela eta gluteoak estututa.',
        },
        {
          en: 'Push up and forward until the arm is straight, leaning in very slightly, then lower slowly to the shoulder.',
          es: 'Empuja hacia arriba y adelante hasta estirar el brazo, inclinándote muy poco, y baja despacio al hombro.',
          eu: 'Bultzatu gora eta aurrera besoa luzatu arte, oso gutxi makurtuz, eta jaitsi poliki sorbaldara.',
        },
        {
          en: 'Finish and switch arms.',
          es: 'Termina y cambia de brazo.',
          eu: 'Amaitu eta aldatu besoa.',
        },
      ],
      mistakes: [
        {
          en: 'Twisting the trunk.',
          es: 'Girar el tronco.',
          eu: 'Enborra biratzea.',
        },
        {
          en: 'Arching the lower back.',
          es: 'Arquear la zona lumbar.',
          eu: 'Gerrialdea arkuatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 3, chest: 2, triceps: 2, abs: 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'rear-delt-machine',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Rear delt machine',
      es: 'Máquina de deltoide posterior',
      eu: 'Atzeko sorbaldaren makina',
    },
    description: {
      en: 'Seated facing the pad of a machine, open the arms backward against its handles.',
      es: 'Sentado de cara al respaldo de una máquina, abre los brazos hacia atrás contra los agarres.',
      eu: 'Makinaren euskarriari begira eserita, ireki besoak atzera heldulekuen kontra.',
    },
    benefits: {
      en: 'Trains the back of the shoulders without the lower back having to hold you up.',
      es: 'Entrena la parte trasera de los hombros sin que la zona lumbar tenga que sostenerte.',
      eu: 'Sorbalden atzealdea lantzen du, gerrialdeak zu eutsi beharrik gabe.',
    },
    risks: {
      en: 'Very low risk with a light weight.',
      es: 'Riesgo muy bajo con poco peso.',
      eu: 'Arrisku oso txikia pisu gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so the handles are at shoulder height and rest the chest on the pad.',
          es: 'Ajusta el asiento para que los agarres queden a la altura de los hombros y apoya el pecho.',
          eu: 'Doitu eserlekua heldulekuak sorbalden altueran egon daitezen eta bermatu bularra.',
        },
        {
          en: 'With the elbows slightly bent, open the arms out and back until they are in line with the shoulders, pause and return slowly.',
          es: 'Con los codos algo doblados, abre los brazos hacia fuera y atrás hasta la línea de los hombros, haz una pausa y vuelve despacio.',
          eu: 'Ukondoak pixka bat tolestuta, ireki besoak kanpora eta atzera sorbalden lerrora arte, egin pausa eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
        {
          en: 'Pushing the chest off the pad.',
          es: 'Despegar el pecho.',
          eu: 'Bularra euskarritik bereiztea.',
        },
      ],
    },
    muscles: { 'rear-delts': 4, 'upper-back': 2 },
    sports: ['swimming', 'rowing'],
  },
  {
    id: 'cable-lateral-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Cable lateral raise',
      es: 'Elevación lateral en polea',
      eu: 'Alboko altxatzea kablean',
    },
    description: {
      en: 'Standing side-on to a low pulley, lift one arm out to the side up to shoulder height.',
      es: 'De lado a una polea baja, sube un brazo hacia el lado hasta la altura del hombro.',
      eu: 'Polea baxuari alboz zutik, igo beso bat albora sorbaldaren altueraraino.',
    },
    benefits: {
      en: 'Works the side of the shoulder from the very start of the movement, where a dumbbell feels light.',
      es: 'Trabaja el lateral del hombro desde el principio del movimiento, donde la mancuerna casi no pesa.',
      eu: 'Sorbaldaren alboa mugimenduaren hasieratik lantzen du, mankuernak ia pisurik ez duen tokian.',
    },
    risks: {
      en: 'Low risk with a light weight. Stop just below shoulder height if it pinches.',
      es: 'Riesgo bajo con poco peso. Para justo por debajo del hombro si notas un pinchazo.',
      eu: 'Arrisku txikia pisu gutxirekin. Gelditu sorbaldaren azpian ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand side-on to the pulley and hold the handle with the hand furthest from it.',
          es: 'Ponte de lado a la polea y coge el agarre con la mano más alejada.',
          eu: 'Jarri poleari alboz eta heldu heldulekuari urrunen dagoen eskuarekin.',
        },
        {
          en: 'With the elbow slightly bent, lift the arm out to the side to shoulder height and lower slowly.',
          es: 'Con el codo algo doblado, sube el brazo hacia el lado hasta la altura del hombro y baja despacio.',
          eu: 'Ukondoa pixka bat tolestuta, igo besoa albora sorbaldaren altueraraino eta jaitsi poliki.',
        },
        {
          en: 'Finish and switch arms.',
          es: 'Termina y cambia de brazo.',
          eu: 'Amaitu eta aldatu besoa.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning the body away to help.',
          es: 'Inclinar el cuerpo para ayudarte.',
          eu: 'Gorputza makurtzea laguntzeko.',
        },
        {
          en: 'Lifting the shoulder toward the ear.',
          es: 'Subir el hombro hacia la oreja.',
          eu: 'Sorbalda belarrirantz igotzea.',
        },
      ],
    },
    muscles: { 'side-delts': 4 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'cuban-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    warmupSets: false,
    level: 1,
    name: {
      en: 'Cuban press',
      es: 'Press cubano',
      eu: 'Cuban press-a',
    },
    description: {
      en: 'With very light dumbbells and the elbows at shoulder height, turn the forearms up and then push overhead.',
      es: 'Con mancuernas muy ligeras y los codos a la altura de los hombros, gira los antebrazos hacia arriba y empuja.',
      eu: 'Mankuerna oso arinekin eta ukondoak sorbalden altueran, biratu besaurreak gora eta bultzatu buruaren gainera.',
    },
    benefits: {
      en: 'Strengthens the small muscles that hold the shoulder in place, a good warm-up before pressing or throwing.',
      es: 'Fortalece los músculos pequeños que sujetan el hombro, buen calentamiento antes de empujar o lanzar.',
      eu: 'Sorbaldari eusten dioten muskulu txikiak indartzen ditu, bultzatu edo jaurti aurreko berotze ona.',
    },
    risks: {
      en: 'Low risk with 1 to 3 kg. It is not an exercise for lifting heavy.',
      es: 'Riesgo bajo con 1 a 3 kg. No es un ejercicio para levantar mucho peso.',
      eu: 'Arrisku txikia 1-3 kg-rekin. Ez da pisu handiak altxatzeko ariketa.',
    },
    instructions: {
      steps: [
        {
          en: 'Lift the elbows out to the sides at shoulder height with the forearms hanging down.',
          es: 'Sube los codos hacia los lados a la altura de los hombros, con los antebrazos colgando.',
          eu: 'Igo ukondoak alboetara sorbalden altueran, besaurreak zintzilik dituzula.',
        },
        {
          en: 'Without moving the elbows, turn the forearms up until the hands point at the ceiling.',
          es: 'Sin mover los codos, gira los antebrazos hasta que las manos apunten al techo.',
          eu: 'Ukondoak mugitu gabe, biratu besaurreak eskuek sabairantz begiratu arte.',
        },
        {
          en: 'Push overhead, then go back through the same steps slowly.',
          es: 'Empuja hacia arriba y vuelve despacio por los mismos pasos.',
          eu: 'Bultzatu gora eta itzuli poliki urrats beretatik.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows drop while turning.',
          es: 'Bajar los codos al girar.',
          eu: 'Biratzean ukondoak jaistea.',
        },
        {
          en: 'Rushing.',
          es: 'Ir con prisa.',
          eu: 'Presaka ibiltzea.',
        },
      ],
    },
    muscles: {
      'rotator-cuff': 3,
      'rear-delts': 2,
      'upper-back': 2,
      'front-delts': 1,
      'side-delts': 1,
    },
    sports: ['swimming', 'tennis', 'padel'],
  },
  {
    id: 'lean-away-lateral-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Lean-away lateral raise',
      es: 'Elevación lateral inclinada',
      eu: 'Alboko altxatzea makurtuta',
    },
    description: {
      en: 'Holding a post and leaning away from it, lift a dumbbell out to the side with the free arm.',
      es: 'Agarrado a un poste e inclinado hacia fuera, sube una mancuerna hacia el lado con el brazo libre.',
      eu: 'Zutoin bati helduta eta kanpora makurtuta, igo mankuerna bat albora beso librearekin.',
    },
    benefits: {
      en: 'Leaning makes the side of the shoulder work through a longer movement than the standing version.',
      es: 'La inclinación hace que el lateral del hombro trabaje en un recorrido más largo que de pie.',
      eu: 'Makurtzeak sorbaldaren alboa zutik baino ibilbide luzeagoan lanarazten du.',
    },
    risks: {
      en: 'Low risk. Hold onto something that cannot move or tip.',
      es: 'Riesgo bajo. Agárrate a algo que no pueda moverse ni volcar.',
      eu: 'Arrisku txikia. Heldu mugitu edo irauli ezin den zerbaiti.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a post with one hand, put the feet close to it and lean out until the arm is straight, with the body in one line.',
          es: 'Agárrate a un poste con una mano, pon los pies cerca y déjate caer hacia fuera hasta estirar el brazo, con el cuerpo en línea.',
          eu: 'Heldu zutoin bati esku batekin, jarri oinak gertu eta makurtu kanpora besoa luzatu arte, gorputza lerroan.',
        },
        {
          en: 'Let the dumbbell hang, then lift it out to the side to shoulder height with the elbow slightly bent and lower slowly.',
          es: 'Deja colgar la mancuerna, súbela hacia el lado hasta la altura del hombro con el codo algo doblado y baja despacio.',
          eu: 'Utzi mankuerna zintzilik, igo albora sorbaldaren altueraraino ukondoa pixka bat tolestuta eta jaitsi poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Using too much weight.',
          es: 'Demasiado peso.',
          eu: 'Pisu gehiegi.',
        },
        {
          en: 'Swinging and bending at the waist.',
          es: 'Balancearse y doblarse por la cintura.',
          eu: 'Kulunkatzea eta gerritik tolestea.',
        },
      ],
    },
    muscles: { 'side-delts': 4 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'incline-dumbbell-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Incline dumbbell curl',
      es: 'Curl inclinado con mancuernas',
      eu: 'Curl inklinatua pisuarekin',
    },
    description: {
      en: 'Biceps curl lying back on a tilted bench, with the arms hanging behind the body.',
      es: 'Curl de bíceps recostado en un banco inclinado, con los brazos colgando por detrás del cuerpo.',
      eu: 'Beso-tolestura banku inklinatuan etzanda, besoak gorputzaren atzetik zintzilik.',
    },
    benefits: {
      en: 'Works the biceps while it is stretched, one of the best ways to train it.',
      es: 'Trabaja el bíceps mientras está estirado, una de las mejores formas de entrenarlo.',
      eu: 'Bizepsa luzatuta dagoela lantzen du, entrenatzeko modurik onenetakoa.',
    },
    risks: {
      en: 'Low risk. Use less weight than standing, and raise the bench if the front of the shoulder pulls too much.',
      es: 'Riesgo bajo. Usa menos peso que de pie y sube el respaldo si te tira mucho la parte delantera del hombro.',
      eu: 'Arrisku txikia. Erabili zutik baino pisu gutxiago, eta igo bizkarraldea sorbaldaren aurrealdeak gehiegi tiratzen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Tilt the bench to 45 to 60 degrees and lie back with the arms hanging straight down, palms forward.',
          es: 'Inclina el banco entre 45 y 60 grados y recuéstate con los brazos colgando rectos y las palmas al frente.',
          eu: 'Inklinatu bankua 45-60 gradu eta etzan besoak zuzen zintzilik eta esku-ahurrak aurrera.',
        },
        {
          en: 'Bend the elbows to bring the dumbbells to the shoulders, keeping the upper arms still, then lower slowly until the arms are straight.',
          es: 'Dobla los codos para llevar las mancuernas a los hombros sin mover la parte alta del brazo y baja despacio hasta estirar.',
          eu: 'Tolestu ukondoak mankuernak sorbaldetara eramateko, goiko besoak mugitu gabe, eta jaitsi poliki luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows swing forward.',
          es: 'Adelantar los codos.',
          eu: 'Ukondoak aurreratzea.',
        },
        {
          en: 'Lifting the shoulders off the bench.',
          es: 'Despegar los hombros del banco.',
          eu: 'Sorbaldak bankutik altxatzea.',
        },
      ],
    },
    muscles: { biceps: 4, forearms: 1 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'concentration-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Concentration curl',
      es: 'Curl concentrado',
      eu: 'Curl kontzentratua',
    },
    description: {
      en: 'Sitting with the elbow against the inner thigh, bend one arm to lift a dumbbell.',
      es: 'Sentado con el codo contra la cara interna del muslo, dobla un brazo para subir una mancuerna.',
      eu: 'Eserita ukondoa izterraren barrualdearen kontra, tolestu beso bat mankuerna igotzeko.',
    },
    benefits: {
      en: 'The leg keeps the elbow still, so the biceps does the work and you cannot swing.',
      es: 'La pierna mantiene quieto el codo, así que el trabajo lo hace el bíceps y no puedes balancearte.',
      eu: 'Hankak ukondoa geldi mantentzen du; beraz, bizepsak egiten du lana eta ezin zara kulunkatu.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit on a bench with the legs apart and lean forward.',
          es: 'Siéntate en un banco con las piernas separadas e inclínate hacia delante.',
          eu: 'Eseri banku batean hankak bereizita eta makurtu aurrera.',
        },
        {
          en: 'Rest the back of the upper arm against the inner thigh and let the dumbbell hang.',
          es: 'Apoya la parte trasera del brazo en la cara interna del muslo y deja colgar la mancuerna.',
          eu: 'Bermatu besoaren atzealdea izterraren barrualdean eta utzi mankuerna zintzilik.',
        },
        {
          en: 'Bend the elbow to bring it toward the shoulder, pause and lower slowly until the arm is straight.',
          es: 'Dobla el codo hacia el hombro, haz una pausa y baja despacio hasta estirar.',
          eu: 'Tolestu ukondoa sorbaldarantz, egin pausa eta jaitsi poliki luzatu arte.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing with the leg.',
          es: 'Empujar con la pierna.',
          eu: 'Hankarekin bultzatzea.',
        },
        {
          en: 'Lifting the trunk to help.',
          es: 'Levantar el tronco para ayudar.',
          eu: 'Enborra altxatzea laguntzeko.',
        },
      ],
    },
    muscles: { biceps: 4, forearms: 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'cable-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Cable curl',
      es: 'Curl en polea',
      eu: 'Curl-a kablean',
    },
    description: {
      en: 'Standing at a low pulley, bend the elbows to bring the handle up to the chest.',
      es: 'De pie ante una polea baja, dobla los codos para subir el agarre hasta el pecho.',
      eu: 'Polea baxuaren aurrean zutik, tolestu ukondoak heldulekua bularrera igotzeko.',
    },
    benefits: {
      en: 'The cable keeps the biceps working from start to finish of each rep.',
      es: 'El cable mantiene el bíceps trabajando de principio a fin de cada repetición.',
      eu: 'Kableak bizepsa errepikapen bakoitzaren hasieratik amaierara lanean mantentzen du.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand a step from the pulley with the palms facing up and the elbows at your sides.',
          es: 'Colócate a un paso de la polea con las palmas hacia arriba y los codos junto al cuerpo.',
          eu: 'Jarri poleatik urrats batera, esku-ahurrak gora eta ukondoak gorputzaren ondoan.',
        },
        {
          en: 'Bend the elbows to bring the handle to the chest and lower slowly until the arms are straight.',
          es: 'Dobla los codos para llevar el agarre al pecho y baja despacio hasta estirar los brazos.',
          eu: 'Tolestu ukondoak heldulekua bularrera eramateko eta jaitsi poliki besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back to pull.',
          es: 'Inclinarse atrás para tirar.',
          eu: 'Atzera makurtzea tiratzeko.',
        },
        {
          en: 'Letting the elbows move forward.',
          es: 'Adelantar los codos.',
          eu: 'Ukondoak aurreratzea.',
        },
      ],
    },
    muscles: { biceps: 4, forearms: 1 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'reverse-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['barbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Reverse curl',
      es: 'Curl inverso',
      eu: 'Curl alderantzizkoa',
    },
    description: {
      en: 'Curl a barbell with the palms facing down.',
      es: 'Curl con barra con las palmas hacia abajo.',
      eu: 'Beso-tolestura barrarekin, esku-ahurrak behera begira.',
    },
    benefits: {
      en: 'Strengthens the top of the forearms and the muscle under the biceps, good for the grip and for racket sports.',
      es: 'Fortalece la parte superior del antebrazo y el músculo que hay bajo el bíceps, útil para el agarre y los deportes de raqueta.',
      eu: 'Besaurrearen goialdea eta bizepsaren azpiko muskulua indartzen ditu, heltze-indarrerako eta erraketa-kiroletarako ona.',
    },
    risks: {
      en: 'Low risk. Use about half the weight of a normal curl, or a zigzag (EZ) bar if the wrists complain.',
      es: 'Riesgo bajo. Usa más o menos la mitad de peso que en un curl normal, o una barra en zigzag (EZ) si se quejan las muñecas.',
      eu: 'Arrisku txikia. Erabili beso-tolestura arruntaren pisuaren erdia inguru, edo sigi-saga formako barra (EZ) eskumuturrak kexatzen badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar at shoulder width with the palms facing down and the elbows at your sides.',
          es: 'Agarra la barra al ancho de los hombros con las palmas hacia abajo y los codos junto al cuerpo.',
          eu: 'Heldu barrari sorbalden zabaleran, esku-ahurrak behera eta ukondoak gorputzaren ondoan.',
        },
        {
          en: 'Bend the elbows to lift it toward the chest, with the wrists straight, and lower slowly.',
          es: 'Dobla los codos para subirla hacia el pecho con las muñecas rectas y baja despacio.',
          eu: 'Tolestu ukondoak bularrerantz igotzeko eskumuturrak zuzen dituzula, eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the wrists drop.',
          es: 'Dejar caer las muñecas.',
          eu: 'Eskumuturrak erortzen uztea.',
        },
        {
          en: 'Opening the elbows out to the sides.',
          es: 'Abrir los codos.',
          eu: 'Ukondoak irekitzea.',
        },
      ],
    },
    muscles: { forearms: 3, biceps: 2 },
    sports: ['climbing', 'tennis', 'padel'],
  },
  {
    id: 'close-grip-bench-press',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Close-grip bench press',
      es: 'Press de banca agarre cerrado',
      eu: 'Bankuko press-a heldura estuarekin',
    },
    description: {
      en: 'Bench press with the hands at shoulder width, which makes the triceps work more.',
      es: 'Press de banca con las manos al ancho de los hombros, que hace trabajar más el tríceps.',
      eu: 'Bankuko press-a eskuak sorbalden zabaleran, trizepsari lan gehiago eragiteko.',
    },
    benefits: {
      en: 'Trains the triceps with heavy weights and helps you finish the normal bench press.',
      es: 'Entrena el tríceps con pesos altos y ayuda a terminar el press de banca normal.',
      eu: 'Trizepsa pisu handiekin lantzen du eta bankuko press arrunta amaitzen laguntzen du.',
    },
    risks: {
      en: 'Use safety bars or ask someone to watch you, as in any bench press.',
      es: 'Usa barras de seguridad o pide a alguien que te vigile, como en cualquier press de banca.',
      eu: 'Erabili segurtasun-barrak edo eskatu norbaiti zaintzeko, bankuko edozein press-etan bezala.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie with the eyes under the bar and hold it at shoulder width.',
          es: 'Túmbate con los ojos bajo la barra y agárrala al ancho de los hombros.',
          eu: 'Etzan begiak barraren azpian eta heldu sorbalden zabaleran.',
        },
        {
          en: 'Lower it slowly to the lower chest with the elbows close to the body, then push up until the arms are straight.',
          es: 'Bájala despacio a la parte baja del pecho con los codos cerca del cuerpo y empuja hasta estirar los brazos.',
          eu: 'Jaitsi poliki bularraren behealdera ukondoak gorputzetik gertu, eta bultzatu besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Bringing the hands almost together, which strains the wrists without helping the triceps more.',
          es: 'Juntar casi las manos, porque carga las muñecas sin ayudar más al tríceps.',
          eu: 'Eskuak ia elkartzea, eskumuturrak behartzen baititu trizepsari gehiago lagundu gabe.',
        },
      ],
    },
    muscles: { triceps: 4, chest: 3, 'front-delts': 2 },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'dumbbell-kickback',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Dumbbell kickback',
      es: 'Patada de tríceps con mancuerna',
      eu: 'Trizeps ostikada pisuarekin',
    },
    description: {
      en: 'Leaning forward with the elbow at your side, straighten the arm behind you with a dumbbell.',
      es: 'Inclinado con el codo pegado al cuerpo, estira el brazo hacia atrás con una mancuerna.',
      eu: 'Makurtuta eta ukondoa gorputzaren ondoan, luzatu besoa atzera mankuerna batekin.',
    },
    benefits: {
      en: 'Works the triceps with very little weight, most of all at the end of the movement.',
      es: 'Trabaja el tríceps con muy poco peso, sobre todo al final del movimiento.',
      eu: 'Trizepsa oso pisu gutxirekin lantzen du, batez ere mugimenduaren amaieran.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Bend the knees a little, push the hips back and lean forward with a flat back, resting the free hand on the thigh.',
          es: 'Dobla un poco las rodillas, lleva la cadera atrás e inclínate con la espalda recta, con la mano libre en el muslo.',
          eu: 'Tolestu belaunak pixka bat, eraman aldakak atzera eta makurtu bizkarra zuzen, esku librea izterrean.',
        },
        {
          en: 'Bring the elbow up level with the back and keep it there.',
          es: 'Sube el codo a la altura de la espalda y no lo muevas.',
          eu: 'Igo ukondoa bizkarraren parera eta ez mugitu.',
        },
        {
          en: 'Straighten the arm behind you, pause and bend it slowly.',
          es: 'Estira el brazo hacia atrás, haz una pausa y dóblalo despacio.',
          eu: 'Luzatu besoa atzera, egin pausa eta tolestu poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the whole arm.',
          es: 'Balancear todo el brazo.',
          eu: 'Beso osoa kulunkatzea.',
        },
        {
          en: 'Letting the elbow drop.',
          es: 'Dejar caer el codo.',
          eu: 'Ukondoa erortzen uztea.',
        },
      ],
    },
    muscles: { triceps: 3 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'overhead-cable-extension',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Overhead cable extension',
      es: 'Extensión de tríceps en polea alta',
      eu: 'Trizeps luzatzea kable altuan',
    },
    description: {
      en: 'Facing away from a pulley, straighten the arms overhead against a rope.',
      es: 'De espaldas a una polea, estira los brazos por encima de la cabeza contra una cuerda.',
      eu: 'Poleari bizkarra emanda, luzatu besoak buruaren gainetik soka baten kontra.',
    },
    benefits: {
      en: 'Works the triceps while it is stretched, one of the best ways to make it grow.',
      es: 'Trabaja el tríceps mientras está estirado, una de las mejores formas de hacerlo crecer.',
      eu: 'Trizepsa luzatuta dagoela lantzen du, hazarazteko modurik onenetakoa.',
    },
    risks: {
      en: 'Low risk. If raising the arms bothers the shoulders, do pushdowns instead.',
      es: 'Riesgo bajo. Si subir los brazos te molesta en los hombros, haz extensiones hacia abajo en polea.',
      eu: 'Arrisku txikia. Besoak igotzeak sorbaldetan gogait eragiten badizu, egin trizeps beheratzea.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the rope behind the head with your back to the pulley, one foot in front and the body leaning slightly forward.',
          es: 'Sujeta la cuerda detrás de la cabeza, de espaldas a la polea, con un pie delante y el cuerpo algo inclinado.',
          eu: 'Eutsi sokari buruaren atzean, poleari bizkarra emanda, oin bat aurrean eta gorputza pixka bat makurtuta.',
        },
        {
          en: 'Keep the elbows beside the ears, straighten the arms forward and up, then bend them slowly until you feel a stretch.',
          es: 'Con los codos junto a las orejas, estira los brazos hacia delante y arriba y dóblalos despacio hasta notar un estiramiento.',
          eu: 'Ukondoak belarrien ondoan, luzatu besoak aurrera eta gora, eta tolestu poliki luzaketa sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows open wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
      ],
    },
    muscles: { triceps: 4 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'wrist-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    warmupSets: false,
    level: 1,
    name: {
      en: 'Wrist curl',
      es: 'Curl de muñeca',
      eu: 'Eskumuturreko curl-a',
    },
    description: {
      en: 'With the forearms resting and the palms up, bend the wrists to lift two dumbbells.',
      es: 'Con los antebrazos apoyados y las palmas hacia arriba, dobla las muñecas para subir dos mancuernas.',
      eu: 'Besaurreak bermatuta eta esku-ahurrak gora, tolestu eskumuturrak bi mankuerna igotzeko.',
    },
    benefits: {
      en: 'Strengthens the forearms and the grip for climbing, racket sports and heavy lifting.',
      es: 'Fortalece los antebrazos y el agarre para escalada, deportes de raqueta y levantar peso.',
      eu: 'Besaurreak eta heltze-indarra lantzen ditu eskaladarako, erraketa-kiroletarako eta pisua altxatzeko.',
    },
    risks: {
      en: 'Very low risk. Use light weights and many reps.',
      es: 'Riesgo muy bajo. Usa poco peso y muchas repeticiones.',
      eu: 'Arrisku oso txikia. Erabili pisu gutxi eta errepikapen asko.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the forearms on the thighs, the palms up and the hands past the knees.',
          es: 'Siéntate con los antebrazos en los muslos, las palmas hacia arriba y las manos más allá de las rodillas.',
          eu: 'Eseri besaurreak izterren gainean, esku-ahurrak gora eta eskuak belaunetatik harago.',
        },
        {
          en: 'Let the hands bend down and the dumbbells roll to the fingers.',
          es: 'Deja bajar las manos y que las mancuernas rueden hasta los dedos.',
          eu: 'Utzi eskuak jaisten eta mankuernak hatzetaraino biratzen.',
        },
        {
          en: 'Close the hands, curl the wrists up as far as you can and lower slowly.',
          es: 'Cierra las manos, dobla las muñecas hacia arriba todo lo que puedas y baja despacio.',
          eu: 'Itxi eskuak, tolestu eskumuturrak gora ahal duzun guztia eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the forearms off the thighs.',
          es: 'Levantar los antebrazos.',
          eu: 'Besaurreak izterretatik altxatzea.',
        },
      ],
    },
    muscles: { forearms: 4 },
    sports: ['climbing', 'tennis', 'padel'],
  },
  {
    id: 'spider-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Spider curl',
      es: 'Curl araña',
      eu: 'Armiarma-curl-a',
    },
    description: {
      en: 'Lying face down on a tilted bench, curl two dumbbells with the arms hanging straight down.',
      es: 'Tumbado boca abajo en un banco inclinado, haz el curl con los brazos colgando rectos.',
      eu: 'Banku inklinatuan ahoz behera etzanda, egin beso-tolestura besoak zuzen zintzilik dituzula.',
    },
    benefits: {
      en: 'You cannot swing in this position, so the biceps does the work, most of all near the top.',
      es: 'En esta postura no puedes balancearte, así que trabaja el bíceps, sobre todo cerca de arriba.',
      eu: 'Jarrera honetan ezin zara kulunkatu; beraz, bizepsak egiten du lana, batez ere goialdean.',
    },
    risks: {
      en: 'Very low risk. Put a towel under the chest if the bench presses too much.',
      es: 'Riesgo muy bajo. Pon una toalla bajo el pecho si el banco aprieta demasiado.',
      eu: 'Arrisku oso txikia. Jarri eskuoihal bat bularraren azpian bankuak gehiegi estutzen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Tilt the bench about 45 degrees and lie with the chest on it, letting the arms hang with the palms forward.',
          es: 'Inclina el banco unos 45 grados y apoya el pecho, con los brazos colgando y las palmas al frente.',
          eu: 'Inklinatu bankua 45 gradu inguru eta bermatu bularra, besoak zintzilik eta esku-ahurrak aurrera.',
        },
        {
          en: 'Bend the elbows to lift the dumbbells toward the shoulders without moving the upper arms, squeeze and lower slowly until the arms are straight.',
          es: 'Dobla los codos para subir las mancuernas hacia los hombros sin mover la parte alta del brazo, aprieta y baja despacio hasta estirar.',
          eu: 'Tolestu ukondoak mankuernak sorbaldetarantz igotzeko goiko besoak mugitu gabe, estutu eta jaitsi poliki luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows swing back or forward.',
          es: 'Mover los codos adelante o atrás.',
          eu: 'Ukondoak aurrera edo atzera mugitzea.',
        },
      ],
    },
    muscles: { biceps: 4, forearms: 1 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'bench-dip',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bench'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Bench dip',
      es: 'Fondo en banco',
      eu: 'Bankuko fondoa',
    },
    description: {
      en: 'With the hands on a bench behind you, bend the elbows to lower the hips and push back up.',
      es: 'Con las manos en un banco detrás de ti, dobla los codos para bajar la cadera y empuja.',
      eu: 'Eskuak atzean banku batean dituzula, tolestu ukondoak aldakak jaisteko eta bultzatu gora.',
    },
    benefits: {
      en: 'Trains the triceps with just a bench. Straightening the legs makes it harder.',
      es: 'Entrena el tríceps con solo un banco. Estirar las piernas lo hace más difícil.',
      eu: 'Trizepsa banku batekin bakarrik lantzen du. Hankak luzatzeak zailagoa egiten du.',
    },
    risks: {
      en: 'Having the arms behind you stretches the front of the shoulder. Go less deep if you feel it there, or do close push-ups instead.',
      es: 'Tener los brazos detrás estira la parte delantera del hombro. Baja menos si lo notas ahí, o haz flexiones con las manos juntas.',
      eu: 'Besoak atzean edukitzeak sorbaldaren aurrealdea luzatzen du. Jaitsi gutxiago hor sentitzen baduzu, edo egin flexioak eskuak elkartuta.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit on the bench with the hands beside the hips and the fingers forward.',
          es: 'Siéntate en el banco con las manos junto a la cadera y los dedos al frente.',
          eu: 'Eseri bankuan eskuak aldaken ondoan eta hatzak aurrera.',
        },
        {
          en: 'Slide the hips off, with the knees bent and the feet flat.',
          es: 'Saca la cadera, con las rodillas dobladas y los pies planos.',
          eu: 'Atera aldakak, belaunak tolestuta eta oinak lau.',
        },
        {
          en: 'Bend the elbows straight back until they reach about 90 degrees, keeping the back close to the bench, then push up.',
          es: 'Dobla los codos hacia atrás hasta unos 90 grados, con la espalda cerca del banco, y empuja.',
          eu: 'Tolestu ukondoak atzera 90 gradu inguru arte, bizkarra bankutik gertu, eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drift away from the bench.',
          es: 'Alejar la cadera del banco.',
          eu: 'Aldakak bankutik urruntzea.',
        },
        {
          en: 'Letting the shoulders rise to the ears.',
          es: 'Subir los hombros hacia las orejas.',
          eu: 'Sorbaldak belarrietara igotzea.',
        },
      ],
    },
    muscles: { triceps: 3, chest: 2, 'front-delts': 2 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'cable-crunch',
    category: 'core',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['cable'],
    pattern: 'core',
    warmupSets: true,
    level: 1,
    name: {
      en: 'Cable crunch',
      es: 'Crunch en polea',
      eu: 'Crunch-a kablean',
    },
    description: {
      en: 'Kneeling under a high pulley, curl the upper body down against the weight.',
      es: 'De rodillas bajo una polea alta, enrolla el tronco hacia abajo contra el peso.',
      eu: 'Polea altuaren azpian belauniko, bildu enborra behera pisuaren kontra.',
    },
    benefits: {
      en: 'Trains the abs with a weight you can raise over time, like any other muscle.',
      es: 'Entrena el abdomen con un peso que puedes ir subiendo, como cualquier otro músculo.',
      eu: 'Sabela denborarekin igo dezakezun pisuarekin lantzen du, beste edozein muskulu bezala.',
    },
    risks: {
      en: 'Low risk. Kneel on something soft and start light. Rounding the back is the point of this exercise.',
      es: 'Riesgo bajo. Arrodíllate sobre algo blando y empieza con poco peso. Aquí redondear la espalda es lo que se busca.',
      eu: 'Arrisku txikia. Belaunikatu zerbait bigunen gainean eta hasi pisu gutxirekin. Hemen bizkarra biribiltzea da helburua.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel facing the pulley and hold the rope beside the head.',
          es: 'Arrodíllate de cara a la polea y sujeta la cuerda junto a la cabeza.',
          eu: 'Belaunikatu poleari begira eta eutsi sokari buruaren ondoan.',
        },
        {
          en: 'Keep the hips still and curl the ribs toward the hips, rounding the back and breathing out.',
          es: 'Sin mover la cadera, enrolla las costillas hacia ella, redondeando la espalda y soltando el aire.',
          eu: 'Aldakak mugitu gabe, bildu saihetsak haietarantz, bizkarra biribilduz eta arnasa botaz.',
        },
        {
          en: 'Pause and return slowly until you feel the belly stretch.',
          es: 'Haz una pausa y vuelve despacio hasta notar que se estira el abdomen.',
          eu: 'Egin pausa eta itzuli poliki sabela luzatzen sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Sitting back on the heels.',
          es: 'Sentarse en los talones.',
          eu: 'Orpoetan esertzea.',
        },
        {
          en: 'Pulling with the arms.',
          es: 'Tirar con los brazos.',
          eu: 'Besoekin tiratzea.',
        },
      ],
    },
    muscles: { abs: 4, obliques: 1 },
    sports: ['martial-arts', 'swimming'],
  },
  {
    id: 'russian-twist',
    category: 'core',
    metric: 'reps',
    defaultValue: 16,
    equipment: ['medicine-ball'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Russian twist',
      es: 'Giro ruso',
      eu: 'Errusiar biraketa',
    },
    description: {
      en: 'Sitting and leaning back, turn the chest from side to side with a ball.',
      es: 'Sentado e inclinado hacia atrás, gira el pecho de lado a lado con un balón.',
      eu: 'Eserita eta atzera makurtuta, biratu bularra alde batetik bestera baloi batekin.',
    },
    benefits: {
      en: 'Works the sides of the waist, which turn the body when you throw, hit or paddle.',
      es: 'Trabaja los lados de la cintura, que giran el cuerpo al lanzar, golpear o remar.',
      eu: 'Gerriaren alboak lantzen ditu, jaurtitzean, jotzean edo arraun egitean gorputza biratzen dutenak.',
    },
    risks: {
      en: 'Low risk with a light ball and slow turns. Lean back less if the lower back gets tired.',
      es: 'Riesgo bajo con un balón ligero y giros lentos. Inclínate menos si se cansa la zona lumbar.',
      eu: 'Arrisku txikia baloi arinarekin eta bira geldoekin. Makurtu gutxiago gerrialdea nekatzen bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the knees bent and the heels on the floor, and lean back with the chest tall until the belly tightens.',
          es: 'Siéntate con las rodillas dobladas y los talones en el suelo e inclínate atrás con el pecho alto hasta notar que se tensa el abdomen.',
          eu: 'Eseri belaunak tolestuta eta orpoak lurrean, eta makurtu atzera bularra goian duzula sabela tenkatu arte.',
        },
        {
          en: 'Hold the ball in front of the chest and turn the shoulders to one side, then to the other, slowly.',
          es: 'Con el balón delante del pecho, gira los hombros a un lado y al otro, despacio.',
          eu: 'Baloia bularraren aurrean, biratu sorbaldak alde batera eta bestera, poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Moving only the arms while the chest stays still.',
          es: 'Mover solo los brazos con el pecho quieto.',
          eu: 'Besoak bakarrik mugitzea bularra geldi dela.',
        },
        {
          en: 'Slumping the back.',
          es: 'Encorvar la espalda.',
          eu: 'Bizkarra okertzea.',
        },
      ],
    },
    muscles: { obliques: 3, abs: 2 },
    sports: ['martial-arts', 'tennis', 'skiing', 'surfing', 'padel'],
  },
  {
    id: 'hanging-windshield-wiper',
    category: 'core',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'core',
    level: 3,
    name: {
      en: 'Hanging windshield wiper',
      es: 'Limpiaparabrisas colgado',
      eu: 'Parabrisa-garbigailua zintzilik',
    },
    description: {
      en: 'Hanging from a bar with the legs up, swing them slowly from side to side.',
      es: 'Colgado de una barra con las piernas arriba, llévalas despacio de un lado a otro.',
      eu: 'Barra batetik zintzilik hankak goian dituzula, eraman poliki alde batetik bestera.',
    },
    benefits: {
      en: 'A very demanding exercise for the sides of the waist, the abs and the grip.',
      es: 'Un ejercicio muy exigente para los lados de la cintura, el abdomen y el agarre.',
      eu: 'Oso ariketa zorrotza gerriaren alboentzat, sabelarentzat eta heltze-indarrarentzat.',
    },
    risks: {
      en: 'Master slow hanging leg raises first. Letting the legs drop sideways jerks the back and shoulders.',
      es: 'Domina antes las elevaciones de piernas lentas. Dejar caer las piernas de lado da un tirón a la espalda y los hombros.',
      eu: 'Menderatu lehenik zintzilikako hanka-jasotze geldoak. Hankak albora erortzen uzteak tirakada ematen die bizkarrari eta sorbaldei.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang from the bar and lift the legs until the feet are near bar height.',
          es: 'Cuélgate y sube las piernas hasta que los pies queden cerca de la barra.',
          eu: 'Zintzilikatu eta igo hankak oinak barratik gertu egon arte.',
        },
        {
          en: 'Lower them slowly to one side, stop before you lose control and bring them across to the other. Keep the arms straight.',
          es: 'Bájalas despacio a un lado, para antes de perder el control y llévalas al otro. Mantén los brazos estirados.',
          eu: 'Jaitsi poliki alde batera, gelditu kontrola galdu aurretik eta eraman bestera. Mantendu besoak luzatuta.',
        },
      ],
      mistakes: [
        {
          en: 'Using momentum.',
          es: 'Usar impulso.',
          eu: 'Bultzada erabiltzea.',
        },
        {
          en: 'Going too low.',
          es: 'Bajar demasiado.',
          eu: 'Gehiegi jaistea.',
        },
      ],
      options: [
        {
          en: 'Begin with the knees bent and small turns.',
          es: 'Empieza con las rodillas dobladas y giros pequeños.',
          eu: 'Hasi belaunak tolestuta eta bira txikiekin.',
        },
      ],
    },
    muscles: { obliques: 4, abs: 3, forearms: 2 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'suitcase-carry',
    perSide: true,
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    equipment: ['dumbbell'],
    pattern: 'carry',
    level: 1,
    name: {
      en: 'Suitcase carry',
      es: 'Paseo del maletín',
      eu: 'Maleta-garraioa',
    },
    description: {
      en: 'Walk with one heavy dumbbell in one hand without letting it tilt you.',
      es: 'Camina con una mancuerna pesada en una mano sin dejar que te incline.',
      eu: 'Ibili mankuerna astun bat esku batean duzula, makurtzen utzi gabe.',
    },
    benefits: {
      en: 'Trains the side of the waist and the grip, just like carrying a heavy bag well.',
      es: 'Entrena el lateral de la cintura y el agarre, como cuando llevas bien una bolsa pesada.',
      eu: 'Gerriaren alboa eta heltze-indarra lantzen ditu, poltsa astun bat ondo eramatean bezala.',
    },
    risks: {
      en: 'Low risk. Pick up and put down the weight with bent knees and a flat back.',
      es: 'Riesgo bajo. Coge y deja el peso con las rodillas dobladas y la espalda recta.',
      eu: 'Arrisku txikia. Hartu eta utzi pisua belaunak tolestuta eta bizkarra zuzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbell at one side and stand tall with the shoulders level.',
          es: 'Sujeta la mancuerna a un lado y ponte erguido con los hombros a la misma altura.',
          eu: 'Eutsi mankuernari alde batean eta jarri zuzen, sorbaldak parean.',
        },
        {
          en: 'Tighten the belly and walk with short, steady steps, breathing normally.',
          es: 'Aprieta el abdomen y camina con pasos cortos y firmes, respirando con normalidad.',
          eu: 'Estutu sabela eta ibili urrats labur eta irmoekin, arnasa normal hartuz.',
        },
        {
          en: 'Finish and switch hands.',
          es: 'Termina y cambia de mano.',
          eu: 'Amaitu eta aldatu eskua.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning toward the weight, or so far away from it that the body bends the other way. Stay straight as if you carried nothing.',
          es: 'Inclinarse hacia el peso o demasiado hacia el lado contrario. Ve recto como si no llevaras nada.',
          eu: 'Pisurantz makurtzea edo kontrako aldera gehiegi. Joan zuzen, ezer eramango ez bazenu bezala.',
        },
      ],
    },
    muscles: { obliques: 3, forearms: 3, 'upper-back': 2 },
    sports: ['hiking', 'climbing'],
  },
  {
    id: 'wood-chop',
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['cable'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Wood chop',
      es: 'Leñador en polea',
      eu: 'Egurra ebakitzea kablean',
    },
    description: {
      en: 'Pull a cable from high on one side down to the opposite hip, as if chopping wood.',
      es: 'Tira de un cable desde arriba en un lado hasta la cadera contraria, como si cortaras leña.',
      eu: 'Ekarri kable bat alde bateko goialdetik kontrako aldakara, egurra ebakiko bazenu bezala.',
    },
    benefits: {
      en: 'Trains the waist and hips to turn together, useful for racket, throwing and combat sports.',
      es: 'Entrena la cintura y la cadera para girar juntas, útil en deportes de raqueta, lanzamiento y combate.',
      eu: 'Gerriari eta aldakei batera biratzen irakasten die, erraketa-, jaurtiketa- eta borroka-kiroletan erabilgarria.',
    },
    risks: {
      en: 'Low risk with a light weight and a smooth movement.',
      es: 'Riesgo bajo con poco peso y un movimiento fluido.',
      eu: 'Arrisku txikia pisu gutxirekin eta mugimendu jarraituarekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand side-on to a high pulley with the feet wider than the shoulders and hold the handle with both hands.',
          es: 'Ponte de lado a una polea alta con los pies más separados que los hombros y coge el agarre con las dos manos.',
          eu: 'Jarri polea altu bati alboz, oinak sorbaldak baino zabalago, eta heldu heldulekuari bi eskuekin.',
        },
        {
          en: 'With almost straight arms, bring it down across the body to the opposite hip, turning the chest and hips and letting the back heel lift. Return slowly.',
          es: 'Con los brazos casi estirados, crúzalo por delante hasta la cadera contraria, girando pecho y cadera y dejando que se levante el talón de atrás. Vuelve despacio.',
          eu: 'Besoak ia luzatuta, eraman gorputzaren aurretik kontrako aldakara, bularra eta aldakak biratuz eta atzeko orpoa altxatzen utziz. Itzuli poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling only with the arms while the body stays still.',
          es: 'Tirar solo con los brazos y el cuerpo quieto.',
          eu: 'Besoekin bakarrik tiratzea gorputza geldi dela.',
        },
      ],
    },
    muscles: { obliques: 3, abs: 2 },
    sports: ['tennis', 'martial-arts', 'skiing', 'surfing', 'padel'],
  },
  {
    id: 'reverse-crunch',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bench'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Reverse crunch',
      es: 'Crunch inverso',
      eu: 'Crunch alderantzizkoa',
    },
    description: {
      en: 'Lying on the back, on a bench or on the floor, bring the knees to the chest and lift the hips.',
      es: 'Tumbado boca arriba, en un banco o en el suelo, lleva las rodillas al pecho y despega la cadera.',
      eu: 'Ahoz gora etzanda, bankuan edo lurrean, eraman belaunak bularrera eta altxatu aldakak.',
    },
    benefits: {
      en: 'Trains the abs without pulling on the neck.',
      es: 'Entrena el abdomen sin tirar del cuello.',
      eu: 'Sabela lantzen du leporik behartu gabe.',
    },
    risks: {
      en: 'Very low risk. Lower the legs less if the lower back arches.',
      es: 'Riesgo muy bajo. Baja menos las piernas si se arquea la zona lumbar.',
      eu: 'Arrisku oso txikia. Jaitsi hankak gutxiago gerrialdea arkuatzen bada.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the knees bent above the hips.',
          es: 'Túmbate boca arriba con las rodillas dobladas sobre la cadera.',
          eu: 'Etzan ahoz gora belaunak aldaken gainean tolestuta.',
        },
        {
          en: 'Hold the bench beside the head or, on the floor, press the hands down at your sides.',
          es: 'Agárrate al banco junto a la cabeza o, en el suelo, apoya las manos a los lados.',
          eu: 'Heldu bankuari buruaren ondoan edo, lurrean, jarri eskuak alboetan.',
        },
        {
          en: 'Curl the hips up and bring the knees toward the chest until the lower back lifts, breathing out.',
          es: 'Enrolla la cadera y lleva las rodillas hacia el pecho hasta despegar la zona lumbar, soltando el aire.',
          eu: 'Bildu aldakak eta eraman belaunak bularrerantz gerrialdea altxatu arte, arnasa botaz.',
        },
        {
          en: 'Lower slowly, without letting the back arch.',
          es: 'Baja despacio sin arquear la espalda.',
          eu: 'Jaitsi poliki bizkarra arkuatu gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging the legs. The hips should roll up, not be thrown.',
          es: 'Balancear las piernas. La cadera debe enrollarse, no lanzarse.',
          eu: 'Hankak kulunkatzea. Aldakak bildu egin behar dira, ez jaurti.',
        },
      ],
    },
    muscles: { abs: 3 },
    sports: ['running', 'swimming'],
  },
  {
    id: 'saxon-side-bend',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Saxon side bend',
      es: 'Inclinación lateral con mancuerna',
      eu: 'Alboko makurtzea pisuarekin',
    },
    description: {
      en: 'Holding two light dumbbells above the head, lean slowly to one side and then to the other.',
      es: 'Con dos mancuernas ligeras sobre la cabeza, inclínate despacio a un lado y luego al otro.',
      eu: 'Bi mankuerna arin buruaren gainean dituzula, makurtu poliki alde batera eta gero bestera.',
    },
    benefits: {
      en: 'Strengthens the sides of the waist through a long movement, while the shoulders hold the weight.',
      es: 'Fortalece los lados de la cintura en un recorrido largo, mientras los hombros sostienen el peso.',
      eu: 'Gerriaren alboak ibilbide luzean indartzen ditu, sorbaldek pisuari eusten dioten bitartean.',
    },
    risks: {
      en: 'Low risk with very light weights. Overhead even a little feels heavy, so try it first with empty hands.',
      es: 'Riesgo bajo con muy poco peso. Sobre la cabeza hasta lo ligero pesa, así que prueba antes sin nada.',
      eu: 'Arrisku txikia oso pisu gutxirekin. Buruaren gainean gutxi ere astuna da; probatu lehenik esku hutsik.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet at shoulder width and hold the dumbbells overhead with straight arms. Tighten the belly and glutes.',
          es: 'De pie con los pies al ancho de los hombros, sujeta las mancuernas arriba con los brazos estirados. Aprieta abdomen y glúteos.',
          eu: 'Zutik, oinak sorbalden zabaleran, eutsi mankuernei goian besoak luzatuta. Estutu sabela eta gluteoak.',
        },
        {
          en: 'Lean slowly to one side as far as you can control, come back to the middle with the waist and go to the other side.',
          es: 'Inclínate despacio hacia un lado hasta donde controles, vuelve al centro con la cintura y ve al otro lado.',
          eu: 'Makurtu poliki alde batera kontrolatzen duzuneraino, itzuli erdira gerriarekin eta joan beste aldera.',
        },
      ],
      mistakes: [
        {
          en: 'Using too much weight.',
          es: 'Usar demasiado peso.',
          eu: 'Pisu gehiegi erabiltzea.',
        },
        {
          en: 'Leaning forward.',
          es: 'Inclinarse hacia delante.',
          eu: 'Aurrera makurtzea.',
        },
        {
          en: 'Pushing the hips out to the side.',
          es: 'Sacar la cadera hacia un lado.',
          eu: 'Aldakak albora ateratzea.',
        },
      ],
    },
    muscles: { obliques: 3, 'lower-back': 1, 'side-delts': 1, abs: 1 },
    sports: ['martial-arts', 'swimming'],
  },
  {
    id: 'toes-to-bar',
    category: 'core',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'core',
    level: 2,
    name: {
      en: 'Toes to bar',
      es: 'Pies a la barra',
      eu: 'Oinak barrara',
    },
    description: {
      en: 'Hanging from a bar, lift the feet until they touch it.',
      es: 'Colgado de una barra, sube los pies hasta tocarla.',
      eu: 'Barra batetik zintzilik, igo oinak barra ukitu arte.',
    },
    benefits: {
      en: 'Works the abs very hard, together with the hips and the grip.',
      es: 'Trabaja muchísimo el abdomen, junto con la cadera y el agarre.',
      eu: 'Sabela izugarri lantzen du, aldakekin eta heltze-indarrarekin batera.',
    },
    risks: {
      en: 'Hands and shoulders tire before the abs; step down before the grip slips.',
      es: 'Manos y hombros se cansan antes que el abdomen; baja antes de que se te escape el agarre.',
      eu: 'Eskuak eta sorbaldak sabela baino lehen nekatzen dira; jaitsi eskuak askatu aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Hang with straight arms and pull the shoulders away from the ears.',
          es: 'Cuélgate con los brazos estirados y los hombros lejos de las orejas.',
          eu: 'Zintzilikatu besoak luzatuta eta sorbaldak belarrietatik urrun.',
        },
        {
          en: 'Lift the legs in front of you, pushing the bar slightly forward and curling the hips up, until the toes touch it. Lower slowly.',
          es: 'Sube las piernas por delante, empujando un poco la barra y enrollando la cadera, hasta tocarla con los pies. Baja despacio.',
          eu: 'Igo hankak aurretik, barra pixka bat bultzatuz eta aldakak bilduz, oinekin ukitu arte. Jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Swinging to get there.',
          es: 'Balancearse para llegar.',
          eu: 'Kulunkatzea iristeko.',
        },
        {
          en: 'Letting the legs fall.',
          es: 'Dejar caer las piernas.',
          eu: 'Hankak erortzen uztea.',
        },
      ],
      options: [
        {
          en: 'If you do not reach, bend the knees and bring them to the chest.',
          es: 'Si no llegas, dobla las rodillas y llévalas al pecho.',
          eu: 'Iristen ez bazara, tolestu belaunak eta eraman bularrera.',
        },
      ],
    },
    muscles: { abs: 4, 'hip-flexors': 3, lats: 1, forearms: 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'stair-sprints',
    category: 'cardio',
    metric: 'time',
    defaultValue: 300,
    equipment: ['stairs'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Stair sprints',
      es: 'Sprints en escaleras',
      eu: 'Esprintak eskaileretan',
    },
    description: {
      en: 'Run up stairs as hard as you can for a short time and walk down to recover.',
      es: 'Sube escaleras corriendo a tope durante poco tiempo y baja andando para recuperar.',
      eu: 'Igo eskailerak korrika indar guztiz denbora laburrez eta jaitsi oinez indarberritzeko.',
    },
    benefits: {
      en: 'Trains powerful legs and the heart in a few minutes, with less impact than running fast on the flat.',
      es: 'Entrena piernas potentes y el corazón en pocos minutos, con menos impacto que correr rápido en llano.',
      eu: 'Hanka indartsuak eta bihotza minutu gutxitan lantzen ditu, lauan azkar korrika egiteak baino talka txikiagoarekin.',
    },
    risks: {
      en: 'Tripping is the main risk: use dry, well-lit stairs, stop when your feet get heavy and always walk down.',
      es: 'El riesgo principal es tropezar: usa escaleras secas y bien iluminadas, para cuando te pesen los pies y baja siempre andando.',
      eu: 'Arrisku nagusia estropezu egitea da: erabili eskailera lehor eta argiak, gelditu oinak astun dituzunean eta jaitsi beti oinez.',
    },
    instructions: {
      steps: [
        {
          en: 'Warm up for five minutes.',
          es: 'Calienta cinco minutos.',
          eu: 'Berotu bost minutuz.',
        },
        {
          en: 'Run up for 20 to 30 seconds, driving the arms and stepping firmly on each stair, then walk down slowly. Repeat when you can breathe comfortably.',
          es: 'Sube corriendo de 20 a 30 segundos, moviendo los brazos y pisando con firmeza cada escalón, y baja andando despacio. Repite cuando respires con comodidad.',
          eu: 'Igo korrika 20-30 segundoz, besoei eraginez eta maila bakoitza irmo zapalduz, eta jaitsi oinez poliki. Errepikatu eroso arnasten duzunean.',
        },
      ],
      mistakes: [
        {
          en: 'Starting at full speed without a warm-up.',
          es: 'Salir a tope sin calentar.',
          eu: 'Berotu gabe indar guztiz hastea.',
        },
        {
          en: 'Skipping steps when tired.',
          es: 'Saltarse escalones cuando estás cansado.',
          eu: 'Nekatuta mailak saltatzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, calves: 2, hamstrings: 2 },
    sports: ['running', 'hiking'],
  },
  {
    id: 'rowing-intervals',
    category: 'cardio',
    metric: 'time',
    defaultValue: 600,
    equipment: ['rower'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Rowing intervals',
      es: 'Intervalos de remo',
      eu: 'Erremu-tarteak',
    },
    description: {
      en: 'On a rowing machine, alternate hard rowing with easy rowing.',
      es: 'En una máquina de remo, alterna remar fuerte y remar suave.',
      eu: 'Arraun-makinan, tartekatu gogor eta leun arraun egitea.',
    },
    benefits: {
      en: 'Improves fitness faster than steady rowing, using the whole body and with little impact.',
      es: 'Mejora la forma física más rápido que remar a ritmo constante, con todo el cuerpo y poco impacto.',
      eu: 'Egoera fisikoa erritmo egonkorreko arraunak baino azkarrago hobetzen du, gorputz osoarekin eta talka gutxirekin.',
    },
    risks: {
      en: 'Demanding. Learn the stroke at an easy pace first, and slow down when it falls apart.',
      es: 'Exigente. Aprende antes el gesto a ritmo suave y afloja cuando se descomponga.',
      eu: 'Gogorra. Ikasi lehenik mugimendua erritmo leunean, eta moteldu desegiten denean.',
    },
    instructions: {
      steps: [
        {
          en: 'Warm up for five minutes.',
          es: 'Calienta cinco minutos.',
          eu: 'Berotu bost minutuz.',
        },
        {
          en: 'Row hard for 1 minute and gently for 1 minute, and repeat until the time is up.',
          es: 'Rema fuerte 1 minuto y suave 1 minuto, y repite hasta completar el tiempo.',
          eu: 'Egin arraun gogor minutu batez eta leun beste batez, eta errepikatu denbora bete arte.',
        },
        {
          en: 'Push with the legs first, then lean back slightly and pull the handle to the lower ribs; return in the opposite order.',
          es: 'Empuja primero con las piernas, después inclínate un poco atrás y tira del agarre a las costillas bajas; vuelve en orden inverso.',
          eu: 'Bultzatu lehenik hankekin, gero makurtu pixka bat atzera eta ekarri heldulekua beheko saihetsetara; itzuli alderantzizko ordenan.',
        },
      ],
      mistakes: [
        {
          en: 'Going so fast in the first round that the rest suffer.',
          es: 'Ir tan rápido en la primera ronda que las demás se resienten.',
          eu: 'Lehen txandan azkarregi joatea, gainerakoak kaltetuz.',
        },
        {
          en: 'Pulling with the arms before the legs have pushed.',
          es: 'Tirar con los brazos antes de empujar con las piernas.',
          eu: 'Hankekin bultzatu aurretik besoekin tiratzea.',
        },
      ],
    },
    muscles: { 'upper-back': 2, lats: 2, quads: 2, glutes: 2, hamstrings: 1, biceps: 1 },
    sports: ['rowing', 'swimming'],
  },
  {
    id: 'bike-sprints',
    category: 'cardio',
    metric: 'time',
    defaultValue: 600,
    equipment: ['bike'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Bike sprints',
      es: 'Sprints en bici estática',
      eu: 'Esprintak bizikleta estatikoan',
    },
    description: {
      en: 'On a stationary bike, alternate very fast pedaling with easy pedaling.',
      es: 'En una bici estática, alterna pedaleo muy rápido con pedaleo suave.',
      eu: 'Bizikleta estatikoan, tartekatu oso azkar eta leun pedalei ematea.',
    },
    benefits: {
      en: 'Very hard training for the heart and legs in a short time, without impact on the joints.',
      es: 'Un entrenamiento muy intenso para el corazón y las piernas en poco tiempo, sin impacto en las articulaciones.',
      eu: 'Bihotzarentzako eta hankentzako entrenamendu oso bizia denbora gutxian, artikulazioetan talkarik gabe.',
    },
    risks: {
      en: 'Very intense: build up with a few weeks of easy riding, and ask a doctor first if you have a heart condition.',
      es: 'Muy intenso: prepárate con unas semanas de pedaleo suave y consulta antes al médico si tienes un problema de corazón.',
      eu: 'Oso bizia: prestatu aste batzuetan leun pedalei emanez, eta galdetu lehenik medikuari bihotzeko arazorik baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the saddle so the knee stays slightly bent with the pedal at the bottom. Warm up for five minutes.',
          es: 'Ajusta el sillín para que la rodilla quede algo doblada con el pedal abajo. Calienta cinco minutos.',
          eu: 'Doitu sela belauna pixka bat tolestuta gera dadin pedala behean dagoenean. Berotu bost minutuz.',
        },
        {
          en: 'Pedal as fast as you can for 20 seconds with some resistance, then gently for 40 seconds, and repeat. Finish with a few easy minutes.',
          es: 'Pedalea a tope 20 segundos con algo de resistencia y suave 40 segundos, y repite. Termina con unos minutos suaves.',
          eu: 'Eman pedalei indar guztiz 20 segundoz, erresistentzia pixka batekin, eta leun 40 segundoz, eta errepikatu. Amaitu minutu lasai batzuekin.',
        },
      ],
      mistakes: [
        {
          en: 'Using so little resistance that you bounce on the saddle.',
          es: 'Poner tan poca resistencia que botas en el sillín.',
          eu: 'Selan jauzika ibiltzeko bezain erresistentzia gutxi jartzea.',
        },
        {
          en: 'Stopping dead after the last sprint.',
          es: 'Parar en seco tras el último sprint.',
          eu: 'Azken esprintaren ondoren kolpean gelditzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, hamstrings: 2, calves: 1 },
    sports: ['cycling'],
  },
  {
    id: 'double-unders',
    category: 'cardio',
    metric: 'reps',
    defaultValue: 30,
    equipment: ['jump-rope'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Double unders',
      es: 'Salto doble de cuerda',
      eu: 'Sokako salto bikoitza',
    },
    description: {
      en: 'Jump rope in which the rope passes under the feet twice in each jump.',
      es: 'Salto de comba en el que la cuerda pasa dos veces bajo los pies en cada salto.',
      eu: 'Sokasaltoa, soka jauzi bakoitzean bi aldiz oinen azpitik pasatuz.',
    },
    benefits: {
      en: 'Trains the calves, quick wrists and coordination, and gets you out of breath fast.',
      es: 'Entrena los gemelos, la rapidez de muñecas y la coordinación, y te deja sin aliento rápido.',
      eu: 'Bikiak, eskumuturren azkartasuna eta koordinazioa lantzen ditu, eta azkar uzten zaitu arnasestuka.',
    },
    risks: {
      en: 'The calves work a lot; keep the first sessions short, and expect some rope lashes on the legs.',
      es: 'Los gemelos trabajan mucho; haz cortas las primeras sesiones y cuenta con algún latigazo de la cuerda.',
      eu: 'Bikiek asko lan egiten dute; egin labur lehen saioak, eta espero sokaren kolperen bat hanketan.',
    },
    instructions: {
      steps: [
        {
          en: 'Start with normal jumps to find the rhythm.',
          es: 'Empieza con saltos normales para coger el ritmo.',
          eu: 'Hasi jauzi arruntekin erritmoa hartzeko.',
        },
        {
          en: 'Jump a little higher with the body straight and flick the wrists twice quickly, elbows close to the ribs.',
          es: 'Salta un poco más alto con el cuerpo recto y da dos giros rápidos de muñeca, con los codos cerca de las costillas.',
          eu: 'Egin jauzi pixka bat gorago gorputza zuzen duzula eta biratu eskumuturrak bi aldiz azkar, ukondoak saihetsetatik gertu.',
        },
        {
          en: 'Land softly on the balls of the feet.',
          es: 'Cae suave sobre la parte delantera del pie.',
          eu: 'Lurreratu leun oinaren aurrealdean.',
        },
      ],
      mistakes: [
        {
          en: 'Kicking the heels back or lifting the knees in the air.',
          es: 'Llevar los talones atrás o subir las rodillas en el aire.',
          eu: 'Airean orpoak atzera eramatea edo belaunak igotzea.',
        },
        {
          en: 'Turning the rope with the whole arm.',
          es: 'Girar la cuerda con todo el brazo.',
          eu: 'Soka beso osoarekin biratzea.',
        },
      ],
      options: [
        {
          en: 'Try one double between several single jumps first.',
          es: 'Prueba primero un doble entre varios saltos simples.',
          eu: 'Probatu lehenik doble bat jauzi bakun batzuen artean.',
        },
      ],
    },
    muscles: { calves: 2, forearms: 1, abs: 1 },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'box-shuffle',
    category: 'cardio',
    metric: 'time',
    defaultValue: 60,
    equipment: ['box'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Box shuffle',
      es: 'Paso rápido sobre cajón',
      eu: 'Kutxaren gaineko pauso azkarra',
    },
    description: {
      en: 'Step quickly over a low box from side to side.',
      es: 'Pasa rápido de lado a lado por encima de un cajón bajo.',
      eu: 'Pasatu azkar alde batetik bestera kutxa baxu baten gainetik.',
    },
    benefits: {
      en: 'Trains quick feet and coordination while the heart rate goes up.',
      es: 'Entrena pies rápidos y coordinación mientras sube el pulso.',
      eu: 'Oin azkarrak eta koordinazioa lantzen ditu pultsua igotzen den bitartean.',
    },
    risks: {
      en: 'Low risk with a low, steady box. Slow down when you start to brush the edge.',
      es: 'Riesgo bajo con un cajón bajo y estable. Ve más despacio cuando empieces a rozar el borde.',
      eu: 'Arrisku txikia kutxa baxu eta egonkorrarekin. Moteldu ertza ukitzen hasten zarenean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand beside the box with one foot on top and the other on the floor.',
          es: 'Ponte junto al cajón con un pie encima y el otro en el suelo.',
          eu: 'Jarri kutxaren ondoan oin bat gainean eta bestea lurrean.',
        },
        {
          en: 'Push up and across so that the feet swap: the other foot lands on the box and the first one on the floor on the far side.',
          es: 'Empuja hacia arriba y hacia el lado para cambiar los pies: el otro queda sobre el cajón y el primero en el suelo, al otro lado.',
          eu: 'Bultzatu gora eta albora oinak trukatzeko: bestea kutxaren gainean gelditzen da eta lehena lurrean, beste aldean.',
        },
        {
          en: 'Go back the same way, staying light with the knees soft.',
          es: 'Vuelve igual, ligero y con las rodillas algo dobladas.',
          eu: 'Itzuli berdin, arin eta belaunak pixka bat tolestuta.',
        },
      ],
      mistakes: [
        {
          en: 'Looking away from the box.',
          es: 'Dejar de mirar el cajón.',
          eu: 'Kutxari begiratzeari uztea.',
        },
        {
          en: 'Landing with only the toes on the box.',
          es: 'Pisar el cajón solo con la punta.',
          eu: 'Kutxa oin-puntarekin bakarrik zapaltzea.',
        },
      ],
    },
    muscles: { quads: 1, calves: 1, glutes: 1 },
    sports: ['football', 'tennis', 'skiing', 'padel'],
  },
  {
    id: 'medicine-ball-slam',
    category: 'cardio',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['medicine-ball'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Medicine ball slam',
      es: 'Golpe de balón medicinal',
      eu: 'Baloi medizinalaren kolpea',
    },
    description: {
      en: 'Lift a heavy ball overhead and throw it hard at the floor.',
      es: 'Sube un balón pesado por encima de la cabeza y lánzalo fuerte contra el suelo.',
      eu: 'Igo baloi astun bat buruaren gainera eta bota gogor lurraren kontra.',
    },
    benefits: {
      en: 'Trains the belly, back and arms to move fast, and it is a fun way to raise the heart rate.',
      es: 'Entrena abdomen, espalda y brazos para moverse rápido, y es una forma divertida de subir el pulso.',
      eu: 'Sabela, bizkarra eta besoak azkar mugitzeko lantzen ditu, eta pultsua igotzeko modu dibertigarria da.',
    },
    risks: {
      en: 'Use a ball that does not bounce much, so it cannot hit you in the face.',
      es: 'Usa un balón que bote poco, para que no te dé en la cara.',
      eu: 'Erabili errebote gutxi egiten duen baloia, aurpegian jo ez zaitzan.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet at shoulder width and lift the ball overhead, rising tall.',
          es: 'Pies al ancho de los hombros, sube el balón por encima de la cabeza y alárgate.',
          eu: 'Oinak sorbalden zabaleran, igo baloia buruaren gainera eta luzatu.',
        },
        {
          en: 'Throw it down hard just in front of the feet, bending the hips and knees and breathing out.',
          es: 'Lánzalo fuerte justo delante de los pies, doblando cadera y rodillas y soltando el aire.',
          eu: 'Bota gogor oinen aurre-aurrera, aldakak eta belaunak tolestuz eta arnasa botaz.',
        },
        {
          en: 'Squat down with a flat back to pick it up.',
          es: 'Agáchate con la espalda recta para recogerlo.',
          eu: 'Makurtu bizkarra zuzen hartzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing only with the arms.',
          es: 'Lanzar solo con los brazos.',
          eu: 'Besoekin bakarrik botatzea.',
        },
        {
          en: 'Bending over with straight legs to pick up the ball.',
          es: 'Recoger el balón con las piernas estiradas.',
          eu: 'Baloia hankak luzatuta dituzula jasotzea.',
        },
      ],
    },
    muscles: { abs: 2, lats: 2, glutes: 1, 'front-delts': 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'wall-chest-stretch',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 15,
    equipment: ['wall'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Wall chest stretch',
      es: 'Estiramiento de pecho en pared',
      eu: 'Bularraren luzaketa horman',
    },
    description: {
      en: 'With one forearm on a wall, turn the body away to stretch the chest.',
      es: 'Con un antebrazo en la pared, gira el cuerpo hacia el otro lado para estirar el pecho.',
      eu: 'Besaurre bat horman duzula, biratu gorputza beste aldera bularra luzatzeko.',
    },
    benefits: {
      en: 'Loosens the chest and the front of the shoulder after pushing exercises or hours at a desk.',
      es: 'Suelta el pecho y la parte delantera del hombro tras los empujes o tras horas en el escritorio.',
      eu: 'Bularra eta sorbaldaren aurrealdea askatzen ditu bultzada-ariketen edo mahaian orduak eman ondoren.',
    },
    risks: {
      en: 'Very low risk. Lower the elbow a little if you feel it inside the shoulder instead of in the chest.',
      es: 'Riesgo muy bajo. Baja un poco el codo si lo notas dentro del hombro y no en el pecho.',
      eu: 'Arrisku oso txikia. Jaitsi ukondoa pixka bat bularrean ordez sorbalda barruan sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand beside a wall or door frame and rest the forearm on it, elbow at shoulder height.',
          es: 'Ponte junto a una pared o marco de puerta y apoya el antebrazo, con el codo a la altura del hombro.',
          eu: 'Jarri horma edo ate-marko baten ondoan eta bermatu besaurrea, ukondoa sorbaldaren altueran.',
        },
        {
          en: 'Step forward with one foot and turn the chest slowly away until you feel the stretch.',
          es: 'Da un paso adelante y gira el pecho despacio hacia el otro lado hasta notar el estiramiento.',
          eu: 'Eman urrats bat aurrera eta biratu bularra poliki beste aldera luzaketa sentitu arte.',
        },
        {
          en: 'Breathe and hold, then change arms.',
          es: 'Respira, aguanta y cambia de brazo.',
          eu: 'Hartu arnasa, eutsi eta aldatu besoa.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back instead of turning the chest.',
          es: 'Arquear la zona lumbar en vez de girar el pecho.',
          eu: 'Gerrialdea arkuatzea bularra biratu beharrean.',
        },
      ],
    },
    muscles: { chest: 0, 'front-delts': 0 },
    sports: ['swimming', 'tennis', 'surfing', 'padel'],
  },
  {
    id: 'band-hamstring-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    perSide: true,
    equipment: ['resistance-band'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Band hamstring stretch',
      es: 'Estiramiento de isquios con banda',
      eu: 'Iskiotibialen luzaketa bandarekin',
    },
    description: {
      en: 'Lying on the back, use a band around the foot to raise one straight leg.',
      es: 'Tumbado boca arriba, usa una banda en el pie para subir una pierna estirada.',
      eu: 'Ahoz gora etzanda, erabili oinean jarritako banda bat hanka luzatua igotzeko.',
    },
    benefits: {
      en: 'Stretches the back of the thigh while the back rests on the floor, so it suits tight or tired backs.',
      es: 'Estira la parte trasera del muslo con la espalda apoyada, ideal si la tienes tensa o cansada.',
      eu: 'Izterraren atzealdea luzatzen du bizkarra lurrean bermatuta, tenkatuta edo nekatuta baduzu aproposa.',
    },
    risks: {
      en: 'Very low risk. Bend the knee slightly if you feel tingling down the leg.',
      es: 'Riesgo muy bajo. Dobla un poco la rodilla si notas hormigueo por la pierna.',
      eu: 'Arrisku oso txikia. Tolestu belauna pixka bat hankan inurridura sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back and loop the band around the sole of one foot.',
          es: 'Túmbate boca arriba y pasa la banda por la planta de un pie.',
          eu: 'Etzan ahoz gora eta pasatu banda oin baten zolatik.',
        },
        {
          en: 'Straighten that leg and pull gently until you feel the back of the thigh stretch.',
          es: 'Estira esa pierna y tira con suavidad hasta notar la parte trasera del muslo.',
          eu: 'Luzatu hanka hori eta tira leunki izterraren atzealdea luzatzen sentitu arte.',
        },
        {
          en: 'Keep the other leg on the floor, bent or straight.',
          es: 'La otra pierna queda en el suelo, doblada o estirada.',
          eu: 'Beste hanka lurrean, tolestuta edo luzatuta.',
        },
        {
          en: 'Breathe, hold and switch.',
          es: 'Respira, aguanta y cambia.',
          eu: 'Hartu arnasa, eutsi eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the hips off the floor.',
          es: 'Despegar la cadera del suelo.',
          eu: 'Aldakak lurretik altxatzea.',
        },
        {
          en: 'Pulling so hard that the leg shakes.',
          es: 'Tirar tanto que tiembla la pierna.',
          eu: 'Hankak dardara egiteko bezain gogor tiratzea.',
        },
      ],
    },
    muscles: { hamstrings: 0, 'lower-back': 0 },
    sports: ['running', 'hiking'],
  },
  {
    id: 'couch-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    perSide: true,
    equipment: ['wall'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Couch stretch',
      es: 'Estiramiento del sofá',
      eu: 'Sofaren luzaketa',
    },
    description: {
      en: 'Kneeling with the back foot up against a wall, stretch the front of the thigh and hip.',
      es: 'De rodillas con el pie de atrás contra una pared, estira la parte delantera del muslo y la cadera.',
      eu: 'Belauniko atzeko oina hormaren kontra duzula, luzatu izterraren eta aldakaren aurrealdea.',
    },
    benefits: {
      en: 'A strong stretch for the front of the thigh and hip after sitting, cycling or running.',
      es: 'Un estiramiento intenso para la parte delantera del muslo y la cadera tras estar sentado, pedalear o correr.',
      eu: 'Izterraren eta aldakaren aurrealderako luzaketa bizia, eserita egon, pedalei eman edo korrika egin ondoren.',
    },
    risks: {
      en: 'It bends the knee a lot. Use thick padding and move the knee away from the wall if it is too much.',
      es: 'Dobla mucho la rodilla. Usa una almohadilla gruesa y aleja la rodilla de la pared si es demasiado.',
      eu: 'Belauna asko tolesten du. Erabili kuxin lodia eta urrundu belauna hormatik gehiegi bada.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel with your back to a wall, one knee on a cushion close to it and that shin resting up against the wall.',
          es: 'Arrodíllate de espaldas a una pared, con una rodilla sobre un cojín cerca de ella y esa espinilla apoyada hacia arriba en la pared.',
          eu: 'Belaunikatu hormari bizkarra emanda, belaun bat haren ondoan kuxin batean eta berna hori gorantz horman bermatuta.',
        },
        {
          en: 'Put the other foot flat in front.',
          es: 'Pon el otro pie plano delante.',
          eu: 'Jarri beste oina lau aurrean.',
        },
        {
          en: 'Squeeze the glute of the back leg and raise the chest slowly until you feel the front of the thigh.',
          es: 'Aprieta el glúteo de la pierna de atrás y sube el pecho despacio hasta notar la parte delantera del muslo.',
          eu: 'Estutu atzeko hankaren gluteoa eta igo bularra poliki izterraren aurrealdea sentitu arte.',
        },
        {
          en: 'Breathe, hold and switch.',
          es: 'Respira, aguanta y cambia.',
          eu: 'Hartu arnasa, eutsi eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the lower back to get upright. Stay lower and keep the glute tight.',
          es: 'Arquear la zona lumbar para subir. Quédate más abajo con el glúteo apretado.',
          eu: 'Gerrialdea arkuatzea igotzeko. Geratu beherago gluteoa estututa.',
        },
      ],
    },
    muscles: { quads: 0, 'hip-flexors': 0 },
    sports: ['running', 'cycling'],
  },
  {
    id: 'bench-thoracic-extension',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bench'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Bench thoracic extension',
      es: 'Extensión torácica en banco',
      eu: 'Bizkar torazikoaren luzatzea bankuan',
    },
    description: {
      en: 'Kneeling with the elbows on a bench, sink the chest toward the floor to loosen the upper back.',
      es: 'De rodillas con los codos en un banco, deja bajar el pecho hacia el suelo para soltar la espalda alta.',
      eu: 'Belauniko ukondoak bankuan dituzula, utzi bularra lurrerantz jaisten goiko bizkarra askatzeko.',
    },
    benefits: {
      en: 'Loosens an upper back that feels stiff after hours of sitting or cycling.',
      es: 'Suelta la espalda alta cuando está rígida tras horas sentado o en bici.',
      eu: 'Goiko bizkarra askatzen du, eserita edo bizikletan orduak eman ondoren zurrun dagoenean.',
    },
    risks: {
      en: 'Very low risk. Put a cushion under the knees, and sink less if a shoulder pinches.',
      es: 'Riesgo muy bajo. Pon un cojín bajo las rodillas y baja menos si notas un pinchazo en un hombro.',
      eu: 'Arrisku oso txikia. Jarri kuxin bat belaunen azpian, eta jaitsi gutxiago sorbaldan ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel facing a bench and rest the elbows on it at shoulder width.',
          es: 'Arrodíllate frente a un banco y apoya los codos en él al ancho de los hombros.',
          eu: 'Belaunikatu banku bati begira eta bermatu ukondoak bertan sorbalden zabaleran.',
        },
        {
          en: 'Tighten the belly, move the hips back and let the chest sink between the arms, breathing out, until you feel the upper back and armpits stretch.',
          es: 'Aprieta el abdomen, lleva la cadera atrás y deja bajar el pecho entre los brazos, soltando el aire, hasta notar el estiramiento en la espalda alta y las axilas.',
          eu: 'Estutu sabela, eraman aldakak atzera eta utzi bularra besoen artean jaisten, arnasa botaz, goiko bizkarrean eta besapeetan luzaketa sentitu arte.',
        },
        {
          en: 'Pause for a few seconds and come back slowly.',
          es: 'Aguanta unos segundos y vuelve despacio.',
          eu: 'Eutsi segundo batzuk eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the lower back sag. The bend should be felt between the shoulder blades.',
          es: 'Hundir la zona lumbar. Debes notarlo entre las escápulas.',
          eu: 'Gerrialdea hondoratzea. Omoplatoen artean sentitu behar duzu.',
        },
      ],
    },
    muscles: { 'upper-back': 0, lats: 0 },
    sports: ['rowing', 'cycling', 'surfing'],
  },
  {
    id: 'band-ankle-mobility',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['resistance-band'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Band ankle mobility',
      es: 'Movilidad de tobillo con banda',
      eu: 'Orkatilaren mugikortasuna bandarekin',
    },
    description: {
      en: 'Move the knee forward over the toes while a band pulls the ankle back.',
      es: 'Lleva la rodilla por delante de los dedos mientras una banda tira del tobillo hacia atrás.',
      eu: 'Eraman belauna behatzen gainetik aurrera, banda batek orkatila atzera tiratzen duen bitartean.',
    },
    benefits: {
      en: 'Helps the ankle bend further for squats, running and skiing.',
      es: 'Ayuda a que el tobillo doble más en sentadillas, carrera y esquí.',
      eu: 'Orkatila gehiago tolesten laguntzen du squatetan, korrikan eta eskian.',
    },
    risks: {
      en: 'Very low risk. Move the band or do it without one if the front of the ankle pinches.',
      es: 'Riesgo muy bajo. Recoloca la banda o hazlo sin ella si notas un pinchazo delante del tobillo.',
      eu: 'Arrisku oso txikia. Mugitu banda edo egin bandarik gabe orkatilaren aurrealdean ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band low behind you and loop it across the front of the ankle, right at the crease.',
          es: 'Fija la banda detrás de ti, cerca del suelo, y pásala por delante del tobillo, justo en el pliegue.',
          eu: 'Finkatu banda zure atzean, lurretik gertu, eta pasatu orkatilaren aurretik, tolesdura-tolesduran.',
        },
        {
          en: 'Step forward until it pulls, with the hands on a wall for balance.',
          es: 'Avanza hasta que tire, con las manos en una pared para el equilibrio.',
          eu: 'Egin aurrera tiraka hasi arte, eskuak horman orekarako.',
        },
        {
          en: 'With the whole foot on the floor, push the knee forward over the toes, pause and return slowly.',
          es: 'Con todo el pie en el suelo, lleva la rodilla hacia delante sobre los dedos, haz una pausa y vuelve despacio.',
          eu: 'Oin osoa lurrean, eraman belauna aurrera behatzen gainera, egin pausa eta itzuli poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Placing the band up on the shin.',
          es: 'Poner la banda en la espinilla.',
          eu: 'Banda bernan jartzea.',
        },
        {
          en: 'Lifting the heel.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
        {
          en: 'Letting the knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
      ],
    },
    muscles: { ankles: 0, calves: 0 },
    sports: ['running', 'skiing'],
  },
  {
    id: 'clean',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 3,
    name: {
      en: 'Clean',
      es: 'Cargada',
      eu: 'Clean-a',
    },
    description: {
      en: 'Pull a barbell from the floor fast enough to catch it on the front of the shoulders.',
      es: 'Sube una barra del suelo tan rápido como para recibirla en la parte delantera de los hombros.',
      eu: 'Igo barra bat lurretik sorbalden aurrealdean hartzeko bezain azkar.',
    },
    benefits: {
      en: 'Teaches the whole body to push fast, useful for jumping and sprinting.',
      es: 'Enseña a todo el cuerpo a empujar rápido, útil para saltar y esprintar.',
      eu: 'Gorputz osoari azkar bultzatzen irakasten dio, jauzi egiteko eta esprintatzeko erabilgarria.',
    },
    risks: {
      en: 'A technical lift. Learn it with an empty bar, ideally with a coach, in a space where you can drop the bar.',
      es: 'Un levantamiento técnico. Apréndelo con la barra vacía, mejor con un entrenador, en un sitio donde puedas soltarla.',
      eu: 'Jasotze teknikoa. Ikasi barra hutsarekin, ahal bada entrenatzaile batekin, barra askatu dezakezun leku batean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the bar over the middle of the feet and hold it a little wider than the legs, with a flat back.',
          es: 'Ponte con la barra sobre la mitad de los pies y agárrala algo por fuera de las piernas, con la espalda recta.',
          eu: 'Jarri barra oinen erdiaren gainean duzula eta heldu hanken kanpoaldetik, bizkarra zuzen.',
        },
        {
          en: 'Push the floor away slowly at first.',
          es: 'Empuja el suelo, despacio al principio.',
          eu: 'Bultzatu lurra, hasieran poliki.',
        },
        {
          en: 'When the bar passes the knees, stand up as fast as you can, keeping it close.',
          es: 'Cuando la barra pase las rodillas, levántate lo más rápido que puedas, sin separarla.',
          eu: 'Barrak belaunak gainditzean, zutitu ahalik eta azkarren, gertu mantenduz.',
        },
        {
          en: 'Then bend the knees, swing the elbows forward and catch the bar on the shoulders. Stand tall.',
          es: 'Dobla las rodillas, lanza los codos al frente y recíbela en los hombros. Ponte de pie.',
          eu: 'Tolestu belaunak, bota ukondoak aurrera eta hartu barra sorbaldetan. Zutitu.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling with the arms too early.',
          es: 'Tirar con los brazos demasiado pronto.',
          eu: 'Besoekin goizegi tiratzea.',
        },
        {
          en: 'Letting the bar swing away.',
          es: 'Alejar la barra.',
          eu: 'Barra urruntzea.',
        },
        {
          en: 'Catching it with low elbows.',
          es: 'Recibirla con los codos bajos.',
          eu: 'Ukondoak behean dituzula hartzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 3, 'upper-back': 3, quads: 3, 'lower-back': 2 },
    sports: ['football', 'martial-arts'],
  },
  {
    id: 'snatch',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 3,
    equipment: ['barbell'],
    pattern: 'hinge',
    level: 3,
    name: {
      en: 'Snatch',
      es: 'Arrancada',
      eu: 'Arrankada',
    },
    description: {
      en: 'Lift a barbell from the floor to above the head in one fast movement.',
      es: 'Sube una barra del suelo hasta encima de la cabeza en un solo movimiento rápido.',
      eu: 'Igo barra bat lurretik buruaren gainera mugimendu azkar bakarrean.',
    },
    benefits: {
      en: 'Trains speed, coordination and mobility of the whole body at once.',
      es: 'Entrena a la vez la velocidad, la coordinación y la movilidad de todo el cuerpo.',
      eu: 'Gorputz osoaren abiadura, koordinazioa eta mugikortasuna batera lantzen ditu.',
    },
    risks: {
      en: 'One of the most technical lifts. Learn it with a stick or empty bar, ideally with a coach, and practice letting the bar fall in front of you.',
      es: 'Uno de los levantamientos más técnicos. Apréndelo con un palo o la barra vacía, mejor con un entrenador, y practica dejar caer la barra delante.',
      eu: 'Jasotzerik teknikoenetakoa. Ikasi makila batekin edo barra hutsarekin, ahal bada entrenatzaile batekin, eta praktikatu barra aurrera erortzen uztea.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar with the hands very wide and a flat back, the bar over the middle of the feet.',
          es: 'Agarra la barra con las manos muy separadas y la espalda recta, con la barra sobre la mitad de los pies.',
          eu: 'Heldu barrari eskuak oso bereizita eta bizkarra zuzen, barra oinen erdiaren gainean.',
        },
        {
          en: 'Push the floor away, and when the bar passes the knees stand up as fast as you can, keeping it close to the body.',
          es: 'Empuja el suelo y, cuando pase las rodillas, levántate lo más rápido que puedas sin separarla del cuerpo.',
          eu: 'Bultzatu lurra eta, belaunak gainditzean, zutitu ahalik eta azkarren, gorputzetik gertu mantenduz.',
        },
        {
          en: 'Drop under it into a squat and catch it overhead with straight arms, then stand up.',
          es: 'Métete debajo en sentadilla y recíbela arriba con los brazos estirados, y ponte de pie.',
          eu: 'Sartu azpian squatean eta hartu goian besoak luzatuta, eta zutitu.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling with the arms too early.',
          es: 'Tirar con los brazos demasiado pronto.',
          eu: 'Besoekin goizegi tiratzea.',
        },
        {
          en: 'Swinging the bar in a wide arc.',
          es: 'Alejar la barra en un arco amplio.',
          eu: 'Barra arku zabalean urruntzea.',
        },
        {
          en: 'Pressing it out at the end.',
          es: 'Terminar empujándola.',
          eu: 'Amaieran bultzatuz bukatzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 3, 'upper-back': 3, quads: 2, 'front-delts': 2 },
    sports: ['football', 'martial-arts'],
  },
  {
    id: 'overhead-squat',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    pattern: 'squat',
    level: 3,
    name: {
      en: 'Overhead squat',
      es: 'Sentadilla overhead',
      eu: 'Buruaren gaineko squata',
    },
    description: {
      en: 'Squat while holding a barbell above the head with straight arms.',
      es: 'Sentadilla con una barra sobre la cabeza y los brazos estirados.',
      eu: 'Squata barra bat buruaren gainean eta besoak luzatuta dituzula.',
    },
    benefits: {
      en: 'Trains strength, balance and flexible shoulders, hips and ankles together.',
      es: 'Entrena a la vez la fuerza, el equilibrio y la flexibilidad de hombros, caderas y tobillos.',
      eu: 'Indarra, oreka eta sorbalden, aldaken eta orkatilen malgutasuna batera lantzen ditu.',
    },
    risks: {
      en: 'Start with a stick. Most people are held back by stiff shoulders or ankles, not by strength.',
      es: 'Empieza con un palo. A la mayoría le limita la rigidez de hombros o tobillos, no la fuerza.',
      eu: 'Hasi makila batekin. Gehienei sorbalden edo orkatilen zurruntasunak jartzen die muga, ez indarrak.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar overhead with the hands very wide and push it up hard.',
          es: 'Sujeta la barra arriba con las manos muy separadas y empújala con fuerza hacia el techo.',
          eu: 'Eutsi barrari goian eskuak oso bereizita eta bultzatu gogor sabairantz.',
        },
        {
          en: 'Feet at shoulder width, toes slightly out.',
          es: 'Pies al ancho de los hombros y puntas algo hacia fuera.',
          eu: 'Oinak sorbalden zabaleran eta behatz-puntak pixka bat kanpora.',
        },
        {
          en: 'Sit down slowly, keeping the bar above the middle of the feet and the chest up, then stand.',
          es: 'Baja despacio, con la barra sobre la mitad de los pies y el pecho alto, y sube.',
          eu: 'Jaitsi poliki, barra oinen erdiaren gainean eta bularra goian, eta igo.',
        },
        {
          en: 'If the bar falls, let it go in front or behind and step away.',
          es: 'Si se cae, suéltala delante o detrás y apártate.',
          eu: 'Erortzen bada, askatu aurretik edo atzetik eta aldendu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the arms bend.',
          es: 'Doblar los brazos.',
          eu: 'Besoak tolestea.',
        },
        {
          en: 'Letting the bar drift forward.',
          es: 'Dejar que la barra se vaya hacia delante.',
          eu: 'Barra aurrera joaten uztea.',
        },
        {
          en: 'Lifting the heels.',
          es: 'Levantar los talones.',
          eu: 'Orpoak altxatzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, 'upper-back': 2, abs: 2 },
    sports: ['skiing', 'martial-arts'],
  },
  {
    id: 'devil-press',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Devil press',
      es: 'Devil press',
      eu: 'Devil press-a',
    },
    description: {
      en: 'Do a burpee with the hands on two dumbbells, then swing them up overhead.',
      es: 'Haz un burpee con las manos en dos mancuernas y después llévalas sobre la cabeza.',
      eu: 'Egin burpee bat eskuak bi mankuernatan dituzula eta gero eraman buruaren gainera.',
    },
    benefits: {
      en: 'Works almost the whole body and the heart at the same time.',
      es: 'Trabaja casi todo el cuerpo y el corazón a la vez.',
      eu: 'Ia gorputz osoa eta bihotza aldi berean lantzen ditu.',
    },
    risks: {
      en: 'Very tiring. Choose dumbbells you could easily press overhead when fresh, and rest before your back starts to round.',
      es: 'Cansa muchísimo. Elige mancuernas que puedas empujar arriba con facilidad y descansa antes de que se redondee la espalda.',
      eu: 'Izugarri nekatzen du. Aukeratu erraz gora bultza ditzakezun mankuernak, eta atseden hartu bizkarra biribiltzen hasi aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the dumbbells on the floor, hold them and jump the feet back.',
          es: 'Pon las mancuernas en el suelo, agárralas y salta con los pies atrás.',
          eu: 'Jarri mankuernak lurrean, heldu eta egin jauzi oinak atzera eramanez.',
        },
        {
          en: 'Lower the chest to the floor and push up.',
          es: 'Baja el pecho al suelo y empuja.',
          eu: 'Jaitsi bularra lurrera eta bultzatu.',
        },
        {
          en: 'Jump the feet to either side of the dumbbells, flatten the back and swing them between the legs.',
          es: 'Salta con los pies a los lados de las mancuernas, pon la espalda recta y balancéalas entre las piernas.',
          eu: 'Egin jauzi oinak mankuernen alboetara, jarri bizkarra zuzen eta kulunkatu hanken artean.',
        },
        {
          en: 'Stand up fast, squeezing the glutes, and let that push carry them overhead. Lower them with control.',
          es: 'Levántate rápido apretando los glúteos y aprovecha el impulso para llevarlas arriba. Bájalas con control.',
          eu: 'Zutitu azkar gluteoak estutuz eta aprobetxatu bultzada gora eramateko. Jaitsi kontrolarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting with a rounded back.',
          es: 'Levantarlas con la espalda redonda.',
          eu: 'Bizkarra biribilduta altxatzea.',
        },
        {
          en: 'Using only the arms.',
          es: 'Usar solo los brazos.',
          eu: 'Besoak bakarrik erabiltzea.',
        },
      ],
    },
    muscles: { 'front-delts': 2, quads: 2, glutes: 2, hamstrings: 1, chest: 1, triceps: 1, abs: 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'man-maker',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['dumbbell'],
    pattern: 'cardio',
    level: 3,
    name: {
      en: 'Man maker',
      es: 'Man maker',
      eu: 'Man maker-a',
    },
    description: {
      en: 'One long rep with two dumbbells: push-up, row with each arm, stand up and press overhead.',
      es: 'Una repetición larga con dos mancuernas: flexión, remo con cada brazo, ponerse de pie y empujar arriba.',
      eu: 'Errepikapen luze bat bi mankuernarekin: flexioa, arrauna beso bakoitzarekin, zutitu eta gora bultzatu.',
    },
    benefits: {
      en: 'Trains pushing, pulling and legs in a single exercise that leaves you out of breath.',
      es: 'Entrena empuje, tirón y piernas en un solo ejercicio que te deja sin aliento.',
      eu: 'Bultzatzea, tiratzea eta hankak ariketa bakarrean lantzen ditu, eta arnasestuka uzten zaitu.',
    },
    risks: {
      en: 'Long and tiring, so use light dumbbells. Hex-shaped ones do not roll under the hands.',
      es: 'Largo y agotador, así que usa mancuernas ligeras. Las hexagonales no ruedan bajo las manos.',
      eu: 'Luzea eta nekagarria; erabili mankuerna arinak. Hexagonalak ez dira eskuen azpian biratzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Start in a push-up position with the hands on the dumbbells and the feet wide.',
          es: 'Empieza en posición de flexión con las manos en las mancuernas y los pies separados.',
          eu: 'Hasi flexio-posizioan eskuak mankuernetan eta oinak bereizita.',
        },
        {
          en: 'Do a push-up.',
          es: 'Haz una flexión.',
          eu: 'Egin flexio bat.',
        },
        {
          en: 'Pull one dumbbell to the ribs, then the other.',
          es: 'Tira de una mancuerna a las costillas y luego de la otra.',
          eu: 'Ekarri mankuerna bat saihetsetara eta gero bestea.',
        },
        {
          en: 'Jump the feet in beside the hands.',
          es: 'Salta con los pies junto a las manos.',
          eu: 'Egin jauzi oinak eskuen ondora.',
        },
        {
          en: 'Stand up fast and bring the dumbbells to the shoulders. Push them overhead.',
          es: 'Levántate rápido y lleva las mancuernas a los hombros. Empújalas arriba.',
          eu: 'Zutitu azkar eta eraman mankuernak sorbaldetara. Bultzatu gora.',
        },
        {
          en: 'Go back down in reverse.',
          es: 'Vuelve al revés.',
          eu: 'Itzuli alderantziz.',
        },
      ],
      mistakes: [
        {
          en: 'Twisting the hips during the rows.',
          es: 'Girar la cadera en los remos.',
          eu: 'Arraunetan aldakak biratzea.',
        },
        {
          en: 'Lifting from the floor with a rounded back.',
          es: 'Levantar del suelo con la espalda redonda.',
          eu: 'Lurretik bizkarra biribilduta altxatzea.',
        },
      ],
    },
    muscles: {
      chest: 2,
      quads: 2,
      'front-delts': 2,
      'upper-back': 2,
      triceps: 2,
      glutes: 1,
      abs: 1,
    },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'kettlebell-clean-and-jerk',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 6,
    perSide: true,
    equipment: ['kettlebell'],
    pattern: 'hinge',
    level: 3,
    name: {
      en: 'Kettlebell clean and jerk',
      es: 'Cargada y envión con kettlebell',
      eu: 'Kettlebell clean eta jerk-a',
    },
    description: {
      en: 'Swing a kettlebell up to the shoulder, then send it overhead with a push from the legs.',
      es: 'Sube una kettlebell al hombro y después llévala arriba con un impulso de las piernas.',
      eu: 'Igo kettlebell bat sorbaldara eta gero eraman gora hanken bultzadarekin.',
    },
    benefits: {
      en: 'Trains power and endurance of the legs, hips and shoulders with one weight.',
      es: 'Entrena la potencia y la resistencia de piernas, cadera y hombros con un solo peso.',
      eu: 'Hanken, aldaken eta sorbalden potentzia eta erresistentzia pisu bakar batekin lantzen ditu.',
    },
    risks: {
      en: 'Learn the kettlebell clean and the press separately first.',
      es: 'Aprende antes por separado la cargada y el press con kettlebell.',
      eu: 'Ikasi lehenik kettlebell clean-a eta press-a bereizita.',
    },
    instructions: {
      steps: [
        {
          en: 'Swing the bell back between the legs with a flat back, stand up fast and guide it close to the body until it rests on the forearm at the shoulder.',
          es: 'Balancea la pesa entre las piernas con la espalda recta, levántate rápido y guíala cerca del cuerpo hasta apoyarla en el antebrazo, junto al hombro.',
          eu: 'Kulunkatu pisua hanken artean bizkarra zuzen, zutitu azkar eta gidatu gorputzetik gertu besaurrean bermatu arte, sorbaldaren ondoan.',
        },
        {
          en: 'Bend the knees a little, push up quickly with the legs, and as the bell floats, bend the knees again and catch it with a straight arm.',
          es: 'Dobla un poco las rodillas, empuja rápido con las piernas y, cuando la pesa flote, dóblalas otra vez para recibirla con el brazo estirado.',
          eu: 'Tolestu belaunak pixka bat, bultzatu azkar hankekin eta, pisua arintzean, tolestu berriro besoa luzatuta hartzeko.',
        },
        {
          en: 'Stand tall and lower it in two steps.',
          es: 'Ponte erguido y baja en dos pasos.',
          eu: 'Jarri zuzen eta jaitsi bi urratsetan.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the bell bang the forearm.',
          es: 'Que la pesa golpee el antebrazo.',
          eu: 'Pisuak besaurrea jotzea.',
        },
        {
          en: 'Pushing with the arm instead of the legs.',
          es: 'Empujar con el brazo en vez de con las piernas.',
          eu: 'Hankekin beharrean besoarekin bultzatzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, 'front-delts': 2, quads: 2, triceps: 1, 'upper-back': 1 },
    sports: ['martial-arts', 'football'],
  },
  {
    id: 'burpee-pull-up',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Burpee pull-up',
      es: 'Burpee con dominada',
      eu: 'Burpeea eta dominada',
    },
    description: {
      en: 'Do a burpee under a bar and jump straight into a pull-up.',
      es: 'Haz un burpee debajo de una barra y salta directamente a una dominada.',
      eu: 'Egin burpee bat barra baten azpian eta egin jauzi zuzenean dominada batera.',
    },
    benefits: {
      en: 'Adds the back and arms to the burpee, so nearly the whole body works.',
      es: 'Añade la espalda y los brazos al burpee, así que trabaja casi todo el cuerpo.',
      eu: 'Burpeeari bizkarra eta besoak gehitzen dizkio; beraz, ia gorputz osoak lan egiten du.',
    },
    risks: {
      en: 'Tiring hands slip: dry them, and step down instead of dropping from the bar when you are tired.',
      es: 'Las manos cansadas resbalan: sécatelas y baja con cuidado en vez de soltarte de la barra.',
      eu: 'Esku nekatuak irristatu egiten dira: lehortu, eta jaitsi kontuz barratik erori beharrean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand just behind the bar.',
          es: 'Ponte justo detrás de la barra.',
          eu: 'Jarri barraren atze-atzean.',
        },
        {
          en: 'Squat, put the hands down, send the feet back and lower the chest to the floor.',
          es: 'Agáchate, apoya las manos, lleva los pies atrás y baja el pecho al suelo.',
          eu: 'Makurtu, jarri eskuak, eraman oinak atzera eta jaitsi bularra lurrera.',
        },
        {
          en: 'Push up, bring the feet in and jump to grab the bar.',
          es: 'Empuja, recoge los pies y salta para agarrar la barra.',
          eu: 'Bultzatu, bildu oinak eta egin jauzi barrari heltzeko.',
        },
        {
          en: 'Use the jump to help pull the chin over it, lower yourself and land with soft knees.',
          es: 'Aprovecha el salto para pasar la barbilla, baja y cae con las rodillas algo dobladas.',
          eu: 'Aprobetxatu jauzia kokotsa pasatzeko, jaitsi eta lurreratu belaunak pixka bat tolestuta.',
        },
      ],
      mistakes: [
        {
          en: 'Standing so far away that you swing.',
          es: 'Ponerse tan lejos que te balanceas.',
          eu: 'Kulunkatzeko bezain urrun jartzea.',
        },
        {
          en: 'Dropping to the floor with the hips sagging.',
          es: 'Caer al suelo con la cadera hundida.',
          eu: 'Lurrera aldakak hondoratuta erortzea.',
        },
      ],
    },
    muscles: { lats: 3, chest: 2, quads: 2, biceps: 1, triceps: 1, 'front-delts': 1, abs: 1 },
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'dumbbell-clean',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Dumbbell clean',
      es: 'Cargada con mancuernas',
      eu: 'Clean-a mankuernekin',
    },
    description: {
      en: 'Bring two dumbbells from the floor to the shoulders with a fast push of the legs and hips.',
      es: 'Sube dos mancuernas del suelo a los hombros con un impulso rápido de piernas y cadera.',
      eu: 'Eraman bi mankuerna lurretik sorbaldetara hanken eta aldaken bultzada azkarrarekin.',
    },
    benefits: {
      en: 'Trains power and is easier to learn than with a barbell.',
      es: 'Entrena la potencia y es más fácil de aprender que con barra.',
      eu: 'Potentzia lantzen du eta barrarekin baino errazagoa da ikasten.',
    },
    risks: {
      en: 'Low risk with light dumbbells. Lower them slowly instead of letting them pull you down.',
      es: 'Riesgo bajo con mancuernas ligeras. Bájalas despacio en vez de dejar que tiren de ti.',
      eu: 'Arrisku txikia mankuerna arinekin. Jaitsi poliki, zu behera eramaten utzi beharrean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the dumbbells beside the feet.',
          es: 'Ponte con las mancuernas junto a los pies.',
          eu: 'Jarri mankuernak oinen ondoan dituzula.',
        },
        {
          en: 'Push the hips back, bend the knees and hold them with a flat back.',
          es: 'Lleva la cadera atrás, dobla las rodillas y agárralas con la espalda recta.',
          eu: 'Eraman aldakak atzera, tolestu belaunak eta heldu bizkarra zuzen.',
        },
        {
          en: 'Stand up fast so they rise close to the body, then turn the elbows forward and catch them on the shoulders with soft knees. Stand tall and lower.',
          es: 'Levántate rápido para que suban pegadas al cuerpo, gira los codos al frente y recíbelas en los hombros con las rodillas algo dobladas. Ponte erguido y baja.',
          eu: 'Zutitu azkar gorputzetik gertu igo daitezen, biratu ukondoak aurrera eta hartu sorbaldetan belaunak pixka bat tolestuta. Jarri zuzen eta jaitsi.',
        },
      ],
      mistakes: [
        {
          en: 'Curling them up with the arms.',
          es: 'Subirlas con los brazos como en un curl.',
          eu: 'Besoak tolestuz igotzea.',
        },
        {
          en: 'Swinging them far from the body.',
          es: 'Alejarlas del cuerpo.',
          eu: 'Gorputzetik urruntzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, 'upper-back': 2, 'front-delts': 1 },
    sports: ['football', 'martial-arts'],
  },
  {
    id: 'lunge-to-press',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'lunge',
    level: 2,
    name: {
      en: 'Lunge to press',
      es: 'Zancada con press',
      eu: 'Aurrerapausoa eta press-a',
    },
    description: {
      en: 'Step back into a lunge and, once you are standing again, push two dumbbells overhead.',
      es: 'Da una zancada atrás y, al volver a estar de pie, empuja dos mancuernas sobre la cabeza.',
      eu: 'Eman aurrerapauso bat atzera eta, berriro zutik zaudenean, bultzatu bi mankuerna buruaren gainera.',
    },
    benefits: {
      en: 'Trains legs, shoulders and balance together.',
      es: 'Entrena piernas, hombros y equilibrio a la vez.',
      eu: 'Hankak, sorbaldak eta oreka batera lantzen ditu.',
    },
    risks: {
      en: 'Low risk. The shoulders tire first, so choose the weight for them.',
      es: 'Riesgo bajo. Los hombros se cansan antes, así que elige el peso pensando en ellos.',
      eu: 'Arrisku txikia. Sorbaldak lehenago nekatzen dira; aukeratu pisua haien arabera.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbells at the shoulders.',
          es: 'Sujeta las mancuernas en los hombros.',
          eu: 'Eutsi mankuernei sorbaldetan.',
        },
        {
          en: 'Take a long step back and lower straight down until both knees are bent to about 90 degrees.',
          es: 'Da un paso largo atrás y baja recto hasta doblar las dos rodillas unos 90 grados.',
          eu: 'Eman urrats luze bat atzera eta jaitsi zuzen bi belaunak 90 gradu inguru tolestu arte.',
        },
        {
          en: 'Push through the front foot to stand with the feet together, then press the dumbbells overhead and lower them.',
          es: 'Empuja con el pie de delante hasta juntar los pies, empuja las mancuernas arriba y bájalas.',
          eu: 'Bultzatu aurreko oinarekin oinak elkartu arte, bultzatu mankuernak gora eta jaitsi.',
        },
        {
          en: 'Switch legs.',
          es: 'Cambia de pierna.',
          eu: 'Aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Pressing before you are steady.',
          es: 'Empujar antes de estar estable.',
          eu: 'Egonkor egon baino lehen bultzatzea.',
        },
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, 'front-delts': 3, triceps: 2 },
    sports: ['basketball', 'skiing'],
  },
  {
    id: 'half-kneeling-dumbbell-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'v-push',
    level: 1,
    name: {
      en: 'Half-kneeling dumbbell press',
      es: 'Press de hombros a media rodilla con mancuernas',
      eu: 'Press-a erdi-belauniko mankuernekin',
    },
    description: {
      en: 'With one knee on the floor, push two dumbbells from the shoulders to overhead.',
      es: 'Con una rodilla en el suelo, empuja dos mancuernas de los hombros hacia arriba.',
      eu: 'Belaun bat lurrean, bultzatu bi mankuerna sorbaldetatik gora.',
    },
    benefits: {
      en: 'Trains the shoulders, and kneeling makes it easy to notice and avoid arching the back.',
      es: 'Entrena los hombros, y la postura ayuda a notar y evitar que se arquee la espalda.',
      eu: 'Sorbaldak lantzen ditu, eta jarrerak bizkarra arkuatzen dela konturatzen eta saihesten laguntzen du.',
    },
    risks: {
      en: 'Low risk. Put something soft under the knee.',
      es: 'Riesgo bajo. Pon algo blando bajo la rodilla.',
      eu: 'Arrisku txikia. Jarri zerbait bigun belaunaren azpian.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on one knee with the other foot flat in front and the dumbbells at the shoulders.',
          es: 'Apoya una rodilla, con el otro pie plano delante y las mancuernas en los hombros.',
          eu: 'Jarri belaun bat lurrean, beste oina lau aurrean eta mankuernak sorbaldetan.',
        },
        {
          en: 'Squeeze the glute of the kneeling leg and tighten the belly.',
          es: 'Aprieta el glúteo de la pierna arrodillada y el abdomen.',
          eu: 'Estutu belauniko dagoen hankaren gluteoa eta sabela.',
        },
        {
          en: 'Push up until the arms are straight and lower slowly.',
          es: 'Empuja hasta estirar los brazos y baja despacio.',
          eu: 'Bultzatu besoak luzatu arte eta jaitsi poliki.',
        },
        {
          en: 'Change knees halfway through.',
          es: 'Cambia de rodilla a mitad.',
          eu: 'Aldatu belauna erdian.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back.',
          es: 'Inclinarse atrás.',
          eu: 'Atzera makurtzea.',
        },
        {
          en: 'Placing the front foot in line with the knee, which makes you wobble.',
          es: 'Poner el pie de delante en línea con la rodilla, porque te tambaleas.',
          eu: 'Aurreko oina belaunaren lerroan jartzea, kulunkarazi egiten baitzaitu.',
        },
      ],
    },
    muscles: { 'front-delts': 3, triceps: 2, 'side-delts': 2, abs: 1 },
    sports: ['swimming', 'basketball', 'martial-arts'],
  },
  {
    id: 'band-overhead-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'v-push',
    level: 1,
    name: {
      en: 'Band overhead press',
      es: 'Press overhead con banda',
      eu: 'Burutik gorako press-a bandarekin',
    },
    description: {
      en: 'Stand on a band and push its ends from the shoulders to overhead.',
      es: 'Pisa una banda y empuja los extremos desde los hombros hacia arriba.',
      eu: 'Zapaldu banda bat eta bultzatu muturrak sorbaldetatik gora.',
    },
    benefits: {
      en: 'Trains the shoulders and triceps anywhere. It gets harder toward the top, where you are strongest.',
      es: 'Entrena hombros y tríceps en cualquier sitio. Cuesta más hacia arriba, donde más fuerza tienes.',
      eu: 'Sorbaldak eta trizepsa edonon lantzen ditu. Goialderantz gehiago kostatzen da, indar gehien duzun tokian.',
    },
    risks: {
      en: 'Low risk. Check the band for small tears and stand on it firmly.',
      es: 'Riesgo bajo. Revisa que la banda no tenga cortes y písala con firmeza.',
      eu: 'Arrisku txikia. Begiratu bandak urraturik ez duela eta zapaldu irmo.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on the middle of the band with the feet at hip width and hold the ends at the shoulders, palms forward.',
          es: 'Pisa el centro de la banda con los pies al ancho de la cadera y sujeta los extremos en los hombros, con las palmas al frente.',
          eu: 'Zapaldu bandaren erdia oinak aldaken zabaleran eta eutsi muturrei sorbaldetan, esku-ahurrak aurrera.',
        },
        {
          en: 'Tighten the belly and push up until the arms are straight, then lower slowly.',
          es: 'Aprieta el abdomen, empuja hasta estirar los brazos y baja despacio.',
          eu: 'Estutu sabela, bultzatu besoak luzatu arte eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back.',
          es: 'Inclinarse atrás.',
          eu: 'Atzera makurtzea.',
        },
        {
          en: 'Letting the band pull the hands down fast.',
          es: 'Dejar que la banda baje las manos de golpe.',
          eu: 'Bandari eskuak kolpean jaisten uztea.',
        },
      ],
    },
    muscles: { 'front-delts': 3, triceps: 2, 'side-delts': 1 },
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'pike-hold',
    category: 'shoulders',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'v-push',
    level: 1,
    name: { en: 'Pike hold', es: 'Pica mantenida', eu: 'Pika-eutsia' },
    description: {
      en: 'Hold an upside-down V with the hands and feet on the floor and straight arms.',
      es: 'Mantén una V invertida con manos y pies en el suelo y los brazos estirados.',
      eu: 'Eutsi alderantzizko V bati, eskuak eta oinak lurrean eta besoak luzatuta.',
    },
    benefits: {
      en: 'Gets the shoulders used to holding your weight before pike push-ups or handstands.',
      es: 'Acostumbra a los hombros a sostener tu peso antes de las flexiones en pica o el pino.',
      eu: 'Sorbaldak zure pisuari eustera ohitzen ditu, pika-flexioen edo eskuen gaineko ariketen aurretik.',
    },
    risks: {
      en: 'Low risk. Raise the hands on a bench if the wrists get tired.',
      es: 'Riesgo bajo. Pon las manos en un banco si se cansan las muñecas.',
      eu: 'Arrisku txikia. Jarri eskuak banku batean eskumuturrak nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'From a push-up position, walk the feet toward the hands and lift the hips high.',
          es: 'Desde la posición de flexión, acerca los pies a las manos y sube mucho la cadera.',
          eu: 'Flexio-posiziotik, hurbildu oinak eskuetara eta igo asko aldakak.',
        },
        {
          en: 'Push the floor away with straight arms, so the head is between them and the shoulders are over the hands. Hold and breathe.',
          es: 'Empuja el suelo con los brazos estirados, con la cabeza entre ellos y los hombros sobre las manos. Aguanta y respira.',
          eu: 'Bultzatu lurra besoak luzatuta, burua haien artean eta sorbaldak eskuen gainean. Eutsi eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows bend.',
          es: 'Doblar los codos.',
          eu: 'Ukondoak tolestea.',
        },
        {
          en: 'Leaving most of the weight on the feet.',
          es: 'Dejar casi todo el peso en los pies.',
          eu: 'Ia pisu guztia oinetan uztea.',
        },
      ],
      options: [
        {
          en: 'Bend the knees if the back of the legs is tight.',
          es: 'Dobla las rodillas si te tira la parte trasera de las piernas.',
          eu: 'Tolestu belaunak hanken atzealdeak tiratzen badu.',
        },
      ],
    },
    muscles: { 'front-delts': 2, triceps: 1, 'upper-back': 1, abs: 1 },
    sports: ['climbing', 'yoga', 'martial-arts'],
  },
  {
    id: 'handstand-push-up',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['wall'],
    pattern: 'v-push',
    level: 3,
    name: { en: 'Handstand push-up', es: 'Flexión en pino', eu: 'Flexioa handstand-ean' },
    description: {
      en: 'Upside down against a wall, bend the arms until the head touches the floor and push back up.',
      es: 'Boca abajo contra una pared, dobla los brazos hasta tocar el suelo con la cabeza y empuja.',
      eu: 'Buruz behera hormaren kontra, tolestu besoak buruak lurra ukitu arte eta bultzatu gora.',
    },
    benefits: {
      en: 'One of the hardest shoulder exercises without weights.',
      es: 'Uno de los ejercicios más exigentes para los hombros sin pesas.',
      eu: 'Pisurik gabeko sorbalda-ariketarik zorrotzenetakoa.',
    },
    risks: {
      en: 'A fall lands on the head and neck. Put a cushion on the floor, be able to hold a wall handstand for 30 seconds first and stop well before you fail. Avoid it with high blood pressure or eye pressure problems.',
      es: 'Si caes, caes sobre la cabeza y el cuello. Pon un cojín en el suelo, domina antes el pino en pared durante 30 segundos y para mucho antes de fallar. Evítalo con tensión alta o problemas de presión ocular.',
      eu: 'Eroriz gero, buruaren eta lepoaren gainean erortzen zara. Jarri kuxin bat lurrean, izan lehenik 30 segundoz hormako jarrerari eusteko gai eta gelditu huts egin baino askoz lehenago. Saihestu tentsio altua edo begi-presioko arazoak badituzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands about a hand’s length from the wall, at shoulder width, and kick up until the heels rest on it. Tighten the whole body.',
          es: 'Pon las manos a un palmo de la pared, al ancho de los hombros, y sube hasta apoyar los talones en ella. Tensa todo el cuerpo.',
          eu: 'Jarri eskuak hormatik arra betera, sorbalden zabaleran, eta igo orpoak hartan bermatu arte. Tenkatu gorputz osoa.',
        },
        {
          en: 'Bend the elbows slowly until the head touches the cushion a little in front of the hands, then push up until the arms are straight.',
          es: 'Dobla los codos despacio hasta que la cabeza toque el cojín, algo por delante de las manos, y empuja hasta estirar los brazos.',
          eu: 'Tolestu ukondoak poliki buruak kuxina ukitu arte, eskuen aurretxoago, eta bultzatu besoak luzatu arte.',
        },
        {
          en: 'Come down one leg at a time.',
          es: 'Baja una pierna cada vez.',
          eu: 'Jaitsi hanka bat aldiko.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping onto the head.',
          es: 'Dejarse caer sobre la cabeza.',
          eu: 'Buruaren gainera erortzen uztea.',
        },
        {
          en: 'Opening the elbows wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, triceps: 3, 'side-delts': 2, abs: 1, wrists: 1 },
    sports: ['climbing', 'martial-arts', 'yoga'],
  },
  {
    id: 'negative-pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    level: 1,
    name: { en: 'Negative pull-up', es: 'Dominada negativa', eu: 'Dominada negatiboa' },
    description: {
      en: 'Start at the top of a pull-up and lower yourself as slowly as you can.',
      es: 'Empieza en lo alto de una dominada y baja lo más despacio que puedas.',
      eu: 'Hasi dominadaren goialdean eta jaitsi ahalik eta polikien.',
    },
    benefits: {
      en: 'Builds the strength for your first pull-up, because everyone can lower more weight than they can lift.',
      es: 'Da la fuerza para tu primera dominada, porque todos podemos bajar más peso del que podemos subir.',
      eu: 'Zure lehen dominadarako indarra ematen du, denok igo baino pisu gehiago jaits dezakegulako.',
    },
    risks: {
      en: 'Lowering slowly leaves strong muscle soreness; a few good reps are enough.',
      es: 'Bajar despacio deja muchas agujetas; bastan unas pocas repeticiones buenas.',
      eu: 'Poliki jaisteak giharretako min handia uzten du; errepikapen on gutxi batzuk nahikoa dira.',
    },
    instructions: {
      steps: [
        {
          en: 'Step on a box or jump so that the chin is over the bar, with the palms facing away.',
          es: 'Súbete a un cajón o salta para poner la barbilla sobre la barra, con las palmas hacia delante.',
          eu: 'Igo kutxa batera edo egin jauzi kokotsa barraren gainean jartzeko, esku-ahurrak aurrera begira.',
        },
        {
          en: 'Hold for a second with the shoulders down, then lower yourself over three to five seconds until the arms are straight.',
          es: 'Aguanta un segundo con los hombros bajos y baja en tres a cinco segundos hasta estirar los brazos.',
          eu: 'Eutsi segundo batez sorbaldak behean dituzula eta jaitsi hiru-bost segundotan besoak luzatu arte.',
        },
        {
          en: 'Step back up and repeat. End the set when you can no longer go slowly.',
          es: 'Vuelve a subirte y repite. Termina la serie cuando ya no puedas bajar despacio.',
          eu: 'Igo berriro eta errepikatu. Amaitu seriea poliki jaitsi ezin duzunean.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping the last part.',
          es: 'Dejarse caer al final.',
          eu: 'Amaieran erortzen uztea.',
        },
        {
          en: 'Jumping back up without rest.',
          es: 'Volver a saltar sin descanso.',
          eu: 'Atsedenik gabe jauzi egitea.',
        },
      ],
    },
    muscles: { lats: 3, biceps: 2, 'upper-back': 2, forearms: 2 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'band-assisted-pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar', 'resistance-band'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Band-assisted pull-up',
      es: 'Dominada asistida con banda',
      eu: 'Dominada bandarekin lagunduta',
    },
    description: {
      en: 'Pull-up with a band under the foot or knee that helps you up.',
      es: 'Dominada con una banda bajo el pie o la rodilla que te ayuda a subir.',
      eu: 'Dominada, igotzen laguntzen dizun banda bat oinaren edo belaunaren azpian duzula.',
    },
    benefits: {
      en: 'Lets you practice the whole pull-up while you get stronger. A thicker band helps more.',
      es: 'Permite practicar la dominada completa mientras ganas fuerza. Cuanto más gruesa la banda, más ayuda.',
      eu: 'Dominada osoa lantzen uzten du indartzen zaren bitartean. Zenbat eta banda lodiagoa, orduan eta laguntza handiagoa.',
    },
    risks: {
      en: 'A stretched band can snap back: check it for tears and hold the bar firmly before you take the foot out.',
      es: 'Una banda estirada puede soltarse de golpe: revisa que no tenga cortes y agarra bien la barra antes de sacar el pie.',
      eu: 'Banda tenkatu batek kolpe egin dezake: begiratu urraturik ez duela eta heldu ondo barrari oina atera aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Loop the band over the bar and put one foot or knee in it.',
          es: 'Pasa la banda por la barra y mete un pie o una rodilla.',
          eu: 'Pasatu banda barraren gainetik eta sartu oin bat edo belaun bat.',
        },
        {
          en: 'Hold the bar a little wider than the shoulders, with straight arms.',
          es: 'Agarra la barra algo más ancho que los hombros, con los brazos estirados.',
          eu: 'Heldu barrari sorbaldak baino pixka bat zabalago, besoak luzatuta.',
        },
        {
          en: 'Pull the shoulders down, then bring the elbows to the ribs until the chin is over the bar, and lower slowly.',
          es: 'Baja los hombros, lleva los codos a las costillas hasta pasar la barbilla y baja despacio.',
          eu: 'Jaitsi sorbaldak, eraman ukondoak saihetsetara kokotsa pasatu arte eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bouncing on the band.',
          es: 'Rebotar con la banda.',
          eu: 'Bandarekin errebote egitea.',
        },
        {
          en: 'Not going all the way down.',
          es: 'No bajar del todo.',
          eu: 'Guztiz ez jaistea.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 2, biceps: 2, forearms: 1 },
    sports: ['climbing', 'swimming', 'surfing'],
  },
  {
    id: 'band-lat-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Band lat pulldown',
      es: 'Jalón al pecho con banda',
      eu: 'Lat tiraketa bandarekin',
    },
    description: {
      en: 'Kneeling, pull a band fixed above you down to the chest.',
      es: 'De rodillas, tira hacia el pecho de una banda fijada por encima de ti.',
      eu: 'Belauniko, ekarri bularrera zure gainean finkatutako banda bat.',
    },
    benefits: {
      en: 'Trains the back at home and prepares you for pull-ups.',
      es: 'Entrena la espalda en casa y prepara para las dominadas.',
      eu: 'Bizkarra etxean lantzen du eta dominadetarako prestatzen du.',
    },
    risks: {
      en: 'Low risk. Fix the band where it cannot come loose, for example with a door anchor on a closed door.',
      es: 'Riesgo bajo. Fija la banda donde no pueda soltarse, por ejemplo con un anclaje en una puerta cerrada.',
      eu: 'Arrisku txikia. Finkatu banda askatu ezin den tokian, adibidez itxitako ate batean aingura batekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band high up, kneel facing it and hold the ends with the arms stretched up.',
          es: 'Fija la banda en alto, arrodíllate de cara a ella y coge los extremos con los brazos estirados hacia arriba.',
          eu: 'Finkatu banda goian, belaunikatu hari begira eta heldu muturrei besoak gora luzatuta.',
        },
        {
          en: 'Pull the shoulders down, bring the elbows toward the ribs until the hands are beside the chest and return slowly.',
          es: 'Baja los hombros, lleva los codos hacia las costillas hasta que las manos queden junto al pecho y vuelve despacio.',
          eu: 'Jaitsi sorbaldak, eraman ukondoak saihetsetarantz eskuak bularraren ondoan egon arte eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning far back.',
          es: 'Inclinarse mucho atrás.',
          eu: 'Asko atzera makurtzea.',
        },
        {
          en: 'Pulling only with the arms. Think of moving the elbows.',
          es: 'Tirar solo con los brazos. Piensa en mover los codos.',
          eu: 'Besoekin bakarrik tiratzea. Pentsatu ukondoak mugitzean.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 2, biceps: 2 },
    sports: ['swimming', 'climbing', 'surfing'],
  },
  {
    id: 'archer-pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    level: 3,
    name: { en: 'Archer pull-up', es: 'Dominada arquero', eu: 'Archer dominada' },
    description: {
      en: 'Wide pull-up toward one hand while the other arm stays almost straight.',
      es: 'Dominada ancha hacia una mano mientras el otro brazo queda casi estirado.',
      eu: 'Dominada zabala esku baterantz, beste besoa ia luzatuta duzula.',
    },
    benefits: {
      en: 'Makes one arm do most of the work, a step toward the one-arm pull-up.',
      es: 'Hace que un brazo haga casi todo el trabajo, un paso hacia la dominada a una mano.',
      eu: 'Beso bati lan gehiena eragiten dio, beso bakarreko dominadarako urratsa.',
    },
    risks: {
      en: 'Hard on the elbows. Try it when you can do about 12 clean pull-ups, and add reps slowly.',
      es: 'Exige mucho a los codos. Pruébala cuando hagas unas 12 dominadas limpias y suma repeticiones poco a poco.',
      eu: 'Ukondoei asko eskatzen die. Probatu 12 bat dominada garbi egiten dituzunean, eta gehitu errepikapenak poliki.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar with the hands much wider than the shoulders.',
          es: 'Agarra la barra con las manos mucho más separadas que los hombros.',
          eu: 'Heldu barrari eskuak sorbaldak baino askoz zabalago.',
        },
        {
          en: 'Pull the chest toward one hand while the other arm straightens along the bar.',
          es: 'Lleva el pecho hacia una mano mientras el otro brazo se estira a lo largo de la barra.',
          eu: 'Eraman bularra esku baterantz beste besoa barran zehar luzatzen den bitartean.',
        },
        {
          en: 'Bring the chin over the hand, lower slowly to the middle and go to the other side.',
          es: 'Pasa la barbilla, baja despacio al centro y ve al otro lado.',
          eu: 'Pasatu kokotsa, jaitsi poliki erdira eta joan beste aldera.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling with both arms equally.',
          es: 'Tirar igual con los dos brazos.',
          eu: 'Bi besoekin berdin tiratzea.',
        },
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
      ],
      options: [
        {
          en: 'Let the straight arm help a little at first.',
          es: 'Al principio deja que el brazo estirado ayude un poco.',
          eu: 'Hasieran utzi beso luzatuari pixka bat laguntzen.',
        },
      ],
    },
    muscles: { lats: 4, biceps: 3, 'upper-back': 3, forearms: 2 },
    sports: ['climbing'],
  },
  {
    id: 'single-leg-glute-bridge',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'hinge',
    level: 1,
    name: {
      en: 'Single-leg glute bridge',
      es: 'Puente de glúteo a una pierna',
      eu: 'Gluteo-zubia hanka bakarrarekin',
    },
    description: {
      en: 'Lying on the back, lift the hips with one foot on the floor and the other leg straight.',
      es: 'Tumbado boca arriba, sube la cadera con un pie en el suelo y la otra pierna estirada.',
      eu: 'Ahoz gora etzanda, igo aldakak oin bat lurrean eta beste hanka luzatuta dituzula.',
    },
    benefits: {
      en: 'Much harder than the two-legged bridge, and shows whether one side is weaker.',
      es: 'Mucho más difícil que el puente con dos piernas, y muestra si un lado es más débil.',
      eu: 'Bi hankako zubia baino askoz zailagoa, eta alde bat ahulagoa den erakusten du.',
    },
    risks: {
      en: 'Very low risk. If the back of the thigh cramps, bring the foot closer to the hips.',
      es: 'Riesgo muy bajo. Si te da un calambre detrás del muslo, acerca el pie a la cadera.',
      eu: 'Arrisku oso txikia. Izterraren atzealdean karranpa izanez gero, hurbildu oina aldaketara.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with one foot flat close to the hips and the other leg straight.',
          es: 'Túmbate boca arriba con un pie plano cerca de la cadera y la otra pierna estirada.',
          eu: 'Etzan ahoz gora oin bat lau aldaketatik gertu eta beste hanka luzatuta.',
        },
        {
          en: 'Push through the heel and lift the hips until the body makes a line from shoulder to knee. Squeeze the glute and lower slowly.',
          es: 'Empuja con el talón y sube la cadera hasta formar una línea del hombro a la rodilla. Aprieta el glúteo y baja despacio.',
          eu: 'Bultzatu orpoarekin eta igo aldakak sorbaldatik belaunera lerroa egin arte. Estutu gluteoa eta jaitsi poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting one hip drop.',
          es: 'Dejar caer un lado de la cadera.',
          eu: 'Aldakaren alde bat erortzen uztea.',
        },
        {
          en: 'Arching the lower back to go higher.',
          es: 'Arquear la zona lumbar para subir más.',
          eu: 'Gerrialdea arkuatzea gehiago igotzeko.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell on the hip of the working leg, over a towel.',
          es: 'Cuando te resulte fácil, sujeta una mancuerna sobre la cadera de la pierna que trabaja, con una toalla debajo.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati lan egiten duen hankaren aldakaren gainean, toalla bat azpian duela.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, abs: 1, 'lower-back': 1 },
    sports: ['running', 'cycling', 'rowing', 'football', 'hiking', 'basketball', 'tennis', 'padel'],
  },
  {
    id: 'dumbbell-romanian-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 1,
    name: {
      en: 'Dumbbell Romanian deadlift',
      es: 'Peso muerto rumano con mancuernas',
      eu: 'Pisu hil errumaniarra mankuernekin',
    },
    description: {
      en: 'Holding two dumbbells, push the hips back to lower them along the legs, then stand up.',
      es: 'Con dos mancuernas, lleva la cadera atrás para bajarlas pegadas a las piernas y vuelve a subir.',
      eu: 'Bi mankuernarekin, eraman aldakak atzera hanketan behera jaisteko, eta zutitu.',
    },
    benefits: {
      en: 'Strengthens the back of the thighs and the glutes, and it is an easy way to learn to bend from the hips.',
      es: 'Fortalece la parte trasera del muslo y los glúteos, y es una forma fácil de aprender a inclinarse desde la cadera.',
      eu: 'Izterren atzealdea eta gluteoak indartzen ditu, eta aldaketatik makurtzen ikasteko modu erraza da.',
    },
    risks: {
      en: 'Low risk with light dumbbells. Sore thighs are normal the first days.',
      es: 'Riesgo bajo con mancuernas ligeras. Las agujetas detrás del muslo son normales los primeros días.',
      eu: 'Arrisku txikia mankuerna arinekin. Lehen egunetan izterren atzealdeko giharretako mina normala da.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with the dumbbells in front of the thighs. Bend the knees slightly and keep them there.',
          es: 'De pie, con las mancuernas delante de los muslos, dobla un poco las rodillas y mantenlas así.',
          eu: 'Zutik, mankuernak izterren aurrean, tolestu belaunak pixka bat eta mantendu horrela.',
        },
        {
          en: 'Push the hips back, as if closing a door with them, and slide the dumbbells down the legs with a flat back until the back of the thighs stretches.',
          es: 'Lleva la cadera atrás, como si cerraras una puerta con ella, y desliza las mancuernas por las piernas con la espalda recta hasta notar el estiramiento detrás del muslo.',
          eu: 'Eraman aldakak atzera, haiekin ate bat itxiko bazenu bezala, eta irristatu mankuernak hanketan behera bizkarra zuzen, izterren atzealdea luzatzen sentitu arte.',
        },
        {
          en: 'Squeeze the glutes to stand.',
          es: 'Aprieta los glúteos para subir.',
          eu: 'Estutu gluteoak igotzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Squatting.',
          es: 'Hacer una sentadilla.',
          eu: 'Squata egitea.',
        },
        {
          en: 'Letting the weights drift forward.',
          es: 'Alejar los pesos.',
          eu: 'Pisuak aurrera urruntzea.',
        },
      ],
    },
    muscles: { hamstrings: 4, glutes: 3, 'lower-back': 2, forearms: 1 },
    sports: [
      'running',
      'skiing',
      'cycling',
      'rowing',
      'football',
      'hiking',
      'basketball',
      'tennis',
      'padel',
    ],
  },
  {
    id: 'kettlebell-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['kettlebell'],
    pattern: 'hinge',
    level: 1,
    name: {
      en: 'Kettlebell deadlift',
      es: 'Peso muerto con kettlebell',
      eu: 'Pisu hila kettlebell-arekin',
    },
    description: {
      en: 'Pick up a kettlebell from between the feet and stand up with a flat back.',
      es: 'Coge una kettlebell de entre los pies y ponte de pie con la espalda recta.',
      eu: 'Hartu kettlebell bat oinen artetik eta zutitu bizkarra zuzen duzula.',
    },
    benefits: {
      en: 'The simplest way to learn to lift something heavy from the floor safely.',
      es: 'La forma más sencilla de aprender a levantar algo pesado del suelo con seguridad.',
      eu: 'Zerbait astuna lurretik segurtasunez altxatzen ikasteko modurik errazena.',
    },
    risks: {
      en: 'Low risk. If you cannot reach the handle with a flat back, raise the bell on a step.',
      es: 'Riesgo bajo. Si no llegas al asa con la espalda recta, pon la pesa sobre un escalón.',
      eu: 'Arrisku txikia. Heldulekura bizkarra zuzen iristen ez bazara, jarri pisua maila baten gainean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the kettlebell between the feet, in line with the ankles, and the feet at hip width or a little wider.',
          es: 'Ponte con la kettlebell entre los pies, a la altura de los tobillos, y los pies al ancho de la cadera o algo más.',
          eu: 'Jarri kettlebella oinen artean, orkatilen parean, eta oinak aldaken zabaleran edo pixka bat zabalago.',
        },
        {
          en: 'Push the hips back, bend the knees and hold the handle.',
          es: 'Lleva la cadera atrás, dobla las rodillas y coge el asa.',
          eu: 'Eraman aldakak atzera, tolestu belaunak eta heldu.',
        },
        {
          en: 'Flatten the back, tighten the belly and push the floor away until you stand tall. Lower it the same way.',
          es: 'Pon la espalda recta, aprieta el abdomen y empuja el suelo hasta quedar de pie. Baja igual.',
          eu: 'Jarri bizkarra zuzen, estutu sabela eta bultzatu lurra zutik egon arte. Jaitsi berdin.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Lifting with the arms.',
          es: 'Tirar con los brazos.',
          eu: 'Besoekin altxatzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, 'lower-back': 2, quads: 2, forearms: 1 },
    sports: ['running', 'football', 'hiking', 'rowing', 'cycling'],
  },
  {
    id: 'good-morning',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Band good morning',
      es: 'Buenos días con banda',
      eu: 'Good morning-a bandarekin',
    },
    description: {
      en: 'With a band from the feet to the upper back, push the hips back to lean forward and stand up again.',
      es: 'Con una banda de los pies a la espalda alta, lleva la cadera atrás para inclinarte y vuelve a subir.',
      eu: 'Oinetatik goiko bizkarrera doan banda batekin, eraman aldakak atzera makurtzeko eta zutitu berriro.',
    },
    benefits: {
      en: 'Strengthens the back of the thighs, the glutes and the lower back at home.',
      es: 'Fortalece en casa la parte trasera del muslo, los glúteos y la zona lumbar.',
      eu: 'Izterren atzealdea, gluteoak eta gerrialdea etxean indartzen ditu.',
    },
    risks: {
      en: 'Low risk. Keep the band on the muscles of the upper back, away from the neck, and check it for tears.',
      es: 'Riesgo bajo. Lleva la banda en los músculos de la espalda alta, lejos del cuello, y revisa que no tenga cortes.',
      eu: 'Arrisku txikia. Eduki banda goiko bizkarreko muskuluetan, lepotik urrun, eta begiratu urraturik ez duela.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on the band with the feet at hip width and place the other end across the upper back, holding it at the shoulders.',
          es: 'Pisa la banda con los pies al ancho de la cadera y pasa el otro extremo por la espalda alta, sujetándola en los hombros.',
          eu: 'Zapaldu banda oinak aldaken zabaleran eta pasatu beste muturra goiko bizkarretik, sorbaldetan helduta.',
        },
        {
          en: 'Bend the knees slightly, push the hips back and lean forward with a flat back until the back of the thighs stretches. Squeeze the glutes to stand tall.',
          es: 'Dobla un poco las rodillas, lleva la cadera atrás e inclínate con la espalda recta hasta notar el estiramiento detrás del muslo. Aprieta los glúteos para subir.',
          eu: 'Tolestu belaunak pixka bat, eraman aldakak atzera eta makurtu bizkarra zuzen izterren atzealdea luzatzen sentitu arte. Estutu gluteoak zutitzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Bending the knees into a squat.',
          es: 'Convertirlo en una sentadilla.',
          eu: 'Squat bihurtzea.',
        },
      ],
    },
    muscles: { hamstrings: 3, glutes: 3, 'lower-back': 3 },
    sports: ['running', 'cycling', 'skiing', 'rowing'],
  },
  {
    id: 'archer-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 3,
    name: { en: 'Archer push-up', es: 'Flexión arquero', eu: 'Archer flexioa' },
    description: {
      en: 'Wide push-up toward one hand while the other arm stays almost straight.',
      es: 'Flexión ancha hacia una mano mientras el otro brazo queda casi estirado.',
      eu: 'Flexio zabala esku baterantz, beste besoa ia luzatuta duzula.',
    },
    benefits: {
      en: 'Makes one arm do most of the work, a step toward the one-arm push-up.',
      es: 'Hace que un brazo haga casi todo el trabajo, un paso hacia la flexión a una mano.',
      eu: 'Beso bati lan gehiena eragiten dio, beso bakarreko flexiorako urratsa.',
    },
    risks: {
      en: 'Demanding for the shoulder of the bent arm. Try it when about 20 normal push-ups feel easy.',
      es: 'Exige mucho al hombro del brazo doblado. Pruébala cuando unas 20 flexiones normales te resulten fáciles.',
      eu: 'Tolestutako besoaren sorbaldari asko eskatzen dio. Probatu 20 bat flexio arrunt erraz egiten dituzunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the hands about twice shoulder width apart, turned slightly out, with the body in a straight line.',
          es: 'Separa las manos más o menos el doble que los hombros, giradas un poco hacia fuera, con el cuerpo en línea.',
          eu: 'Jarri eskuak sorbaldak halako bi bereizita, pixka bat kanpora biratuta, gorputza lerroan.',
        },
        {
          en: 'Lower the chest toward one hand while the other arm straightens to the side, push back to the middle and change sides.',
          es: 'Baja el pecho hacia una mano mientras el otro brazo se estira, empuja hasta el centro y cambia de lado.',
          eu: 'Jaitsi bularra esku baterantz beste besoa luzatzen den bitartean, bultzatu erdira eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the hips toward the working arm.',
          es: 'Girar la cadera hacia el brazo que trabaja.',
          eu: 'Aldakak lan egiten duen besorantz biratzea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'Do it on the knees to make it easier.',
          es: 'Hazla de rodillas para que sea más fácil.',
          eu: 'Egin belauniko errazteko.',
        },
      ],
    },
    muscles: { chest: 4, triceps: 3, 'front-delts': 2, abs: 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'pseudo-planche-push-up',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 3,
    name: {
      en: 'Pseudo planche push-up',
      es: 'Flexión pseudo plancha',
      eu: 'Pseudo planche flexioa',
    },
    description: {
      en: 'Push-up with the hands beside the waist and the shoulders leaning well past them.',
      es: 'Flexión con las manos junto a la cintura y los hombros muy por delante de ellas.',
      eu: 'Flexioa eskuak gerriaren ondoan eta sorbaldak haien aurretik asko aurreratuta.',
    },
    benefits: {
      en: 'Puts much more weight on the shoulders and arms than a normal push-up.',
      es: 'Carga mucho más peso en hombros y brazos que la flexión normal.',
      eu: 'Flexio arruntak baino askoz pisu gehiago jartzen du sorbaldetan eta besoetan.',
    },
    risks: {
      en: 'Hard on the wrists. Warm them up, turn the fingers out and increase the lean little by little.',
      es: 'Exige mucho a las muñecas. Caliéntalas, gira los dedos hacia fuera y aumenta la inclinación poco a poco.',
      eu: 'Eskumuturrei asko eskatzen die. Berotu, biratu hatzak kanpora eta handitu makurdura pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Start in a push-up position with the fingers turned out.',
          es: 'Empieza en posición de flexión con los dedos hacia fuera.',
          eu: 'Hasi flexio-posizioan hatzak kanpora biratuta.',
        },
        {
          en: 'Lean the body forward until the shoulders are well past the hands, about level with the waist.',
          es: 'Adelanta el cuerpo hasta que los hombros pasen bien las manos, que quedan más o menos a la altura de la cintura.',
          eu: 'Eraman gorputza aurrera sorbaldek eskuak ondo gainditu arte, eskuak gutxi gorabehera gerriaren parean geldituz.',
        },
        {
          en: 'Keep that lean, lower the chest close to the floor and push up.',
          es: 'Sin perder la inclinación, baja el pecho cerca del suelo y empuja.',
          eu: 'Makurdura galdu gabe, jaitsi bularra lurretik gertu eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Losing the lean on the way up.',
          es: 'Perder la inclinación al subir.',
          eu: 'Igotzean makurdura galtzea.',
        },
        {
          en: 'Letting the hips sag or stick up.',
          es: 'Hundir o levantar la cadera.',
          eu: 'Aldakak hondoratzea edo altxatzea.',
        },
      ],
      options: [
        {
          en: 'The more you lean, the harder it is.',
          es: 'Cuanto más te inclines, más difícil es.',
          eu: 'Zenbat eta gehiago makurtu, orduan eta zailagoa da.',
        },
      ],
    },
    muscles: { 'front-delts': 3, chest: 3, triceps: 2, abs: 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'dumbbell-floor-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'h-push',
    level: 1,
    name: {
      en: 'Dumbbell floor press',
      es: 'Press en el suelo con mancuernas',
      eu: 'Lurreko press-a mankuernekin',
    },
    description: {
      en: 'Lying on the floor, push two dumbbells up from the sides of the chest.',
      es: 'Tumbado en el suelo, empuja dos mancuernas hacia arriba desde los lados del pecho.',
      eu: 'Lurrean etzanda, bultzatu bi mankuerna gora bularraren alboetatik.',
    },
    benefits: {
      en: 'Trains chest and triceps without a bench, and the floor stops the arms before the shoulder stretches too far.',
      es: 'Entrena pecho y tríceps sin banco, y el suelo frena los brazos antes de que el hombro se estire demasiado.',
      eu: 'Bularra eta trizepsa bankurik gabe lantzen ditu, eta lurrak besoak gelditzen ditu sorbalda gehiegi luzatu aurretik.',
    },
    risks: {
      en: 'Low risk. Roll to one side to put the dumbbells down when you finish.',
      es: 'Riesgo bajo. Al terminar, gírate de lado para dejar las mancuernas.',
      eu: 'Arrisku txikia. Amaitzean, biratu alboz mankuernak uzteko.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie down with the knees bent and the dumbbells above the chest, arms straight.',
          es: 'Túmbate con las rodillas dobladas y las mancuernas sobre el pecho, con los brazos estirados.',
          eu: 'Etzan belaunak tolestuta eta mankuernak bularraren gainean, besoak luzatuta.',
        },
        {
          en: 'Lower them slowly, with the elbows about halfway to the body, until the upper arms rest on the floor. Pause and push up.',
          es: 'Bájalas despacio, con los codos a medio camino del cuerpo, hasta apoyar los brazos en el suelo. Haz una pausa y empuja.',
          eu: 'Jaitsi poliki, ukondoak gorputzerako erdibidean, goiko besoak lurrean bermatu arte. Egin pausa eta bultzatu.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping the elbows and bouncing off the floor.',
          es: 'Dejar caer los codos y rebotar en el suelo.',
          eu: 'Ukondoak erortzen uztea eta lurrean errebote egitea.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 2, 'front-delts': 2 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'one-arm-inverted-row',
    perSide: true,
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    pattern: 'h-pull',
    level: 3,
    name: {
      en: 'One-arm inverted row',
      es: 'Remo invertido a una mano',
      eu: 'Alderantzizko arrauna beso bakarrarekin',
    },
    description: {
      en: 'Hang under a low bar from one hand and pull the chest up to it.',
      es: 'Cuélgate de una barra baja con una mano y sube el pecho hasta ella.',
      eu: 'Zintzilikatu barra baxu batetik esku batekin eta igo bularra barrara.',
    },
    benefits: {
      en: 'Builds a lot of strength in the back and grip, while the trunk works to avoid twisting.',
      es: 'Desarrolla mucha fuerza de espalda y agarre, mientras el tronco trabaja para no girar.',
      eu: 'Bizkarra eta heltze-indarra asko lantzen ditu, enborrak ez biratzeko lan egiten duen bitartean.',
    },
    risks: {
      en: 'Make sure the bar is fixed. Learn it with the bar higher or with the knees bent.',
      es: 'Asegúrate de que la barra está fija. Apréndelo con la barra más alta o las rodillas dobladas.',
      eu: 'Ziurtatu barra finko dagoela. Ikasi barra gorago edo belaunak tolestuta dituzula.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie under the bar, hold it with one hand above the chest and rest the other on the belly.',
          es: 'Túmbate bajo la barra, agárrala con una mano sobre el pecho y apoya la otra en el abdomen.',
          eu: 'Etzan barraren azpian, heldu esku batekin bularraren gainean eta jarri bestea sabelean.',
        },
        {
          en: 'Spread the feet and make a straight line from head to heels.',
          es: 'Separa los pies y forma una línea recta de la cabeza a los talones.',
          eu: 'Bereizi oinak eta egin lerro zuzena burutik orpoetara.',
        },
        {
          en: 'Pull the elbow toward the hip until the chest is near the bar and lower slowly.',
          es: 'Lleva el codo hacia la cadera hasta acercar el pecho a la barra y baja despacio.',
          eu: 'Eraman ukondoa aldakarantz bularra barrara hurbildu arte eta jaitsi poliki.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the free side drop.',
          es: 'Dejar caer el lado libre.',
          eu: 'Alde librea erortzen uztea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 3, biceps: 2, obliques: 2, forearms: 1 },
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'prone-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    pattern: 'h-pull',
    level: 1,
    name: { en: 'Prone row', es: 'Remo en el suelo', eu: 'Lurreko arrauna' },
    description: {
      en: 'Lying face down, pull the elbows from overhead down to the ribs, as if rowing.',
      es: 'Tumbado boca abajo, lleva los codos desde arriba hasta las costillas, como si remaras.',
      eu: 'Ahoz behera etzanda, eraman ukondoak goitik saihetsetaraino, arraunean ariko bazina bezala.',
    },
    benefits: {
      en: 'Wakes up the upper back and the back of the shoulders with no equipment at all.',
      es: 'Activa la espalda alta y la parte trasera de los hombros sin nada de material.',
      eu: 'Goiko bizkarra eta sorbalden atzealdea aktibatzen ditu, inolako materialik gabe.',
    },
    risks: {
      en: 'Very low risk. Put a folded towel under the forehead for comfort.',
      es: 'Riesgo muy bajo. Pon una toalla doblada bajo la frente para estar más cómodo.',
      eu: 'Arrisku oso txikia. Jarri eskuoihal tolestu bat bekokiaren azpian erosoago egoteko.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with the arms stretched overhead and the forehead close to the floor.',
          es: 'Túmbate boca abajo con los brazos estirados por encima de la cabeza y la frente cerca del suelo.',
          eu: 'Etzan ahoz behera besoak burutik gora luzatuta eta bekokia lurretik gertu.',
        },
        {
          en: 'Lift the hands slightly, pull the elbows down to the ribs and squeeze the shoulder blades hard for a second. Stretch the arms out again slowly.',
          es: 'Levanta un poco las manos, lleva los codos a las costillas y junta fuerte las escápulas un segundo. Vuelve a estirar los brazos despacio.',
          eu: 'Altxatu eskuak pixka bat, eraman ukondoak saihetsetara eta elkartu gogor omoplatoak segundo batez. Luzatu berriro besoak poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the head.',
          es: 'Levantar la cabeza.',
          eu: 'Burua altxatzea.',
        },
        {
          en: 'Letting the arms rest on the floor. The squeeze is what makes it work.',
          es: 'Apoyar los brazos en el suelo. Lo que hace trabajar es apretar.',
          eu: 'Besoak lurrean bermatzea. Estutzeak eragiten du lana.',
        },
      ],
    },
    muscles: { 'upper-back': 2, 'rear-delts': 2, biceps: 1, 'rotator-cuff': 1 },
    sports: ['swimming', 'rowing', 'hiking', 'surfing'],
  },
  {
    id: 'split-squat',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    warmupSets: true,
    level: 1,
    name: { en: 'Split squat', es: 'Sentadilla dividida', eu: 'Squat zatitua' },
    description: {
      en: 'With one foot in front of the other, lower straight down and stand up without moving the feet.',
      es: 'Con un pie delante del otro, baja recto y sube sin mover los pies.',
      eu: 'Oin bat bestearen aurrean duzula, jaitsi zuzen eta igo oinak mugitu gabe.',
    },
    benefits: {
      en: 'Strengthens thighs and glutes and teaches balance before trying lunges with steps.',
      es: 'Fortalece muslos y glúteos y enseña equilibrio antes de probar zancadas con pasos.',
      eu: 'Izterrak eta gluteoak indartzen ditu eta oreka irakasten du, urratsekiko aurrerapausoak probatu aurretik.',
    },
    risks: {
      en: 'Very low risk. Hold a wall or chair if you wobble.',
      es: 'Riesgo muy bajo. Agárrate a una pared o silla si te tambaleas.',
      eu: 'Arrisku oso txikia. Heldu horma edo aulki bati kulunkatzen bazara.',
    },
    instructions: {
      steps: [
        {
          en: 'Take a long step forward and stay there, with the feet hip-width apart and the back heel lifted.',
          es: 'Da un paso largo adelante y quédate ahí, con los pies al ancho de la cadera y el talón de atrás levantado.',
          eu: 'Eman urrats luze bat aurrera eta geratu hor, oinak aldaken zabaleran eta atzeko orpoa altxatuta.',
        },
        {
          en: 'Lower straight down until the back knee almost touches the floor, then push through the front foot to come up.',
          es: 'Baja recto hasta que la rodilla de atrás casi toque el suelo y sube empujando con el pie de delante.',
          eu: 'Jaitsi zuzen atzeko belaunak lurra ia ukitu arte eta igo aurreko oinarekin bultzatuz.',
        },
        {
          en: 'Finish the reps and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Standing with the feet in one line.',
          es: 'Poner los pies en línea.',
          eu: 'Oinak lerro berean jartzea.',
        },
        {
          en: 'Stepping too short.',
          es: 'Dar un paso demasiado corto.',
          eu: 'Urrats laburregia ematea.',
        },
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Aurreko belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en cada mano a los lados.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1 },
    sports: [
      'running',
      'tennis',
      'skiing',
      'surfing',
      'rowing',
      'football',
      'cycling',
      'hiking',
      'martial-arts',
      'basketball',
      'climbing',
      'padel',
    ],
  },
  {
    id: 'curtsy-lunge',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'lunge',
    level: 2,
    name: { en: 'Curtsy lunge', es: 'Zancada de reverencia', eu: 'Erreberentzia-urratsa' },
    description: {
      en: 'Step one leg back and across behind the other, as in a curtsy, and stand up again.',
      es: 'Cruza una pierna por detrás de la otra, como en una reverencia, y vuelve a subir.',
      eu: 'Gurutzatu hanka bat bestearen atzetik, erreberentzia batean bezala, eta igo berriro.',
    },
    benefits: {
      en: 'Works the side of the glute more than a normal lunge.',
      es: 'Trabaja el lateral del glúteo más que una zancada normal.',
      eu: 'Gluteoaren alboa aurrerapauso arruntak baino gehiago lantzen du.',
    },
    risks: {
      en: 'Low risk. Cross less far if the front knee feels twisted.',
      es: 'Riesgo bajo. Cruza menos la pierna si notas que la rodilla de delante se retuerce.',
      eu: 'Arrisku txikia. Gurutzatu gutxiago aurreko belauna bihurritzen dela sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet at hip width, a dumbbell at the chest or one in each hand.',
          es: 'Pies al ancho de la cadera, con una mancuerna en el pecho o una en cada mano.',
          eu: 'Oinak aldaken zabaleran, mankuerna bat bularrean edo bat esku bakoitzean.',
        },
        {
          en: 'Step one leg back and across behind you, and lower until the back knee is near the floor.',
          es: 'Lleva una pierna atrás y cruzada, y baja hasta que la rodilla quede cerca del suelo.',
          eu: 'Eraman hanka bat atzera eta gurutzatuta, eta jaitsi belauna lurretik gertu egon arte.',
        },
        {
          en: 'Keep the hips and the front knee pointing forward.',
          es: 'Mantén la cadera y la rodilla de delante mirando al frente.',
          eu: 'Mantendu aldakak eta aurreko belauna aurrera begira.',
        },
        {
          en: 'Push through the front foot to return, finish and switch.',
          es: 'Empuja con el pie de delante para volver, termina y cambia.',
          eu: 'Bultzatu aurreko oinarekin itzultzeko, amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the hips with the back leg.',
          es: 'Girar la cadera con la pierna de atrás.',
          eu: 'Aldakak atzeko hankarekin biratzea.',
        },
      ],
    },
    muscles: { glutes: 3, quads: 3, adductors: 1 },
    sports: ['tennis', 'basketball', 'skiing', 'padel'],
  },
  {
    id: 'shrimp-squat',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'lunge',
    level: 3,
    name: { en: 'Shrimp squat', es: 'Sentadilla gamba', eu: 'Shrimp squata' },
    description: {
      en: 'Squat on one leg while holding the other foot behind you.',
      es: 'Sentadilla a una pierna sujetando el otro pie por detrás.',
      eu: 'Hanka bakarreko squata, beste oinari atzetik helduta.',
    },
    benefits: {
      en: 'Builds strong thighs and balance without weights, and asks less of the ankle than the pistol squat.',
      es: 'Desarrolla muslos fuertes y equilibrio sin pesas, y exige menos al tobillo que la sentadilla pistola.',
      eu: 'Izter indartsuak eta oreka pisurik gabe lantzen ditu, eta orkatilari pistol squatak baino gutxiago eskatzen dio.',
    },
    risks: {
      en: 'Demanding for the front knee. Put a cushion where the back knee lands and build up from a split squat.',
      es: 'Exige mucho a la rodilla de delante. Pon un cojín donde llega la de atrás y progresa desde la sentadilla dividida.',
      eu: 'Aurreko belaunari asko eskatzen dio. Jarri kuxin bat atzekoa iristen den tokian eta egin aurrera squat zatitutik abiatuta.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg and hold the other foot behind you with one hand, the free arm in front for balance.',
          es: 'Ponte sobre una pierna y sujeta el otro pie por detrás con una mano, con el otro brazo al frente.',
          eu: 'Jarri hanka baten gainean eta heldu beste oinari atzetik esku batekin, beste besoa aurrean.',
        },
        {
          en: 'Bend the front knee and lean slightly forward until the back knee touches the cushion gently, then push through the whole foot to stand.',
          es: 'Dobla la rodilla e inclínate un poco hasta que la de atrás toque suave el cojín, y empuja con todo el pie para subir.',
          eu: 'Tolestu belauna eta makurtu pixka bat atzekoak kuxina leunki ukitu arte, eta bultzatu oin osoarekin igotzeko.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping the last part.',
          es: 'Dejarse caer al final.',
          eu: 'Amaieran erortzen uztea.',
        },
        {
          en: 'Lifting the front heel.',
          es: 'Levantar el talón.',
          eu: 'Orpoa altxatzea.',
        },
      ],
      options: [
        {
          en: 'Let go of the foot or hold a support to make it easier.',
          es: 'Suelta el pie o agárrate a un apoyo para hacerlo más fácil.',
          eu: 'Askatu oina edo heldu euskarri bati errazteko.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, hamstrings: 1, abs: 1 },
    sports: ['skiing', 'martial-arts', 'climbing'],
  },
  {
    id: 'jump-lunge',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    level: 2,
    name: { en: 'Jump lunge', es: 'Zancada con salto', eu: 'Jauzizko urratsa' },
    description: {
      en: 'Jump from a lunge and switch legs in the air.',
      es: 'Salta desde una zancada y cambia de pierna en el aire.',
      eu: 'Egin jauzi aurrerapausotik eta aldatu hankak airean.',
    },
    benefits: {
      en: 'Trains legs that push fast and gets you out of breath in seconds.',
      es: 'Entrena piernas que empujan rápido y te deja sin aliento en segundos.',
      eu: 'Azkar bultzatzen duten hankak lantzen ditu eta segundotan uzten zaitu arnasestuka.',
    },
    risks: {
      en: 'High impact. Master normal lunges first, and step instead of jumping if your knees or ankles hurt.',
      es: 'Alto impacto. Domina antes las zancadas normales y hazlo sin saltar si te duelen rodillas o tobillos.',
      eu: 'Talka handia. Menderatu lehenik aurrerapauso arruntak, eta egin jauzirik gabe belaunek edo orkatilek min ematen badizute.',
    },
    instructions: {
      steps: [
        {
          en: 'Lower into a lunge with the feet hip-width apart.',
          es: 'Baja a una zancada con los pies al ancho de la cadera.',
          eu: 'Jaitsi aurrerapausora oinak aldaken zabaleran.',
        },
        {
          en: 'Push off both feet, switch the legs in the air and land softly in the opposite lunge, going down with the landing. Use the arms to help.',
          es: 'Empuja con los dos pies, cambia las piernas en el aire y cae suave en la zancada contraria, acompañando la caída. Ayúdate con los brazos.',
          eu: 'Bultzatu bi oinekin, aldatu hankak airean eta lurreratu leun kontrako aurrerapausoan, erorketari lagunduz. Lagundu besoekin.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs.',
          es: 'Caer con las piernas rígidas.',
          eu: 'Hankak zurrun lurreratzea.',
        },
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
        {
          en: 'Landing with the feet in one line.',
          es: 'Caer con los pies en línea.',
          eu: 'Oinak lerro berean jartzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 1, hamstrings: 1 },
    sports: ['running', 'basketball', 'football', 'skiing'],
  },
  {
    id: 'bird-dog',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: {
      en: 'Bird dog',
      es: 'Bird dog',
      eu: 'Bird dog-a',
    },
    description: {
      en: 'From all fours, reach the opposite arm and leg out without moving the trunk.',
      es: 'En cuadrupedia, estira brazo y pierna contrarios sin mover el tronco.',
      eu: 'Lau hanketan, luzatu aurkako besoa eta hanka enborra mugitu gabe.',
    },
    benefits: {
      en: 'Teaches the trunk to stay still while the arms and legs move. Gentle, so it also suits tired backs.',
      es: 'Enseña al tronco a quedarse quieto mientras se mueven brazos y piernas. Es suave, así que también va bien con la espalda cansada.',
      eu: 'Enborrari geldi egoten irakasten dio besoak eta hankak mugitzen diren bitartean. Leuna da; beraz, bizkarra nekatuta duzunean ere ona da.',
    },
    risks: {
      en: 'Very low risk. Put a cushion under the knees if they hurt.',
      es: 'Riesgo muy bajo. Pon un cojín bajo las rodillas si te molestan.',
      eu: 'Arrisku oso txikia. Jarri kuxin bat belaunen azpian gogaitzen badizute.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel with the hands under the shoulders and the knees under the hips.',
          es: 'Apoya las manos bajo los hombros y las rodillas bajo la cadera.',
          eu: 'Jarri eskuak sorbalden azpian eta belaunak aldaken azpian.',
        },
        {
          en: 'Tighten the belly, reach one arm forward and the opposite leg back until they are level with the trunk, hold for a moment and return slowly.',
          es: 'Aprieta el abdomen, estira un brazo adelante y la pierna contraria atrás hasta la altura del tronco, aguanta un momento y vuelve despacio.',
          eu: 'Estutu sabela, luzatu beso bat aurrera eta kontrako hanka atzera enborraren altueraraino, eutsi une batez eta itzuli poliki.',
        },
        {
          en: 'Finish the reps and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the leg above hip height, which arches the back.',
          es: 'Subir la pierna por encima de la cadera, porque arquea la espalda.',
          eu: 'Hanka aldakaren gainetik igotzea, bizkarra arkuatzen baitu.',
        },
        {
          en: 'Tipping the hips to one side.',
          es: 'Volcar la cadera hacia un lado.',
          eu: 'Aldakak alde batera erortzea.',
        },
      ],
    },
    muscles: { abs: 1, 'lower-back': 1, glutes: 1 },
    sports: ['running', 'swimming', 'yoga'],
  },
  {
    id: 'superman',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: {
      en: 'Superman',
      es: 'Superman',
      eu: 'Superman-a',
    },
    description: {
      en: 'Lying face down, lift the arms, chest and legs off the floor together.',
      es: 'Tumbado boca abajo, despega a la vez brazos, pecho y piernas del suelo.',
      eu: 'Ahuspez etzanda, altxatu besoak, bularra eta hankak zorutik batera.',
    },
    benefits: {
      en: 'Strengthens the back, glutes and shoulders with no equipment, a good balance for sitting and belly exercises.',
      es: 'Fortalece la espalda, los glúteos y los hombros sin material, y compensa las horas sentado y los abdominales.',
      eu: 'Bizkarra, gluteoak eta sorbaldak indartzen ditu materialik gabe, eta eserita emandako orduak eta sabelaldeko lana orekatzen ditu.',
    },
    risks: {
      en: 'Low risk. Keep the lift small if the lower back feels tight.',
      es: 'Riesgo bajo. Sube poco si notas tensa la zona lumbar.',
      eu: 'Arrisku txikia. Igo gutxi gerrialdea tenkatuta sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with the arms reaching ahead.',
          es: 'Túmbate boca abajo con los brazos estirados al frente.',
          eu: 'Etzan ahuspez besoak aurrera luzatuta.',
        },
        {
          en: 'Look at the floor, squeeze the glutes and float the arms, chest and legs a few centimeters up. Pause and lower slowly.',
          es: 'Mira al suelo, aprieta los glúteos y eleva unos centímetros brazos, pecho y piernas. Haz una pausa y baja despacio.',
          eu: 'Begiratu zorura, estutu gluteoak eta altxatu besoak, bularra eta hankak zentimetro batzuk. Egin etenaldi bat eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing the head back.',
          es: 'Echar la cabeza atrás.',
          eu: 'Burua atzera botatzea.',
        },
        {
          en: 'Jerking up. Higher is not better.',
          es: 'Subir a tirones. Más alto no es mejor.',
          eu: 'Tiraka igotzea. Gorago ez da hobeto.',
        },
      ],
    },
    muscles: { 'lower-back': 2, glutes: 1, 'upper-back': 1 },
    sports: ['swimming', 'climbing', 'rowing', 'surfing'],
  },
  {
    id: 'plank-shoulder-tap',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: {
      en: 'Plank shoulder tap',
      es: 'Plancha con toque de hombro',
      eu: 'Ohola sorbalda ukituz',
    },
    description: {
      en: 'In a push-up position, touch one shoulder at a time without letting the hips sway.',
      es: 'En posición de flexión, toca un hombro cada vez sin que la cadera se balancee.',
      eu: 'Flexio-posizioan, ukitu sorbalda bat aldiko aldakak kulunkatu gabe.',
    },
    benefits: {
      en: 'Trains the waist to resist twisting while one arm holds the body.',
      es: 'Entrena la cintura para no girar mientras un solo brazo sostiene el cuerpo.',
      eu: 'Gerriari ez biratzen irakasten dio, beso bakarrak gorputzari eusten dion bitartean.',
    },
    risks: {
      en: 'Very low risk. Put the hands on a bench if the wrists or shoulders get tired.',
      es: 'Riesgo muy bajo. Apoya las manos en un banco si se cansan muñecas u hombros.',
      eu: 'Arrisku oso txikia. Jarri eskuak banku batean eskumuturrak edo sorbaldak nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Start in a push-up position with straight arms and the feet wider than the hips. Tighten the belly and glutes.',
          es: 'Empieza en posición de flexión con los brazos estirados y los pies más separados que la cadera. Aprieta abdomen y glúteos.',
          eu: 'Hasi flexio-posizioan besoak luzatuta eta oinak aldakak baino zabalago. Estutu sabela eta gluteoak.',
        },
        {
          en: 'Lift one hand slowly, touch the opposite shoulder, put it back and switch.',
          es: 'Levanta despacio una mano, toca el hombro contrario, vuelve a apoyarla y cambia.',
          eu: 'Altxatu esku bat poliki, ukitu kontrako sorbalda, jarri berriro eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Rocking the hips from side to side.',
          es: 'Balancear la cadera.',
          eu: 'Aldakak kulunkatzea.',
        },
        {
          en: 'Going too fast.',
          es: 'Ir demasiado rápido.',
          eu: 'Azkarregi joatea.',
        },
      ],
      options: [
        {
          en: 'Spread the feet more to make it easier.',
          es: 'Separa más los pies para hacerlo más fácil.',
          eu: 'Bereizi gehiago oinak errazteko.',
        },
      ],
    },
    muscles: { abs: 2, obliques: 2, 'front-delts': 1 },
    sports: ['climbing', 'swimming', 'martial-arts', 'surfing'],
  },
  {
    id: 'crab-walk',
    category: 'fullBody',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: {
      en: 'Crab walk',
      es: 'Paso de cangrejo',
      eu: 'Karramarro-ibiltzea',
    },
    description: {
      en: 'Walk on hands and feet with the belly facing up and the hips off the floor.',
      es: 'Camina sobre manos y pies con el abdomen hacia arriba y la cadera despegada del suelo.',
      eu: 'Ibili eskuen eta oinen gainean, sabela gora begira eta aldakak zorutik altxatuta.',
    },
    benefits: {
      en: 'Trains coordination, the arms and the glutes, and opens the front of the shoulders.',
      es: 'Entrena la coordinación, los brazos y los glúteos, y abre la parte delantera de los hombros.',
      eu: 'Koordinazioa, besoak eta gluteoak lantzen ditu, eta sorbalden aurrealdea irekitzen du.',
    },
    risks: {
      en: 'Low risk. Turn the fingers outward and take short steps if the wrists or shoulders feel tight.',
      es: 'Riesgo bajo. Gira los dedos hacia fuera y da pasos cortos si notas tirantes muñecas u hombros.',
      eu: 'Arrisku txikia. Biratu hatzak kanpora eta eman urrats laburrak eskumuturrak edo sorbaldak tenkatuta badaude.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the knees bent and the hands behind you, then lift the hips.',
          es: 'Siéntate con las rodillas dobladas y las manos detrás, y eleva la cadera.',
          eu: 'Eseri belaunak tolestuta eta eskuak atzean, eta altxatu aldakak.',
        },
        {
          en: 'Move the opposite hand and foot together, keeping the chest open and the hips up.',
          es: 'Mueve a la vez mano y pie contrarios, con el pecho abierto y la cadera alta.',
          eu: 'Mugitu aurkako eskua eta oina batera, bularra irekita eta aldakak goian.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop to the floor.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
      ],
    },
    muscles: { triceps: 2, glutes: 1, abs: 1, hamstrings: 1 },
    sports: ['climbing', 'martial-arts', 'football'],
  },
  {
    id: 'single-leg-balance',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Single-leg balance',
      es: 'Equilibrio a una pierna',
      eu: 'Oreka hanka baten gainean',
    },
    description: {
      en: 'Stand on one leg with the other knee lifted, keeping the hips level.',
      es: 'Mantente sobre una pierna con la otra rodilla elevada y la cadera nivelada.',
      eu: 'Egon hanka baten gainean, beste belauna altxatuta eta aldakak parean.',
    },
    benefits: {
      en: 'Trains ankle and hip stability, the base for walking, running and avoiding falls.',
      es: 'Entrena la estabilidad de tobillo y cadera, base para caminar, correr y evitar caídas.',
      eu: 'Orkatilaren eta aldakaren egonkortasuna lantzen du, ibiltzeko, korrika egiteko eta erorikoak saihesteko oinarria.',
    },
    risks: {
      en: 'Very low risk. Stand near a wall or something you can grab.',
      es: 'Riesgo muy bajo. Ponte cerca de una pared o de algo a lo que agarrarte.',
      eu: 'Arrisku oso txikia. Jarri horma baten edo heltzeko moduko zerbaiten ondoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands on the hips, spread the toes of the standing foot and lift the other knee to hip height.',
          es: 'Pon las manos en la cadera, reparte el peso en el pie de apoyo y sube la otra rodilla a la altura de la cadera.',
          eu: 'Jarri eskuak aldaketan, banatu pisua euskarri-oinean eta igo beste belauna aldakaren altueraraino.',
        },
        {
          en: 'Hold still and breathe.',
          es: 'Aguanta quieto y respira.',
          eu: 'Eutsi geldi eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hip of the standing leg push out to the side.',
          es: 'Dejar que la cadera de la pierna de apoyo se salga hacia un lado.',
          eu: 'Euskarri-hankaren aldaka albora ateratzen uztea.',
        },
      ],
      options: [
        {
          en: 'Close the eyes or stand on a soft surface to make it harder.',
          es: 'Cierra los ojos o usa una superficie blanda para hacerlo más difícil.',
          eu: 'Itxi begiak edo erabili gainazal bigun bat zailagoa izan dadin.',
        },
      ],
    },
    muscles: { ankles: 0, glutes: 0, calves: 0 },
    sports: ['running', 'hiking', 'skiing', 'football', 'surfing'],
  },
  {
    id: 'step-down',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['box'],
    pattern: 'lunge',
    level: 1,
    name: {
      en: 'Step-down',
      es: 'Bajada controlada del cajón',
      eu: 'Kutxatik jaitsiera kontrolatua',
    },
    description: {
      en: 'From a low box, slowly lower one heel to the floor and come back up.',
      es: 'Desde un cajón bajo, baja despacio un talón al suelo y vuelve a subir.',
      eu: 'Kutxa baxu batetik, jaitsi poliki orpo bat lurrera eta igo berriro.',
    },
    benefits: {
      en: 'Strengthens the thigh as it slows you down, just what you need on stairs and downhill.',
      es: 'Fortalece el muslo mientras frena, justo lo que necesitas en escaleras y bajadas.',
      eu: 'Izterra balaztatzen duen bitartean indartzen du, eskaileretan eta jaitsieretan behar duzuna.',
    },
    risks: {
      en: 'Low risk. Use a lower box or hold a support if the knee aches.',
      es: 'Riesgo bajo. Usa un cajón más bajo o agárrate si te molesta la rodilla.',
      eu: 'Arrisku txikia. Erabili kutxa baxuagoa edo heldu euskarri bati belaunak gogaitzen bazaitu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on the box with one foot over the front edge.',
          es: 'Súbete al cajón con un pie por fuera del borde delantero.',
          eu: 'Igo kutxara, oin bat aurreko ertzetik kanpo duzula.',
        },
        {
          en: 'Sit the hips back, bend the standing knee for about three seconds until the other heel brushes the floor, then push through the whole foot to rise.',
          es: 'Lleva la cadera atrás, dobla la rodilla de apoyo en unos tres segundos hasta rozar el suelo con el otro talón y sube empujando con todo el pie.',
          eu: 'Eraman aldakak atzera, tolestu euskarri-belauna hiru segundo inguruan beste orpoak zorua ukitu arte, eta igo oin osoarekin bultzatuz.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
        {
          en: 'Dropping onto the lower foot.',
          es: 'Dejarse caer sobre el pie de abajo.',
          eu: 'Beheko oinaren gainera erortzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 1 },
    sports: ['hiking', 'running', 'skiing'],
  },
  {
    id: 'sit-to-stand',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bench'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Sit-to-stand',
      es: 'Sentarse y levantarse',
      eu: 'Eseri eta zutitu',
    },
    description: {
      en: 'Stand up from a bench or chair and sit back down without using the hands.',
      es: 'Levántate de un banco o una silla y vuelve a sentarte sin usar las manos.',
      eu: 'Zutitu banku edo aulki batetik eta eseri berriro eskuak erabili gabe.',
    },
    benefits: {
      en: 'Trains the leg strength you use every day and is an easy way into the squat.',
      es: 'Entrena la fuerza de piernas que usas a diario y es una entrada fácil a la sentadilla.',
      eu: 'Egunero erabiltzen duzun hanketako indarra lantzen du, eta squatera sartzeko modu erraza da.',
    },
    risks: {
      en: 'Very low risk. Put the seat against a wall so it cannot slide.',
      es: 'Riesgo muy bajo. Apoya el asiento en una pared para que no se deslice.',
      eu: 'Arrisku oso txikia. Jarri eserlekua hormaren kontra irrista ez dadin.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit near the front edge with the feet flat under the knees.',
          es: 'Siéntate cerca del borde con los pies apoyados bajo las rodillas.',
          eu: 'Eseri ertzetik gertu, oinak belaunen azpian ondo jarrita.',
        },
        {
          en: 'Lean forward from the hips, push the floor away to stand tall, then reach the hips back and sit down slowly.',
          es: 'Inclínate desde la cadera, empuja el suelo hasta quedar erguido, lleva la cadera atrás y siéntate despacio.',
          eu: 'Makurtu aldakatik, bultzatu zorua zutik jarri arte, eraman aldakak atzera eta eseri poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping onto the seat.',
          es: 'Dejarse caer en el asiento.',
          eu: 'Eserlekura erortzen uztea.',
        },
        {
          en: 'Pushing with the hands on the thighs.',
          es: 'Empujar con las manos en los muslos.',
          eu: 'Eskuekin izterretan bultzatzea.',
        },
      ],
      options: [
        {
          en: 'Use a higher seat to make it easier.',
          es: 'Usa un asiento más alto para hacerlo más fácil.',
          eu: 'Erabili eserleku altuagoa errazteko.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, hamstrings: 1 },
    sports: ['hiking', 'cycling', 'skiing'],
  },
  {
    id: 'lateral-band-walk',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Lateral band walk',
      es: 'Paso lateral con banda',
      eu: 'Alboko urratsak minibandarekin',
    },
    description: {
      en: 'Side steps in a shallow squat with a loop band above the knees.',
      es: 'Pasos laterales en media sentadilla con una banda por encima de las rodillas.',
      eu: 'Alboko urratsak squat erdian, minibanda belaunen gainean jarrita.',
    },
    benefits: {
      en: 'Strengthens the side of the hips, which keeps the knees steady when you run, land or squat.',
      es: 'Fortalece el lateral de la cadera, que da estabilidad a las rodillas al correr, caer de un salto o hacer sentadillas.',
      eu: 'Aldaken alboa indartzen du, belaunak egonkor mantentzen dituena korrika egitean, lurreratzean edo squatetan.',
    },
    risks: {
      en: 'Very low risk. Use a lighter band if it pulls your knees inward.',
      es: 'Riesgo muy bajo. Usa una banda más ligera si te lleva las rodillas hacia dentro.',
      eu: 'Arrisku oso txikia. Erabili banda arinagoa belaunak barrura eramaten badizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Place the band just above the knees and sit into a shallow squat.',
          es: 'Coloca la banda justo por encima de las rodillas y baja a media sentadilla.',
          eu: 'Jarri minibanda belaunen gainean eta jaitsi squat erdira.',
        },
        {
          en: 'Step to one side, follow with the other foot without letting the band go slack, and keep the toes forward and the hips level.',
          es: 'Da un paso lateral, acerca el otro pie sin que la banda pierda tensión y mantén las puntas al frente y la cadera nivelada.',
          eu: 'Eman urrats bat albora, hurbildu beste oina minibandak tentsioa galdu gabe, eta mantendu oin-puntak aurrera eta aldakak parean.',
        },
      ],
      mistakes: [
        {
          en: 'Rocking the body from side to side.',
          es: 'Balancear el cuerpo de lado a lado.',
          eu: 'Gorputza alde batetik bestera kulunkatzea.',
        },
        {
          en: 'Dragging the back foot.',
          es: 'Arrastrar el pie de atrás.',
          eu: 'Atzeko oina arrastatzea.',
        },
      ],
    },
    muscles: { glutes: 2, quads: 1 },
    sports: ['running', 'football', 'basketball', 'skiing', 'tennis', 'padel'],
  },
  {
    id: 'kettlebell-halo',
    perSide: true,
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['kettlebell'],
    pattern: 'isolation',
    warmupSets: false,
    level: 1,
    name: {
      en: 'Kettlebell halo',
      es: 'Halo con kettlebell',
      eu: 'Haloa kettlebell-arekin',
    },
    description: {
      en: 'Circle a light kettlebell around the head while the body stays still.',
      es: 'Rodea la cabeza con una kettlebell ligera mientras el cuerpo se queda quieto.',
      eu: 'Eman buelta buruari kettlebell arin batekin, gorputza geldi duzula.',
    },
    benefits: {
      en: 'Warms up the shoulders in every direction while the belly keeps you steady.',
      es: 'Calienta los hombros en todas las direcciones mientras el abdomen te mantiene firme.',
      eu: 'Sorbaldak norabide guztietan berotzen ditu, sabelak irmo eusten zaituen bitartean.',
    },
    risks: {
      en: 'Low risk. Start with a very light bell and go slowly so that you do not hit your head.',
      es: 'Riesgo bajo. Empieza con muy poco peso y despacio para no golpearte la cabeza.',
      eu: 'Arrisku txikia. Hasi oso pisu gutxirekin eta poliki, burua ez kolpatzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the kettlebell by the sides of the handle in front of the chest, with the belly tight.',
          es: 'Sujeta la kettlebell por los lados del asa delante del pecho, con el abdomen apretado.',
          eu: 'Heldu kettlebellari heldulekuaren alboetatik bularraren aurrean, sabela estututa.',
        },
        {
          en: 'Circle it slowly around the head, close to it, let the bell drop behind the neck and return to the chest.',
          es: 'Rodea la cabeza despacio y cerca de ella, deja que la pesa baje por detrás del cuello y vuelve al pecho.',
          eu: 'Eman buelta poliki buruari, hartatik gertu, utzi pisua lepoaren atzean jaisten eta itzuli bularrera.',
        },
        {
          en: 'Do all the reps one way, then the other.',
          es: 'Haz todas las repeticiones en un sentido y luego en el otro.',
          eu: 'Egin errepikapen guztiak norabide batean eta gero bestean.',
        },
      ],
      mistakes: [
        {
          en: 'Moving the head out of the way.',
          es: 'Apartar la cabeza.',
          eu: 'Burua baztertzea.',
        },
        {
          en: 'Arching the back when the bell is behind you.',
          es: 'Arquear la espalda cuando la pesa está detrás.',
          eu: 'Bizkarra arkuatzea pisua atzean dagoenean.',
        },
      ],
    },
    muscles: { 'front-delts': 1, 'side-delts': 1, 'upper-back': 1, abs: 1 },
    sports: ['swimming', 'climbing', 'martial-arts'],
  },
  {
    id: 'kettlebell-windmill',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['kettlebell'],
    pattern: 'core',
    warmupSets: true,
    level: 3,
    name: {
      en: 'Kettlebell windmill',
      es: 'Molino con kettlebell',
      eu: 'Haize-errota kettlebell-arekin',
    },
    description: {
      en: 'Holding a kettlebell overhead, push the hip to the side and slide the free hand down the leg.',
      es: 'Con una kettlebell en alto, saca la cadera hacia el lado y desliza la mano libre por la pierna.',
      eu: 'Kettlebell bat goian duzula, atera aldaka albora eta irristatu esku librea hankan behera.',
    },
    benefits: {
      en: 'Trains a steady shoulder, loose hips and the side of the waist in one slow movement.',
      es: 'Entrena un hombro firme, unas caderas sueltas y el lateral de la cintura en un movimiento lento.',
      eu: 'Sorbalda irmoa, aldaka askeak eta gerriaren alboa mugimendu geldo batean lantzen ditu.',
    },
    risks: {
      en: 'Learn it without weight, and be sure you can hold the bell overhead easily before you add the bend.',
      es: 'Apréndelo sin peso y asegúrate de sostener bien la pesa arriba antes de añadir la inclinación.',
      eu: 'Ikasi pisurik gabe, eta ziurtatu pisuari goian erraz eusten diozula makurdura gehitu aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Push the bell overhead and keep the arm straight.',
          es: 'Sube la pesa y mantén el brazo estirado.',
          eu: 'Igo pisua eta mantendu besoa luzatuta.',
        },
        {
          en: 'Turn both feet about 45 degrees away from it.',
          es: 'Gira los dos pies unos 45 grados hacia el lado contrario.',
          eu: 'Biratu bi oinak 45 gradu inguru kontrako aldera.',
        },
        {
          en: 'Look at the bell and push the hip out under it. Keep the back flat, the back leg straight and the front knee slightly bent.',
          es: 'Mira la pesa y saca la cadera hacia su lado. Mantén la espalda recta, la pierna de atrás estirada y la rodilla de delante un poco doblada.',
          eu: 'Begiratu pisuari eta atera aldaka haren alderantz. Mantendu bizkarra zuzen, atzeko hanka luzatuta eta aurreko belauna pixka bat tolestuta.',
        },
        {
          en: 'Slide the other hand down the inside of the front leg. Go only as low as you control.',
          es: 'Desliza la otra mano por el interior de la pierna de delante. Baja solo hasta donde controles.',
          eu: 'Irristatu beste eskua aurreko hankaren barrualdetik. Jaitsi kontrolatzen duzuneraino soilik.',
        },
        {
          en: 'Squeeze the glute to stand.',
          es: 'Aprieta el glúteo para subir.',
          eu: 'Estutu gluteoa igotzeko.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the waist instead of moving the hip.',
          es: 'Doblar la cintura en vez de mover la cadera.',
          eu: 'Aldaka mugitu beharrean gerria tolestea.',
        },
        {
          en: 'Letting the top arm bend.',
          es: 'Doblar el brazo de arriba.',
          eu: 'Goiko besoa tolestea.',
        },
      ],
    },
    muscles: { obliques: 3, glutes: 2, hamstrings: 1, 'side-delts': 1, 'rotator-cuff': 1 },
    sports: ['martial-arts', 'climbing', 'yoga'],
  },
  {
    id: 'kettlebell-clean',
    perSide: true,
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['kettlebell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Kettlebell clean',
      es: 'Cargada con kettlebell',
      eu: 'Kettlebell clean-a',
    },
    description: {
      en: 'Swing a kettlebell from between the legs up to the shoulder in one smooth movement.',
      es: 'Lleva una kettlebell desde entre las piernas hasta el hombro en un movimiento fluido.',
      eu: 'Eraman kettlebell bat hanken artetik sorbaldaraino mugimendu jarraitu batean.',
    },
    benefits: {
      en: 'Trains fast hips and a strong grip, and it is the way to bring the bell up for presses, squats and carries.',
      es: 'Entrena una cadera rápida y un agarre fuerte, y sirve para subir la pesa antes de presses, sentadillas y paseos.',
      eu: 'Aldaka azkarrak eta heltze-indarra lantzen ditu, eta press, squat eta ibilaldietarako pisua igotzeko modua da.',
    },
    risks: {
      en: 'Low risk. The bell often bangs the forearm at first; start light and practice in short sets.',
      es: 'Riesgo bajo. Al principio la pesa suele golpear el antebrazo; empieza con poco peso y series cortas.',
      eu: 'Arrisku txikia. Hasieran pisuak besaurrea jo ohi du; hasi pisu gutxirekin eta serie laburrekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Push the hips back with a flat back and swing the bell between the legs with one hand.',
          es: 'Lleva la cadera atrás con la espalda recta y balancea la pesa entre las piernas con una mano.',
          eu: 'Eraman aldakak atzera bizkarra zuzen eta kulunkatu pisua hanken artean esku batekin.',
        },
        {
          en: 'Stand up fast, keep the elbow close to the ribs and guide the bell up near the body.',
          es: 'Levántate rápido, con el codo cerca de las costillas, y guía la pesa pegada al cuerpo.',
          eu: 'Zutitu azkar, ukondoa saihetsetatik gertu, eta gidatu pisua gorputzaren ondotik.',
        },
        {
          en: 'Slide the hand around the handle so the bell rests softly on the forearm at the shoulder.',
          es: 'Gira la mano alrededor del asa para que se apoye suave en el antebrazo, junto al hombro.',
          eu: 'Biratu eskua heldulekuaren inguruan pisua besaurrean leun berma dadin, sorbaldaren ondoan.',
        },
        {
          en: 'Let it drop into the next swing.',
          es: 'Déjala caer al siguiente balanceo.',
          eu: 'Utzi hurrengo kulunkara erortzen.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the bell swing far out in front.',
          es: 'Alejar la pesa hacia delante.',
          eu: 'Pisua aurrera urruntzea.',
        },
        {
          en: 'Pulling with the arm.',
          es: 'Tirar con el brazo.',
          eu: 'Besoarekin tiratzea.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, 'upper-back': 2, forearms: 2 },
    sports: ['martial-arts', 'rowing', 'football'],
  },
  {
    id: 'kettlebell-press',
    perSide: true,
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['kettlebell'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Kettlebell press',
      es: 'Press con kettlebell',
      eu: 'Kettlebell press-a',
    },
    description: {
      en: 'Press one kettlebell from the shoulder to overhead while standing.',
      es: 'Empuja una kettlebell desde el hombro hasta por encima de la cabeza, de pie.',
      eu: 'Bultzatu kettlebell bat sorbaldatik buru gainera, zutik.',
    },
    benefits: {
      en: 'Strengthens one shoulder at a time while the waist works to keep you upright.',
      es: 'Fortalece un hombro cada vez mientras la cintura trabaja para mantenerte recto.',
      eu: 'Sorbalda bat aldiko indartzen du, gerriak zuzen eusten zaituen bitartean.',
    },
    risks: {
      en: 'Low risk. Use a lighter bell if you have to lean to finish.',
      es: 'Riesgo bajo. Usa menos peso si tienes que inclinarte para terminar.',
      eu: 'Arrisku txikia. Erabili pisu gutxiago amaitzeko makurtu behar baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Start with the bell resting on the forearm at the shoulder and the wrist straight.',
          es: 'Empieza con la pesa apoyada en el antebrazo junto al hombro y la muñeca recta.',
          eu: 'Hasi pisua besaurrean, sorbaldaren ondoan, eta eskumuturra zuzen.',
        },
        {
          en: 'Squeeze the glutes, push up until the arm is straight beside the ear and lower along the same path.',
          es: 'Aprieta los glúteos, empuja hasta estirar el brazo junto a la oreja y baja por el mismo recorrido.',
          eu: 'Estutu gluteoak, bultzatu gora besoa belarriaren ondoan luzatu arte eta jaitsi bide beretik.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back or to the side.',
          es: 'Inclinarse atrás o hacia un lado.',
          eu: 'Atzera edo albora makurtzea.',
        },
        {
          en: 'Letting the wrist bend backward.',
          es: 'Doblar la muñeca hacia atrás.',
          eu: 'Eskumuturra atzera tolestea.',
        },
      ],
    },
    muscles: { 'front-delts': 3, triceps: 2, 'side-delts': 2, abs: 1 },
    sports: ['climbing', 'swimming', 'martial-arts'],
  },
  {
    id: 'front-rack-carry',
    perSide: true,
    category: 'fullBody',
    metric: 'time',
    defaultValue: 40,
    equipment: ['kettlebell'],
    pattern: 'carry',
    level: 1,
    name: {
      en: 'Front rack carry',
      es: 'Paseo en rack frontal',
      eu: 'Aurreko rack-ibilaldia',
    },
    description: {
      en: 'Walk with one kettlebell held at the shoulder, staying upright.',
      es: 'Camina con una kettlebell sujeta en el hombro, manteniéndote erguido.',
      eu: 'Ibili kettlebell bat sorbaldan duzula, zuzen egonda.',
    },
    benefits: {
      en: 'Trains the trunk to stay tall while you breathe, like carrying a child or a heavy box.',
      es: 'Entrena el tronco para mantenerse erguido mientras respiras, como al llevar a un niño o una caja pesada.',
      eu: 'Enborrari zuzen egoten irakasten dio arnasa hartzen duzun bitartean, haur bat edo kutxa astun bat eramatean bezala.',
    },
    risks: {
      en: 'Low risk. Go lighter if you cannot breathe comfortably.',
      es: 'Riesgo bajo. Usa menos peso si no puedes respirar con comodidad.',
      eu: 'Arrisku txikia. Erabili pisu gutxiago eroso arnasten ez baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Bring the bell to the shoulder, with the wrist straight and the elbow close to the ribs.',
          es: 'Lleva la pesa al hombro, con la muñeca recta y el codo cerca de las costillas.',
          eu: 'Eraman pisua sorbaldara, eskumuturra zuzen eta ukondoa saihetsetatik gertu.',
        },
        {
          en: 'Tighten the belly and walk with short, steady steps while breathing normally.',
          es: 'Aprieta el abdomen y camina con pasos cortos y firmes respirando con normalidad.',
          eu: 'Estutu sabela eta ibili urrats labur eta irmoekin, arnasa normal hartuz.',
        },
        {
          en: 'Then change sides.',
          es: 'Después cambia de lado.',
          eu: 'Gero aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back to rest the weight on the body.',
          es: 'Echarse atrás para apoyar el peso en el cuerpo.',
          eu: 'Atzera makurtzea pisua gorputzean bermatzeko.',
        },
      ],
    },
    muscles: { abs: 2, 'upper-back': 2, obliques: 2, forearms: 1 },
    sports: ['hiking', 'martial-arts', 'skiing'],
  },
  {
    id: 'half-kneeling-lift',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['cable'],
    pattern: 'core',
    level: 1,
    name: {
      en: 'Half-kneeling cable lift',
      es: 'Elevación diagonal en polea de rodillas',
      eu: 'Jasotze diagonala polean belauniko',
    },
    description: {
      en: 'From one knee, pull a low cable diagonally up across the body.',
      es: 'Con una rodilla en el suelo, lleva una polea baja en diagonal hacia arriba cruzando el cuerpo.',
      eu: 'Belaun bat zoruan duzula, eraman polea baxua diagonalean gora gorputza gurutzatuz.',
    },
    benefits: {
      en: 'Teaches the hips, waist and shoulders to work together. Kneeling keeps the hips still, so the waist does the work.',
      es: 'Enseña a cadera, cintura y hombros a trabajar juntos. De rodillas la cadera no se mueve y trabaja la cintura.',
      eu: 'Aldakei, gerriari eta sorbaldei batera lan egiten irakasten die. Belauniko, aldakak geldi daude eta gerriak egiten du lana.',
    },
    risks: {
      en: 'Low risk. Put something soft under the knee and start with a light weight.',
      es: 'Riesgo bajo. Pon algo blando bajo la rodilla y empieza con poco peso.',
      eu: 'Arrisku txikia. Jarri zerbait bigun belaunaren azpian eta hasi pisu gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel side-on to a low pulley with the inside knee down.',
          es: 'Colócate de lado a una polea baja con la rodilla más cercana en el suelo.',
          eu: 'Jarri polea baxuari alboz begira, hurbilen duen belauna zoruan.',
        },
        {
          en: 'Hold the handle with both hands by the hip, lift it diagonally past the chest to above the opposite shoulder, and return slowly.',
          es: 'Sujeta la empuñadura con las dos manos junto a la cadera, llévala en diagonal por delante del pecho hasta encima del hombro contrario y vuelve despacio.',
          eu: 'Heldu heldulekua bi eskuekin aldakaren ondoan, eraman diagonalean bularraren aurretik aurkako sorbaldaren gainera eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning toward the pulley.',
          es: 'Inclinarse hacia la polea.',
          eu: 'Polearantz makurtzea.',
        },
        {
          en: 'Pulling only with the arms.',
          es: 'Tirar solo con los brazos.',
          eu: 'Besoekin bakarrik tiratzea.',
        },
      ],
    },
    muscles: { obliques: 3, abs: 2, 'front-delts': 1, glutes: 1 },
    sports: ['tennis', 'martial-arts', 'swimming', 'surfing', 'padel'],
  },
  {
    id: 'medicine-ball-rotational-throw',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['medicine-ball', 'wall'],
    pattern: 'core',
    level: 2,
    name: {
      en: 'Rotational medicine ball throw',
      es: 'Lanzamiento rotacional de balón medicinal',
      eu: 'Baloi medizinalaren jaurtiketa birakaria',
    },
    description: {
      en: 'Stand side-on to a wall and throw the ball at it by turning the hips.',
      es: 'De lado a una pared, lanza el balón contra ella girando la cadera.',
      eu: 'Hormari alboz begira, jaurti baloia haren kontra aldakak biratuz.',
    },
    benefits: {
      en: 'Trains the hips and waist to turn fast, for throwing, hitting and changing direction.',
      es: 'Entrena la cadera y la cintura para girar rápido al lanzar, golpear y cambiar de dirección.',
      eu: 'Aldakak eta gerria azkar biratzeko lantzen ditu, jaurtitzeko, jotzeko eta norabidea aldatzeko.',
    },
    risks: {
      en: 'Low risk. Use a light ball and watch the rebound.',
      es: 'Riesgo bajo. Usa un balón ligero y vigila el rebote.',
      eu: 'Arrisku txikia. Erabili baloi arina eta kontuz errebotearekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand about a meter from the wall with the ball by the back hip.',
          es: 'Colócate a un metro de la pared con el balón junto a la cadera de atrás.',
          eu: 'Jarri hormatik metro batera, baloia atzeko aldakaren ondoan.',
        },
        {
          en: 'Push off the back foot, turn the hips and then the chest, and release the ball at waist height. Catch it, reset and repeat.',
          es: 'Empuja con el pie trasero, gira la cadera y después el pecho, y suelta el balón a la altura de la cintura. Recógelo, recolócate y repite.',
          eu: 'Bultzatu atzeko oinarekin, biratu aldakak eta gero bularra, eta askatu baloia gerriaren altueran. Hartu, prestatu berriro eta errepikatu.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing only with the arms.',
          es: 'Lanzar solo con los brazos.',
          eu: 'Besoekin bakarrik jaurtitzea.',
        },
        {
          en: 'Keeping the back foot stuck to the floor. Let it turn.',
          es: 'Dejar clavado el pie de atrás. Deja que gire.',
          eu: 'Atzeko oina lurrean iltzatuta uztea. Utzi biratzen.',
        },
      ],
    },
    muscles: { obliques: 3, abs: 2, glutes: 1, 'front-delts': 1 },
    sports: ['tennis', 'martial-arts', 'basketball', 'skiing', 'surfing', 'padel'],
  },
  {
    id: 'walking',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 3000,
    paceSecondsPerMeter: 0.75,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Walking',
      es: 'Caminar',
      eu: 'Ibiltzea',
    },
    description: {
      en: 'Brisk walking outdoors or on a treadmill, flat or uphill.',
      es: 'Caminar a paso vivo al aire libre o en cinta, en llano o cuesta arriba.',
      eu: 'Bizkor ibiltzea kanpoan edo zintan, lauan edo aldapan gora.',
    },
    benefits: {
      en: 'The easiest way to look after the heart, and a good way to recover between hard days.',
      es: 'La forma más sencilla de cuidar el corazón y una buena manera de recuperar entre días duros.',
      eu: 'Bihotza zaintzeko modurik errazena, eta egun gogorren artean indarberritzeko modu ona.',
    },
    risks: {
      en: 'Very low risk. Wear comfortable shoes and add distance gradually.',
      es: 'Riesgo muy bajo. Usa calzado cómodo y aumenta la distancia poco a poco.',
      eu: 'Arrisku oso txikia. Erabili oinetako erosoak eta handitu distantzia pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Walk tall, look ahead and let the arms swing.',
          es: 'Camina erguido, mira al frente y deja que los brazos acompañen.',
          eu: 'Ibili zuzen, begiratu aurrera eta utzi besoei kulunkatzen.',
        },
        {
          en: 'Keep a pace that warms you up but still lets you talk.',
          es: 'Mantén un ritmo que te haga entrar en calor pero te deje hablar.',
          eu: 'Mantendu berotzen zaituen baina hitz egiten uzten dizun erritmoa.',
        },
      ],
      options: [
        {
          en: 'Add an incline to make it harder.',
          es: 'Añade pendiente para hacerlo más duro.',
          eu: 'Gehitu aldapa gogorragoa egiteko.',
        },
      ],
    },
    muscles: { quads: 1, glutes: 1, calves: 1, hamstrings: 1 },
    sports: ['hiking', 'running'],
  },
  {
    id: 'swimming',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 500,
    paceSecondsPerMeter: 1.5,
    equipment: ['pool'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Swimming',
      es: 'Natación',
      eu: 'Igeriketa',
    },
    description: {
      en: 'Lengths in the pool at a steady effort, usually front crawl.',
      es: 'Largos en la piscina a ritmo constante, normalmente a crol.',
      eu: 'Luzerak igerilekuan erritmo egonkorrean, normalean crol estiloan.',
    },
    benefits: {
      en: 'Trains the heart, back and shoulders with almost no impact on the joints.',
      es: 'Entrena el corazón, la espalda y los hombros casi sin impacto en las articulaciones.',
      eu: 'Bihotza, bizkarra eta sorbaldak lantzen ditu, artikulazioetan ia talkarik gabe.',
    },
    risks: {
      en: 'Never swim where nobody can see you. Add distance slowly, since the shoulders need time to adapt.',
      es: 'No nades nunca donde nadie te vea. Aumenta la distancia despacio, porque los hombros necesitan tiempo para adaptarse.',
      eu: 'Ez egin inoiz igeri inork ikusten ez zaituen tokian. Handitu distantzia poliki, sorbaldek denbora behar baitute egokitzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Keep the body long and level, reach forward with each stroke and pull the water back toward the hip.',
          es: 'Mantén el cuerpo largo y horizontal, alarga cada brazada y lleva el agua hacia la cadera.',
          eu: 'Mantendu gorputza luze eta horizontal, luzatu besoa besokada bakoitzean eta eraman ura aldakarantz.',
        },
        {
          en: 'Breathe out underwater, turn the head to breathe in and kick from the hips.',
          es: 'Suelta el aire bajo el agua, gira la cabeza para inspirar y bate las piernas desde la cadera.',
          eu: 'Bota airea ur azpian, biratu burua arnasa hartzeko eta mugitu hankak aldakatik.',
        },
      ],
      mistakes: [
        {
          en: 'Holding the breath underwater.',
          es: 'Aguantar el aire bajo el agua.',
          eu: 'Ur azpian arnasari eustea.',
        },
        {
          en: 'Lifting the head to breathe, which sinks the legs.',
          es: 'Levantar la cabeza para respirar, porque se hunden las piernas.',
          eu: 'Burua altxatzea arnasa hartzeko, hankak hondoratzen baitira.',
        },
      ],
    },
    muscles: { lats: 2, 'upper-back': 2, 'front-delts': 2, triceps: 1, abs: 1 },
    sports: ['swimming', 'surfing'],
  },
  {
    id: 'elliptical',
    category: 'cardio',
    metric: 'time',
    defaultValue: 1200,
    equipment: ['elliptical'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Elliptical trainer',
      es: 'Bicicleta elíptica',
      eu: 'Eliptikoa',
    },
    description: {
      en: 'Steady cardio on the elliptical, using arms and legs together.',
      es: 'Cardio continuo en la elíptica, con brazos y piernas a la vez.',
      eu: 'Kardio jarraitua eliptikoan, besoak eta hankak batera erabiliz.',
    },
    benefits: {
      en: 'The feet never leave the pedals, so it raises the heart rate with much less impact than running.',
      es: 'Los pies no se separan de los pedales, así que sube el pulso con mucho menos impacto que correr.',
      eu: 'Oinak ez dira pedaletatik altxatzen; beraz, pultsua igotzen du korrika egiteak baino talka askoz txikiagoarekin.',
    },
    risks: {
      en: 'Very low risk. Hold the fixed handles when you get on and off.',
      es: 'Riesgo muy bajo. Sujétate a los agarres fijos al subir y bajar.',
      eu: 'Arrisku oso txikia. Heldu heldulekuei igotzean eta jaistean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with the whole foot on the pedals.',
          es: 'Mantente erguido con todo el pie en los pedales.',
          eu: 'Egon zutik oin osoa pedaletan.',
        },
        {
          en: 'Push and pull the handles as you stride.',
          es: 'Empuja y tira de los agarres a cada zancada.',
          eu: 'Bultzatu eta tiratu heldulekuei urrats bakoitzean.',
        },
        {
          en: 'Set a resistance that keeps the motion smooth.',
          es: 'Elige una resistencia que permita un movimiento fluido.',
          eu: 'Aukeratu mugimendu arina uzten duen erresistentzia.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning on the handles, which takes work off the legs.',
          es: 'Apoyarse en los agarres, porque quita trabajo a las piernas.',
          eu: 'Heldulekuetan bermatzea, hankei lana kentzen baitie.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, hamstrings: 1, calves: 1 },
    sports: ['running', 'hiking', 'skiing'],
  },
  {
    id: 'mountain-climber',
    category: 'cardio',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: {
      en: 'Mountain climber',
      es: 'Escalador',
      eu: 'Eskalatzailea',
    },
    description: {
      en: 'In a push-up position, bring the knees toward the chest one after the other, as if running.',
      es: 'En posición de flexión, lleva las rodillas hacia el pecho una tras otra, como si corrieras.',
      eu: 'Flexio-posizioan, eraman belaunak bularrerantz bata bestearen atzetik, korrika ariko bazina bezala.',
    },
    benefits: {
      en: 'Raises the heart rate fast and trains the belly, with no equipment and in little space.',
      es: 'Sube el pulso rápido y entrena el abdomen, sin material y en poco espacio.',
      eu: 'Pultsua azkar igotzen du eta sabela lantzen du, materialik gabe eta leku gutxian.',
    },
    risks: {
      en: 'Low risk. Put the hands on a bench if the wrists get tired.',
      es: 'Riesgo bajo. Apoya las manos en un banco si se cansan las muñecas.',
      eu: 'Arrisku txikia. Jarri eskuak banku batean eskumuturrak nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a push-up position with straight arms and the hands under the shoulders.',
          es: 'Mantén la posición de flexión con los brazos estirados y las manos bajo los hombros.',
          eu: 'Eutsi flexio-posizioari besoak luzatuta eta eskuak sorbalden azpian.',
        },
        {
          en: 'Bring one knee toward the chest, then switch legs quickly while the back stays flat.',
          es: 'Lleva una rodilla hacia el pecho y cambia de pierna rápido con la espalda recta.',
          eu: 'Eraman belaun bat bularrerantz eta aldatu hankaz azkar, bizkarra zuzen duzula.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips rise.',
          es: 'Subir la cadera.',
          eu: 'Aldakak igotzea.',
        },
        {
          en: 'Bouncing up and down.',
          es: 'Botar arriba y abajo.',
          eu: 'Gora eta behera jauzika ibiltzea.',
        },
      ],
      options: [
        {
          en: 'Step slowly instead of running to make it easier.',
          es: 'Hazlo despacio, paso a paso, si te cuesta.',
          eu: 'Egin poliki, urratsez urrats, zaila bazaizu.',
        },
      ],
    },
    muscles: { abs: 2, 'hip-flexors': 2, 'front-delts': 1, quads: 1 },
    sports: ['running', 'climbing', 'martial-arts'],
  },
  {
    id: 'jumping-jack',
    category: 'cardio',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Jumping jack',
      es: 'Jumping jack',
      eu: 'Jumping jacka',
    },
    description: {
      en: 'Small jumps opening and closing the legs while the arms go overhead.',
      es: 'Saltos pequeños abriendo y cerrando las piernas mientras los brazos suben por encima de la cabeza.',
      eu: 'Jauzi txikiak hankak ireki eta itxiz, besoak buruaren gainera igotzen diren bitartean.',
    },
    benefits: {
      en: 'Simple cardio that anyone can learn, good for warming up the whole body anywhere.',
      es: 'Cardio sencillo que cualquiera puede aprender, bueno para calentar todo el cuerpo en cualquier sitio.',
      eu: 'Edonork ikas dezakeen kardio erraza, gorputz osoa edonon berotzeko ona.',
    },
    risks: {
      en: 'Low risk. Step out to one side at a time instead of jumping if the knees complain.',
      es: 'Riesgo bajo. Da pasos hacia los lados en vez de saltar si se quejan las rodillas.',
      eu: 'Arrisku txikia. Eman alboko urratsak jauzi egin beharrean belaunak kexatzen badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet together.',
          es: 'De pie con los pies juntos.',
          eu: 'Zutik, oinak elkartuta.',
        },
        {
          en: 'Jump the feet wider than the hips as the arms rise overhead, land with soft knees and jump back to the start.',
          es: 'Salta abriendo los pies más que la cadera mientras subes los brazos, aterriza con las rodillas sueltas y vuelve al inicio de un salto.',
          eu: 'Egin jauzi oinak aldakak baino zabalago irekiz besoak igotzen dituzun bitartean, lurreratu belaunak bigun eta itzuli hasierara jauzi batez.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs.',
          es: 'Caer con las piernas rígidas.',
          eu: 'Hankak zurrun lurreratzea.',
        },
      ],
    },
    muscles: { calves: 2, 'side-delts': 1, glutes: 1 },
    sports: ['running', 'basketball', 'martial-arts'],
  },
  {
    id: 'high-knees',
    category: 'cardio',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'High knees',
      es: 'Skipping',
      eu: 'Skippinga',
    },
    description: {
      en: 'Running on the spot, lifting the knees to hip height.',
      es: 'Correr en el sitio subiendo las rodillas a la altura de la cadera.',
      eu: 'Lekuan korrika egitea, belaunak aldakaren alturara igoz.',
    },
    benefits: {
      en: 'Trains quick, light steps and raises the heart rate in very little space.',
      es: 'Entrena pasos rápidos y ligeros y sube el pulso en muy poco espacio.',
      eu: 'Urrats azkar eta arinak lantzen ditu eta pultsua igotzen du oso leku gutxian.',
    },
    risks: {
      en: 'Low risk. March instead of running if the impact bothers you.',
      es: 'Riesgo bajo. Hazlo caminando en vez de corriendo si te molesta el impacto.',
      eu: 'Arrisku txikia. Egin oinez korrika beharrean talkak gogaitzen bazaitu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall and run on the spot on the balls of the feet.',
          es: 'Erguido, corre en el sitio sobre la parte delantera de los pies.',
          eu: 'Zuzen zaudela, egin korrika lekuan oinen aurrealdearen gainean.',
        },
        {
          en: 'Lift each knee to hip height, swing the opposite arm and land lightly.',
          es: 'Sube cada rodilla a la altura de la cadera, acompaña con el brazo contrario y cae ligero.',
          eu: 'Igo belaun bakoitza aldakaren alturara, mugitu kontrako besoa eta lurreratu arin.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back to get the knees higher.',
          es: 'Inclinarse atrás para subir más las rodillas.',
          eu: 'Atzera makurtzea belaunak gehiago igotzeko.',
        },
        {
          en: 'Stamping on the floor.',
          es: 'Golpear el suelo con los pies.',
          eu: 'Oinekin lurra kolpatzea.',
        },
      ],
    },
    muscles: { 'hip-flexors': 2, calves: 2, quads: 1, abs: 1 },
    sports: ['running', 'football', 'basketball'],
  },
  {
    id: 'machine-shoulder-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['machine'],
    pattern: 'v-push',
    level: 1,
    name: {
      en: 'Machine shoulder press',
      es: 'Press de hombro en máquina',
      eu: 'Sorbaldako press-a makinan',
    },
    description: {
      en: 'Seated in a machine, push two handles from the shoulders to overhead.',
      es: 'Sentado en una máquina, empuja dos agarres desde los hombros hacia arriba.',
      eu: 'Makinan eserita, bultzatu bi helduleku sorbaldetatik gora.',
    },
    benefits: {
      en: 'Builds the shoulders without having to balance the weight, a good first step before pressing free weights.',
      es: 'Fortalece los hombros sin tener que equilibrar el peso, un buen paso previo al press con peso libre.',
      eu: 'Sorbaldak indartzen ditu pisua orekatu beharrik gabe; urrats ona pisu askeekin press-a egin aurretik.',
    },
    risks: {
      en: 'Low risk. If a shoulder pinches, raise the seat so that you start a little higher.',
      es: 'Riesgo bajo. Si notas un pinchazo en el hombro, sube el asiento para empezar algo más arriba.',
      eu: 'Arrisku txikia. Sorbaldan ziztada sentitzen baduzu, igo eserlekua gorago hasteko.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so the handles start at shoulder height.',
          es: 'Ajusta el asiento para que los agarres queden a la altura de los hombros.',
          eu: 'Doitu eserlekua heldulekuak sorbalden altueran gera daitezen.',
        },
        {
          en: 'Sit with the back on the pad and the feet flat.',
          es: 'Siéntate con la espalda apoyada y los pies planos.',
          eu: 'Eseri bizkarra bermatuta eta oinak lau.',
        },
        {
          en: 'Push the handles up until the arms are almost straight, then lower slowly until the hands are level with the shoulders.',
          es: 'Empuja hasta casi estirar los brazos y baja despacio hasta que las manos lleguen a los hombros.',
          eu: 'Bultzatu besoak ia luzatu arte eta jaitsi poliki eskuak sorbaldetara iritsi arte.',
        },
      ],
      mistakes: [
        {
          en: 'Arching the back off the pad.',
          es: 'Despegar la espalda del respaldo.',
          eu: 'Bizkarra euskarritik bereiztea.',
        },
        {
          en: 'Stopping halfway down.',
          es: 'Bajar solo a medias.',
          eu: 'Erdiraino bakarrik jaistea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, triceps: 2, 'side-delts': 2 },
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'seated-machine-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Seated machine row',
      es: 'Remo sentado en máquina',
      eu: 'Arrauna eserita makinan',
    },
    description: {
      en: 'Seated with the chest against a pad, pull two handles back to the ribs.',
      es: 'Sentado con el pecho apoyado, tira de dos agarres hacia las costillas.',
      eu: 'Eserita bularra bermatuta, ekarri bi helduleku saihetsetara.',
    },
    benefits: {
      en: 'The chest pad holds the trunk still, so the back does the work and the lower back can rest.',
      es: 'El apoyo del pecho mantiene quieto el tronco, así que trabaja la espalda y la zona lumbar descansa.',
      eu: 'Bularreko euskarriak enborra geldi mantentzen du; beraz, bizkarrak egiten du lana eta gerrialdeak atseden hartzen du.',
    },
    risks: {
      en: 'Very low risk. Adjust the pad so that you can reach the handles without stretching.',
      es: 'Riesgo muy bajo. Ajusta el apoyo para llegar a los agarres sin estirarte de más.',
      eu: 'Arrisku oso txikia. Doitu euskarria heldulekuetara gehiegi luzatu gabe iristeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Set the seat so the handles sit at lower-chest height.',
          es: 'Ajusta el asiento para que los agarres queden a la altura del pecho bajo.',
          eu: 'Doitu eserlekua heldulekuak bularraren behealdean gera daitezen.',
        },
        {
          en: 'Pull the elbows back past the ribs, squeeze the shoulder blades and return until the arms are long.',
          es: 'Lleva los codos por detrás de las costillas, junta las escápulas y vuelve hasta estirar los brazos.',
          eu: 'Eraman ukondoak saihetsen atzera, batu omoplatoak eta itzuli besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing the chest off the pad to move more weight.',
          es: 'Separar el pecho del apoyo para mover más peso.',
          eu: 'Bularra euskarritik aldentzea pisu gehiago mugitzeko.',
        },
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, biceps: 2, 'rear-delts': 2 },
    sports: ['rowing', 'swimming', 'climbing'],
  },
  {
    id: 'assisted-pull-up-machine',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    assisted: true,
    equipment: ['machine'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Assisted pull-up machine',
      es: 'Dominada asistida en máquina',
      eu: 'Dominada makinan lagunduta',
    },
    description: {
      en: 'Pull-up with the knees on a pad that takes some of your weight.',
      es: 'Dominada con las rodillas sobre una plataforma que descarga parte de tu peso.',
      eu: 'Dominada, belaunak zure pisuaren zati bat kentzen duen euskarri baten gainean.',
    },
    benefits: {
      en: 'Lets you train the full pull-up and lower the help little by little until you no longer need it.',
      es: 'Permite entrenar la dominada completa y reducir la ayuda poco a poco hasta no necesitarla.',
      eu: 'Dominada osoa lantzen uzten du, eta laguntza pixkanaka murrizten behar ez duzun arte.',
    },
    risks: {
      en: 'The pad rises when you step off; hold the handles and get off one leg at a time.',
      es: 'La plataforma sube al bajarte; sujétate a los agarres y baja una pierna cada vez.',
      eu: 'Euskarria igo egiten da jaistean; eutsi heldulekuei eta jaitsi hanka bat aldi bakoitzean.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on the pad with the arms long.',
          es: 'Arrodíllate en la plataforma con los brazos estirados.',
          eu: 'Belaunikatu euskarrian besoak luzatuta.',
        },
        {
          en: 'Pull the elbows down until the chin passes the bar and lower slowly.',
          es: 'Lleva los codos abajo hasta pasar la barbilla de la barra y baja despacio.',
          eu: 'Eraman ukondoak behera kokotsak barra gainditu arte eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Not going all the way down.',
          es: 'No bajar del todo.',
          eu: 'Guztiz ez jaistea.',
        },
        {
          en: 'Choosing so much help that it feels effortless.',
          es: 'Elegir tanta ayuda que no cueste.',
          eu: 'Ahaleginik ez eskatzeko adina laguntza aukeratzea.',
        },
      ],
      options: [
        {
          en: 'The weight you choose is help: more weight makes it easier.',
          es: 'El peso que eliges es ayuda: cuanto más peso, más fácil.',
          eu: 'Aukeratzen duzun pisua laguntza da: zenbat eta pisu gehiago, orduan eta errazago.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 2, biceps: 2, forearms: 1 },
    sports: ['climbing', 'swimming', 'surfing'],
  },
  {
    id: 'hip-abduction-machine',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Hip abduction machine',
      es: 'Máquina de abductores',
      eu: 'Abduktoreen makina',
    },
    description: {
      en: 'Seated in a machine, push the knees apart against two pads.',
      es: 'Sentado en una máquina, separa las rodillas contra dos almohadillas.',
      eu: 'Makinan eserita, banandu belaunak bi kuxinen kontra.',
    },
    benefits: {
      en: 'Strengthens the side of the glutes, which keep the hips and knees steady when you walk or run.',
      es: 'Fortalece el lateral de los glúteos, que da estabilidad a cadera y rodillas al caminar o correr.',
      eu: 'Gluteoen alboa indartzen du, ibiltzean edo korrika egitean aldakak eta belaunak egonkor mantentzen dituena.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit back with the pads on the outside of the knees.',
          es: 'Siéntate con la espalda apoyada y las almohadillas por fuera de las rodillas.',
          eu: 'Eseri bizkarra euskarrian, kuxinak belaunen kanpoaldean.',
        },
        {
          en: 'Push the knees apart, pause for a second and return slowly without letting the plates touch.',
          es: 'Separa las rodillas, aguanta un segundo y vuelve despacio sin que las placas se toquen.',
          eu: 'Banandu belaunak, eutsi segundo batez eta itzuli poliki plakak elkar ukitu gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Throwing the weight open and letting it slam shut.',
          es: 'Abrir de golpe y dejar que el peso se cierre solo.',
          eu: 'Kolpean irekitzea eta pisuari bakarrik ixten uztea.',
        },
      ],
    },
    muscles: { glutes: 3 },
    sports: ['running', 'football', 'skiing'],
  },
  {
    id: 'hip-adduction-machine',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['machine'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Hip adduction machine',
      es: 'Máquina de aductores',
      eu: 'Aduktoreen makina',
    },
    description: {
      en: 'Seated in a machine, squeeze the knees together against two pads.',
      es: 'Sentado en una máquina, junta las rodillas contra dos almohadillas.',
      eu: 'Makinan eserita, elkartu belaunak bi kuxinen kontra.',
    },
    benefits: {
      en: 'Strengthens the inner thighs, which work hard in changes of direction, skating and wide squats.',
      es: 'Fortalece la cara interna del muslo, que trabaja mucho en cambios de dirección, patinaje y sentadillas abiertas.',
      eu: 'Izterraren barrualdea indartzen du, norabide-aldaketetan, patinajean eta squat zabaletan lan handia egiten duena.',
    },
    risks: {
      en: 'Low risk. The inner thighs get sore easily; start with a small opening and a light weight.',
      es: 'Riesgo bajo. La cara interna del muslo se resiente con facilidad; empieza con poca apertura y poco peso.',
      eu: 'Arrisku txikia. Izterren barrualdea erraz mintzen da; hasi irekidura txikiarekin eta pisu gutxirekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit back with the pads on the inside of the knees.',
          es: 'Siéntate con la espalda apoyada y las almohadillas por dentro de las rodillas.',
          eu: 'Eseri bizkarra euskarrian, kuxinak belaunen barrualdean.',
        },
        {
          en: 'Squeeze the knees together, pause and open slowly until you feel a mild stretch.',
          es: 'Junta las rodillas, aguanta un momento y abre despacio hasta notar un estiramiento suave.',
          eu: 'Elkartu belaunak, eutsi une batez eta ireki poliki luzaketa leuna sentitu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the weight pull the legs open quickly.',
          es: 'Dejar que el peso abra las piernas de golpe.',
          eu: 'Pisuari hankak kolpean irekitzen uztea.',
        },
      ],
    },
    muscles: { adductors: 4 },
    sports: ['football', 'skiing', 'martial-arts', 'tennis', 'padel'],
  },
  {
    id: 'band-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['resistance-band'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Band squat',
      es: 'Sentadilla con banda',
      eu: 'Squata bandarekin',
    },
    description: {
      en: 'Squat standing on a band held at the shoulders.',
      es: 'Sentadilla pisando una banda sujeta a la altura de los hombros.',
      eu: 'Squata, zapaldutako banda bati sorbalden alturan eutsita.',
    },
    benefits: {
      en: 'Adds load to a squat at home, with the most resistance near the top, where you are strongest.',
      es: 'Añade carga a la sentadilla en casa, con más resistencia arriba, donde tienes más fuerza.',
      eu: 'Etxean squatari karga gehitzen dio, erresistentzia handiena goialdean duela, indartsuen zauden tokian.',
    },
    risks: {
      en: 'A band that slips from under the feet can snap back; stand on it with the middle of both feet and check it for tears.',
      es: 'Si la banda se escapa de los pies puede dar un latigazo; písala con el centro de ambos pies y revisa que no tenga cortes.',
      eu: 'Banda oinen azpitik ateratzen bada, kolpea eman dezake; zapaldu bi oinen erdialdearekin eta egiaztatu ez dagoela urratuta.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on the band with the feet at shoulder width and hold the ends at the shoulders.',
          es: 'Pisa la banda con los pies a la anchura de los hombros y sujeta los extremos junto a los hombros.',
          eu: 'Zapaldu banda oinak sorbalden zabaleran eta eutsi muturrei sorbalden ondoan.',
        },
        {
          en: 'Sit down between the hips with the chest tall, then stand up pushing through the whole foot.',
          es: 'Baja entre las caderas con el pecho alto y sube empujando con todo el pie.',
          eu: 'Jaitsi aldaken artean bularra altu, eta igo oin osoarekin bultzatuz.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Letting the chest drop forward.',
          es: 'Dejar caer el pecho hacia delante.',
          eu: 'Bularra aurrera erortzen uztea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, abs: 1 },
    sports: ['running', 'skiing'],
  },
  {
    id: 'kettlebell-front-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['kettlebell'],
    pattern: 'squat',
    level: 2,
    name: {
      en: 'Kettlebell front squat',
      es: 'Sentadilla frontal con kettlebell',
      eu: 'Aurreko squata kettlebellekin',
    },
    description: {
      en: 'Squat with one or two kettlebells held at the shoulders.',
      es: 'Sentadilla con una o dos kettlebells sujetas en los hombros.',
      eu: 'Squata kettlebell bat edo bi sorbaldetan dituzula.',
    },
    benefits: {
      en: 'Works the legs, and the weight in front makes the belly and upper back work to stay upright.',
      es: 'Trabaja las piernas, y el peso delante hace que abdomen y espalda alta trabajen para mantenerte erguido.',
      eu: 'Hankak lantzen ditu, eta aurreko pisuak sabela eta goiko bizkarra zuzen egoteko lanarazten ditu.',
    },
    risks: {
      en: 'Low risk. The upper back tires before the legs, so choose the weight for it.',
      es: 'Riesgo bajo. La espalda alta se cansa antes que las piernas; elige el peso pensando en ella.',
      eu: 'Arrisku txikia. Goiko bizkarra hankak baino lehen nekatzen da; aukeratu pisua haren arabera.',
    },
    instructions: {
      steps: [
        {
          en: 'Rest the bells on the forearms at the shoulders, fists near the chin and wrists straight. Feet at shoulder width.',
          es: 'Apoya las pesas en los antebrazos, junto a los hombros, con los puños cerca de la barbilla y las muñecas rectas. Pies al ancho de los hombros.',
          eu: 'Jarri kettlebellak besaurreetan sorbalden ondoan, ukabilak kokotsetik gertu eta eskumuturrak zuzen. Oinak sorbalden zabaleran.',
        },
        {
          en: 'Tighten the belly, sit down between the legs with the chest tall and the knees over the toes, then push up through the whole foot.',
          es: 'Aprieta el abdomen, baja entre las piernas con el pecho alto y las rodillas sobre los pies, y empuja con todo el pie.',
          eu: 'Estutu sabela, jaitsi hanken artean bularra goian eta belaunak oinen gainean, eta bultzatu oin osoarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows drop.',
          es: 'Dejar caer los codos.',
          eu: 'Ukondoak erortzen uztea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, abs: 2, 'upper-back': 1 },
    sports: ['skiing', 'martial-arts', 'football'],
  },
  {
    id: 'kettlebell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    perSide: true,
    equipment: ['kettlebell'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Kettlebell row',
      es: 'Remo con kettlebell',
      eu: 'Arrauna kettlebellarekin',
    },
    description: {
      en: 'Leaning forward with one hand on the thigh, pull a kettlebell up to the hip.',
      es: 'Inclinado con una mano en el muslo, tira de una kettlebell hacia la cadera.',
      eu: 'Esku bat izterrean duzula makurtuta, ekarri kettlebell bat aldakara.',
    },
    benefits: {
      en: 'Trains the back one side at a time with a single kettlebell and no bench.',
      es: 'Trabaja la espalda lado a lado con una sola kettlebell y sin banco.',
      eu: 'Bizkarra aldez alde lantzen du kettlebell bakarrarekin eta bankurik gabe.',
    },
    risks: {
      en: 'Low risk. Rest more weight on the thigh if the lower back gets tired.',
      es: 'Riesgo bajo. Apoya más peso en el muslo si se cansa la zona lumbar.',
      eu: 'Arrisku txikia. Bermatu pisu gehiago izterrean gerrialdea nekatzen bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Step one foot forward, push the hips back, lean forward with a flat back and rest the free hand on the front thigh.',
          es: 'Adelanta un pie, lleva la cadera atrás, inclínate con la espalda recta y apoya la mano libre en el muslo.',
          eu: 'Eraman oin bat aurrera, bota aldakak atzera, makurtu bizkarra zuzen eta jarri esku librea izterrean.',
        },
        {
          en: 'Pull the kettlebell to the hip with the elbow close to the body, then lower it slowly until the arm is straight.',
          es: 'Tira de la kettlebell a la cadera con el codo cerca del cuerpo y baja despacio hasta estirar el brazo.',
          eu: 'Ekarri kettlebella aldakara ukondoa gorputzetik gertu, eta jaitsi poliki besoa luzatu arte.',
        },
        {
          en: 'Finish and switch.',
          es: 'Termina y cambia.',
          eu: 'Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the chest up to help.',
          es: 'Girar el pecho hacia arriba para ayudarte.',
          eu: 'Bularra gora biratzea laguntzeko.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { lats: 4, 'upper-back': 3, biceps: 2, 'rear-delts': 2, 'lower-back': 1 },
    sports: ['rowing', 'climbing', 'martial-arts'],
  },
  {
    id: 'nordic-curl',
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 3,
    name: {
      en: 'Nordic curl',
      es: 'Curl nórdico',
      eu: 'Nordikoa',
    },
    description: {
      en: 'From the knees with the ankles held, lower the body forward as slowly as you can.',
      es: 'De rodillas y con los tobillos sujetos, deja caer el cuerpo hacia delante lo más despacio posible.',
      eu: 'Belauniko eta orkatilak helduta, jaitsi gorputza aurrera ahalik eta polikien.',
    },
    benefits: {
      en: 'One of the best-studied exercises for preventing injuries at the back of the thigh in running sports.',
      es: 'Uno de los ejercicios más estudiados para prevenir lesiones en la parte trasera del muslo en deportes de carrera.',
      eu: 'Korrika egiteko kiroletan izterraren atzealdeko lesioak saihesteko gehien aztertutako ariketetako bat.',
    },
    risks: {
      en: 'Causes strong soreness and sometimes cramps at first; begin with one or two short sets on a soft surface.',
      es: 'Al principio provoca muchas agujetas y a veces calambres; empieza con una o dos series cortas sobre una superficie blanda.',
      eu: 'Hasieran giharretako min handia eta batzuetan karranpak eragiten ditu; hasi serie labur bat edo birekin gainazal bigunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on a mat with the ankles held by a partner or a fixed bar.',
          es: 'Arrodíllate sobre una esterilla con los tobillos sujetos por alguien o por una barra fija.',
          eu: 'Belaunikatu esterilla batean, orkatilak lagun batek edo barra finko batek helduta.',
        },
        {
          en: 'Keep a straight line from knees to head, lower as slowly as you can, catch yourself with the hands and push back up.',
          es: 'Mantén una línea recta de rodillas a cabeza, baja lo más despacio que puedas, frena con las manos y empuja para volver.',
          eu: 'Mantendu lerro zuzena belaunetatik bururaino, jaitsi ahalik eta polikien, gelditu eskuekin eta bultzatu itzultzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Bending at the hips.',
          es: 'Doblar la cadera.',
          eu: 'Aldakak tolestea.',
        },
        {
          en: 'Dropping as soon as it gets hard.',
          es: 'Dejarse caer en cuanto cuesta.',
          eu: 'Kostatzen hasi bezain laster erortzea.',
        },
      ],
      options: [
        {
          en: 'A band fixed behind you makes it easier.',
          es: 'Una banda fijada por detrás lo hace más fácil.',
          eu: 'Atzean finkatutako banda batek errazten du.',
        },
      ],
    },
    muscles: { hamstrings: 4, calves: 1, glutes: 1 },
    sports: ['football', 'running', 'basketball', 'skiing'],
  },
  {
    id: 'table-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-pull',
    level: 1,
    name: { en: 'Table row', es: 'Remo bajo la mesa', eu: 'Mahaipeko arrauna' },
    description: {
      en: 'Lie under a sturdy table, grip its edge and pull your chest up to it.',
      es: 'Túmbate bajo una mesa firme, agarra el borde y sube el pecho hacia ella.',
      eu: 'Etzan mahai sendo baten azpian, heldu ertzari eta eraman bularra harantz.',
    },
    benefits: {
      en: 'A home version of the inverted row that trains the upper back with no bar or rings.',
      es: 'Una versión casera del remo invertido que trabaja la espalda alta sin barra ni anillas.',
      eu: 'Alderantzizko arraunaren etxeko bertsioa: goiko bizkarra lantzen du, barrarik gabe.',
    },
    risks: {
      en: 'Check that the table is heavy and stable and cannot tip or slide; if it moves, use another exercise.',
      es: 'Comprueba que la mesa sea pesada y estable y no pueda volcar ni deslizarse; si se mueve, elige otro ejercicio.',
      eu: 'Ziurtatu mahaia astuna eta egonkorra dela, eta ezin dela irauli edo irristatu; mugitzen bada, aukeratu beste ariketa bat.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back under the table with the knees bent and the feet flat.',
          es: 'Túmbate boca arriba bajo la mesa, con las rodillas flexionadas y los pies apoyados.',
          eu: 'Etzan ahoz gora mahaiaren azpian, belaunak tolestuta eta oinak lurrean.',
        },
        {
          en: 'Grip the edge with both hands, keep the hips up and pull the chest to the edge, then lower with control.',
          es: 'Agarra el borde con ambas manos, mantén las caderas arriba y lleva el pecho al borde; baja con control.',
          eu: 'Heldu ertzari bi eskuekin, eutsi aldakak goian eta eraman bularra ertzera; jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Pulling only halfway.',
          es: 'Subir solo a medias.',
          eu: 'Erdiraino bakarrik igotzea.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 2, biceps: 2, 'rear-delts': 2 },
    sports: ['climbing', 'rowing', 'swimming'],
  },
  {
    id: 'straight-leg-table-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-pull',
    level: 2,
    name: {
      en: 'Straight-leg table row',
      es: 'Remo bajo la mesa con piernas estiradas',
      eu: 'Mahaipeko arrauna hankak luzatuta',
    },
    description: {
      en: 'Under a sturdy table with the legs straight and the heels on the floor, pull your chest up to the edge.',
      es: 'Bajo una mesa firme, con las piernas estiradas y los talones en el suelo, sube el pecho hasta el borde.',
      eu: 'Mahai sendo baten azpian, hankak luzatuta eta orpoak lurrean, igo bularra ertzeraino.',
    },
    benefits: {
      en: 'The next step after the table row: with the legs straight, the back and arms lift more of your weight.',
      es: 'El siguiente paso tras el remo bajo la mesa: con las piernas estiradas, la espalda y los brazos levantan más peso tuyo.',
      eu: 'Mahaipeko arraunaren hurrengo urratsa: hankak luzatuta, bizkarrak eta besoek zure pisuaren zati handiagoa altxatzen dute.',
    },
    risks: {
      en: 'Use only a heavy, stable table that cannot tip or slide, and pull hard on the edge to test it first. Bend the knees when the hips begin to sag.',
      es: 'Usa solo una mesa pesada y estable, que no pueda volcar ni deslizarse, y pruébala antes tirando fuerte del borde. Dobla las rodillas cuando la cadera empiece a hundirse.',
      eu: 'Erabili mahai astun eta egonkor bat bakarrik, irauli edo irristatu ezin dena, eta probatu lehenik ertzetik gogor tiraka. Tolestu belaunak aldakak hondoratzen hasten direnean.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back under the table with the head outside and hold the edge with both hands.',
          es: 'Túmbate boca arriba bajo la mesa, con la cabeza fuera, y agarra el borde con ambas manos.',
          eu: 'Etzan ahoz gora mahaiaren azpian, burua kanpoan duzula, eta heldu ertzari bi eskuekin.',
        },
        {
          en: 'Stretch the legs, rest on the heels and make one straight line from head to heels.',
          es: 'Estira las piernas, apóyate en los talones y forma una línea recta de la cabeza a los talones.',
          eu: 'Luzatu hankak, jarri pisua orpoetan eta egin lerro zuzena burutik orpoetara.',
        },
        {
          en: 'Tighten the belly and glutes, pull the chest to the edge, squeeze the shoulder blades and lower slowly.',
          es: 'Aprieta abdomen y glúteos, lleva el pecho al borde, junta las escápulas y baja despacio.',
          eu: 'Estutu sabela eta gluteoak, eraman bularra ertzera, elkartu omoplatoak eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Reaching for the table with the chin.',
          es: 'Buscar la mesa con la barbilla.',
          eu: 'Kokotsarekin mahaiaren bila joatea.',
        },
      ],
      options: [
        {
          en: 'When 12 reps are easy, pause for three seconds at the top or put the heels on a steady chair.',
          es: 'Cuando 12 repeticiones te resulten fáciles, haz una pausa de tres segundos arriba o pon los talones en una silla firme.',
          eu: '12 errepikapen erraz egiten dituzunean, gelditu hiru segundo goian edo jarri orpoak aulki sendo batean.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 2, biceps: 2, 'rear-delts': 2, abs: 1 },
    sports: ['climbing', 'rowing', 'swimming'],
  },
  {
    id: 'towel-floor-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Towel floor pulldown',
      es: 'Jalón con toalla en el suelo',
      eu: 'Lurreko tiraketa eskuoihalarekin',
    },
    description: {
      en: 'Lie face down on a smooth floor with a towel under your body and pull yourself forward with your arms.',
      es: 'Boca abajo sobre un suelo liso, con una toalla bajo el cuerpo, tira de ti hacia delante con los brazos.',
      eu: 'Ahuspez zoru leun batean, gorputza eskuoihal baten gainean, eraman gorputza aurrera besoekin tiraka.',
    },
    benefits: {
      en: 'Works the sides of the back like a pulldown machine, using only a towel and the weight of your body.',
      es: 'Trabaja los laterales de la espalda como una máquina de jalones, con solo una toalla y tu peso.',
      eu: 'Bizkarraren alboak tiraketa-makina batek bezala lantzen ditu, eskuoihal batekin eta zure pisuarekin bakarrik.',
    },
    risks: {
      en: 'Low risk. It needs a smooth floor; if you hardly slide, use a more slippery cloth instead of pulling harder.',
      es: 'Riesgo bajo. Necesita un suelo liso; si apenas deslizas, usa una tela que resbale más en vez de tirar más fuerte.',
      eu: 'Arrisku txikia. Zoru leuna behar du; ia irristatzen ez bazara, erabili oihal labainagoa gogorrago tiratu beharrean.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down on a folded towel that reaches from the chest to the knees, with the knees bent and the feet in the air.',
          es: 'Túmbate boca abajo sobre una toalla doblada que vaya del pecho a las rodillas, con las rodillas flexionadas y los pies en el aire.',
          eu: 'Etzan ahuspez bularretik belaunetara iristen den eskuoihal tolestu baten gainean, belaunak tolestuta eta oinak airean.',
        },
        {
          en: 'Stretch the arms overhead with the palms on the bare floor, wider than the shoulders.',
          es: 'Estira los brazos por encima de la cabeza con las palmas en el suelo, más abiertas que los hombros.',
          eu: 'Luzatu besoak buruaren gainetik, esku-ahurrak lurrean, sorbaldak baino zabalago.',
        },
        {
          en: 'Pull the elbows down to the ribs so the body slides forward until the shoulders reach the hands, then push back slowly.',
          es: 'Lleva los codos a las costillas para que el cuerpo se deslice hacia delante hasta que los hombros lleguen a las manos y empuja hacia atrás despacio.',
          eu: 'Eraman ukondoak saihetsetara, gorputza aurrera irrista dadin sorbaldak eskuen parera iritsi arte, eta bultzatu atzera poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Shrugging the shoulders to the ears. Pull them down first.',
          es: 'Encoger los hombros hacia las orejas. Bájalos primero.',
          eu: 'Sorbaldak belarrietara igotzea. Jaitsi lehenik.',
        },
      ],
    },
    muscles: { lats: 2, 'upper-back': 2, biceps: 1 },
    sports: ['swimming', 'climbing', 'rowing', 'surfing'],
  },
  {
    id: 'reverse-snow-angel',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'h-pull',
    level: 1,
    name: {
      en: 'Reverse snow angel',
      es: 'Ángel de nieve inverso',
      eu: 'Elur-aingerua ahuspez',
    },
    description: {
      en: 'Face down with the chest lifted, sweep the arms from overhead to your sides like a snow angel.',
      es: 'Boca abajo con el pecho elevado, lleva los brazos desde arriba de la cabeza hasta los costados, como un ángel de nieve.',
      eu: 'Ahuspez eta bularra pixka bat altxatuta, eraman besoak burutik gora egotetik alboetara, elurrean aingerua egiten bezala.',
    },
    benefits: {
      en: 'Strengthens the muscles between the shoulder blades and the rear shoulders with no equipment.',
      es: 'Fortalece los músculos entre las escápulas y la parte trasera del hombro sin material.',
      eu: 'Omoplatoen arteko giharrak eta atzeko sorbaldak indartzen ditu, materialik gabe.',
    },
    risks: {
      en: 'Very low risk. Lift the chest less if the lower back gets tired.',
      es: 'Riesgo muy bajo. Sube menos el pecho si se cansa la zona lumbar.',
      eu: 'Arrisku oso txikia. Igo gutxiago bularra gerrialdea nekatzen bazaizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with the arms overhead and the thumbs up.',
          es: 'Túmbate boca abajo con los brazos sobre la cabeza y los pulgares hacia arriba.',
          eu: 'Etzan ahuspez, besoak burutik gora eta erpuruak gorantz.',
        },
        {
          en: 'Lift the chest slightly and sweep the arms in a wide arc to the hips, squeezing the shoulder blades, then return slowly.',
          es: 'Eleva un poco el pecho y lleva los brazos en un arco amplio hasta las caderas, juntando las escápulas; vuelve despacio.',
          eu: 'Altxatu bularra pixka bat eta eraman besoak arku zabal batean aldaketaraino, omoplatoak elkartuz; itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the head.',
          es: 'Levantar la cabeza.',
          eu: 'Burua altxatzea.',
        },
        {
          en: 'Letting the arms drop to the floor.',
          es: 'Dejar que los brazos toquen el suelo.',
          eu: 'Besoak lurrera erortzen uztea.',
        },
      ],
    },
    muscles: { 'upper-back': 2, 'rear-delts': 2, 'lower-back': 1, 'rotator-cuff': 1 },
    sports: ['swimming', 'climbing', 'rowing', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'squat-jump',
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Squat jump', es: 'Sentadilla con salto', eu: 'Jauzizko squata' },
    description: {
      en: 'Bend into a squat, jump as high as you can, land softly and stand still before the next jump.',
      es: 'Baja a una sentadilla, salta lo más alto posible, cae suave y quédate quieto antes del siguiente salto.',
      eu: 'Jaitsi squatera, egin jauzi ahalik eta gorena, lurreratu leun eta egon geldi hurrengo jauziaren aurretik.',
    },
    benefits: {
      en: 'Trains the legs to push fast and raises the heart rate with no equipment.',
      es: 'Entrena las piernas para empujar rápido y sube el pulso sin material.',
      eu: 'Hankak azkar bultzatzeko lantzen ditu eta pultsua igotzen du materialik gabe.',
    },
    risks: {
      en: 'The landings load the knees and ankles; do normal squats if they already hurt, and stop when you land heavily.',
      es: 'Las caídas cargan rodillas y tobillos; haz sentadillas normales si ya te duelen y para cuando caigas pesado.',
      eu: 'Lurreratzeek belaunak eta orkatilak kargatzen dituzte; egin squat arruntak lehendik min badute, eta gelditu astun lurreratzen zarenean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet shoulder-width apart.',
          es: 'De pie, con los pies a la anchura de los hombros.',
          eu: 'Zutik, oinak sorbalden zabaleran.',
        },
        {
          en: 'Squat to thigh level with the arms swinging back, and jump up at once as they swing forward.',
          es: 'Baja hasta que los muslos queden paralelos al suelo llevando los brazos atrás, y salta enseguida lanzándolos hacia delante.',
          eu: 'Jaitsi izterrak lurrarekiko paralelo egon arte besoak atzera eramanez, eta egin berehala jauzi besoak aurrera botaz.',
        },
        {
          en: 'Land softly, from the ball of the foot to the heel, with the hips back and the knees bent.',
          es: 'Cae suave, de la parte delantera del pie al talón, con la cadera atrás y las rodillas dobladas.',
          eu: 'Lurreratu leun, oinaren aurrealdetik orpora, aldakak atzean eta belaunak tolestuta.',
        },
        {
          en: 'Hold the landing for a moment, stand up and only then jump again.',
          es: 'Aguanta la caída un momento, ponte de pie y solo entonces vuelve a saltar.',
          eu: 'Eutsi lurreratzeari une batez, zutitu eta orduan bakarrik egin berriro jauzi.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs.',
          es: 'Caer con las piernas rígidas.',
          eu: 'Hankak zurrun lurreratzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'In a circuit, chain the jumps as long as every landing is quiet.',
          es: 'En un circuito, encadena los saltos siempre que todas las caídas sean silenciosas.',
          eu: 'Zirkuitu batean, lotu jauziak lurreratze guztiak isilak badira.',
        },
        {
          en: 'To make it harder, hold the bottom for 2-3 s before you jump.',
          es: 'Para hacerlo más difícil, aguanta abajo 2-3 s antes de saltar.',
          eu: 'Zailagoa egiteko, eutsi behean 2-3 s jauzi egin aurretik.',
        },
        {
          en: 'Once you land well every time, hold a light dumbbell in each hand with the arms still at your sides. If you jump much lower, use less weight.',
          es: 'Cuando caigas bien siempre, lleva una mancuerna ligera en cada mano, con los brazos quietos a los lados. Si saltas mucho menos, baja el peso.',
          eu: 'Beti ondo lurreratzen zarenean, eraman mankuerna arin bat esku bakoitzean, besoak alboetan geldi. Askoz gutxiago jauzi egiten baduzu, jaitsi pisua.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 2 },
    sports: ['basketball', 'football', 'skiing', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'cossack-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    perSide: true,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    level: 2,
    name: { en: 'Cossack squat', es: 'Sentadilla cosaca', eu: 'Squat kosakoa' },
    description: {
      en: 'Shift your weight sideways into a deep squat on one leg while the other leg stays straight.',
      es: 'Desplaza el peso hacia un lado en una sentadilla profunda sobre una pierna mientras la otra queda estirada.',
      eu: 'Eraman pisua alde batera hanka baten gaineko squat sakonean, bestea luzatuta duzula.',
    },
    benefits: {
      en: 'Strengthens and loosens the hips and inner thighs at the same time.',
      es: 'Fortalece y suelta a la vez las caderas y la cara interna de los muslos.',
      eu: 'Aldakak eta izterren barrualdea aldi berean indartzen eta askatzen ditu.',
    },
    risks: {
      en: 'Low risk. Hold a support and go down little by little if the inner thigh feels tight.',
      es: 'Riesgo bajo. Agárrate a un apoyo y baja poco a poco si notas tirante la cara interna del muslo.',
      eu: 'Arrisku txikia. Heldu euskarri bati eta jaitsi pixkanaka izterren barrualdea tenkatuta badago.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet wide and the toes slightly out.',
          es: 'De pie con los pies muy separados y las puntas ligeramente hacia fuera.',
          eu: 'Zutik, oinak oso zabal eta behatz-puntak pixka bat kanporantz.',
        },
        {
          en: 'Shift to one side and sit back and down on that leg, keeping the other leg straight with the toes up, then push back to the middle and switch.',
          es: 'Carga el peso en un lado y baja sentándote sobre esa pierna, con la otra estirada y la punta hacia arriba; vuelve al centro y cambia.',
          eu: 'Eraman pisua alde batera eta jaitsi hanka horren gainera, bestea luzatuta eta haren behatz-puntak gorantz; bultzatu erdira itzultzeko eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the heel of the bent leg.',
          es: 'Levantar el talón de la pierna doblada.',
          eu: 'Tolestutako hankaren orpoa altxatzea.',
        },
        {
          en: 'Rounding the back to get lower.',
          es: 'Redondear la espalda para bajar más.',
          eu: 'Bizkarra biribiltzea gehiago jaisteko.',
        },
      ],
      options: [
        {
          en: 'Once you go deep with control, hold a light dumbbell at the chest.',
          es: 'Cuando bajes mucho con control, sujeta una mancuerna ligera junto al pecho.',
          eu: 'Kontrolarekin sakon jaisten zarenean, eutsi mankuerna arin bati bularraren kontra.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, adductors: 3 },
    sports: ['martial-arts', 'football', 'skiing', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'sliding-leg-curl',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 2,
    name: {
      en: 'Sliding leg curl',
      es: 'Curl femoral con toallas',
      eu: 'Hankako curl-a irristatuz',
    },
    description: {
      en: 'Lying with the hips up and the heels on towels, slide the feet out and pull them back in.',
      es: 'Tumbado con la cadera en alto y los talones sobre toallas, desliza los pies hacia fuera y vuelve a acercarlos.',
      eu: 'Etzanda, aldakak goian eta orpoak eskuoihalen gainean, irristatu oinak aurrera eta ekarri berriro.',
    },
    benefits: {
      en: 'Trains the back of the thighs hard at home with only two towels on a smooth floor.',
      es: 'Trabaja a fondo la parte trasera del muslo en casa con solo dos toallas y un suelo liso.',
      eu: 'Izterren atzealdea gogor lantzen du etxean, bi eskuoihalekin eta zoru leun batekin.',
    },
    risks: {
      en: 'Low risk. Cramps are common at first; rest and shorten the slide if one starts.',
      es: 'Riesgo bajo. Los calambres son habituales al principio; descansa y acorta el recorrido si empiezan.',
      eu: 'Arrisku txikia. Karranpak ohikoak dira hasieran; hartu atseden eta laburtu ibilbidea hasten badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the heels on towels on a smooth floor and lift the hips into a bridge.',
          es: 'Túmbate boca arriba con los talones sobre toallas en un suelo liso y eleva la cadera en puente.',
          eu: 'Etzan ahoz gora, orpoak eskuoihalen gainean zoru leun batean, eta altxatu aldakak zubian.',
        },
        {
          en: 'Slide the feet away slowly with the hips high, then curl the heels back toward the glutes.',
          es: 'Desliza los pies hacia fuera despacio con la cadera alta y flexiona las rodillas llevando los talones hacia los glúteos.',
          eu: 'Irristatu oinak aurrera poliki aldakak goian dituzula, eta tolestu belaunak orpoak gluteoetarantz ekartzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop on the way back.',
          es: 'Dejar caer la cadera al volver.',
          eu: 'Itzultzean aldakak erortzen uztea.',
        },
      ],
      options: [
        {
          en: 'If it is too hard, only slide out and start again from the bridge.',
          es: 'Si cuesta demasiado, haz solo la ida y vuelve a empezar desde el puente.',
          eu: 'Zailegia bada, egin joanekoa bakarrik eta hasi berriro zubitik.',
        },
      ],
    },
    muscles: { hamstrings: 3, glutes: 2, abs: 1 },
    sports: ['running', 'football', 'basketball', 'skiing'],
  },
  {
    id: 'hamstring-walkout',
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Hamstring walkout',
      es: 'Caminata de isquios',
      eu: 'Zubia orpoekin urratsak eginez',
    },
    description: {
      en: 'From a hip bridge on the floor, walk the feet out and back in small steps.',
      es: 'Desde un puente en el suelo, aleja y acerca los pies con pasos cortos.',
      eu: 'Lurreko zubi batetik, urrundu eta hurbildu oinak urrats laburretan.',
    },
    benefits: {
      en: 'Trains the back of the thighs and the glutes with no equipment.',
      es: 'Entrena la parte trasera del muslo y los glúteos sin material.',
      eu: 'Izterren atzealdea eta gluteoak materialik gabe lantzen ditu.',
    },
    risks: {
      en: 'Low risk. Cramps are common at first; take shorter walks if one starts.',
      es: 'Riesgo bajo. Los calambres son habituales al principio; aléjate menos si empiezan.',
      eu: 'Arrisku txikia. Karranpak ohikoak dira hasieran; urrundu gutxiago hasten badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the knees bent and lift the hips into a bridge.',
          es: 'Túmbate boca arriba con las rodillas flexionadas y eleva la cadera en puente.',
          eu: 'Etzan ahoz gora belaunak tolestuta eta altxatu aldakak zubian.',
        },
        {
          en: 'Walk the heels forward in small steps until the legs are nearly straight, then walk them back without dropping the hips.',
          es: 'Camina con los talones hacia delante con pasos cortos hasta casi estirar las piernas y vuelve sin bajar la cadera.',
          eu: 'Eman urrats laburrak orpoekin aurrera, hankak ia luzatu arte, eta itzuli aldakak jaitsi gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag as the feet move away.',
          es: 'Hundir la cadera al alejar los pies.',
          eu: 'Oinak urrundu ahala aldakak hondoratzea.',
        },
        {
          en: 'Arching the lower back.',
          es: 'Arquear la zona lumbar.',
          eu: 'Gerrialdea arkuatzea.',
        },
      ],
    },
    muscles: { hamstrings: 3, glutes: 2, 'lower-back': 1 },
    sports: ['running', 'football', 'skiing', 'rowing', 'cycling'],
  },
  {
    id: 'single-leg-calf-raise',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    perSide: true,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Single-leg calf raise',
      es: 'Elevación de talón a una pierna',
      eu: 'Orpo-igoera hanka bakarrean',
    },
    description: {
      en: 'Stand on one foot and rise onto the toes, better from the edge of a step.',
      es: 'Sobre un pie, ponte de puntillas, mejor desde el borde de un escalón.',
      eu: 'Oin baten gainean, igo behatz-puntetan, hobe maila baten ertzetik.',
    },
    benefits: {
      en: 'All your weight goes on one calf, so it is hard without equipment and useful for running and jumping.',
      es: 'Todo tu peso recae en un gemelo, así que exige sin material y es útil para correr y saltar.',
      eu: 'Zure pisu guztia biki bakarrean dago; beraz, materialik gabe ere gogorra da, eta korrika eta jauzi egiteko erabilgarria.',
    },
    risks: {
      en: 'Low risk. Calves get very sore at first, so build up the reps slowly.',
      es: 'Riesgo bajo. Los gemelos se resienten mucho al principio; sube las repeticiones poco a poco.',
      eu: 'Arrisku txikia. Bikiak asko mintzen dira hasieran; igo errepikapenak pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one foot, holding a wall for balance.',
          es: 'De pie sobre un pie, apóyate en una pared para el equilibrio.',
          eu: 'Zutik oin baten gainean, jarri eskua horman orekari eusteko.',
        },
        {
          en: 'Rise as high as you can, pause at the top and lower the heel slowly, below the step if you use one.',
          es: 'Sube lo más alto que puedas, haz una pausa arriba y baja el talón despacio, por debajo del escalón si usas uno.',
          eu: 'Igo ahal duzun gorena, egin pausa goian eta jaitsi orpoa poliki, mailaren azpitik baten gainean bazaude.',
        },
      ],
      mistakes: [
        {
          en: 'Bouncing.',
          es: 'Rebotar.',
          eu: 'Errebote egitea.',
        },
        {
          en: 'Rolling onto the outside of the foot.',
          es: 'Volcar el pie hacia fuera.',
          eu: 'Oina kanporantz iraultzea.',
        },
      ],
      options: [
        {
          en: 'Once it is easy, hold a dumbbell on the side of the working leg and keep the other hand on the wall.',
          es: 'Cuando te resulte fácil, lleva una mancuerna en el lado de la pierna que trabaja y deja la otra mano en la pared.',
          eu: 'Erraza egiten zaizunean, eutsi mankuerna bati lan egiten duen hankaren aldean, eta utzi beste eskua horman.',
        },
      ],
    },
    muscles: { calves: 4, ankles: 1 },
    sports: ['running', 'basketball', 'hiking', 'football', 'tennis', 'padel'],
  },
  {
    id: 'tibialis-raise',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['wall'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Tibialis raise', es: 'Elevación de tibial', eu: 'Oin-punten igoera horman' },
    description: {
      en: 'Lean your back on a wall with the feet forward and lift the toes toward the shins.',
      es: 'Apoya la espalda en una pared con los pies adelantados y eleva las puntas hacia las espinillas.',
      eu: 'Jarri bizkarra hormaren kontra, oinak aurreraxeago, eta altxatu oin-puntak bernahezurretarantz.',
    },
    benefits: {
      en: 'Strengthens the muscle at the front of the shin, which controls the ankle and softens each landing when you run.',
      es: 'Fortalece el músculo de la parte delantera de la espinilla, que controla el tobillo y suaviza cada apoyo al correr.',
      eu: 'Bernaren aurreko giharra indartzen du, orkatila kontrolatzen eta korrika egitean lurreratzea moteltzen laguntzen duena.',
    },
    risks: {
      en: 'Very low risk. It tires quickly; stop if the front of the shin hurts sharply.',
      es: 'Riesgo muy bajo. Se cansa rápido; para si notas un dolor fuerte en la espinilla.',
      eu: 'Arrisku oso txikia. Azkar nekatzen da; gelditu bernaren aurrealdean min zorrotza sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lean on a wall with the legs straight and the feet about a step in front of you.',
          es: 'Apóyate en una pared con las piernas estiradas y los pies a un paso por delante.',
          eu: 'Jarri bizkarra horman, hankak luzatuta eta oinak urrats bat aurrerago.',
        },
        {
          en: 'Keep the heels on the floor, raise the toes as high as you can, pause and lower slowly.',
          es: 'Con los talones en el suelo, sube las puntas lo más alto posible, haz una pausa y baja despacio.',
          eu: 'Orpoak lurretik altxatu gabe, igo oin-puntak ahal duzun gorena, egin pausa eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the knees.',
          es: 'Doblar las rodillas.',
          eu: 'Belaunak tolestea.',
        },
        {
          en: 'Pushing the hips off the wall to help.',
          es: 'Separar la cadera de la pared para ayudarte.',
          eu: 'Aldakak hormatik bereiztea laguntzeko.',
        },
      ],
      options: [
        {
          en: 'Step closer to the wall to make it easier.',
          es: 'Acerca los pies a la pared para hacerlo más fácil.',
          eu: 'Hurbildu oinak hormara errazteko.',
        },
      ],
    },
    muscles: { ankles: 3 },
    sports: ['running', 'hiking', 'football'],
  },
  {
    id: 'hindu-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 2,
    name: { en: 'Hindu push-up', es: 'Flexión hindú', eu: 'Flexio hindua' },
    description: {
      en: 'From an upside-down V, swoop the chest down and forward and finish looking up; then go back.',
      es: 'Desde una V invertida, baja el pecho hacia delante a ras de suelo y termina mirando arriba; después vuelve.',
      eu: 'Alderantzizko V-tik, eraman bularra behera eta aurrera lurraren arrasetik eta amaitu gora begira; gero itzuli.',
    },
    benefits: {
      en: 'Strengthens the chest, shoulders and triceps while it loosens the shoulders and back.',
      es: 'Fortalece pecho, hombros y tríceps mientras suelta los hombros y la espalda.',
      eu: 'Bularra, sorbaldak eta trizepsa indartzen ditu, sorbaldak eta bizkarra askatzen dituen bitartean.',
    },
    risks: {
      en: 'Low risk. Lift the chest less at the end if the lower back pinches.',
      es: 'Riesgo bajo. Sube menos el pecho al final si notas un pinchazo en la zona lumbar.',
      eu: 'Arrisku txikia. Igo gutxiago bularra amaieran gerrialdean ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Start with the hands and feet on the floor and the hips high.',
          es: 'Empieza con manos y pies en el suelo y la cadera alta.',
          eu: 'Hasi eskuak eta oinak lurrean eta aldakak goian.',
        },
        {
          en: 'Bend the elbows and move the chest down and forward, close to the floor, as if passing under a low bar.',
          es: 'Dobla los codos y lleva el pecho abajo y adelante, cerca del suelo, como si pasaras por debajo de una barra.',
          eu: 'Tolestu ukondoak eta eraman bularra behera eta aurrera, lurretik gertu, barra baxu baten azpitik pasatuko bazina bezala.',
        },
        {
          en: 'Straighten the arms and lift the chest with the hips low.',
          es: 'Estira los brazos y sube el pecho con la cadera baja.',
          eu: 'Luzatu besoak eta igo bularra aldakak behean dituzula.',
        },
        {
          en: 'Go back the same way, or simply push the hips up.',
          es: 'Vuelve por el mismo camino o simplemente sube la cadera.',
          eu: 'Itzuli bide beretik, edo igo aldakak besterik gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Rushing.',
          es: 'Ir con prisa.',
          eu: 'Presaka ibiltzea.',
        },
        {
          en: 'Letting the elbows open wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
      ],
    },
    muscles: { chest: 3, 'front-delts': 3, triceps: 2, abs: 1 },
    sports: ['martial-arts', 'yoga', 'climbing'],
  },
  {
    id: 'bodyweight-triceps-extension',
    category: 'arms',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['wall'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Bodyweight triceps extension',
      es: 'Extensión de tríceps con el peso corporal',
      eu: 'Trizeps luzapena horman',
    },
    description: {
      en: 'Leaning on a wall, bend the elbows so the head goes toward it, then straighten the arms.',
      es: 'Apoyado en una pared, dobla los codos para acercar la cabeza y estira los brazos.',
      eu: 'Horman bermatuta, tolestu ukondoak burua hurbiltzeko eta luzatu besoak.',
    },
    benefits: {
      en: 'Trains the triceps with no equipment. The more you lean, the harder it gets.',
      es: 'Entrena el tríceps sin material. Cuanto más te inclinas, más cuesta.',
      eu: 'Trizepsa materialik gabe lantzen du. Zenbat eta gehiago makurtu, orduan eta gehiago kostatzen da.',
    },
    risks: {
      en: 'Low risk. Stand closer to the wall if the elbows ache.',
      es: 'Riesgo bajo. Acércate a la pared si te molestan los codos.',
      eu: 'Arrisku txikia. Hurbildu hormara ukondoek gogaitzen bazaituzte.',
    },
    instructions: {
      steps: [
        {
          en: 'Face a wall, place the hands on it at forehead height and step back so that you lean in a straight line.',
          es: 'Frente a una pared, apoya las manos a la altura de la frente y da un paso atrás para quedar inclinado en línea recta.',
          eu: 'Hormari begira, jarri eskuak bekokiaren parean eta eman urrats bat atzera, lerro zuzenean makurtuta gelditzeko.',
        },
        {
          en: 'Bend the elbows slowly until the forearms come close to the wall and the head moves toward it, then push until the arms are straight.',
          es: 'Dobla los codos despacio hasta que los antebrazos se acerquen a la pared y la cabeza avance hacia ella, y empuja hasta estirar los brazos.',
          eu: 'Tolestu ukondoak poliki besaurreak hormara hurbildu eta burua harantz joan arte, eta bultzatu besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows open out to the sides.',
          es: 'Abrir los codos hacia los lados.',
          eu: 'Ukondoak alboetara irekitzea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
    },
    muscles: { triceps: 3, abs: 1 },
    sports: ['climbing', 'martial-arts', 'swimming'],
  },
  {
    id: 'dumbbell-front-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['dumbbell'],
    pattern: 'squat',
    level: 2,
    name: {
      en: 'Dumbbell front squat',
      es: 'Sentadilla frontal con mancuernas',
      eu: 'Aurreko squata mankuernekin',
    },
    description: {
      en: 'Squat with a dumbbell resting on each shoulder.',
      es: 'Sentadilla con una mancuerna apoyada en cada hombro.',
      eu: 'Squata sorbalda bakoitzean mankuerna bat jarrita.',
    },
    benefits: {
      en: 'Works the legs, and the weight in front teaches you to stay upright. No barbell needed.',
      es: 'Trabaja las piernas, y el peso delante te enseña a mantenerte erguido. No hace falta barra.',
      eu: 'Hankak lantzen ditu, eta aurreko pisuak zuzen egoten irakasten dizu. Ez da barrarik behar.',
    },
    risks: {
      en: 'Low risk. The upper back tires before the legs, so choose the weight for it.',
      es: 'Riesgo bajo. La espalda alta se cansa antes que las piernas; elige el peso pensando en ella.',
      eu: 'Arrisku txikia. Goiko bizkarra hankak baino lehen nekatzen da; aukeratu pisua haren arabera.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the dumbbells on the shoulders with the elbows forward and the palms facing each other. Feet at shoulder width.',
          es: 'Apoya las mancuernas en los hombros con los codos al frente y las palmas enfrentadas. Pies al ancho de los hombros.',
          eu: 'Jarri mankuernak sorbaldetan, ukondoak aurrera eta esku-ahurrak elkarri begira. Oinak sorbalden zabaleran.',
        },
        {
          en: 'Tighten the belly, squat with the chest tall and the knees over the toes, then push up through the whole foot.',
          es: 'Aprieta el abdomen, baja con el pecho alto y las rodillas sobre los pies, y empuja con todo el pie.',
          eu: 'Estutu sabela, jaitsi bularra goian eta belaunak oinen gainean, eta bultzatu oin osoarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbows drop.',
          es: 'Dejar caer los codos.',
          eu: 'Ukondoak erortzen uztea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Lifting the heels.',
          es: 'Levantar los talones.',
          eu: 'Orpoak altxatzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, abs: 2, 'upper-back': 1 },
    sports: ['skiing', 'football', 'martial-arts', 'rowing', 'cycling', 'basketball'],
  },
  {
    id: 'dumbbell-sumo-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Dumbbell sumo squat',
      es: 'Sentadilla sumo con mancuerna',
      eu: 'Sumo squata mankuernarekin',
    },
    description: {
      en: 'Squat with the feet wide apart, holding one dumbbell between the legs.',
      es: 'Sentadilla con los pies muy separados, sujetando una mancuerna entre las piernas.',
      eu: 'Squata oinak oso bereizita, mankuerna bat hanken artean duzula.',
    },
    benefits: {
      en: 'With the feet wide, the glutes and inner thighs work more, and the weight is easy to hold.',
      es: 'Con los pies separados trabajan más los glúteos y la cara interna del muslo, y el peso es fácil de sujetar.',
      eu: 'Oinak bereizita, gluteoek eta izterren barrualdeak gehiago lan egiten dute, eta pisuari erraz eusten zaio.',
    },
    risks: {
      en: 'Low risk. Bring the feet a little closer if the hips pinch.',
      es: 'Riesgo bajo. Junta un poco los pies si notas un pinchazo en la cadera.',
      eu: 'Arrisku txikia. Hurbildu oinak pixka bat aldakan ziztada sentitzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet wide and the toes turned out, holding one dumbbell with both hands in front of you.',
          es: 'De pie con los pies muy separados y las puntas hacia fuera, sujeta una mancuerna con las dos manos delante.',
          eu: 'Zutik, oinak oso bereizita eta behatz-puntak kanpora, eutsi mankuerna bati bi eskuekin aurrean.',
        },
        {
          en: 'Lower the hips straight down with the chest tall, pushing the knees out over the toes, then stand up squeezing the glutes.',
          es: 'Baja recto con el pecho alto, llevando las rodillas hacia fuera sobre los pies, y sube apretando los glúteos.',
          eu: 'Jaitsi zuzen bularra goian, belaunak kanpora oinen gainera eramanez, eta igo gluteoak estutuz.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Leaning forward to reach the floor with the weight.',
          es: 'Inclinarse para tocar el suelo con el peso.',
          eu: 'Makurtzea pisuarekin lurra ukitzeko.',
        },
      ],
    },
    muscles: { glutes: 3, quads: 3, adductors: 3 },
    sports: ['martial-arts', 'football', 'skiing'],
  },
  {
    id: 'single-arm-floor-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'h-push',
    level: 2,
    name: {
      en: 'Single-arm floor press',
      es: 'Press de suelo a un brazo',
      eu: 'Lurreko press-a beso batekin',
    },
    description: {
      en: 'Lying on the floor, press one dumbbell up while the other arm rests.',
      es: 'Tumbado en el suelo, empuja una mancuerna hacia arriba mientras el otro brazo descansa.',
      eu: 'Lurrean etzanda, bultzatu mankuerna bat gora, beste besoa geldi duzula.',
    },
    benefits: {
      en: 'Trains the chest and triceps one side at a time, while the waist keeps you from rolling over.',
      es: 'Entrena pecho y tríceps de un lado cada vez, mientras la cintura evita que te vuelques.',
      eu: 'Bularra eta trizepsa alde banaka lantzen ditu, gerriak iraultzea eragozten dizun bitartean.',
    },
    risks: {
      en: 'Low risk. Bring the dumbbell up and put it down with both hands.',
      es: 'Riesgo bajo. Coloca y deja la mancuerna con las dos manos.',
      eu: 'Arrisku txikia. Jarri eta utzi mankuerna bi eskuekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with the knees bent and one dumbbell at the chest.',
          es: 'Túmbate boca arriba con las rodillas flexionadas y una mancuerna junto al pecho.',
          eu: 'Etzan ahoz gora belaunak tolestuta eta mankuerna bularraren ondoan.',
        },
        {
          en: 'Press it straight up while keeping the hips and shoulders square, lower until the upper arm touches the floor, then switch sides.',
          es: 'Empújala hacia arriba sin girar caderas ni hombros, baja hasta que el brazo toque el suelo y cambia de lado.',
          eu: 'Bultzatu gora aldakak eta sorbaldak biratu gabe, jaitsi goiko besoak lurra ukitu arte eta aldatu aldez.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the wrist drift away from above the elbow.',
          es: 'Sacar la muñeca de encima del codo.',
          eu: 'Eskumuturra ukondoaren gainetik ateratzea.',
        },
        {
          en: 'Rolling toward the weight.',
          es: 'Girar el cuerpo hacia el peso.',
          eu: 'Gorputza pisurantz biratzea.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 3, 'front-delts': 2, obliques: 1 },
    sports: ['martial-arts', 'basketball', 'climbing'],
  },
  {
    id: 'staggered-dumbbell-romanian-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'hinge',
    level: 2,
    name: {
      en: 'Staggered-stance dumbbell Romanian deadlift',
      es: 'Peso muerto rumano con mancuernas en postura escalonada',
      eu: 'Pisu hil errumaniarra mankuernekin, oin bat atzerago',
    },
    description: {
      en: 'Lean forward from the hips with two dumbbells, with most of the weight on the front leg.',
      es: 'Inclínate desde la cadera con dos mancuernas, con casi todo el peso en la pierna de delante.',
      eu: 'Makurtu aldaketatik bi mankuernarekin, ia pisu guztia aurreko hankan duzula.',
    },
    benefits: {
      en: 'Trains each leg separately without the balance problems of the one-legged version.',
      es: 'Entrena cada pierna por separado sin los problemas de equilibrio de la versión a una pierna.',
      eu: 'Hanka bakoitza bereizita lantzen du, hanka bakarreko bertsioaren oreka-arazorik gabe.',
    },
    risks: {
      en: 'Low risk. Start light: one leg does nearly all the work.',
      es: 'Riesgo bajo. Empieza con poco peso: una pierna hace casi todo el trabajo.',
      eu: 'Arrisku txikia. Hasi pisu gutxirekin: hanka batek ia lan guztia egiten du.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with one foot half a step behind, the rear heel up and only the toe on the floor.',
          es: 'De pie con un pie medio paso atrás, con el talón trasero levantado y solo la punta en el suelo.',
          eu: 'Zutik, oin bat urrats erdi atzerago, orpoa altxatuta eta behatz-puntak bakarrik lurrean.',
        },
        {
          en: 'Push the hips back and lower the dumbbells along the front leg with a flat back, then drive the hips forward.',
          es: 'Lleva la cadera atrás y baja las mancuernas pegadas a la pierna delantera con la espalda recta; empuja la cadera adelante.',
          eu: 'Eraman aldakak atzera eta jaitsi mankuernak aurreko hankatik gertu, bizkarra zuzen; bultzatu aldakak aurrera igotzeko.',
        },
        {
          en: 'Finish all reps, then switch.',
          es: 'Termina las repeticiones y cambia.',
          eu: 'Amaitu errepikapenak eta aldatu aldez.',
        },
      ],
      mistakes: [
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
        {
          en: 'Putting too much weight on the back foot.',
          es: 'Cargar demasiado el pie de atrás.',
          eu: 'Atzeko oinean pisu gehiegi jartzea.',
        },
      ],
    },
    muscles: { hamstrings: 4, glutes: 3, 'lower-back': 1, forearms: 1 },
    sports: ['running', 'football', 'skiing'],
  },
  {
    id: 'pendlay-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['barbell'],
    pattern: 'h-pull',
    level: 2,
    name: { en: 'Pendlay row', es: 'Remo Pendlay', eu: 'Pendlay arrauna' },
    description: {
      en: 'With the trunk level with the floor, pull a barbell from the floor to the chest and put it back each time.',
      es: 'Con el tronco horizontal, tira de una barra desde el suelo hasta el pecho y vuelve a dejarla cada vez.',
      eu: 'Enborra horizontal duzula, ekarri barra bat lurretik bularrera eta utzi berriro aldiro.',
    },
    benefits: {
      en: 'Builds a strong back. Putting the bar down each time avoids cheating and gives the lower back a short rest.',
      es: 'Desarrolla una espalda fuerte. Dejar la barra cada vez evita hacer trampas y da un respiro a la zona lumbar.',
      eu: 'Bizkar indartsua lantzen du. Barra aldiro uzteak tranpa egitea saihesten du eta gerrialdeari atseden txiki bat ematen dio.',
    },
    risks: {
      en: 'Holding the trunk level is demanding for the lower back and the back of the thighs; choose a tilted row if you cannot keep the back flat.',
      es: 'Mantener el tronco horizontal exige a la zona lumbar y a la parte trasera del muslo; haz un remo menos inclinado si no puedes tener la espalda recta.',
      eu: 'Enborra horizontal mantentzeak gerrialdeari eta izterren atzealdeari asko eskatzen die; egin arraun zutagoa bizkarra zuzen eduki ezin baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand over the bar with the feet at hip width.',
          es: 'Colócate sobre la barra con los pies al ancho de la cadera.',
          eu: 'Jarri barraren gainean, oinak aldaken zabaleran.',
        },
        {
          en: 'Push the hips back until the trunk is level with the floor, keep the back flat and hold the bar just outside the knees.',
          es: 'Lleva la cadera atrás hasta que el tronco quede horizontal, con la espalda recta, y agarra la barra algo por fuera de las rodillas.',
          eu: 'Eraman aldakak atzera enborra horizontal egon arte, bizkarra zuzen, eta heldu barrari belaunen kanpoaldetik.',
        },
        {
          en: 'Pull it fast to the lower chest, lower it to the floor and set your back again before each rep.',
          es: 'Tira rápido hasta la parte baja del pecho, déjala en el suelo y recoloca la espalda antes de cada repetición.',
          eu: 'Ekarri azkar bularraren behealdera, utzi lurrean eta jarri berriro bizkarra zuzen errepikapen bakoitzaren aurretik.',
        },
      ],
      mistakes: [
        {
          en: 'Lifting the trunk to help.',
          es: 'Levantar el tronco para ayudarte.',
          eu: 'Enborra altxatzea laguntzeko.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { 'upper-back': 4, lats: 3, 'rear-delts': 2, biceps: 2, 'lower-back': 2 },
    sports: ['rowing', 'climbing', 'martial-arts'],
  },
  {
    id: 'renegade-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    perSide: true,
    equipment: ['dumbbell'],
    pattern: 'h-pull',
    warmupSets: false,
    level: 2,
    name: { en: 'Renegade row', es: 'Remo renegado', eu: 'Arrauna oholan' },
    description: {
      en: 'In a push-up position on two dumbbells, pull one to the ribs at a time.',
      es: 'En posición de flexión sobre dos mancuernas, tira de una cada vez hacia las costillas.',
      eu: 'Flexio-posizioan bi mankuernaren gainean, ekarri bat aldiko saihetsetara.',
    },
    benefits: {
      en: 'Trains the back while the belly works hard to stop the body from turning.',
      es: 'Entrena la espalda mientras el abdomen trabaja mucho para que el cuerpo no gire.',
      eu: 'Bizkarra lantzen du, sabelak gorputza bira ez dadin asko lan egiten duen bitartean.',
    },
    risks: {
      en: 'Low risk. Use hex dumbbells: round ones can roll under the hand.',
      es: 'Riesgo bajo. Usa mancuernas hexagonales: las redondas pueden rodar bajo la mano.',
      eu: 'Arrisku txikia. Erabili mankuerna hexagonalak: biribilak eskuaren azpian bira daitezke.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold a push-up position with straight arms on two dumbbells and the feet wide. Tighten the belly and glutes.',
          es: 'Mantén la posición de flexión con los brazos estirados sobre dos mancuernas y los pies separados. Aprieta abdomen y glúteos.',
          eu: 'Eutsi flexio-posizioari besoak luzatuta bi mankuernaren gainean eta oinak bereizita. Estutu sabela eta gluteoak.',
        },
        {
          en: 'Pull one dumbbell to the ribs while the other arm holds you up, lower it slowly and switch.',
          es: 'Lleva una mancuerna a las costillas mientras el otro brazo te sostiene, bájala despacio y cambia.',
          eu: 'Ekarri mankuerna bat saihetsetara beste besoak eusten zaituen bitartean, jaitsi poliki eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the hips to lift the weight.',
          es: 'Girar la cadera para subir el peso.',
          eu: 'Aldakak biratzea pisua igotzeko.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'Spread the feet more to make it easier.',
          es: 'Separa más los pies para hacerlo más fácil.',
          eu: 'Bereizi gehiago oinak errazteko.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 3, abs: 2, obliques: 2, biceps: 2, 'rear-delts': 1 },
    sports: ['climbing', 'martial-arts', 'rowing'],
  },
  {
    id: 'neutral-grip-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['cable'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Neutral-grip pulldown',
      es: 'Jalón con agarre neutro',
      eu: 'Lat tiraketa heldura neutroarekin',
    },
    description: {
      en: 'Seated at a high pulley, pull down a handle with the palms facing each other.',
      es: 'Sentado en una polea alta, tira hacia abajo de un agarre con las palmas enfrentadas.',
      eu: 'Polea altuan eserita, ekarri behera helduleku bat esku-ahurrak elkarri begira dituzula.',
    },
    benefits: {
      en: 'Trains the back like the wide pulldown, in a position many shoulders and wrists find more comfortable.',
      es: 'Entrena la espalda como el jalón ancho, en una postura más cómoda para muchos hombros y muñecas.',
      eu: 'Bizkarra tiraketa zabalak bezala lantzen du, sorbalda eta eskumutur askorentzat erosoagoa den jarreran.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the thighs under the pads and grab the parallel handle.',
          es: 'Siéntate con los muslos bajo los rodillos y agarra el asa paralela.',
          eu: 'Eseri izterrak euskarriaren azpian dituzula eta heldu helduleku paraleloari.',
        },
        {
          en: 'Pull it to the upper chest by driving the elbows down and back, then let it rise until the arms are long.',
          es: 'Llévala a la parte alta del pecho bajando los codos hacia atrás y deja subir hasta estirar los brazos.',
          eu: 'Eraman bularraren goialdera ukondoak behera eta atzera jaitsiz, eta utzi igotzen besoak luzatu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Rocking the body back to move more weight.',
          es: 'Echar el cuerpo atrás para mover más peso.',
          eu: 'Gorputza atzera botatzea pisu gehiago mugitzeko.',
        },
        {
          en: 'Stopping before the arms are straight.',
          es: 'No estirar del todo los brazos.',
          eu: 'Besoak guztiz ez luzatzea.',
        },
      ],
    },
    muscles: { lats: 4, biceps: 2, 'upper-back': 2 },
    sports: ['climbing', 'swimming', 'rowing'],
  },
  {
    id: 'push-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['barbell'],
    pattern: 'v-push',
    level: 2,
    name: { en: 'Push press', es: 'Push press', eu: 'Push press' },
    description: {
      en: 'Push a barbell overhead with the help of a small, quick push from the legs.',
      es: 'Empuja una barra sobre la cabeza con la ayuda de un impulso corto de las piernas.',
      eu: 'Bultzatu barra bat buruaren gainera hanken bultzada labur baten laguntzarekin.',
    },
    benefits: {
      en: 'Lets you push more weight overhead than with the arms alone, and trains legs and arms to work together.',
      es: 'Permite subir más peso que solo con los brazos y enseña a piernas y brazos a trabajar juntos.',
      eu: 'Besoekin bakarrik baino pisu gehiago igotzen uzten du, eta hankei eta besoei batera lan egiten irakasten die.',
    },
    risks: {
      en: 'Learn the strict overhead press first, and bend the knees slightly to catch the bar when it comes down.',
      es: 'Aprende antes el press militar y dobla un poco las rodillas para recibir la barra al bajar.',
      eu: 'Ikasi lehenik burutik gorako press-a, eta tolestu belaunak pixka bat barra jaistean hartzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar on the front of the shoulders with the feet at hip width.',
          es: 'Sujeta la barra en la parte delantera de los hombros con los pies al ancho de la cadera.',
          eu: 'Eutsi barrari sorbalden aurrealdean, oinak aldaken zabaleran.',
        },
        {
          en: 'Bend the knees a few centimeters with the trunk upright, then push up hard with the legs and carry on with the arms until they are straight.',
          es: 'Dobla las rodillas unos centímetros con el tronco recto, empuja fuerte con las piernas y sigue con los brazos hasta estirarlos.',
          eu: 'Tolestu belaunak zentimetro batzuk enborra zuzen, bultzatu gogor hankekin eta jarraitu besoekin luzatu arte.',
        },
        {
          en: 'Lower the bar to the shoulders and repeat.',
          es: 'Baja la barra a los hombros y repite.',
          eu: 'Jaitsi barra sorbaldetara eta errepikatu.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning forward in the dip.',
          es: 'Inclinarse hacia delante al doblar.',
          eu: 'Tolestean aurrera makurtzea.',
        },
        {
          en: 'Pressing before the legs have finished.',
          es: 'Empujar con los brazos antes de tiempo.',
          eu: 'Besoekin goizegi bultzatzea.',
        },
        {
          en: 'Arching the back.',
          es: 'Arquear la espalda.',
          eu: 'Bizkarra arkuatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 4, triceps: 3, 'side-delts': 2, quads: 1, glutes: 1 },
    sports: ['basketball', 'martial-arts', 'climbing'],
  },
  {
    id: 'skater-jump',
    category: 'cardio',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Skater jumps', es: 'Saltos de patinador', eu: 'Patinatzaile-jauziak' },
    description: {
      en: 'Leap side to side from one foot to the other, like a speed skater.',
      es: 'Salta de lado a lado de un pie al otro, como un patinador de velocidad.',
      eu: 'Egin jauzi alde batetik bestera, oin batetik bestera, abiadura-patinatzaile baten moduan.',
    },
    benefits: {
      en: 'Trains strong sideways pushes and balance while the heart rate goes up.',
      es: 'Entrena empujes laterales fuertes y equilibrio mientras sube el pulso.',
      eu: 'Alboko bultzada indartsuak eta oreka lantzen ditu pultsua igotzen den bitartean.',
    },
    risks: {
      en: 'Each landing is on one leg; begin with small leaps, or step from side to side.',
      es: 'Cada caída es sobre una pierna; empieza con saltos pequeños o da pasos de lado a lado.',
      eu: 'Lurreratze bakoitza hanka baten gainean da; hasi jauzi txikiekin edo eman urratsak alde batetik bestera.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg and bound sideways to land on the other, swinging the free leg behind you and the arms across.',
          es: 'Apóyate en una pierna y salta hacia un lado para caer en la otra, llevando la pierna libre detrás y los brazos cruzados.',
          eu: 'Zutik hanka baten gainean, egin jauzi albora eta lurreratu beste hankan, hanka librea atzetik pasatuz eta besoei eraginez.',
        },
        {
          en: 'Land softly with a bent knee, over the toes, and hold each landing for 2 s before the next leap.',
          es: 'Cae suave con la rodilla flexionada y alineada con el pie, y aguanta cada caída 2 s antes del siguiente salto.',
          eu: 'Lurreratu leun, belauna tolestuta eta oinarekin lerrokatuta, eta eutsi lurreratze bakoitzari 2 s hurrengo jauziaren aurretik.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the landing knee fall inward.',
          es: 'Meter hacia dentro la rodilla al caer.',
          eu: 'Lurreratzean belauna barrura erortzea.',
        },
      ],
      options: [
        {
          en: 'Once every landing is steady, or in a circuit, go straight into the next leap.',
          es: 'Cuando todas las caídas sean estables, o en un circuito, encadena los saltos.',
          eu: 'Lurreratze guztiak egonkorrak direnean, edo zirkuitu batean, lotu jauziak.',
        },
      ],
    },
    muscles: { glutes: 2, quads: 2, calves: 1, adductors: 1 },
    sports: ['skiing', 'football', 'basketball', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'shadow-boxing',
    category: 'cardio',
    metric: 'time',
    defaultValue: 60,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Shadow boxing', es: 'Boxeo de sombra', eu: 'Itzal-boxeoa' },
    description: {
      en: 'Throw punches and move on your feet against an imaginary opponent.',
      es: 'Lanza golpes y muévete sobre los pies contra un rival imaginario.',
      eu: 'Jo kolpeak airean eta mugitu oinak, aurkari bat aurrean bazenu bezala.',
    },
    benefits: {
      en: 'A fun, low-impact way to raise the heart rate that trains coordination and shoulder endurance.',
      es: 'Una forma divertida y de bajo impacto de subir las pulsaciones, que trabaja coordinación y resistencia de hombros.',
      eu: 'Pultsazioak igotzeko modu dibertigarria eta talka txikikoa; koordinazioa eta sorbalden erresistentzia lantzen ditu.',
    },
    risks: {
      en: 'Very low risk. Do not snap the elbows completely straight when you punch.',
      es: 'Riesgo muy bajo. No estires los codos de golpe al golpear.',
      eu: 'Arrisku oso txikia. Ez luzatu ukondoak kolpean ukabilkadak ematean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with one foot in front, the knees soft and the fists beside the chin.',
          es: 'Colócate con un pie delante, las rodillas algo dobladas y los puños junto a la barbilla.',
          eu: 'Jarri oin bat aurrean, belaunak pixka bat tolestuta eta ukabilak kokotsaren ondoan.',
        },
        {
          en: 'Throw light punches: straight ahead with either hand, or curved from the side.',
          es: 'Lanza golpes ligeros: rectos con cualquier mano o curvos desde un lado.',
          eu: 'Eman kolpe arinak: zuzenak edozein eskurekin, edo alboko kurbatuak.',
        },
        {
          en: 'Turn the hips with each punch and move with small steps.',
          es: 'Gira la cadera con cada golpe y muévete con pasos cortos.',
          eu: 'Biratu aldakak kolpe bakoitzarekin eta mugitu urrats laburrekin.',
        },
        {
          en: 'Bring the hand back to the chin every time and keep breathing.',
          es: 'Vuelve siempre con la mano a la barbilla y respira.',
          eu: 'Itzuli beti eskua kokotsera eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping the hands.',
          es: 'Bajar las manos.',
          eu: 'Eskuak jaistea.',
        },
        {
          en: 'Tensing the shoulders.',
          es: 'Tensar los hombros.',
          eu: 'Sorbaldak tenkatzea.',
        },
      ],
    },
    muscles: { 'front-delts': 2, abs: 1, obliques: 1, calves: 1 },
    sports: ['martial-arts', 'tennis', 'basketball'],
  },
  {
    id: 'incline-walk',
    category: 'cardio',
    metric: 'time',
    defaultValue: 1200,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Incline walk', es: 'Caminata en cuesta', eu: 'Aldapan gora ibiltzea' },
    description: {
      en: 'Walk briskly uphill or on a treadmill set to an incline.',
      es: 'Camina a buen ritmo cuesta arriba o en una cinta con inclinación.',
      eu: 'Ibili bizkor aldapan gora edo inklinazioa duen zinta batean.',
    },
    benefits: {
      en: 'Works the glutes and calves more than flat walking and keeps the impact on the joints low.',
      es: 'Trabaja glúteos y gemelos más que caminar en llano y mantiene bajo el impacto en las articulaciones.',
      eu: 'Gluteoak eta bikiak lauan ibiltzeak baino gehiago lantzen ditu, artikulazioetan talka txikia eraginez.',
    },
    risks: {
      en: 'Low risk. The calves and the Achilles tendon need time to adapt; raise the slope little by little.',
      es: 'Riesgo bajo. Los gemelos y el tendón de Aquiles necesitan tiempo para adaptarse; sube la pendiente poco a poco.',
      eu: 'Arrisku txikia. Bikiek eta Akilesen tendoiak denbora behar dute egokitzeko; igo malda pixkanaka.',
    },
    instructions: {
      steps: [
        {
          en: 'Set a slope you can hold for the whole time at a brisk pace.',
          es: 'Elige una pendiente que puedas mantener todo el tiempo a buen ritmo.',
          eu: 'Aukeratu denbora guztian erritmo bizian eutsi diezaiokezun aldapa.',
        },
        {
          en: 'Keep the trunk tall, take full steps and swing the arms rather than leaning on the handles.',
          es: 'Mantén el tronco erguido, da pasos completos y balancea los brazos sin apoyarte en las barras.',
          eu: 'Mantendu enborra zuzen, eman urrats osoak eta eragin besoei, barretan bermatu gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Holding on to the treadmill, which cancels much of the slope.',
          es: 'Agarrarse a la cinta, porque anula gran parte de la pendiente.',
          eu: 'Zintari heltzea, maldaren zati handi bat baliogabetzen baitu.',
        },
      ],
    },
    muscles: { glutes: 2, calves: 2, quads: 1, hamstrings: 1 },
    sports: ['hiking', 'running', 'skiing'],
  },
  {
    id: 'tandem-stance',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Tandem stance', es: 'Equilibrio en tándem', eu: 'Tandem oreka' },
    description: {
      en: 'Stand with one foot right in front of the other, heel to toe.',
      es: 'Mantente de pie con un pie justo delante del otro, talón con punta.',
      eu: 'Egon zutik oin bat bestearen aurre-aurrean, orpoa behatzen kontra.',
    },
    benefits: {
      en: 'A first step in balance training: a narrow base with both feet still on the floor.',
      es: 'Un primer paso para entrenar el equilibrio: una base estrecha con los dos pies en el suelo.',
      eu: 'Oreka lantzeko lehen urratsa: oinarri estua, bi oinak zoruan dituzula.',
    },
    risks: {
      en: 'Very low risk. Stand next to a wall or something you can grab.',
      es: 'Riesgo muy bajo. Ponte junto a una pared o algo a lo que agarrarte.',
      eu: 'Arrisku oso txikia. Jarri horma baten edo heltzeko moduko zerbaiten ondoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Place one heel against the toes of the other foot, share the weight between both and look at a fixed point.',
          es: 'Apoya un talón contra la punta del otro pie, reparte el peso entre los dos y mira a un punto fijo.',
          eu: 'Jarri orpo bat beste oinaren behatzen kontra, banatu pisua bien artean eta begiratu puntu finko bati.',
        },
        {
          en: 'Hold, then switch the front foot.',
          es: 'Aguanta y cambia el pie de delante.',
          eu: 'Eutsi eta aldatu aurreko oina.',
        },
      ],
      options: [
        {
          en: 'To make it harder, cross the arms or turn the head slowly.',
          es: 'Para hacerlo más difícil, cruza los brazos o gira la cabeza despacio.',
          eu: 'Zailtzeko, gurutzatu besoak edo biratu burua poliki.',
        },
      ],
    },
    muscles: { ankles: 0, calves: 0, glutes: 0 },
    sports: ['hiking', 'yoga'],
  },
  {
    id: 'single-leg-reach',
    perSide: true,
    category: 'mobility',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: {
      en: 'Single-leg reach',
      es: 'Alcance a una pierna',
      eu: 'Hanka bakarreko luzapena',
    },
    description: {
      en: 'Stand on one leg and reach the other foot forward and back without resting it on the floor.',
      es: 'Sobre una pierna, lleva el otro pie adelante y atrás sin apoyarlo en el suelo.',
      eu: 'Hanka baten gainean, eraman beste oina aurrera eta atzera zoruan jarri gabe.',
    },
    benefits: {
      en: 'Trains balance while you move, as when you walk on uneven ground.',
      es: 'Entrena el equilibrio en movimiento, como al andar por terreno irregular.',
      eu: 'Mugimenduan oreka lantzen du, lur irregularrean ibiltzean bezala.',
    },
    risks: {
      en: 'Very low risk. Stay near a support.',
      es: 'Riesgo muy bajo. Quédate cerca de un apoyo.',
      eu: 'Arrisku oso txikia. Egon euskarri baten ondoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Bend the standing knee a little and keep the whole foot on the floor.',
          es: 'Dobla un poco la rodilla de apoyo y mantén todo el pie en el suelo.',
          eu: 'Tolestu pixka bat euskarri-belauna eta mantendu oin osoa zoruan.',
        },
        {
          en: 'Reach the other foot forward just above the floor, come back to the center, then reach it behind you. That is one rep. Go slowly.',
          es: 'Lleva el otro pie adelante casi rozando el suelo, vuelve al centro y llévalo atrás. Eso es una repetición. Hazlo despacio.',
          eu: 'Eraman beste oina aurrera ia zorua ukituz, itzuli erdira eta eraman atzera. Hori errepikapen bat da. Egin poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the standing knee fall inward.',
          es: 'Meter hacia dentro la rodilla de apoyo.',
          eu: 'Euskarri-belauna barrura erortzea.',
        },
        {
          en: 'Reaching so far that you lose your balance.',
          es: 'Ir tan lejos que pierdes el equilibrio.',
          eu: 'Oreka galtzeko bezain urrun joatea.',
        },
      ],
    },
    muscles: { ankles: 0, glutes: 0, quads: 0 },
    sports: ['running', 'football', 'skiing', 'hiking'],
  },
  {
    id: 'hop-and-hold',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['bodyweight'],
    pattern: 'lunge',
    level: 2,
    name: {
      en: 'Hop and hold',
      es: 'Salto a una pierna con pausa',
      eu: 'Hanka bakarreko jauzia eta geldialdia',
    },
    description: {
      en: 'Hop forward on one leg and hold the landing still.',
      es: 'Salta hacia delante sobre una pierna y aguanta quieto la caída.',
      eu: 'Egin jauzi aurrera hanka baten gainean eta eutsi geldi lurreratzeari.',
    },
    benefits: {
      en: 'Teaches the leg to land softly and stop, which protects you in sports with jumps and turns.',
      es: 'Enseña a la pierna a caer suave y frenar, lo que te protege en deportes con saltos y giros.',
      eu: 'Hankari leun lurreratzen eta gelditzen irakasten dio, jauziak eta birak dituzten kiroletan babesten zaituena.',
    },
    risks: {
      en: 'One leg takes the whole landing: start with very short hops, and wait if you have a recent ankle sprain.',
      es: 'Una pierna recibe toda la caída: empieza con saltos muy cortos y espera si has tenido un esguince reciente.',
      eu: 'Hanka batek hartzen du lurreratze osoa: hasi oso jauzi laburrekin, eta itxaron duela gutxi orkatilako bihurrituren bat izan baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg, bend the knee and hop a short way forward.',
          es: 'Sobre una pierna, dobla la rodilla y salta un poco hacia delante.',
          eu: 'Hanka baten gainean, tolestu belauna eta egin jauzi labur bat aurrera.',
        },
        {
          en: 'Land softly on the same foot with the knee bent and over the toes, hold still for three seconds, then step back and repeat.',
          es: 'Cae suave sobre el mismo pie con la rodilla doblada y alineada con los dedos, aguanta tres segundos, vuelve atrás andando y repite.',
          eu: 'Lurreratu leunki oin beraren gainean, belauna tolestuta eta behatzekin lerrokatuta, eutsi hiru segundoz, itzuli oinez eta errepikatu.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with a stiff leg.',
          es: 'Caer con la pierna rígida.',
          eu: 'Hanka zurrun lurreratzea.',
        },
        {
          en: 'Letting the knee fall inward.',
          es: 'Meter la rodilla hacia dentro.',
          eu: 'Belauna barrura erortzea.',
        },
      ],
    },
    muscles: { calves: 2, quads: 2, glutes: 2, ankles: 1 },
    sports: ['basketball', 'football', 'running', 'skiing', 'surfing', 'tennis', 'padel'],
  },
  {
    id: 'broad-jump',
    category: 'legs',
    metric: 'reps',
    defaultValue: 4,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Broad jump', es: 'Salto horizontal', eu: 'Luzerako jauzia' },
    description: {
      en: 'Jump forward as far as you can land in control, with both feet together.',
      es: 'Salta hacia delante con los dos pies, tan lejos como puedas caer con control.',
      eu: 'Egin jauzi aurrera bi oinekin, kontrolpean lurreratzeko moduan ahalik eta urrunen.',
    },
    benefits: {
      en: 'Trains the hips and legs to push you forward, as in sprinting.',
      es: 'Entrena la cadera y las piernas para impulsarte hacia delante, como al esprintar.',
      eu: 'Aldakak eta hankak zu aurrera bultzatzeko lantzen ditu, esprintean bezala.',
    },
    risks: {
      en: 'Use a floor that is not slippery, and jump shorter if you cannot land still.',
      es: 'Usa un suelo que no resbale y salta menos si no puedes caer quieto.',
      eu: 'Erabili irristakorra ez den zorua, eta egin jauzi laburragoa geldi lurreratu ezin bazara.',
    },
    instructions: {
      steps: [
        {
          en: 'Swing the arms back as the hips sink, then throw them forward and push off both feet.',
          es: 'Lleva los brazos atrás mientras baja la cadera, lánzalos adelante y empuja con los dos pies.',
          eu: 'Eraman besoak atzera aldakak jaistean, bota aurrera eta bultzatu bi oinekin.',
        },
        {
          en: 'Land on the whole foot with the hips back and the knees bent, hold for a second and walk back.',
          es: 'Cae con todo el pie, la cadera atrás y las rodillas dobladas, aguanta un segundo y vuelve andando.',
          eu: 'Lurreratu oin osoarekin, aldakak atzean eta belaunak tolestuta, eutsi segundo batez eta itzuli oinez.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs.',
          es: 'Caer con las piernas rígidas.',
          eu: 'Hankak zurrun lurreratzea.',
        },
        {
          en: 'Falling forward.',
          es: 'Irse hacia delante.',
          eu: 'Aurrera erortzea.',
        },
      ],
    },
    muscles: { glutes: 2, quads: 2, hamstrings: 1, calves: 1 },
    sports: ['football', 'basketball', 'running', 'martial-arts'],
  },
  {
    id: 'fast-sit-to-stand',
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Fast sit-to-stand',
      es: 'Levantarse rápido del banco',
      eu: 'Bankutik azkar zutitu',
    },
    description: {
      en: 'Stand up from a bench or chair as fast as you can, then sit down slowly.',
      es: 'Levántate de un banco o una silla lo más rápido que puedas y siéntate despacio.',
      eu: 'Zutitu banku edo aulki batetik ahalik eta azkarren, eta eseri poliki.',
    },
    benefits: {
      en: 'Leg power with no impact, a safe way in for beginners and older adults.',
      es: 'Potencia de piernas sin impacto, una entrada segura para principiantes y personas mayores.',
      eu: 'Hanketako potentzia kolperik gabe, hasteko modu segurua hasiberrientzat eta adinekoentzat.',
    },
    risks: {
      en: 'Standing up fast can make you dizzy; pause at the top, and make sure the seat cannot slide.',
      es: 'Levantarse rápido puede marear; haz una pausa arriba y asegúrate de que el asiento no se mueva.',
      eu: 'Azkar zutitzeak zorabioa eman dezake; egin geldialdia goian eta ziurtatu aulkia ez dela mugitzen.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit near the front edge with the feet under the knees.',
          es: 'Siéntate cerca del borde con los pies bajo las rodillas.',
          eu: 'Eseri ertzetik gertu, oinak belaunen azpian.',
        },
        {
          en: 'Lean forward and drive up as fast as you can without leaving the floor, stand tall for a second, then sit down in about three seconds.',
          es: 'Inclínate y sube lo más rápido que puedas sin despegar los pies, quédate erguido un segundo y siéntate en unos tres segundos.',
          eu: 'Makurtu aurrera eta igo ahalik eta azkarren oinak zorutik altxatu gabe, egon zutik segundo batez eta eseri hiru segundo inguruan.',
        },
      ],
      mistakes: [
        {
          en: 'Dropping back onto the seat. The way down is slow.',
          es: 'Dejarse caer en el asiento. La bajada es lenta.',
          eu: 'Eserlekura erortzen uztea. Jaitsiera geldoa da.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, hamstrings: 1 },
    sports: ['hiking', 'cycling', 'skiing'],
  },
  {
    id: 'sprint',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 60,
    paceSecondsPerMeter: 0.2,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Sprint', es: 'Sprint', eu: 'Esprinta' },
    description: {
      en: 'Short, near-maximal runs on flat ground with full recovery.',
      es: 'Carreras cortas casi al máximo en llano, con recuperación completa.',
      eu: 'Lasterketa laburrak lauan, ia abiadura osoan, erabat atseden hartuta.',
    },
    benefits: {
      en: 'Makes you faster and trains the back of the thighs at the speeds team sports demand.',
      es: 'Te hace más rápido y entrena la parte trasera del muslo a las velocidades que piden los deportes de equipo.',
      eu: 'Azkarrago egiten zaitu eta izterren atzealdea talde-kirolek eskatzen dituzten abiaduretan lantzen du.',
    },
    risks: {
      en: 'The back of the thigh is easy to strain when you sprint cold or tired. Warm up well, start at about 80% of your speed for a few weeks and stop when you slow down.',
      es: 'Es fácil lesionarse la parte trasera del muslo si esprintas en frío o cansado. Calienta bien, empieza al 80 % de tu velocidad unas semanas y para cuando bajes el ritmo.',
      eu: 'Erraza da izterraren atzealdea lesionatzea hotzean edo nekatuta esprintatuz gero. Berotu ondo, hasi zure abiaduraren % 80an aste batzuetan eta gelditu moteltzen zarenean.',
    },
    instructions: {
      steps: [
        {
          en: 'Lean slightly forward and push the ground back with powerful steps, then rise tall as you speed up.',
          es: 'Inclínate un poco adelante y empuja el suelo hacia atrás con pasos potentes, y ve irguiéndote al coger velocidad.',
          eu: 'Makurtu pixka bat aurrera eta bultzatu lurra atzera urrats indartsuekin, eta zuzendu gorputza abiadura hartu ahala.',
        },
        {
          en: 'Drive the arms from the shoulders, slow down gradually and walk back until you have fully recovered.',
          es: 'Mueve los brazos desde los hombros, frena poco a poco y vuelve andando hasta recuperarte del todo.',
          eu: 'Mugitu besoak sorbaldetatik, moteldu pixkanaka eta itzuli oinez erabat indarberritu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Reaching far ahead with the foot.',
          es: 'Adelantar mucho el pie.',
          eu: 'Oina gehiegi aurreratzea.',
        },
        {
          en: 'Stopping suddenly at the end.',
          es: 'Frenar en seco al final.',
          eu: 'Amaieran kolpean gelditzea.',
        },
      ],
    },
    muscles: { hamstrings: 3, glutes: 3, quads: 2, calves: 2, 'hip-flexors': 2 },
    sports: ['running', 'football', 'basketball', 'tennis'],
  },
  {
    id: 'hill-sprint',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 40,
    paceSecondsPerMeter: 0.3,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Hill sprint', es: 'Sprint en cuesta', eu: 'Esprinta aldapan gora' },
    description: {
      en: 'Short, hard runs up a slope, walking back down to recover.',
      es: 'Carreras cortas y fuertes cuesta arriba, bajando andando para recuperar.',
      eu: 'Lasterketa labur eta gogorrak aldapan gora, oinez jaitsiz atseden hartzeko.',
    },
    benefits: {
      en: 'Builds leg power and speed with less impact and a lower top speed than sprinting on the flat.',
      es: 'Desarrolla potencia de piernas y velocidad con menos impacto y menos velocidad punta que en llano.',
      eu: 'Hanketako potentzia eta abiadura garatzen ditu, lauan baino talka eta abiadura maximo txikiagoarekin.',
    },
    risks: {
      en: 'Steep slopes load the calves and the Achilles tendon; start on a gentle hill and never run down at full speed.',
      es: 'Las cuestas empinadas cargan los gemelos y el tendón de Aquiles; empieza en una suave y nunca bajes corriendo a tope.',
      eu: 'Aldapa pikoek bikiak eta Akilesen tendoia kargatzen dituzte; hasi aldapa leun batean eta ez jaitsi inoiz abiadura osoan.',
    },
    instructions: {
      steps: [
        {
          en: 'Pick a slope with a firm surface.',
          es: 'Elige una cuesta de suelo firme.',
          eu: 'Aukeratu lur sendoko aldapa bat.',
        },
        {
          en: 'Lean into the hill from the ankles, lift the knees and push hard through the balls of the feet, driving the arms.',
          es: 'Inclínate hacia ella desde los tobillos, sube las rodillas y empuja fuerte con la parte delantera del pie, ayudándote con los brazos.',
          eu: 'Makurtu aldaparantz orkatiletatik, altxatu belaunak eta bultzatu gogor oinaren aurrealdearekin, besoei eraginez.',
        },
        {
          en: 'Walk down and rest until your breathing settles.',
          es: 'Baja andando y descansa hasta calmar la respiración.',
          eu: 'Jaitsi oinez eta hartu atseden arnasa baretu arte.',
        },
      ],
      mistakes: [
        {
          en: 'Bending at the waist.',
          es: 'Doblarse por la cintura.',
          eu: 'Gerritik tolestea.',
        },
        {
          en: 'Starting without a warm-up.',
          es: 'Empezar sin calentar.',
          eu: 'Berotu gabe hastea.',
        },
      ],
    },
    muscles: { glutes: 3, quads: 3, calves: 3, hamstrings: 2, 'hip-flexors': 2 },
    sports: ['running', 'football', 'hiking', 'cycling'],
  },
  {
    id: 'running-intervals',
    category: 'cardio',
    metric: 'time',
    defaultValue: 1200,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Running intervals', es: 'Series de carrera', eu: 'Korrika-tarteak' },
    description: {
      en: 'Alternate fast running with easy jogging, outdoors or on a treadmill.',
      es: 'Alterna carrera rápida con trote suave, al aire libre o en cinta.',
      eu: 'Txandakatu korrika azkarra eta trosta lasaia, kanpoan edo zintan.',
    },
    benefits: {
      en: 'Improves your fitness and running speed in less time than easy running alone.',
      es: 'Mejora tu forma física y tu velocidad en menos tiempo que solo con carrera suave.',
      eu: 'Zure egoera fisikoa eta abiadura hobetzen ditu korrika leuna bakarrik eginda baino denbora gutxiagoan.',
    },
    risks: {
      en: 'Harder on the calves and joints than easy running; do it once or twice a week, on top of a base of regular running.',
      es: 'Castiga más los gemelos y las articulaciones que el trote; hazlo una o dos veces por semana y con una base de carrera regular.',
      eu: 'Trostak baino gehiago kargatzen ditu bikiak eta artikulazioak; egin astean behin edo bitan, aldez aurretik ohiko korrika-oinarri batekin.',
    },
    instructions: {
      steps: [
        {
          en: 'Warm up with easy running.',
          es: 'Calienta trotando.',
          eu: 'Berotu trostan.',
        },
        {
          en: 'Run fast for 2 minutes at a pace you can repeat, then jog for 2 minutes.',
          es: 'Corre rápido 2 minutos a un ritmo que puedas repetir y trota otros 2.',
          eu: 'Egin korrika azkar 2 minutuz, errepikatzeko moduko erritmoan, eta gero trostan beste 2 minutuz.',
        },
        {
          en: 'Keep every fast stretch at the same pace and finish with a few easy minutes.',
          es: 'Mantén el mismo ritmo en todos los tramos rápidos y termina con unos minutos suaves.',
          eu: 'Eutsi erritmo berari tarte azkar guztietan eta amaitu minutu lasai batzuekin.',
        },
      ],
      mistakes: [
        {
          en: 'Running the first repeats too fast.',
          es: 'Correr las primeras series demasiado rápido.',
          eu: 'Lehen tarteak azkarregi egitea.',
        },
      ],
    },
    muscles: { quads: 2, calves: 2, hamstrings: 2, glutes: 2 },
    sports: ['running', 'football', 'basketball'],
  },
  {
    id: 'shuttle-run',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 40,
    paceSecondsPerMeter: 0.35,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 2,
    name: { en: 'Shuttle run', es: 'Carrera de ida y vuelta', eu: 'Joan-etorriko lasterketa' },
    description: {
      en: 'Run back and forth between two lines, turning as fast as you can control.',
      es: 'Corre de una línea a otra y vuelve, girando tan rápido como puedas controlar.',
      eu: 'Egin korrika marra batetik bestera eta itzuli, kontrola dezakezun bezain azkar biratuz.',
    },
    benefits: {
      en: 'Trains braking, turning and speeding up again, the moves that decide court and field sports.',
      es: 'Entrena frenar, girar y volver a acelerar, los gestos que deciden en pista y campo.',
      eu: 'Balaztatzea, biratzea eta berriro azeleratzea lantzen ditu, kantxako eta zelaiko kiroletan erabakigarriak.',
    },
    risks: {
      en: 'Sharp turns load the knees and ankles; use shoes with grip on a dry floor and turn slowly at first.',
      es: 'Los giros bruscos cargan rodillas y tobillos; usa calzado con agarre en suelo seco y gira despacio al principio.',
      eu: 'Biraketa zakarrek belaunak eta orkatilak kargatzen dituzte; erabili ondo heltzen den oinetakoa zoru lehorrean eta biratu poliki hasieran.',
    },
    instructions: {
      steps: [
        {
          en: 'Mark two lines 10 meters apart.',
          es: 'Marca dos líneas a 10 metros.',
          eu: 'Markatu bi marra 10 metrora.',
        },
        {
          en: 'Sprint to the far line, take short steps to brake, lower the hips and plant the outside foot, then push off and run back.',
          es: 'Esprinta hasta la otra línea, frena con pasos cortos, baja la cadera y apoya el pie exterior; empuja y vuelve corriendo.',
          eu: 'Egin esprinta beste marrara, balaztatu urrats laburrekin, jaitsi aldakak eta zapaldu kanpoko oinarekin; bultzatu eta itzuli korrika.',
        },
        {
          en: 'Turn on a different leg each time.',
          es: 'Cambia de pierna en cada giro.',
          eu: 'Aldatu hanka biraketa bakoitzean.',
        },
      ],
      mistakes: [
        {
          en: 'Braking with one long, stiff step.',
          es: 'Frenar con un solo paso largo y rígido.',
          eu: 'Urrats luze eta zurrun bakar batez balaztatzea.',
        },
        {
          en: 'Turning with the body upright.',
          es: 'Girar con el cuerpo erguido.',
          eu: 'Gorputza zutik duzula biratzea.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, hamstrings: 2, calves: 2, adductors: 1 },
    sports: ['basketball', 'football', 'tennis', 'padel'],
  },
  {
    id: 'lateral-shuffle',
    category: 'cardio',
    metric: 'time',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Lateral shuffle',
      es: 'Desplazamiento lateral',
      eu: 'Alboko desplazamendua',
    },
    description: {
      en: 'Quick side steps in a low stance, a few meters each way.',
      es: 'Pasos laterales rápidos en posición baja, unos metros a cada lado.',
      eu: 'Alboko urrats azkarrak jarrera baxuan, metro batzuk alde bakoitzera.',
    },
    benefits: {
      en: 'Builds the sideways speed and hip strength that running forward never trains.',
      es: 'Desarrolla la velocidad lateral y la fuerza de cadera que correr hacia delante no trabaja.',
      eu: 'Alboko abiadura eta aldakako indarra garatzen ditu, aurrera korrika egiteak lantzen ez dituenak.',
    },
    risks: {
      en: 'Low risk. Go only as fast as you can without crossing the feet.',
      es: 'Riesgo bajo. Ve solo tan rápido como puedas sin cruzar los pies.',
      eu: 'Arrisku txikia. Joan oinak gurutzatu gabe ahal duzun bezain azkar bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'Bend the knees, keep the hips low and the chest up.',
          es: 'Dobla las rodillas, cadera baja y pecho arriba.',
          eu: 'Tolestu belaunak, aldakak behean eta bularra gora.',
        },
        {
          en: 'Push off the trailing foot to step sideways, let it follow without crossing and stay at the same height.',
          es: 'Empuja con el pie de atrás para desplazarte de lado, deja que siga sin cruzarse y no subas ni bajes.',
          eu: 'Bultzatu atzeko oinarekin albora joateko, utzi jarraitzen gurutzatu gabe eta eutsi altuera berari.',
        },
        {
          en: 'Touch the end line and go back.',
          es: 'Toca la línea del final y vuelve.',
          eu: 'Ukitu amaierako marra eta itzuli.',
        },
      ],
      mistakes: [
        {
          en: 'Standing up tall as you tire.',
          es: 'Enderezarse al cansarse.',
          eu: 'Nekatzean zutitzea.',
        },
        {
          en: 'Bouncing up and down.',
          es: 'Botar arriba y abajo.',
          eu: 'Gora eta behera jauzika ibiltzea.',
        },
      ],
    },
    muscles: { glutes: 2, quads: 2, calves: 1, adductors: 1 },
    sports: ['basketball', 'tennis', 'football', 'skiing', 'padel'],
  },
  {
    id: 'a-skip',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 20,
    paceSecondsPerMeter: 0.6,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'A-skip', es: 'Skipping A con salto', eu: 'A skippinga jauziarekin' },
    description: {
      en: 'Skip forward lifting one knee at a time to hip height.',
      es: 'Avanza a saltitos subiendo una rodilla cada vez hasta la altura de la cadera.',
      eu: 'Joan aurrera jauzi txikiak eginez, belaun bat aldiro aldakaren alturara igoz.',
    },
    benefits: {
      en: 'Teaches the rhythm and posture of good running and warms up the legs for a sprint.',
      es: 'Enseña el ritmo y la postura de una buena carrera y calienta las piernas para esprintar.',
      eu: 'Korrika ondo egiteko erritmoa eta jarrera irakasten ditu, eta hankak esprinterako berotzen ditu.',
    },
    risks: {
      en: 'Low risk. March the same movement if the calves or shins complain.',
      es: 'Riesgo bajo. Hazlo caminando si se quejan los gemelos o las espinillas.',
      eu: 'Arrisku txikia. Egin oinez bikiak edo bernak kexatzen badira.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall and lift one knee to hip height with the toes up while you hop on the other foot.',
          es: 'Erguido, sube una rodilla a la altura de la cadera con la punta del pie arriba mientras das un saltito con el otro pie.',
          eu: 'Zuzen zaudela, igo belaun bat aldakaren alturara oin-punta gora duzula, beste oinarekin jauzi txiki bat egiten duzun bitartean.',
        },
        {
          en: 'Bring the raised foot down under the hip, on the ball of the foot, and switch.',
          es: 'Baja el pie bajo la cadera, apoyando la parte delantera, y cambia.',
          eu: 'Jaitsi oina aldakaren azpira, aurrealdearekin zapalduz, eta aldatu.',
        },
        {
          en: 'Move the opposite arm with each knee.',
          es: 'Acompaña cada rodilla con el brazo contrario.',
          eu: 'Lagundu belaun bakoitzari kontrako besoarekin.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back.',
          es: 'Inclinarse atrás.',
          eu: 'Atzera makurtzea.',
        },
        {
          en: 'Reaching forward with the foot.',
          es: 'Adelantar el pie al apoyar.',
          eu: 'Oina aurreratzea zapaltzean.',
        },
      ],
    },
    muscles: { 'hip-flexors': 2, calves: 2, quads: 1, abs: 1 },
    sports: ['running', 'football', 'basketball'],
  },
  {
    id: 'pogo-jump',
    category: 'cardio',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: { en: 'Pogo jumps', es: 'Saltos de tobillo', eu: 'Orkatila-jauziak' },
    description: {
      en: 'Small, quick jumps from the ankles with the legs almost straight.',
      es: 'Saltos pequeños y rápidos con los tobillos y las piernas casi rectas.',
      eu: 'Jauzi txiki eta azkarrak orkatilekin, hankak ia zuzen.',
    },
    benefits: {
      en: 'Trains the calves and ankles to work like springs, which helps in running and jumping.',
      es: 'Entrena gemelos y tobillos para funcionar como muelles, lo que ayuda a correr y saltar.',
      eu: 'Bikiak eta orkatilak malguki gisa lantzen ditu, korrikan eta jauzietan laguntzeko.',
    },
    risks: {
      en: 'Tendons adapt slowly: start with two short sets, and leave them out if the Achilles tendon or the shins already hurt.',
      es: 'Los tendones se adaptan despacio: empieza con dos series cortas y no los hagas si ya te duelen el tendón de Aquiles o las espinillas.',
      eu: 'Tendoiak poliki egokitzen dira: hasi bi serie laburrekin, eta ez egin Akilesen tendoiak edo bernek lehendik min badute.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall with soft knees.',
          es: 'Ponte erguido y con las rodillas sueltas.',
          eu: 'Jarri zutik zuzen, belaunak bigun.',
        },
        {
          en: 'Bounce on the balls of the feet using only the ankles, with the toes pulled up in the air, and spend as little time as possible on the floor. Low and quick beats high.',
          es: 'Rebota sobre la parte delantera de los pies solo con los tobillos, con las puntas hacia arriba en el aire y tocando el suelo el menor tiempo posible. Mejor bajo y rápido que alto.',
          eu: 'Egin errebote oinen aurrealdearekin orkatilak bakarrik erabiliz, airean oin-puntak gora, eta ukitu lurra ahalik eta denbora gutxien. Hobe baxu eta azkar, altu baino.',
        },
      ],
      mistakes: [
        {
          en: 'Bending the knees a lot, which turns them into small squats.',
          es: 'Doblar mucho las rodillas, porque se convierten en pequeñas sentadillas.',
          eu: 'Belaunak asko tolestea, squat txiki bihurtzen baitira.',
        },
      ],
    },
    muscles: { calves: 3, ankles: 2, quads: 1 },
    sports: ['running', 'basketball', 'football', 'tennis', 'padel'],
  },
  {
    id: 'snap-down',
    category: 'legs',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Snap down',
      es: 'Bajada rápida con pausa',
      eu: 'Jaitsiera azkarra eta geldialdia',
    },
    description: {
      en: 'From tall on your toes, drop fast into a shallow squat and stop still, without jumping.',
      es: 'De puntillas y bien estirado, baja rápido a una sentadilla corta y quédate quieto, sin saltar.',
      eu: 'Behatz puntetan eta luze, jaitsi azkar squat labur batera eta gelditu, jauzirik egin gabe.',
    },
    benefits: {
      en: 'Teaches the landing before you jump: the legs learn to brake together and hold.',
      es: 'Enseña la caída antes de saltar: las piernas aprenden a frenar a la vez y aguantar.',
      eu: 'Lurreratzea irakasten du jauzi egin aurretik: hankek batera balaztatzen eta eusten ikasten dute.',
    },
    risks: {
      en: 'It is gentle, but the stop still loads the knees and ankles: go less deep or slower if they hurt.',
      es: 'Es suave, pero el frenazo carga rodillas y tobillos: baja menos o más despacio si te duelen.',
      eu: 'Leuna da, baina balaztatzeak belaunak eta orkatilak kargatzen ditu: jaitsi gutxiago edo mantsoago min badute.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet at hip width. Rise onto your toes and reach up with both arms.',
          es: 'De pie, con los pies al ancho de la cadera. Ponte de puntillas y estira los dos brazos hacia arriba.',
          eu: 'Zutik, oinak aldaken zabaleran. Jarri behatz puntetan eta luzatu bi besoak gora.',
        },
        {
          en: 'Drop as fast as you can into a quarter squat, throwing the arms down and back. Do not jump first.',
          es: 'Baja lo más rápido que puedas a un cuarto de sentadilla, llevando los brazos abajo y atrás. No saltes antes.',
          eu: 'Jaitsi ahalik eta azkarren squat laurden batera, besoak behera eta atzera botaz. Ez egin jauzirik aurretik.',
        },
        {
          en: 'Stop with the whole feet on the floor, the hips back, the chest up and the knees over the toes.',
          es: 'Frena con los pies enteros en el suelo, la cadera atrás, el pecho alto y las rodillas alineadas con los dedos.',
          eu: 'Gelditu oin osoak lurrean, aldakak atzean, bularra gora eta belaunak behatzekin lerrokatuta.',
        },
        {
          en: 'Hold still for 2 s, stand up and start again.',
          es: 'Aguanta quieto 2 s, ponte de pie y vuelve a empezar.',
          eu: 'Eutsi geldi 2 s, zutitu eta hasi berriro.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Staying on the toes, which leaves you off balance: bring the heels down.',
          es: 'Quedarte de puntillas, que te desequilibra: apoya los talones.',
          eu: 'Behatz puntetan geratzea, oreka galarazten dizuna: jarri orpoak lurrean.',
        },
      ],
      options: [
        {
          en: 'Easier: leave the arms down and drop more slowly.',
          es: 'Más fácil: deja los brazos abajo y baja más despacio.',
          eu: 'Errazago: utzi besoak behean eta jaitsi mantsoago.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 1, ankles: 1 },
    sports: ['basketball', 'football', 'skiing', 'running', 'tennis', 'padel'],
  },
  {
    id: 'depth-drop',
    category: 'legs',
    metric: 'reps',
    defaultValue: 4,
    equipment: ['box'],
    pattern: 'squat',
    level: 2,
    name: { en: 'Drop and hold', es: 'Caída con pausa', eu: 'Erorketa eta geldialdia' },
    description: {
      en: 'Step off a low box, land on both feet and hold still. Coaches call it a depth drop.',
      es: 'Baja de un cajón bajo con un paso, cae con los dos pies y quédate quieto. También se conoce como depth drop.',
      eu: 'Atera kutxa baxu batetik urrats batekin, lurreratu bi oinekin eta gelditu. Depth drop izenez ere ezagutzen da.',
    },
    benefits: {
      en: 'Trains the legs to brake a fall, which every harder jump asks for.',
      es: 'Entrena las piernas para frenar una caída, algo que piden todos los saltos más difíciles.',
      eu: 'Hankak erorketa bat balaztatzeko lantzen ditu, jauzi zailago guztiek eskatzen dutena.',
    },
    risks: {
      en: 'The higher the box, the harder the landing on knees and ankles. Start at 20-30 cm; if you sink deep or the heels slam, use a lower one.',
      es: 'Cuanto más alto el cajón, más dura la caída para rodillas y tobillos. Empieza con 20-30 cm; si te hundes mucho o los talones golpean, usa uno más bajo.',
      eu: 'Zenbat eta kutxa altuagoa, orduan eta lurreratze gogorragoa belaun eta orkatiletarako. Hasi 20-30 cm-rekin; asko hondoratzen bazara edo orpoek kolpea hartzen badute, erabili baxuagoa.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand tall at the front edge of a steady box, 20-30 cm high to start.',
          es: 'De pie en el borde delantero de un cajón estable, de 20-30 cm para empezar.',
          eu: 'Zutik, kutxa egonkor baten aurreko ertzean, 20-30 cm-koa hasteko.',
        },
        {
          en: 'Put one foot forward and let yourself drop. Step off, do not jump off.',
          es: 'Adelanta un pie y déjate caer. Sal con un paso, sin saltar.',
          eu: 'Eraman oin bat aurrera eta utzi zure burua erortzen. Atera urrats batekin, jauzirik egin gabe.',
        },
        {
          en: 'Land on both feet at once, the balls first and then the heels, with the hips back and the knees bent and over the toes.',
          es: 'Cae con los dos pies a la vez, primero la parte delantera y luego los talones, con la cadera atrás y las rodillas dobladas y alineadas con los dedos.',
          eu: 'Lurreratu bi oinekin batera, lehenik aurrealdea eta gero orpoak, aldakak atzean eta belaunak tolestuta eta behatzekin lerrokatuta.',
        },
        {
          en: 'Hold still for 2-3 s without taking a step. Then stand up and step back onto the box.',
          es: 'Aguanta quieto 2-3 s sin dar ningún paso. Después ponte de pie y vuelve a subir andando.',
          eu: 'Eutsi geldi 2-3 s urratsik eman gabe. Gero zutitu eta igo berriro kutxara oinez.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs.',
          es: 'Caer con las piernas rígidas.',
          eu: 'Hankak zurrun lurreratzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
        {
          en: 'Leading with the same foot every time: change it from one rep to the next.',
          es: 'Salir siempre con el mismo pie: cambia en cada repetición.',
          eu: 'Beti oin berarekin ateratzea: aldatu errepikapen bakoitzean.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, calves: 2, ankles: 1 },
    sports: ['basketball', 'football', 'skiing', 'running'],
  },
  {
    id: 'drop-jump',
    category: 'legs',
    metric: 'reps',
    defaultValue: 3,
    equipment: ['box'],
    pattern: 'squat',
    level: 3,
    name: { en: 'Drop jump', es: 'Salto en profundidad', eu: 'Sakonerako jauzia' },
    description: {
      en: 'Step off a low box and jump straight up as soon as you land.',
      es: 'Déjate caer de un cajón bajo y salta hacia arriba nada más tocar el suelo.',
      eu: 'Utzi zure burua kutxa baxu batetik erortzen eta egin jauzi gora lurra ukitu bezain laster.',
    },
    benefits: {
      en: 'Trains you to turn a landing into a jump very quickly, useful for running and jumping sports.',
      es: 'Entrena a convertir una caída en un salto muy rápido, útil en deportes con carrera y saltos.',
      eu: 'Lurreratze bat jauzi bihurtzen irakasten du oso azkar, korrika eta jauziak dituzten kiroletan erabilgarria.',
    },
    risks: {
      en: 'One of the hardest jumps on tendons and knees; master box jumps and landings first, use a 20-40 cm box and keep the sets short.',
      es: 'De los saltos más exigentes para tendones y rodillas; domina antes el salto al cajón y la caída, usa un cajón de 20-40 cm y haz series cortas.',
      eu: 'Tendoi eta belaunentzako jauzirik gogorrenetakoa; menderatu lehenago kutxara jauzia eta lurreratzea, erabili 20-40 cm-ko kutxa eta egin serie laburrak.',
    },
    instructions: {
      steps: [
        {
          en: 'Step off the box, do not jump off it.',
          es: 'Da un paso para salir del cajón, sin saltar.',
          eu: 'Atera kutxatik urrats batekin, jauzirik egin gabe.',
        },
        {
          en: 'Land on the balls of both feet with the knees slightly bent and over the toes, and jump up at once as high as you can.',
          es: 'Cae sobre la parte delantera de los dos pies, con las rodillas algo dobladas y alineadas con los dedos, y salta enseguida lo más alto que puedas.',
          eu: 'Lurreratu bi oinen aurrealdearekin, belaunak pixka bat tolestuta eta behatzekin lerrokatuta, eta egin berehala jauzi ahalik eta gorena.',
        },
        {
          en: 'Land softly, step back up and rest between reps.',
          es: 'Cae suave, vuelve a subir y descansa entre repeticiones.',
          eu: 'Lurreratu leun, igo berriro eta hartu atseden errepikapenen artean.',
        },
      ],
      mistakes: [
        {
          en: 'Sinking into a deep squat before jumping.',
          es: 'Hundirse en una sentadilla profunda antes de saltar.',
          eu: 'Jauzi egin aurretik squat sakon batera hondoratzea.',
        },
        {
          en: 'Letting the knees fall inward.',
          es: 'Meter las rodillas hacia dentro.',
          eu: 'Belaunak barrura erortzea.',
        },
      ],
    },
    muscles: { quads: 3, calves: 3, glutes: 2, ankles: 1 },
    sports: ['basketball', 'football', 'skiing', 'running'],
  },
  {
    id: 'plyometric-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 3,
    name: { en: 'Plyometric push-up', es: 'Flexión pliométrica', eu: 'Flexio pliometrikoa' },
    description: {
      en: 'Push up so fast that the hands leave the floor.',
      es: 'Empuja tan rápido que las manos se despeguen del suelo.',
      eu: 'Bultzatu hain azkar, non eskuak lurretik altxatzen diren.',
    },
    benefits: {
      en: 'Turns pushing strength into speed for throws, strikes and passes.',
      es: 'Convierte la fuerza de empuje en velocidad para lanzar, golpear y pasar.',
      eu: 'Bultzada-indarra abiadura bihurtzen du jaurtitzeko, kolpatzeko eta pasatzeko.',
    },
    risks: {
      en: 'The wrists, elbows and shoulders take the landing; start with the hands on a bench and stop when you no longer leave the floor.',
      es: 'Muñecas, codos y hombros absorben la caída; empieza con las manos en un banco y para cuando ya no despegues.',
      eu: 'Eskumuturrek, ukondoek eta sorbaldek xurgatzen dute lurreratzea; hasi eskuak banku batean jarrita eta gelditu jada altxatzen ez zarenean.',
    },
    instructions: {
      steps: [
        {
          en: 'Start in a push-up position with the body in one line.',
          es: 'Empieza en posición de flexión con el cuerpo en línea.',
          eu: 'Hasi flexio-jarreran, gorputza lerro zuzenean.',
        },
        {
          en: 'Lower with control and push the floor away as fast as you can so the hands lift.',
          es: 'Baja con control y empuja el suelo lo más rápido que puedas para que las manos despeguen.',
          eu: 'Jaitsi kontrolpean eta bultzatu lurra ahalik eta azkarren, eskuak altxa daitezen.',
        },
        {
          en: 'Land with soft elbows, reset and repeat.',
          es: 'Cae con los codos sueltos, recolócate y repite.',
          eu: 'Lurreratu ukondoak bigun, prestatu berriro eta errepikatu.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with straight arms.',
          es: 'Caer con los brazos estirados.',
          eu: 'Besoak luzatuta lurreratzea.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
    },
    muscles: { chest: 3, triceps: 3, 'front-delts': 2, abs: 1 },
    sports: ['martial-arts', 'basketball', 'swimming', 'surfing'],
  },
  {
    id: 'medicine-ball-chest-pass',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['medicine-ball', 'wall'],
    pattern: 'h-push',
    level: 1,
    name: {
      en: 'Medicine ball chest pass',
      es: 'Pase de pecho con balón medicinal',
      eu: 'Bularreko pasea baloi medizinalarekin',
    },
    description: {
      en: 'Throw the ball from the chest against a wall as fast as you can.',
      es: 'Lanza el balón desde el pecho contra una pared lo más rápido que puedas.',
      eu: 'Jaurti baloia bularretik hormaren kontra ahalik eta azkarren.',
    },
    benefits: {
      en: 'Trains the chest and arms to push fast, with little strain on the joints.',
      es: 'Entrena el pecho y los brazos para empujar rápido, con poca carga en las articulaciones.',
      eu: 'Bularra eta besoak azkar bultzatzeko lantzen ditu, artikulazioetan karga gutxirekin.',
    },
    risks: {
      en: 'The rebound can jam the fingers or hit the face; use a light ball that bounces little and a wall that can take it.',
      es: 'El rebote puede lastimar los dedos o dar en la cara; usa un balón ligero que bote poco y una pared que lo aguante.',
      eu: 'Erreboteak hatzak mindu edo aurpegia jo dezake; erabili gutxi botatzen duen baloi arin bat eta kolpea jasango duen horma.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand a step or two from the wall with the knees soft and the ball at the chest.',
          es: 'Colócate a uno o dos pasos de la pared, con las rodillas sueltas y el balón en el pecho.',
          eu: 'Jarri hormatik urrats bat edo bira, belaunak bigun eta baloia bularrean.',
        },
        {
          en: 'Push it straight ahead until the arms are long, catch it with bent elbows or let it drop, and set up again before the next throw.',
          es: 'Empújalo al frente hasta estirar los brazos, recógelo con los codos doblados o déjalo caer, y recolócate antes del siguiente lanzamiento.',
          eu: 'Bultzatu aurrera besoak luzatu arte, hartu ukondoak tolestuta edo utzi erortzen, eta prestatu berriro hurrengo jaurtiketaren aurretik.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back as you throw.',
          es: 'Inclinarse atrás al lanzar.',
          eu: 'Jaurtitzean atzera makurtzea.',
        },
      ],
    },
    muscles: { chest: 2, triceps: 2, 'front-delts': 2, abs: 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'dead-hang',
    category: 'arms',
    metric: 'time',
    defaultValue: 30,
    equipment: ['pull-up-bar'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Dead hang', es: 'Suspensión en barra', eu: 'Barran zintzilikatzea' },
    description: {
      en: 'Hang from a bar with straight arms for time.',
      es: 'Cuélgate de una barra con los brazos rectos durante un tiempo.',
      eu: 'Egon barra batetik zintzilik besoak zuzen, denbora batez.',
    },
    benefits: {
      en: 'Strengthens the grip for pull-ups, deadlifts and climbing, and gets the shoulders used to hanging.',
      es: 'Fortalece el agarre para dominadas, pesos muertos y escalada, y acostumbra a los hombros a colgarse.',
      eu: 'Heltze-indarra handitzen du dominadetarako, pisu hiletarako eta eskaladarako, eta sorbaldak zintzilik egotera ohitzen ditu.',
    },
    risks: {
      en: 'Low risk. Leave the feet partly on a support if the shoulders are uncomfortable or have ever come out of place.',
      es: 'Riesgo bajo. Deja los pies apoyados en parte si te molestan los hombros o alguna vez se te han salido.',
      eu: 'Arrisku txikia. Utzi oinak neurri batean bermatuta sorbaldek gogaitzen bazaituzte edo inoiz lekutik atera bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Hold the bar at shoulder width with the thumbs around it.',
          es: 'Agarra la barra al ancho de los hombros con los pulgares alrededor.',
          eu: 'Heldu barrari sorbalden zabaleran erpuruak inguruan dituzula.',
        },
        {
          en: 'Step off the support and hang with straight arms, the shoulders slightly away from the ears and the belly lightly tight.',
          es: 'Baja del apoyo y cuélgate con los brazos estirados, los hombros algo separados de las orejas y el abdomen un poco apretado.',
          eu: 'Utzi euskarria eta zintzilikatu besoak luzatuta, sorbaldak belarrietatik pixka bat urrun eta sabela arin estututa.',
        },
        {
          en: 'Breathe calmly and step down before the grip fails.',
          es: 'Respira con calma y baja antes de que falle el agarre.',
          eu: 'Hartu arnasa lasai eta jaitsi heldulekuak huts egin aurretik.',
        },
      ],
      mistakes: [
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
        {
          en: 'Swinging.',
          es: 'Balancearse.',
          eu: 'Kulunkatzea.',
        },
      ],
    },
    muscles: { forearms: 4, lats: 1, 'upper-back': 1 },
    sports: ['climbing', 'martial-arts', 'rowing'],
  },
  {
    id: 'reverse-wrist-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell', 'bench'],
    pattern: 'isolation',
    warmupSets: false,
    level: 1,
    name: {
      en: 'Reverse wrist curl',
      es: 'Curl de muñeca inverso',
      eu: 'Alderantzizko eskumuturreko curl-a',
    },
    description: {
      en: 'Lift the back of the hands with the palms facing down and the forearms supported.',
      es: 'Eleva el dorso de las manos con las palmas hacia abajo y los antebrazos apoyados.',
      eu: 'Igo eskuen gainaldea, esku-ahurrak behera eta besaurreak babestuta.',
    },
    benefits: {
      en: 'Strengthens the top of the forearms, which balances all the gripping and helps the elbow in racket sports.',
      es: 'Fortalece la parte superior del antebrazo, que compensa tanto agarrar y ayuda al codo en deportes de raqueta.',
      eu: 'Besaurrearen goialdea indartzen du; heltze-lan guztia orekatzen du eta ukondoari laguntzen dio erraketa-kiroletan.',
    },
    risks: {
      en: 'Very low risk. Use about half the weight of a wrist curl.',
      es: 'Riesgo muy bajo. Usa más o menos la mitad de peso que en el curl de muñeca.',
      eu: 'Arrisku oso txikia. Erabili eskumuturreko curl-aren pisuaren erdia inguru.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the forearms on the thighs, palms down and wrists past the knees.',
          es: 'Siéntate con los antebrazos sobre los muslos, palmas abajo y muñecas más allá de las rodillas.',
          eu: 'Eseri besaurreak izterren gainean, esku-ahurrak behera eta eskumuturrak belaunetatik harago.',
        },
        {
          en: 'Lower the hands, lift the knuckles as high as you can without moving the forearms and lower slowly.',
          es: 'Deja bajar las manos, sube los nudillos todo lo que puedas sin mover los antebrazos y baja despacio.',
          eu: 'Utzi eskuak jaisten, igo koskoak ahal duzun gorena besaurreak mugitu gabe eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Using so much weight that the forearms lift off the thighs.',
          es: 'Usar tanto peso que se levantan los antebrazos.',
          eu: 'Besaurreak altxatzeko adina pisu erabiltzea.',
        },
      ],
    },
    muscles: { forearms: 4 },
    sports: ['tennis', 'climbing', 'martial-arts', 'padel'],
  },
  {
    id: 'internal-rotation',
    perSide: true,
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Internal rotation', es: 'Rotación interna', eu: 'Barne-biraketa' },
    description: {
      en: 'Elbow at the side, rotate the forearm across the body against a band.',
      es: 'Codo pegado al cuerpo, gira el antebrazo hacia dentro contra la banda.',
      eu: 'Ukondoa gorputzari itsatsita, biratu besaurrea barrura bandaren aurka.',
    },
    benefits: {
      en: 'Strengthens the small muscles at the front of the shoulder joint, used in throws, serves and swim strokes.',
      es: 'Fortalece los músculos pequeños de la parte delantera del hombro, que usas al lanzar, sacar y nadar.',
      eu: 'Sorbaldaren aurrealdeko muskulu txikiak indartzen ditu, jaurtitzean, sakea egitean eta igeri egitean erabiltzen dituzunak.',
    },
    risks: {
      en: 'Very low risk. Use a light band, and do outward rotations too.',
      es: 'Riesgo muy bajo. Usa una banda ligera y haz también rotaciones hacia fuera.',
      eu: 'Arrisku oso txikia. Erabili banda arina, eta egin kanporako biraketak ere.',
    },
    instructions: {
      steps: [
        {
          en: 'Anchor the band at elbow height on the side of the working arm.',
          es: 'Ancla la banda a la altura del codo, en el lado del brazo que trabaja.',
          eu: 'Ainguratu banda ukondoaren altueran, lanean ari den besoaren aldean.',
        },
        {
          en: 'Bend the elbow to 90 degrees against the ribs, bring the hand to the belly without turning the trunk and return slowly.',
          es: 'Con el codo a 90 grados pegado a las costillas, lleva la mano al abdomen sin girar el tronco y vuelve despacio.',
          eu: 'Ukondoa 90 gradutan eta saihetsei itsatsita, eraman eskua sabelera enborra biratu gabe eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the elbow leave the ribs.',
          es: 'Separar el codo de las costillas.',
          eu: 'Ukondoa saihetsetatik urruntzea.',
        },
        {
          en: 'Letting the shoulder roll forward.',
          es: 'Adelantar el hombro.',
          eu: 'Sorbalda aurreratzea.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 4, chest: 1, lats: 1 },
    sports: ['swimming', 'tennis', 'climbing', 'martial-arts', 'surfing', 'padel'],
  },
  {
    id: 'clamshell',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Clamshell', es: 'Almeja', eu: 'Txirla' },
    description: {
      en: 'Lying on one side with the knees bent, open the top knee with the feet together.',
      es: 'Tumbado de lado con las rodillas dobladas, abre la de arriba sin separar los pies.',
      eu: 'Saihetsez etzanda, belaunak tolestuta, ireki goikoa oinak bereizi gabe.',
    },
    benefits: {
      en: 'Strengthens the side of the hips, which keeps you steady on one leg. Good for beginners and as a warm-up.',
      es: 'Fortalece el lateral de la cadera, que te da estabilidad sobre una pierna. Bueno para principiantes y como calentamiento.',
      eu: 'Aldakaren alboa indartzen du, hanka baten gainean egonkor eusten zaituena. Hasiberrientzat eta berotzerako ona.',
    },
    risks: {
      en: 'Very low risk.',
      es: 'Riesgo muy bajo.',
      eu: 'Arrisku oso txikia.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your side with the head on the arm, the hips stacked and the knees bent to 90 degrees.',
          es: 'Túmbate de lado con la cabeza en el brazo, las caderas alineadas y las rodillas a 90 grados.',
          eu: 'Etzan saihetsez, burua besoaren gainean, aldakak lerrokatuta eta belaunak 90 gradutan.',
        },
        {
          en: 'Keep the feet touching and lift the top knee as far as you can without moving the pelvis. Pause and lower slowly.',
          es: 'Con los pies juntos, sube la rodilla de arriba todo lo que puedas sin mover la pelvis. Haz una pausa y baja despacio.',
          eu: 'Oinak elkarrekin, igo goiko belauna ahal duzun guztia pelbisa mugitu gabe. Egin etenaldi bat eta jaitsi poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Rolling the hips backward to open the knee more.',
          es: 'Girar la cadera hacia atrás para abrir más la rodilla.',
          eu: 'Aldakak atzera biratzea belauna gehiago irekitzeko.',
        },
      ],
      options: [
        {
          en: 'Add a band above the knees to make it harder.',
          es: 'Pon una banda por encima de las rodillas para hacerlo más difícil.',
          eu: 'Jarri banda bat belaunen gainean zailagoa izan dadin.',
        },
      ],
    },
    muscles: { glutes: 2 },
    sports: ['running', 'cycling', 'football', 'skiing'],
  },
  {
    id: 'band-hip-flexor-march',
    category: 'legs',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Banded hip flexor march',
      es: 'Marcha con banda en los pies',
      eu: 'Martxa banda oinetan',
    },
    description: {
      en: 'March on the spot with a loop band around both feet.',
      es: 'Marcha en el sitio con una banda circular alrededor de los dos pies.',
      eu: 'Egin martxa lekuan, banda zirkular bat bi oinen inguruan duzula.',
    },
    benefits: {
      en: 'Strengthens the muscles that lift the knee when you run, kick or climb.',
      es: 'Fortalece los músculos que suben la rodilla al correr, chutar o subir.',
      eu: 'Korrika egitean, ostikoa ematean edo igotzean belauna igotzen duten muskuluak indartzen ditu.',
    },
    risks: {
      en: 'Very low risk. Hold a wall if you lose your balance.',
      es: 'Riesgo muy bajo. Apóyate en una pared si pierdes el equilibrio.',
      eu: 'Arrisku oso txikia. Heldu hormari oreka galtzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Loop the band around the middle of both feet and stand tall.',
          es: 'Pasa la banda por el centro de los dos pies y ponte erguido.',
          eu: 'Pasatu banda bi oinen erdialdetik eta jarri zuzen.',
        },
        {
          en: 'Pull one knee up to hip height with the toes up, hold for a second and lower slowly while the other foot holds the band down. Alternate sides.',
          es: 'Sube una rodilla a la altura de la cadera con la punta del pie arriba, aguanta un segundo y baja despacio mientras el otro pie sujeta la banda. Alterna los lados.',
          eu: 'Igo belaun bat aldakaren alturara oin-punta gora duzula, eutsi segundo batez eta jaitsi poliki, beste oinak bandari eusten dion bitartean. Txandakatu aldeak.',
        },
      ],
      mistakes: [
        {
          en: 'Leaning back to lift the knee higher.',
          es: 'Inclinarse atrás para subir más la rodilla.',
          eu: 'Atzera makurtzea belauna gehiago igotzeko.',
        },
      ],
    },
    muscles: { 'hip-flexors': 4, abs: 1, glutes: 1 },
    sports: ['running', 'football', 'cycling', 'martial-arts'],
  },
  {
    id: 'ankle-eversion',
    perSide: true,
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['resistance-band'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Banded ankle eversion',
      es: 'Eversión de tobillo con banda',
      eu: 'Orkatilaren ebertsioa bandarekin',
    },
    description: {
      en: 'On the floor with the legs straight, turn the foot outward against a band.',
      es: 'En el suelo con las piernas estiradas, gira el pie hacia fuera contra una banda.',
      eu: 'Lurrean, hankak luzatuta, biratu oina kanpora banda baten aurka.',
    },
    benefits: {
      en: 'Strengthens the outside of the lower leg, which helps stop the ankle from rolling over.',
      es: 'Fortalece la parte externa de la pierna, que ayuda a evitar que el tobillo se tuerza.',
      eu: 'Bernaren kanpoaldea indartzen du, orkatila bihurritzea saihesten laguntzen duena.',
    },
    risks: {
      en: 'Very low risk. After a sprain, wait until you can move the ankle without pain.',
      es: 'Riesgo muy bajo. Tras un esguince, espera a poder mover el tobillo sin dolor.',
      eu: 'Arrisku oso txikia. Bihurritu baten ondoren, itxaron orkatila minik gabe mugitu arte.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit or lie on your back with the legs straight and a loop band around both feet.',
          es: 'Siéntate o túmbate boca arriba con las piernas estiradas y una banda circular alrededor de los dos pies.',
          eu: 'Eseri edo etzan ahoz gora hankak luzatuta, banda zirkular bat bi oinen inguruan duzula.',
        },
        {
          en: 'Keep the heels down and the knees still, turn one foot outward as far as you can, pause and return slowly.',
          es: 'Con los talones apoyados y las rodillas quietas, gira un pie hacia fuera todo lo que puedas, haz una pausa y vuelve despacio.',
          eu: 'Orpoak lurrean eta belaunak geldi, biratu oin bat kanpora ahal duzun guztia, egin etenaldi bat eta itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Turning the whole leg instead of just the foot.',
          es: 'Girar toda la pierna en vez de solo el pie.',
          eu: 'Hanka osoa biratzea oina bakarrik biratu beharrean.',
        },
      ],
    },
    muscles: { ankles: 4 },
    sports: ['running', 'basketball', 'football', 'hiking'],
  },
  {
    id: 'neck-isometric',
    category: 'back',
    metric: 'time',
    defaultValue: 40,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Isometric neck hold', es: 'Isométrico de cuello', eu: 'Lepoko isometrikoa' },
    description: {
      en: 'Press the head gently into your hand without letting it move.',
      es: 'Empuja suavemente la cabeza contra la mano sin que llegue a moverse.',
      eu: 'Bultzatu burua leunki eskuaren kontra, mugitzen utzi gabe.',
    },
    benefits: {
      en: 'Strengthens the neck for contact sports, cycling and long hours at a desk, with no equipment.',
      es: 'Fortalece el cuello para deportes de contacto, ciclismo y muchas horas de escritorio, sin material.',
      eu: 'Lepoa indartzen du kontaktu-kiroletarako, txirrindularitzarako eta mahaiko ordu luzeetarako, materialik gabe.',
    },
    risks: {
      en: 'Push at half strength at most and build up slowly; stop if you feel dizziness, tingling or pain, and ask a professional after a neck injury.',
      es: 'Empuja como mucho a media fuerza y progresa despacio; para si notas mareo, hormigueo o dolor, y consulta a un profesional tras una lesión de cuello.',
      eu: 'Bultzatu gehienez indarraren erdiarekin eta egin aurrera poliki; gelditu zorabioa, inurridura edo mina sentitzen baduzu, eta galdetu profesional bati lepoko lesio baten ondoren.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand or sit tall with the chin level.',
          es: 'Erguido, de pie o sentado, con la barbilla nivelada.',
          eu: 'Zutik edo eserita, zuzen eta kokotsa parean.',
        },
        {
          en: 'Press the forehead into the palm for 10 seconds while the hand stops it, then do the same with the back of the head and each side.',
          es: 'Empuja la frente contra la palma 10 segundos mientras la mano la frena, y repite con la nuca y con cada lado.',
          eu: 'Bultzatu bekokia esku-ahurraren kontra 10 segundoz eskuak eusten dion bitartean, eta egin gauza bera garondoarekin eta alde bakoitzarekin.',
        },
        {
          en: 'Keep breathing and ease in and out of every push.',
          es: 'No dejes de respirar y empieza y termina cada empuje poco a poco.',
          eu: 'Jarraitu arnasa hartzen, eta hasi eta amaitu bultzada bakoitza pixkanaka.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing hard from the start.',
          es: 'Empujar fuerte desde el principio.',
          eu: 'Hasieratik gogor bultzatzea.',
        },
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
      ],
    },
    muscles: { neck: 3, 'upper-back': 1 },
    sports: ['martial-arts', 'cycling', 'football'],
  },
  {
    id: 'sun-salutation',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Sun salutation', es: 'Saludo al sol', eu: 'Eguzkiaren agurra' },
    description: {
      en: 'A flowing yoga sequence from standing to the floor and back, one move per breath.',
      es: 'Secuencia fluida de yoga desde de pie hasta el suelo y vuelta, un gesto por respiración.',
      eu: 'Yoga-sekuentzia jariakorra, zutik hasi, lurrera jaitsi eta itzuli, mugimendu bat arnasaldi bakoitzeko.',
    },
    benefits: {
      en: 'Moves the spine, hips, legs and shoulders in a couple of minutes, so it works well as a warm-up.',
      es: 'Mueve la espalda, las caderas, las piernas y los hombros en un par de minutos, ideal como calentamiento.',
      eu: 'Bizkarra, aldakak, hankak eta sorbaldak mugitzen ditu minutu pare batean, berotze gisa egokia.',
    },
    risks: {
      en: 'Very low risk. Lower the knees in the plank and lift the chest less if the wrists or back get tired.',
      es: 'Riesgo muy bajo. Apoya las rodillas en la plancha y sube menos el pecho si se cansan las muñecas o la espalda.',
      eu: 'Arrisku oso txikia. Jarri belaunak lurrean oholean eta igo gutxiago bularra eskumuturrak edo bizkarra nekatzen bazaizkizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand and reach the arms up.',
          es: 'De pie, sube los brazos.',
          eu: 'Zutik, igo besoak.',
        },
        {
          en: 'Fold forward and put the hands on the floor.',
          es: 'Inclínate y apoya las manos en el suelo.',
          eu: 'Makurtu eta jarri eskuak lurrean.',
        },
        {
          en: 'Step back until the body is straight, lower down and lift the chest with the hips on the floor.',
          es: 'Lleva los pies atrás hasta que el cuerpo quede recto, baja y sube el pecho con la cadera en el suelo.',
          eu: 'Eraman oinak atzera gorputza zuzen egon arte, jaitsi eta igo bularra aldakak lurrean dituzula.',
        },
        {
          en: 'Then push the hips up and back into an upside-down V, step the feet to the hands and rise up.',
          es: 'Empuja la cadera arriba y atrás en una V invertida, lleva los pies a las manos y levántate.',
          eu: 'Bultzatu aldakak gora eta atzera alderantzizko V batean, eraman oinak eskuetara eta zutitu.',
        },
        {
          en: 'Breathe with each move, bending the knees whenever you need to.',
          es: 'Respira en cada movimiento y dobla las rodillas cuando lo necesites.',
          eu: 'Hartu arnasa mugimendu bakoitzean eta tolestu belaunak behar duzunean.',
        },
      ],
      mistakes: [
        {
          en: 'Rushing. Let the breath set the pace.',
          es: 'Ir con prisa. Deja que la respiración marque el ritmo.',
          eu: 'Presaka ibiltzea. Utzi arnasari erritmoa markatzen.',
        },
      ],
    },
    muscles: { hamstrings: 0, 'lower-back': 0, calves: 0, 'front-delts': 0, 'hip-flexors': 0 },
    sports: ['yoga', 'running', 'climbing'],
  },
  {
    id: 'warrior-two',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Warrior II', es: 'Guerrero II', eu: 'Gerlaria II' },
    description: {
      en: 'Wide stance with one knee bent and the arms stretched out to the sides.',
      es: 'Postura amplia con una rodilla doblada y los brazos estirados a los lados.',
      eu: 'Jarrera zabala, belaun bat tolestuta eta besoak alboetara luzatuta.',
    },
    benefits: {
      en: 'Opens the hips and inner thighs while the legs learn to hold a steady stance.',
      es: 'Abre la cadera y la cara interna de los muslos mientras las piernas aprenden a sostener la postura.',
      eu: 'Aldakak eta izterren barrualdea irekitzen ditu, hankek jarrerari eusten ikasten duten bitartean.',
    },
    risks: {
      en: 'Very low risk. Shorten the stance if the front knee or the hips feel strained.',
      es: 'Riesgo muy bajo. Acorta la postura si notas forzadas la rodilla de delante o las caderas.',
      eu: 'Arrisku oso txikia. Laburtu jarrera aurreko belauna edo aldakak behartuta sentitzen badituzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Step the feet wide, turn the front foot out and the back foot slightly in.',
          es: 'Separa mucho los pies, gira el delantero hacia fuera y el trasero un poco hacia dentro.',
          eu: 'Bereizi asko oinak, biratu aurrekoa kanpora eta atzekoa pixka bat barrura.',
        },
        {
          en: 'Bend the front knee over the ankle, keep the back leg straight and the trunk upright, reach the arms out at shoulder height and look over the front hand. Hold and breathe.',
          es: 'Dobla la rodilla delantera sobre el tobillo, con la pierna de atrás recta y el tronco erguido, estira los brazos a la altura de los hombros y mira por encima de la mano delantera. Aguanta y respira.',
          eu: 'Tolestu aurreko belauna orkatilaren gainean, atzeko hanka zuzen eta enborra tente, luzatu besoak sorbalden altueran eta begiratu aurreko eskuaren gainetik. Eutsi eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the front knee fall inward.',
          es: 'Meter hacia dentro la rodilla de delante.',
          eu: 'Aurreko belauna barrura erortzea.',
        },
        {
          en: 'Leaning the body over the front knee.',
          es: 'Inclinar el cuerpo sobre la rodilla de delante.',
          eu: 'Gorputza aurreko belaunaren gainera makurtzea.',
        },
      ],
    },
    muscles: { adductors: 0, 'hip-flexors': 0, glutes: 0, quads: 0 },
    sports: ['yoga', 'martial-arts', 'skiing'],
  },
  {
    id: 'tree-pose',
    perSide: true,
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'mobility',
    level: 1,
    name: { en: 'Tree pose', es: 'Postura del árbol', eu: 'Zuhaitzaren jarrera' },
    description: {
      en: 'Balance on one leg with the other foot resting on the inner leg.',
      es: 'Equilibrio sobre una pierna con el otro pie apoyado en la cara interna.',
      eu: 'Oreka hanka baten gainean, beste oina hankaren barrualdean jarrita.',
    },
    benefits: {
      en: 'Trains balance and ankle control while it opens the hip of the raised leg.',
      es: 'Entrena el equilibrio y el control del tobillo mientras abre la cadera de la pierna elevada.',
      eu: 'Oreka eta orkatilaren kontrola lantzen ditu, altxatutako hankaren aldaka irekitzen duen bitartean.',
    },
    risks: {
      en: 'Very low risk. Stay near a wall, and rest the foot on the calf or thigh rather than on the knee.',
      es: 'Riesgo muy bajo. Quédate cerca de una pared y apoya el pie en la pantorrilla o el muslo, no en la rodilla.',
      eu: 'Arrisku oso txikia. Egon horma baten ondoan, eta jarri oina bernan edo izterrean, ez belaunean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on one leg and place the other foot on the inner calf or thigh, with the knee pointing out.',
          es: 'Sobre una pierna, coloca el otro pie en la cara interna de la pantorrilla o el muslo, con la rodilla hacia fuera.',
          eu: 'Hanka baten gainean, jarri beste oina bernaren edo izterraren barrualdean, belauna kanpora begira.',
        },
        {
          en: 'Press foot and leg together, join the hands at the chest or raise them overhead, fix your eyes on one point and breathe.',
          es: 'Presiona pie y pierna entre sí, junta las manos en el pecho o súbelas por encima de la cabeza, fija la mirada en un punto y respira.',
          eu: 'Estutu oina eta hanka elkarren kontra, elkartu eskuak bularrean edo igo buruaren gainetik, finkatu begirada puntu batean eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing the hip of the standing leg out to the side.',
          es: 'Sacar hacia un lado la cadera de la pierna de apoyo.',
          eu: 'Euskarri-hankaren aldaka albora ateratzea.',
        },
      ],
      options: [
        {
          en: 'Keep the toes of the raised foot on the floor to make it easier.',
          es: 'Deja los dedos del otro pie en el suelo para hacerlo más fácil.',
          eu: 'Utzi beste oinaren behatzak lurrean errazteko.',
        },
      ],
    },
    muscles: { ankles: 0, adductors: 0, glutes: 0 },
    sports: ['yoga', 'hiking', 'skiing', 'climbing'],
  },
  {
    id: 'bicycle-crunch',
    category: 'core',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    pattern: 'core',
    takesWeight: false,
    level: 1,
    name: { en: 'Bicycle crunch', es: 'Abdominal bicicleta', eu: 'Bizikleta-abdominala' },
    description: {
      en: 'Lying on the back, bring one shoulder toward the opposite knee, alternating sides.',
      es: 'Boca arriba, acerca un hombro a la rodilla contraria, alternando los lados.',
      eu: 'Ahoz gora, hurbildu sorbalda bat kontrako belaunera, aldeak txandakatuz.',
    },
    benefits: {
      en: 'Works the abs and obliques together, with no equipment.',
      es: 'Trabaja a la vez el recto abdominal y los oblicuos, sin material.',
      eu: 'Abdominalak eta oblikuoak batera lantzen ditu, materialik gabe.',
    },
    risks: {
      en: 'Very low risk. Lift the legs higher if the lower back comes off the floor.',
      es: 'Riesgo muy bajo. Sube más las piernas si se despega la zona lumbar.',
      eu: 'Arrisku oso txikia. Igo gorago hankak gerrialdea lurretik altxatzen bada.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie down with the fingertips by the ears, the shoulder blades off the floor and the knees raised.',
          es: 'Túmbate con los dedos junto a las orejas, las escápulas despegadas del suelo y las rodillas en alto.',
          eu: 'Etzan hatz-puntak belarrien ondoan, omoplatoak lurretik altxatuta eta belaunak goian.',
        },
        {
          en: 'Turn the ribs to bring one shoulder toward the opposite knee while the other leg stretches out low, then switch slowly.',
          es: 'Gira las costillas para acercar un hombro a la rodilla contraria mientras la otra pierna se estira cerca del suelo, y cambia despacio.',
          eu: 'Biratu saihetsak sorbalda bat kontrako belaunera hurbiltzeko, beste hanka lurretik gertu luzatzen den bitartean, eta aldatu poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling the head with the hands.',
          es: 'Tirar de la cabeza con las manos.',
          eu: 'Buruari eskuekin tiratzea.',
        },
        {
          en: 'Moving only the elbows.',
          es: 'Mover solo los codos.',
          eu: 'Ukondoak bakarrik mugitzea.',
        },
        {
          en: 'Going too fast.',
          es: 'Ir demasiado rápido.',
          eu: 'Azkarregi joatea.',
        },
      ],
    },
    muscles: { abs: 3, obliques: 3, 'hip-flexors': 1 },
    sports: ['martial-arts', 'cycling', 'swimming'],
  },
  {
    id: 'reverse-plank',
    category: 'back',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'core',
    level: 1,
    name: { en: 'Reverse plank', es: 'Plancha inversa', eu: 'Alderantzizko ohola' },
    description: {
      en: 'Face up on the hands and heels, hold the body in a straight line.',
      es: 'Boca arriba, apoyado en manos y talones, mantén el cuerpo en línea recta.',
      eu: 'Ahoz gora, eskuen eta orpoen gainean, mantendu gorputza lerro zuzenean.',
    },
    benefits: {
      en: 'Works the back of the body, which front planks leave out, and opens the chest and shoulders.',
      es: 'Trabaja la parte posterior del cuerpo, que la plancha frontal deja fuera, y abre pecho y hombros.',
      eu: 'Gorputzaren atzealdea lantzen du, aurreko oholak kanpoan uzten duena, eta bularra eta sorbaldak irekitzen ditu.',
    },
    risks: {
      en: 'Low risk. Bend the knees or rest on the forearms if the wrists or shoulders feel strained.',
      es: 'Riesgo bajo. Dobla las rodillas o apóyate en los antebrazos si notas forzadas las muñecas o los hombros.',
      eu: 'Arrisku txikia. Tolestu belaunak edo bermatu besaurreetan eskumuturrak edo sorbaldak behartuta sentitzen badituzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the legs straight and the hands under the shoulders.',
          es: 'Siéntate con las piernas estiradas y las manos bajo los hombros.',
          eu: 'Eseri hankak luzatuta eta eskuak sorbalden azpian.',
        },
        {
          en: 'Press into the hands and heels, squeeze the glutes and lift the hips until the body is one line.',
          es: 'Empuja con manos y talones, aprieta los glúteos y sube la cadera hasta alinear el cuerpo.',
          eu: 'Bultzatu eskuekin eta orpoekin, estutu gluteoak eta igo aldakak gorputza lerro zuzenean jarri arte.',
        },
        {
          en: 'Keep the chest open and the neck long, and breathe.',
          es: 'Mantén el pecho abierto y el cuello largo, y respira.',
          eu: 'Mantendu bularra irekita eta lepoa luze, eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
      ],
    },
    muscles: { 'lower-back': 2, glutes: 2, hamstrings: 2, triceps: 1, 'rear-delts': 1 },
    sports: ['swimming', 'yoga', 'climbing'],
  },
  {
    id: 'line-hop',
    category: 'cardio',
    metric: 'time',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'cardio',
    level: 1,
    name: {
      en: 'Side-to-side line hops',
      es: 'Saltos laterales sobre una línea',
      eu: 'Alboko jauziak marra baten gainean',
    },
    description: {
      en: 'Quick, low hops from side to side over a line with the feet together.',
      es: 'Saltos bajos y rápidos de lado a lado de una línea con los pies juntos.',
      eu: 'Jauzi baxu eta azkarrak marra baten alde batetik bestera, oinak elkarrekin.',
    },
    benefits: {
      en: 'Trains the quick feet and side-to-side rhythm of short ski turns, and gets the ankles used to landing sideways.',
      es: 'Entrena la rapidez de pies y el ritmo lateral de los giros cortos de esquí, y acostumbra los tobillos a aterrizar de lado.',
      eu: 'Oinen azkartasuna eta eskiko bira laburren alboko erritmoa lantzen ditu, eta orkatilak alboz lurreratzera ohitzen ditu.',
    },
    risks: {
      en: 'Tired feet land badly and can turn an ankle; keep the hops low and stop when you lose the rhythm.',
      es: 'Con los pies cansados se aterriza mal y puedes torcerte un tobillo; salta bajo y para cuando pierdas el ritmo.',
      eu: 'Oinak nekatuta gaizki lurreratzen da eta orkatila bihurri daiteke; egin jauzi baxuak eta gelditu erritmoa galtzean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand beside a line with the feet together and the knees soft.',
          es: 'Ponte junto a una línea con los pies juntos y las rodillas sueltas.',
          eu: 'Jarri marra baten ondoan, oinak elkarrekin eta belaunak bigun.',
        },
        {
          en: 'Hop over it and back on the balls of the feet, letting the legs move under a quiet upper body and touching the floor as briefly as you can.',
          es: 'Salta al otro lado y vuelve sobre la parte delantera de los pies, moviendo las piernas bajo un tronco quieto y tocando el suelo lo menos posible.',
          eu: 'Egin jauzi beste aldera eta itzuli oinen aurrealdearen gainean, hankak gorputz-enbor geldiaren azpian mugituz eta lurra ahalik eta denbora gutxien ukituz.',
        },
      ],
      mistakes: [
        {
          en: 'Jumping too high.',
          es: 'Saltar demasiado alto.',
          eu: 'Altuegi jauzi egitea.',
        },
      ],
    },
    muscles: { calves: 2, quads: 2, glutes: 1, adductors: 1, ankles: 1 },
    sports: ['skiing', 'football', 'basketball', 'tennis', 'padel'],
  },
  {
    id: 'tuck-hold',
    category: 'legs',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 1,
    name: {
      en: 'Tuck hold',
      es: 'Posición de huevo',
      eu: 'Arrautza-jarrera',
    },
    description: {
      en: 'Hold a low downhill ski tuck: knees bent, chest over the thighs and hands in front of the face.',
      es: 'Aguanta la posición de huevo del esquí: rodillas flexionadas, pecho sobre los muslos y manos delante de la cara.',
      eu: 'Eutsi eskiko arrautza-jarrerari: belaunak tolestuta, bularra izterren gainean eta eskuak aurpegiaren aurrean.',
    },
    benefits: {
      en: 'Builds the thigh endurance of a long run, and unlike a wall sit your own balance does the work.',
      es: 'Da a los muslos la resistencia de una bajada larga y, a diferencia de la sentadilla en pared, el equilibrio lo pones tú.',
      eu: 'Izterrei jaitsiera luze baten erresistentzia ematen die eta, hormako squat isometrikoan ez bezala, oreka zuk jartzen duzu.',
    },
    risks: {
      en: 'The lower back tires if it rounds; keep it long and rise a little when the position slips.',
      es: 'La lumbar se cansa si se redondea; mantenla larga y sube un poco cuando pierdas la posición.',
      eu: 'Gerrialdea nekatu egiten da biribiltzen bada; mantendu luze eta igo pixka bat jarrera galtzean.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet hip-width apart.',
          es: 'De pie, con los pies a la anchura de la cadera.',
          eu: 'Zutik, oinak aldaken zabaleran.',
        },
        {
          en: 'Bend the knees and hips until the chest rests over the thighs, bring the hands together in front of the face and look ahead.',
          es: 'Flexiona rodillas y cadera hasta llevar el pecho sobre los muslos, junta las manos delante de la cara y mira al frente.',
          eu: 'Tolestu belaunak eta aldakak bularra izterren gainera eraman arte, elkartu eskuak aurpegiaren aurrean eta begiratu aurrera.',
        },
        {
          en: 'Keep the weight in the middle of the feet and breathe.',
          es: 'Mantén el peso en el centro de los pies y respira.',
          eu: 'Mantendu pisua oinen erdian eta hartu arnasa.',
        },
      ],
      mistakes: [
        {
          en: 'Sitting back on the heels.',
          es: 'Cargar el peso en los talones.',
          eu: 'Pisua orpoetan jartzea.',
        },
        {
          en: 'Rounding the back.',
          es: 'Redondear la espalda.',
          eu: 'Bizkarra biribiltzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, 'lower-back': 1 },
    sports: ['skiing'],
  },
  {
    id: 'jump-turn',
    category: 'legs',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'squat',
    level: 2,
    name: {
      en: 'Jump turns',
      es: 'Saltos con giro',
      eu: 'Jauziak biraketarekin',
    },
    description: {
      en: 'Jump, turn in the air and land softly on both feet, changing direction each time.',
      es: 'Salta, gira en el aire y aterriza suave con los dos pies, cambiando de sentido cada vez.',
      eu: 'Egin jauzi, biratu airean eta lurreratu leun bi oinekin, norabidea aldi bakoitzean aldatuz.',
    },
    benefits: {
      en: 'Teaches the legs to land and brake while the body turns, as on skis, on a snowboard or under the basket.',
      es: 'Enseña a las piernas a aterrizar y frenar mientras el cuerpo gira, como en esquís, en snowboard o bajo la canasta.',
      eu: 'Gorputza biratzen den bitartean lurreratzen eta balaztatzen irakasten die hankei, eskietan, snowboardean edo saski azpian bezala.',
    },
    risks: {
      en: 'Landing still turning twists the knees; begin with a quarter turn and go further only when every landing is still.',
      es: 'Aterrizar girando todavía retuerce las rodillas; empieza con un cuarto de vuelta y gira más solo cuando claves cada aterrizaje.',
      eu: 'Oraindik biratzen ari zarela lurreratzeak belaunak bihurritzen ditu; hasi bira laurden batekin eta biratu gehiago lurreratze guztiak geldiak direnean bakarrik.',
    },
    instructions: {
      steps: [
        {
          en: 'Bend the knees and swing the arms back.',
          es: 'Flexiona las rodillas y lleva los brazos atrás.',
          eu: 'Tolestu belaunak eta eraman besoak atzera.',
        },
        {
          en: 'Jump up, turn the whole body a quarter or half circle and land on both feet with the knees bent and over the toes.',
          es: 'Salta, gira todo el cuerpo un cuarto o media vuelta y aterriza con los dos pies, las rodillas flexionadas y sobre las puntas.',
          eu: 'Egin jauzi, biratu gorputz osoa bira laurden bat edo bira erdi bat, eta lurreratu bi oinekin, belaunak tolestuta eta oin-punten gainean.',
        },
        {
          en: 'Hold for a second, then jump back the other way.',
          es: 'Aguanta un segundo y salta de vuelta hacia el otro lado.',
          eu: 'Eutsi segundo batez eta egin jauzi beste aldera itzultzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with stiff legs or with the knees falling inward.',
          es: 'Caer con las piernas rígidas o las rodillas hacia dentro.',
          eu: 'Hankak zurrun edo belaunak barrura dituzula lurreratzea.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 2, obliques: 1 },
    sports: ['skiing', 'basketball', 'football', 'surfing'],
  },
  {
    id: 'reverse-nordic',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 2,
    name: {
      en: 'Reverse Nordic',
      es: 'Nórdico inverso',
      eu: 'Alderantzizko nordikoa',
    },
    description: {
      en: 'From the knees, lean back slowly in one straight line and come up with the thighs.',
      es: 'De rodillas, inclínate hacia atrás despacio en línea recta y vuelve con la fuerza de los muslos.',
      eu: 'Belauniko, makurtu atzera poliki lerro zuzenean eta itzuli izterren indarrarekin.',
    },
    benefits: {
      en: 'Strengthens the thighs while they lengthen, the braking work of skiing and running downhill, with no equipment.',
      es: 'Fortalece los muslos mientras se alargan, el trabajo de frenado de esquiar y correr cuesta abajo, sin material.',
      eu: 'Izterrak luzatzen diren bitartean indartzen ditu, eskian eta aldapa behera korrika egiteko balazta-lana, materialik gabe.',
    },
    risks: {
      en: 'Loads the front of the knees and leaves strong soreness at first; lean only a little, and skip it if kneeling hurts.',
      es: 'Carga la parte delantera de las rodillas y al principio deja muchas agujetas; inclínate poco y evítalo si te duele arrodillarte.',
      eu: 'Belaunen aurrealdea kargatzen du eta hasieran giharretako min handia uzten du; makurtu gutxi eta saihestu belaunikatzeak min ematen badizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on a mat with the knees hip-width apart and the arms crossed.',
          es: 'Arrodíllate en una esterilla con las rodillas a la anchura de la cadera y los brazos cruzados.',
          eu: 'Belaunikatu esterilla batean, belaunak aldaken zabaleran eta besoak gurutzatuta.',
        },
        {
          en: 'Squeeze the glutes, keep a straight line from knees to head and lean back as far as you can control.',
          es: 'Aprieta los glúteos, mantén una línea recta de rodillas a cabeza e inclínate hacia atrás hasta donde controles.',
          eu: 'Estutu gluteoak, mantendu lerro zuzena belaunetatik bururaino eta makurtu atzera kontrolatu ahal duzun arte.',
        },
        {
          en: 'Push the shins into the floor to come back up.',
          es: 'Empuja el suelo con las espinillas para volver.',
          eu: 'Bultzatu lurra bernekin itzultzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Bending at the hips and arching the back instead of moving in one piece.',
          es: 'Doblar la cadera y arquear la espalda en vez de moverse en bloque.',
          eu: 'Aldakak tolestea eta bizkarra arkuatzea bloke bakarrean mugitu beharrean.',
        },
      ],
    },
    muscles: { quads: 4, 'hip-flexors': 1, abs: 1 },
    sports: ['skiing', 'football', 'cycling', 'running'],
  },
  {
    id: 'surf-pop-up',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    level: 1,
    name: { en: 'Surf pop-up', es: 'Puesta en pie de surf', eu: 'Surfeko zutitzea' },
    description: {
      en: 'From lying face down, push up and bring the feet under you into a surf stance.',
      es: 'Desde tumbado boca abajo, empuja el suelo y lleva los pies debajo del cuerpo hasta la postura de surf.',
      eu: 'Ahoz behera etzanda, bultzatu lurra eta ekarri oinak gorputzaren azpira, surfeko jarreraraino.',
    },
    benefits: {
      en: 'Practices getting to your feet on the board, with a fast push and a stable landing.',
      es: 'Practica cómo ponerte en pie en la tabla, con un empuje rápido y una llegada estable.',
      eu: 'Taula gainean zutitzea lantzen du, bultzada azkarrarekin eta lurreratze egonkorrarekin.',
    },
    risks: {
      en: 'Loads the wrists and lands on bent knees; stop when the landing gets heavy or loses balance.',
      es: 'Carga las muñecas y se llega con las rodillas flexionadas; para cuando la llegada sea pesada o pierdas el equilibrio.',
      eu: 'Eskumuturrak kargatzen ditu eta belaunak tolestuta lurreratzen da; gelditu lurreratzea astuna denean edo oreka galtzean.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie face down with the hands beside the lower ribs.',
          es: 'Túmbate boca abajo con las manos junto a las costillas bajas.',
          eu: 'Etzan ahoz behera eskuak beheko saihetsen ondoan.',
        },
        {
          en: 'Push up fast, bring both feet under you and land side-on with the knees bent, the chest low and the eyes forward.',
          es: 'Empuja rápido, lleva los dos pies debajo del cuerpo y quédate de lado con las rodillas flexionadas, el pecho bajo y la mirada al frente.',
          eu: 'Bultzatu azkar, ekarri bi oinak gorputzaren azpira eta geratu alboz, belaunak tolestuta, bularra behean eta begirada aurrera.',
        },
      ],
      mistakes: [
        {
          en: 'Putting the knees down on the way.',
          es: 'Apoyar las rodillas por el camino.',
          eu: 'Bidean belaunak jartzea.',
        },
        {
          en: 'Looking at the feet.',
          es: 'Mirarse los pies.',
          eu: 'Oinei begiratzea.',
        },
      ],
      options: [
        {
          en: 'To make it easier, step one foot at a time.',
          es: 'Para hacerlo más fácil, lleva los pies de uno en uno.',
          eu: 'Errazteko, ekarri oinak banan-banan.',
        },
      ],
    },
    muscles: { chest: 2, triceps: 2, 'front-delts': 2, quads: 1, glutes: 1, abs: 1 },
    sports: ['surfing'],
  },
  {
    id: 'banded-squat-jump',
    category: 'legs',
    metric: 'reps',
    defaultValue: 4,
    equipment: ['resistance-band', 'dumbbell'],
    pattern: 'squat',
    takesWeight: false,
    level: 2,
    name: {
      en: 'Banded squat jump',
      es: 'Salto con bandas elásticas',
      eu: 'Banda elastikodun jauzia',
    },
    description: {
      en: 'Jump up against two long bands that cross over the body from heavy dumbbells on the floor.',
      es: 'Salta contra dos bandas largas cruzadas sobre el cuerpo y sujetas a mancuernas pesadas en el suelo.',
      eu: 'Egin jauzi gora gorputzaren gainean gurutzatzen diren bi banda luzeren kontra, lurreko mankuerna astunei lotuta.',
    },
    benefits: {
      en: 'The bands pull harder the higher you go, so the legs have to keep pushing fast until they leave the floor.',
      es: 'Las bandas tiran más cuanto más subes, así que las piernas tienen que seguir empujando rápido hasta despegar.',
      eu: 'Zenbat eta gorago, orduan eta gehiago tiratzen dute bandek; beraz, hankek azkar bultzatzen jarraitu behar dute lurretik altxatu arte.',
    },
    risks: {
      en: 'Only for people who already land well without bands. The dumbbells must be too heavy for the bands to move, and must not roll. Check the bands for cracks, and do another jump if the pull hurts the back or shoulders.',
      es: 'Solo si ya caes bien sin bandas. Las mancuernas deben pesar tanto que las bandas no las muevan, y no deben rodar. Revisa que las bandas no tengan grietas y haz otro salto si el tirón molesta en la espalda o los hombros.',
      eu: 'Bandarik gabe ondo lurreratzen direnentzat bakarrik. Mankuernek bandek mugitzeko astunegiak izan behar dute, eta ezin dute biratu. Begiratu bandek pitzadurarik ez dutela, eta egin beste jauzi bat tirakadak bizkarrean edo sorbaldetan min ematen badizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Put a heavy dumbbell on the floor on each side, just ahead of the feet. Loop a long band around each one.',
          es: 'Pon una mancuerna pesada en el suelo a cada lado, un poco por delante de los pies. Engancha una banda larga en cada una.',
          eu: 'Jarri mankuerna astun bat lurrean alde bakoitzean, oinak baino pixka bat aurrerago. Lotu banda luze bat bakoitzari.',
        },
        {
          en: 'Stand between them and cross the bands: each one goes over the opposite shoulder. Hold them at the chest.',
          es: 'Colócate entre ellas y cruza las bandas: cada una pasa por encima del hombro contrario. Sujétalas en el pecho.',
          eu: 'Jarri bien artean eta gurutzatu bandak: bakoitza kontrako sorbaldaren gainetik pasatzen da. Eutsi bularrean.',
        },
        {
          en: 'Bend the knees a little, jump as high as you can and land softly on both feet with the knees bent.',
          es: 'Flexiona un poco las rodillas, salta lo más alto que puedas y cae suave con los dos pies y las rodillas flexionadas.',
          eu: 'Tolestu pixka bat belaunak, egin jauzi ahalik eta gorena eta lurreratu leun bi oinekin, belaunak tolestuta.',
        },
        {
          en: 'Stand still for a moment before the next jump.',
          es: 'Quédate quieto un momento antes del siguiente salto.',
          eu: 'Egon geldi une batez hurrengo jauziaren aurretik.',
        },
      ],
      mistakes: [
        {
          en: 'Landing with the knees falling inward.',
          es: 'Meter las rodillas hacia dentro al caer.',
          eu: 'Lurreratzean belaunak barrura erortzea.',
        },
        {
          en: 'Going on when the jumps get lower.',
          es: 'Seguir cuando los saltos ya son más bajos.',
          eu: 'Jauziak baxuagoak direnean jarraitzea.',
        },
      ],
      options: [
        {
          en: 'Use a lighter band if you hardly leave the floor.',
          es: 'Usa una banda más floja si apenas despegas.',
          eu: 'Erabili banda arinagoa lurretik ia altxatzen ez bazara.',
        },
      ],
    },
    muscles: { quads: 2, glutes: 2, calves: 2 },
    sports: ['basketball', 'football', 'skiing'],
  },
  {
    id: 'door-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['door'],
    pattern: 'h-pull',
    level: 1,
    name: { en: 'Door row', es: 'Remo en la puerta', eu: 'Ateko arrauna' },
    description: {
      en: 'Holding a bed sheet shut in a door, lean back and pull your chest toward the door.',
      es: 'Con una sábana sujeta en una puerta cerrada, inclínate hacia atrás y lleva el pecho hacia la puerta.',
      eu: 'Ate itxi batean harrapatutako izara bati helduta, makurtu atzera eta eraman bularra ate aldera.',
    },
    benefits: {
      en: 'Trains the upper back and the biceps at home, and your feet set how hard it is.',
      es: 'Trabaja la espalda alta y los bíceps en casa, y la dificultad la decides con los pies.',
      eu: 'Goiko bizkarra eta bizepsak etxean lantzen ditu, eta zailtasuna oinekin aukeratzen duzu.',
    },
    risks: {
      en: 'Use a solid door that opens away from you, so that your pull keeps it shut. Lock it if you can and tug hard on the sheet before every set. A thin door or a worn sheet can give way: choose another exercise.',
      es: 'Usa una puerta maciza que se abra hacia el lado contrario al tuyo, para que tu tirón la mantenga cerrada. Échale la llave si puedes y da un tirón fuerte a la sábana antes de cada serie. Una puerta fina o una sábana gastada pueden ceder: elige otro ejercicio.',
      eu: 'Erabili zuregandik urrunduz irekitzen den ate sendo bat, tiratzean itxita eusteko. Giltzatu ahal baduzu, eta eman tirakada indartsua izarari serie bakoitzaren aurretik. Ate mehe batek edo izara higatu batek huts egin dezake: aukeratu beste ariketa bat.',
    },
    instructions: {
      steps: [
        {
          en: 'Knot the ends of two sheets, throw the knots over the top of the door and close it, so that they stay on the far side.',
          es: 'Haz un nudo en la punta de dos sábanas, pasa los nudos por encima de la puerta y ciérrala, para que queden al otro lado.',
          eu: 'Egin korapilo bat bi izararen muturrean, pasatu korapiloak atearen gainetik eta itxi atea, beste aldean gera daitezen.',
        },
        {
          en: 'Hold one sheet in each hand, step back and lean back on straight arms, with the body in one line.',
          es: 'Agarra una sábana con cada mano, da unos pasos atrás e inclínate hacia atrás con los brazos estirados y el cuerpo en línea recta.',
          eu: 'Heldu izara bat esku bakoitzarekin, eman urrats batzuk atzera eta makurtu atzera besoak luzatuta, gorputza lerro zuzenean.',
        },
        {
          en: 'Drive the elbows back and squeeze the shoulder blades together, then go back slowly.',
          es: 'Lleva los codos atrás y junta los omóplatos; vuelve despacio.',
          eu: 'Eraman ukondoak atzera eta elkartu omoplatoak; itzuli poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
        {
          en: 'Shrugging the shoulders.',
          es: 'Encoger los hombros.',
          eu: 'Sorbaldak igotzea.',
        },
      ],
      options: [
        {
          en: 'One foot behind makes it easier; feet closer to the door make it harder.',
          es: 'Con un pie más atrás es más fácil; con los pies más cerca de la puerta, más difícil.',
          eu: 'Oin bat atzerago jarrita errazagoa da; oinak atetik hurbilago, zailagoa.',
        },
      ],
    },
    muscles: { 'upper-back': 3, lats: 2, biceps: 2, 'rear-delts': 2 },
    sports: ['climbing', 'rowing', 'swimming'],
  },
  {
    id: 'door-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['door'],
    pattern: 'v-pull',
    level: 1,
    name: { en: 'Door pulldown', es: 'Jalón en la puerta', eu: 'Ateko tiraketa' },
    description: {
      en: 'Sitting under a bed sheet shut in a door, pull yourself up off the floor.',
      es: 'Sentado bajo una sábana sujeta en una puerta cerrada, tira para levantarte del suelo.',
      eu: 'Ate itxi batean harrapatutako izara baten azpian eserita, tiratu zure burua lurretik altxatzeko.',
    },
    benefits: {
      en: 'Trains the sides of the back like a pull-up, with as much help from the legs as you need.',
      es: 'Trabaja los laterales de la espalda como una dominada, con toda la ayuda de las piernas que necesites.',
      eu: 'Bizkarraren alboak dominada batek bezala lantzen ditu, hanken behar adina laguntzarekin.',
    },
    risks: {
      en: 'Use a solid door that opens away from you, so that your pull keeps it shut. Lock it if you can and tug hard on the sheet before every set. A thin door or a worn sheet can give way: choose another exercise.',
      es: 'Usa una puerta maciza que se abra hacia el lado contrario al tuyo, para que tu tirón la mantenga cerrada. Échale la llave si puedes y da un tirón fuerte a la sábana antes de cada serie. Una puerta fina o una sábana gastada pueden ceder: elige otro ejercicio.',
      eu: 'Erabili zuregandik urrunduz irekitzen den ate sendo bat, tiratzean itxita eusteko. Giltzatu ahal baduzu, eta eman tirakada indartsua izarari serie bakoitzaren aurretik. Ate mehe batek edo izara higatu batek huts egin dezake: aukeratu beste ariketa bat.',
    },
    instructions: {
      steps: [
        {
          en: 'Knot the ends of two sheets, throw the knots over the top of the door and close it, so that they stay on the far side.',
          es: 'Haz un nudo en la punta de dos sábanas, pasa los nudos por encima de la puerta y ciérrala, para que queden al otro lado.',
          eu: 'Egin korapilo bat bi izararen muturrean, pasatu korapiloak atearen gainetik eta itxi atea, beste aldean gera daitezen.',
        },
        {
          en: 'Sit on the floor facing the door, knees bent and feet flat. Hold the sheets high with straight arms.',
          es: 'Siéntate en el suelo mirando a la puerta, con las rodillas flexionadas y los pies apoyados. Agarra las sábanas arriba con los brazos estirados.',
          eu: 'Eseri lurrean ateari begira, belaunak tolestuta eta oinak lurrean. Heldu izarei goian besoak luzatuta.',
        },
        {
          en: 'Pull the elbows down and back to lift the body. Use the legs only as much as you need.',
          es: 'Lleva los codos abajo y atrás para levantar el cuerpo. Ayúdate con las piernas solo lo necesario.',
          eu: 'Eraman ukondoak behera eta atzera gorputza altxatzeko. Lagundu hankekin behar beste bakarrik.',
        },
        {
          en: 'Lower slowly to the floor.',
          es: 'Baja despacio hasta el suelo.',
          eu: 'Jaitsi poliki lurreraino.',
        },
      ],
      mistakes: [
        {
          en: 'Standing up with the legs.',
          es: 'Levantarse con las piernas.',
          eu: 'Hankekin altxatzea.',
        },
        {
          en: 'Dropping down.',
          es: 'Dejarse caer.',
          eu: 'Kolpean erortzen uztea.',
        },
      ],
      options: [
        {
          en: 'To make it harder, straighten the legs little by little.',
          es: 'Para hacerlo más difícil, estira las piernas poco a poco.',
          eu: 'Zailagoa egiteko, luzatu hankak pixkanaka.',
        },
      ],
    },
    muscles: { lats: 3, biceps: 2, 'upper-back': 2, forearms: 1 },
    sports: ['climbing', 'swimming', 'rowing'],
  },
  {
    id: 'wall-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['wall'],
    pattern: 'h-push',
    level: 1,
    name: { en: 'Wall push-up', es: 'Flexión en la pared', eu: 'Hormako flexioa' },
    description: {
      en: 'Push-up standing up, with the hands on a wall.',
      es: 'Flexión de pie, con las manos en una pared.',
      eu: 'Flexioa zutik, eskuak horman jarrita.',
    },
    benefits: {
      en: 'The gentlest push-up: a first step toward the floor for the chest, shoulders and arms.',
      es: 'La flexión más suave: un primer paso hacia el suelo para pecho, hombros y brazos.',
      eu: 'Flexiorik samurrena: lurrerako lehen urratsa bular, sorbalda eta besoentzat.',
    },
    risks: {
      en: 'Very low risk. Wear shoes that grip and stand on a dry floor so that the feet cannot slide.',
      es: 'Riesgo muy bajo. Usa calzado que agarre y un suelo seco para que los pies no resbalen.',
      eu: 'Arrisku oso txikia. Erabili ondo heltzen duen oinetakoa eta lur lehorra, oinak irrista ez daitezen.',
    },
    instructions: {
      steps: [
        {
          en: "Stand at arm's length from the wall, feet hip-width apart.",
          es: 'Ponte a un brazo de distancia de la pared, con los pies a la anchura de la cadera.',
          eu: 'Jarri hormatik beso bateko distantziara, oinak aldaken zabaleran.',
        },
        {
          en: 'Put the palms on it at shoulder height and shoulder width, fingers up.',
          es: 'Apoya las palmas a la altura y la anchura de los hombros, con los dedos hacia arriba.',
          eu: 'Jarri esku-ahurrak horman, sorbalden altueran eta zabaleran, hatzak gora begira.',
        },
        {
          en: 'Keep the body in one line, bend the elbows diagonally back until the nose almost touches the wall, and push back slowly.',
          es: 'Con el cuerpo en línea recta, dobla los codos en diagonal hacia atrás hasta que la nariz casi toque la pared, y empuja despacio.',
          eu: 'Gorputza lerro zuzenean duzula, tolestu ukondoak diagonalean atzera sudurrak ia horma ukitu arte, eta bultzatu poliki.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop forward.',
          es: 'Dejar caer la cadera hacia delante.',
          eu: 'Aldakak aurrera erortzen uztea.',
        },
        {
          en: 'Rushing.',
          es: 'Ir con prisa.',
          eu: 'Presaka aritzea.',
        },
      ],
      options: [
        {
          en: 'Feet closer to the wall make it easier; farther away, harder.',
          es: 'Con los pies más cerca de la pared es más fácil; más lejos, más difícil.',
          eu: 'Oinak hormatik hurbilago, errazagoa; urrunago, zailagoa.',
        },
      ],
    },
    muscles: { chest: 2, triceps: 2, 'front-delts': 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'knee-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    pattern: 'h-push',
    takesWeight: false,
    level: 1,
    name: {
      en: 'Knee push-up',
      es: 'Flexión con las rodillas apoyadas',
      eu: 'Flexioa belaunak lurrean',
    },
    description: {
      en: 'Push-up on the floor with the knees down, one straight line from head to knees.',
      es: 'Flexión en el suelo con las rodillas apoyadas, en línea recta de la cabeza a las rodillas.',
      eu: 'Lurreko flexioa belaunak jarrita, lerro zuzenean burutik belaunetara.',
    },
    benefits: {
      en: 'The arms push about half of your weight instead of two thirds, so you can practice the whole movement on the floor before the regular push-up.',
      es: 'Los brazos empujan más o menos la mitad de tu peso en vez de dos tercios, así que puedes practicar el recorrido completo en el suelo antes de la flexión normal.',
      eu: 'Besoek zure pisuaren erdia inguru bultzatzen dute, bi herenen ordez; beraz, mugimendu osoa lurrean landu dezakezu flexio arruntaren aurretik.',
    },
    risks: {
      en: 'Low risk. Kneel on a mat or a folded towel. If the knees still hurt, put the hands on a bench or a wall instead.',
      es: 'Riesgo bajo. Apoya las rodillas en una esterilla o una toalla doblada. Si aun así te duelen, pon las manos en un banco o en la pared.',
      eu: 'Arrisku txikia. Jarri belaunak esterilla edo eskuoihal tolestu baten gainean. Hala ere min ematen badute, jarri eskuak banku batean edo horman.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel and place the hands on the floor a little wider than the shoulders.',
          es: 'Ponte de rodillas y apoya las manos en el suelo algo más separadas que los hombros.',
          eu: 'Belaunikatu eta jarri eskuak lurrean sorbaldak baino pixka bat zabalago.',
        },
        {
          en: 'Walk the hands forward until head, hips and knees make one straight line, with the weight just above the kneecaps. Tighten the belly and glutes.',
          es: 'Lleva las manos hacia delante hasta que cabeza, cadera y rodillas formen una línea recta, con el peso justo por encima de las rótulas. Aprieta abdomen y glúteos.',
          eu: 'Eraman eskuak aurrera burua, aldakak eta belaunak lerro zuzenean egon arte, pisua belaun-hezurren gainaldean duzula. Estutu sabela eta gluteoak.',
        },
        {
          en: 'Lower until the chest is almost on the floor, with the elbows pointing diagonally back, then push up.',
          es: 'Baja hasta que el pecho casi toque el suelo, con los codos en diagonal hacia atrás, y sube.',
          eu: 'Jaitsi bularrak lurra ia ukitu arte, ukondoak diagonalean atzera begira, eta bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Leaving the hips up and back, which takes the work off the chest.',
          es: 'Dejar la cadera arriba y atrás, lo que quita trabajo al pecho.',
          eu: 'Aldakak goian eta atzean uztea, bularrari lana kentzen baitio.',
        },
        {
          en: 'Letting the hips sag.',
          es: 'Hundir la cadera.',
          eu: 'Aldakak hondoratzea.',
        },
      ],
      options: [
        {
          en: 'When 12 reps are easy, try lowering slowly from the toes and coming up from the knees.',
          es: 'Cuando 12 repeticiones sean fáciles, prueba a bajar despacio sobre los pies y subir con las rodillas apoyadas.',
          eu: '12 errepikapen errazak direnean, saiatu oin-punten gainean poliki jaisten eta belaunak jarrita igotzen.',
        },
      ],
    },
    muscles: { chest: 2, triceps: 2, 'front-delts': 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'chin-over-bar-hold',
    category: 'back',
    metric: 'time',
    defaultValue: 10,
    equipment: ['pull-up-bar'],
    pattern: 'v-pull',
    level: 1,
    name: {
      en: 'Chin-over-bar hold',
      es: 'Isométrico con la barbilla sobre la barra',
      eu: 'Eustea kokotsa barraren gainean',
    },
    description: {
      en: 'Hold the top of a chin-up, with the arms bent and the chin over the bar.',
      es: 'Aguanta arriba en una dominada supina, con los brazos doblados y la barbilla por encima de la barra.',
      eu: 'Eutsi dominada supinuaren goialdean, besoak tolestuta eta kokotsa barraren gainetik.',
    },
    benefits: {
      en: 'Builds the strength of the top of a pull-up before you can do one, and the bent-arm strength of climbing.',
      es: 'Da la fuerza de la parte alta de la dominada antes de que te salga una, y la de aguantar con los brazos doblados al escalar.',
      eu: 'Dominadaren goialdeko indarra ematen du lehenengoa atera aurretik, eta eskaladan besoak tolestuta eusteko indarra.',
    },
    risks: {
      en: 'It works the elbows hard: keep the holds short at first, and stop if the inside of the elbow hurts. Have a box under your feet so that you never drop from the bar.',
      es: 'Exige mucho a los codos: al principio aguanta poco tiempo, y para si te duele la parte interior del codo. Ten un cajón bajo los pies para no dejarte caer de la barra.',
      eu: 'Ukondoei asko eskatzen die: hasieran eutsi denbora gutxiz, eta gelditu ukondoaren barrualdeak min ematen badizu. Izan kaxa bat oinen azpian, barratik behera ez erortzeko.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand on a box and hold the bar at shoulder width or a little closer, palms facing you.',
          es: 'Súbete a un cajón y agarra la barra al ancho de los hombros o algo más cerrado, con las palmas hacia ti.',
          eu: 'Igo kaxa batera eta heldu barrari sorbalden zabaleran edo pixka bat estuago, esku-ahurrak zuri begira.',
        },
        {
          en: 'With the chin already over the bar, pull the shoulders down, bring the elbows close to the body and lift the feet off the box.',
          es: 'Con la barbilla ya por encima de la barra, baja los hombros, pega los codos al cuerpo y levanta los pies del cajón.',
          eu: 'Kokotsa jada barraren gainetik duzula, jaitsi sorbaldak, hurbildu ukondoak gorputzera eta altxatu oinak kaxatik.',
        },
        {
          en: 'Hold still with the belly tight and keep breathing.',
          es: 'Aguanta quieto con el abdomen apretado y sin dejar de respirar.',
          eu: 'Eutsi geldi sabela estututa, arnasa hartzeari utzi gabe.',
        },
        {
          en: 'When the chin starts to drop, put the feet back on the box.',
          es: 'Cuando la barbilla empiece a bajar, vuelve a apoyar los pies en el cajón.',
          eu: 'Kokotsa jaisten hasten denean, jarri berriro oinak kaxaren gainean.',
        },
      ],
      mistakes: [
        {
          en: 'Stretching the neck to keep the chin up while the body sinks.',
          es: 'Estirar el cuello para mantener la barbilla arriba mientras el cuerpo baja.',
          eu: 'Lepoa luzatzea kokotsa goian edukitzeko, gorputza jaisten den bitartean.',
        },
        {
          en: 'Letting the shoulders rise to the ears.',
          es: 'Dejar que los hombros suban hacia las orejas.',
          eu: 'Sorbaldak belarrietara igotzen uztea.',
        },
        {
          en: 'Holding the breath.',
          es: 'Aguantar la respiración.',
          eu: 'Arnasari eustea.',
        },
      ],
      options: [
        {
          en: 'If it is too hard, leave one foot lightly on the box.',
          es: 'Si te cuesta demasiado, deja un pie apoyado con suavidad en el cajón.',
          eu: 'Zailegia bada, utzi oin bat kaxaren gainean arin bermatuta.',
        },
        {
          en: 'When 30 seconds are easy, lower yourself slowly at the end instead of stepping on the box.',
          es: 'Cuando 30 segundos sean fáciles, termina bajando despacio en vez de pisar el cajón.',
          eu: '30 segundo errazak direnean, amaitu poliki jaitsiz, kaxa zapaldu ordez.',
        },
      ],
    },
    muscles: { lats: 3, biceps: 3, 'upper-back': 2, forearms: 2 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'split-squat-hold',
    perSide: true,
    category: 'legs',
    metric: 'time',
    defaultValue: 20,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'lunge',
    level: 1,
    name: {
      en: 'Split squat hold',
      es: 'Sentadilla dividida isométrica',
      eu: 'Squat zatitu isometrikoa',
    },
    description: {
      en: 'Hold the bottom of a split squat, with the back knee just above the floor.',
      es: 'Aguanta abajo en una sentadilla dividida, con la rodilla de atrás justo por encima del suelo.',
      eu: 'Eutsi squat zatituaren behealdean, atzeko belauna lurretik gertu, ukitu gabe.',
    },
    benefits: {
      en: 'Most of the load is on one leg, unlike a wall sit. It also teaches the low position of a lunge without moving.',
      es: 'Casi toda la carga va a una pierna, a diferencia de la sentadilla en pared. Además enseña la posición baja de la zancada sin moverte.',
      eu: 'Karga gehiena hanka batek hartzen du, hormako squat isometrikoan ez bezala. Gainera, aurrerapausoaren posizio baxua irakasten du, mugitu gabe.',
    },
    risks: {
      en: 'Low risk; the burning in the thigh is normal. Hold higher if the front knee hurts, and put a mat under the back knee.',
      es: 'Riesgo bajo; el ardor en el muslo es normal. Quédate más arriba si te duele la rodilla de delante, y pon una esterilla bajo la de atrás.',
      eu: 'Arrisku txikia; izterreko erredura normala da. Geratu gorago aurreko belaunak min ematen badizu, eta jarri esterilla bat atzekoaren azpian.',
    },
    instructions: {
      steps: [
        {
          en: 'Take a long step forward and stay there, with the feet hip-width apart and the back heel lifted.',
          es: 'Da un paso largo adelante y quédate ahí, con los pies al ancho de la cadera y el talón de atrás levantado.',
          eu: 'Eman urrats luze bat aurrera eta geratu hor, oinak aldaken zabaleran eta atzeko orpoa altxatuta.',
        },
        {
          en: 'Lower straight down until the back knee almost touches the floor and the front shin is close to upright.',
          es: 'Baja recto hasta que la rodilla de atrás casi toque el suelo y la espinilla de delante quede casi vertical.',
          eu: 'Jaitsi zuzen atzeko belaunak lurra ia ukitu arte, aurreko bernezurra ia bertikal duzula.',
        },
        {
          en: 'Hold still, with the weight on the whole front foot, and breathe.',
          es: 'Aguanta quieto, con el peso en todo el pie de delante, y respira.',
          eu: 'Eutsi geldi, pisua aurreko oin osoan duzula, eta hartu arnasa.',
        },
        {
          en: 'Push through the front foot to come up, and switch legs.',
          es: 'Empuja con el pie de delante para subir y cambia de pierna.',
          eu: 'Bultzatu aurreko oinarekin igotzeko, eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the front knee fall inward: keep it over the toes.',
          es: 'Meter la rodilla de delante hacia dentro: mantenla en línea con los dedos del pie.',
          eu: 'Aurreko belauna barrura erortzea: mantendu oin-puntaren lerroan.',
        },
        {
          en: 'Resting the back knee on the floor or the hands on the thigh.',
          es: 'Apoyar la rodilla de atrás en el suelo o las manos en el muslo.',
          eu: 'Atzeko belauna lurrean edo eskuak izterrean bermatzea.',
        },
        {
          en: 'Lifting the front heel.',
          es: 'Levantar el talón de delante.',
          eu: 'Aurreko orpoa altxatzea.',
        },
      ],
      options: [
        {
          en: 'If you cannot keep the position, hold halfway down.',
          es: 'Si no puedes mantener la posición, aguanta a media bajada.',
          eu: 'Posizioari ezin badiozu eutsi, geratu erdibidean.',
        },
        {
          en: 'When 45 seconds are easy, hold a dumbbell in each hand at your sides.',
          es: 'Cuando 45 segundos sean fáciles, lleva una mancuerna en cada mano a los lados.',
          eu: '45 segundo errazak direnean, eutsi mankuerna bati esku bakoitzean, alboetan.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 2, adductors: 1, hamstrings: 1 },
    sports: ['skiing', 'surfing', 'climbing', 'martial-arts', 'tennis', 'padel'],
  },
  {
    id: 'calf-raise-hold',
    category: 'legs',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Calf raise hold',
      es: 'Elevación de talones isométrica',
      eu: 'Orpo-igoera isometrikoa',
    },
    description: {
      en: 'Stand on the balls of the feet with the heels high, and stay there.',
      es: 'Ponte de puntillas con los talones bien altos y quédate ahí.',
      eu: 'Jarri behatz-puntetan orpoak ondo altxatuta, eta geratu hor.',
    },
    benefits: {
      en: 'Trains the calves to stay firm for longer, as running and jumping ask, without equipment or movement.',
      es: 'Entrena los gemelos para seguir firmes más tiempo, como piden correr y saltar, sin material ni movimiento.',
      eu: 'Bikiak denbora luzeagoz irmo eusteko lantzen ditu, korrika egiteak eta jauziek eskatzen duten bezala, materialik eta mugimendurik gabe.',
    },
    risks: {
      en: 'Very low risk. If the Achilles tendon is sore, hold halfway up, and see a physiotherapist if it does not get better.',
      es: 'Riesgo muy bajo. Si tienes molestias en el tendón de Aquiles, quédate a media altura, y consulta a un fisioterapeuta si no mejora.',
      eu: 'Arrisku oso txikia. Akilesen tendoian mina baduzu, geratu erdi bidean, eta joan fisioterapeutarengana hobetzen ez bada.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand with the feet hip-width apart and a hand on a wall for balance.',
          es: 'Ponte de pie con los pies al ancho de la cadera y una mano en la pared para no perder el equilibrio.',
          eu: 'Jarri zutik oinak aldaken zabaleran, esku bat horman orekari eusteko.',
        },
        {
          en: 'Rise as high as you can, with straight knees and the weight on the ball of the big toe.',
          es: 'Sube todo lo que puedas, con las rodillas estiradas y el peso en la base del dedo gordo.',
          eu: 'Igo ahal duzun guztia, belaunak luzatuta eta pisua behatz lodiaren oinarrian.',
        },
        {
          en: 'Stay at the same height and breathe. Lower the heels slowly to finish.',
          es: 'Mantén la misma altura y respira. Baja los talones despacio para terminar.',
          eu: 'Mantendu altuera bera eta hartu arnasa. Jaitsi orpoak poliki amaitzeko.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the heels sink little by little.',
          es: 'Dejar que los talones bajen poco a poco.',
          eu: 'Orpoak pixkanaka jaisten uztea.',
        },
        {
          en: 'Rolling onto the outside of the feet.',
          es: 'Cargar el peso en el borde exterior de los pies.',
          eu: 'Pisua oinen kanpoko ertzera eramatea.',
        },
        {
          en: 'Leaning on the wall.',
          es: 'Echar el peso contra la pared.',
          eu: 'Horman bermatzea.',
        },
      ],
      options: [
        {
          en: 'When 45 seconds are easy, do it on one leg, the same time on each.',
          es: 'Cuando 45 segundos sean fáciles, hazlo a una pierna, el mismo tiempo con cada una.',
          eu: '45 segundo errazak direnean, egin hanka bakarrarekin, denbora bera bakoitzarekin.',
        },
        {
          en: 'Bend the knees a little to work the deep part of the calf more.',
          es: 'Dobla un poco las rodillas para trabajar más la parte profunda de la pantorrilla.',
          eu: 'Tolestu belaunak pixka bat bernako muskulu sakona gehiago lantzeko.',
        },
      ],
    },
    muscles: { calves: 3 },
    sports: ['running', 'basketball', 'hiking', 'climbing', 'tennis', 'padel'],
  },
  {
    id: 'single-leg-bridge-hold',
    perSide: true,
    category: 'legs',
    metric: 'time',
    defaultValue: 20,
    equipment: ['bodyweight'],
    optionalEquipment: ['dumbbell'],
    pattern: 'hinge',
    level: 1,
    name: {
      en: 'Single-leg bridge hold',
      es: 'Puente de glúteo isométrico a una pierna',
      eu: 'Gluteo-zubi isometrikoa hanka bakarrarekin',
    },
    description: {
      en: 'Lying on the back, hold the hips up with one foot on the floor and the other leg straight.',
      es: 'Tumbado boca arriba, aguanta con la cadera arriba, un pie en el suelo y la otra pierna estirada.',
      eu: 'Ahoz gora etzanda, eutsi aldakak goian, oin bat lurrean eta beste hanka luzatuta dituzula.',
    },
    benefits: {
      en: 'Trains the glutes and the back of the thigh one side at a time, and teaches the hips to stay level, as in running.',
      es: 'Entrena los glúteos y la parte trasera del muslo de un lado cada vez, y enseña a mantener la cadera nivelada, como al correr.',
      eu: 'Gluteoak eta izterraren atzealdea aldeka lantzen ditu, eta aldakak maila berean mantentzen irakasten du, korrika egitean bezala.',
    },
    risks: {
      en: 'Very low risk. If the back of the thigh cramps, bring the foot closer to the hips.',
      es: 'Riesgo muy bajo. Si te da un calambre detrás del muslo, acerca el pie a la cadera.',
      eu: 'Arrisku oso txikia. Izterraren atzealdean karranpa izanez gero, hurbildu oina aldaketara.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your back with one foot flat close to the hips and the other leg straight.',
          es: 'Túmbate boca arriba con un pie plano cerca de la cadera y la otra pierna estirada.',
          eu: 'Etzan ahoz gora oin bat lau aldaketatik gertu eta beste hanka luzatuta.',
        },
        {
          en: 'Push through the heel and lift the hips until the body and the straight leg make one line.',
          es: 'Empuja con el talón y sube la cadera hasta que el cuerpo y la pierna estirada formen una línea.',
          eu: 'Bultzatu orpoarekin eta igo aldakak gorputzak eta hanka luzatuak lerro bat egin arte.',
        },
        {
          en: 'Squeeze the glute, keep both sides of the hips at the same height and breathe.',
          es: 'Aprieta el glúteo, mantén los dos lados de la cadera a la misma altura y respira.',
          eu: 'Estutu gluteoa, mantendu aldakaren bi aldeak altuera berean eta hartu arnasa.',
        },
        {
          en: 'Lower slowly and switch legs.',
          es: 'Baja despacio y cambia de pierna.',
          eu: 'Jaitsi poliki eta aldatu hanka.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the side of the straight leg drop.',
          es: 'Dejar caer el lado de la pierna estirada.',
          eu: 'Hanka luzatuaren aldea erortzen uztea.',
        },
        {
          en: 'Arching the lower back to go higher.',
          es: 'Arquear la zona lumbar para subir más.',
          eu: 'Gerrialdea arkuatzea gehiago igotzeko.',
        },
      ],
      options: [
        {
          en: 'If it is too hard, hold with both feet on the floor.',
          es: 'Si te cuesta demasiado, aguanta con los dos pies en el suelo.',
          eu: 'Zailegia bada, eutsi bi oinak lurrean dituzula.',
        },
        {
          en: 'Move the foot further from the hips to work the back of the thigh more.',
          es: 'Aleja el pie de la cadera para trabajar más la parte trasera del muslo.',
          eu: 'Urrundu oina aldaketatik izterraren atzealdea gehiago lantzeko.',
        },
        {
          en: 'When 30 seconds are easy, hold a dumbbell on the hip of the working leg, over a towel.',
          es: 'Cuando 30 segundos sean fáciles, sujeta una mancuerna sobre la cadera de la pierna que trabaja, con una toalla debajo.',
          eu: '30 segundo errazak direnean, eutsi mankuerna bati lan egiten duen hankaren aldakaren gainean, toalla bat azpian duela.',
        },
      ],
    },
    muscles: { glutes: 3, hamstrings: 2, abs: 1, 'lower-back': 1 },
    sports: ['running', 'cycling', 'football', 'hiking'],
  },
  {
    id: 'raised-pike-push-up',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 6,
    equipment: ['stairs'],
    pattern: 'v-push',
    level: 2,
    name: {
      en: 'Raised-feet pike push-up',
      es: 'Flexión en pica con pies elevados',
      eu: 'Flexio pikuan oinak altxatuta',
    },
    description: {
      en: 'Pike push-up with the feet on a step, so the shoulders carry more of your weight.',
      es: 'Flexión en pica con los pies en un escalón, para que los hombros carguen más peso.',
      eu: 'Flexio pikuan oinak eskailera-maila batean jarrita, sorbaldek pisu gehiago har dezaten.',
    },
    benefits: {
      en: 'A harder shoulder press without weights, and the step between the pike and the handstand push-up.',
      es: 'Un empuje de hombros más duro sin pesas, y el paso entre la flexión en pica y la flexión haciendo el pino.',
      eu: 'Sorbalden bultzada gogorragoa pisurik gabe, eta pikuko flexioaren eta eskuen gaineko flexioaren arteko urratsa.',
    },
    risks: {
      en: 'You can land on your head when tired. Do it only when floor pike push-ups feel easy, start on the lowest step and stop before your arms give way.',
      es: 'Puedes caer de cabeza si te cansas. Hazlo solo cuando las flexiones en pica en el suelo te resulten fáciles, empieza en el escalón más bajo y para antes de que te fallen los brazos.',
      eu: 'Nekatuta buruz gain eror zaitezke. Egin lurreko flexioak pikuan errazak zaizkizunean bakarrik, hasi maila baxuenean eta gelditu besoek huts egin aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Put the hands on the floor in front of the stairs, facing away from them, and the toes on the first or second step.',
          es: 'De espaldas a la escalera, pon las manos en el suelo delante de ella y las puntas de los pies en el primer o segundo escalón.',
          eu: 'Eskailerari bizkarra emanda, jarri eskuak lurrean haren aurrean eta oin-puntak lehen edo bigarren mailan.',
        },
        {
          en: 'Walk the hands back until the hips are high, over the shoulders.',
          es: 'Acerca las manos hasta que la cadera quede alta, sobre los hombros.',
          eu: 'Hurbildu eskuak aldakak goian, sorbalden gainean, egon arte.',
        },
        {
          en: 'Bend the elbows and lower the head slowly to a point slightly in front of the hands, so that head and hands make a triangle. Push back up.',
          es: 'Dobla los codos y baja despacio la cabeza a un punto algo por delante de las manos, de modo que cabeza y manos formen un triángulo. Empuja hacia arriba.',
          eu: 'Tolestu ukondoak eta jaitsi burua poliki eskuen aurretxoko puntu batera, buruak eta eskuek triangelu bat egin dezaten. Bultzatu gora.',
        },
      ],
      mistakes: [
        {
          en: 'Letting the hips drop.',
          es: 'Dejar caer la cadera.',
          eu: 'Aldakak erortzen uztea.',
        },
        {
          en: 'Opening the elbows wide.',
          es: 'Abrir mucho los codos.',
          eu: 'Ukondoak asko irekitzea.',
        },
      ],
    },
    muscles: { 'front-delts': 3, triceps: 3, 'upper-back': 1 },
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'floor-dip',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'isolation',
    level: 1,
    name: { en: 'Floor dip', es: 'Fondo en el suelo', eu: 'Lurreko fondoa' },
    description: {
      en: 'Belly up on hands and feet, bend the elbows a little and push back up.',
      es: 'Boca arriba sobre manos y pies, dobla un poco los codos y empuja.',
      eu: 'Ahoz gora esku eta oinen gainean, tolestu ukondoak pixka bat eta bultzatu gora.',
    },
    benefits: {
      en: 'Trains the triceps on the bare floor, with a short range that suits beginners.',
      es: 'Entrena el tríceps en el suelo, con un recorrido corto que va bien para empezar.',
      eu: 'Trizepsa lurrean bertan lantzen du, hasiberrientzat egokia den ibilbide laburrarekin.',
    },
    risks: {
      en: 'Having the arms behind you stretches the front of the shoulder. Go less deep if you feel it there, and stop if it hurts.',
      es: 'Tener los brazos detrás estira la parte delantera del hombro. Baja menos si lo notas ahí y para si duele.',
      eu: 'Besoak atzean edukitzeak sorbaldaren aurrealdea luzatzen du. Jaitsi gutxiago hor sentitzen baduzu, eta gelditu min ematen badu.',
    },
    instructions: {
      steps: [
        {
          en: 'Sit with the knees bent and the feet flat, the hands on the floor behind the hips and the fingers toward the feet. Lift the hips.',
          es: 'Siéntate con las rodillas flexionadas y los pies apoyados, las manos en el suelo detrás de la cadera y los dedos hacia los pies. Sube la cadera.',
          eu: 'Eseri belaunak tolestuta eta oinak lurrean, eskuak lurrean aldaken atzean eta hatzak oinetarantz. Altxatu aldakak.',
        },
        {
          en: 'Bend the elbows straight back to lower the body a few centimeters, then push until the arms are straight, without locking them hard.',
          es: 'Dobla los codos hacia atrás para bajar el cuerpo unos centímetros y empuja hasta estirar los brazos, sin bloquearlos con fuerza.',
          eu: 'Tolestu ukondoak atzerantz gorputza zentimetro batzuk jaisteko, eta bultzatu besoak luzatu arte, indarrez blokeatu gabe.',
        },
      ],
      mistakes: [
        {
          en: 'Pushing with the legs.',
          es: 'Empujar con las piernas.',
          eu: 'Hankekin bultzatzea.',
        },
        {
          en: 'Moving only the hips.',
          es: 'Mover solo la cadera.',
          eu: 'Aldakak bakarrik mugitzea.',
        },
        {
          en: 'Going too fast.',
          es: 'Ir demasiado rápido.',
          eu: 'Azkarregi joatea.',
        },
      ],
      options: [
        {
          en: 'To make it easier, leave the hips on the floor and lean back into the arms.',
          es: 'Para hacerlo más fácil, deja la cadera en el suelo e inclínate hacia atrás sobre los brazos.',
          eu: 'Errazagoa egiteko, utzi aldakak lurrean eta makurtu atzera besoen gainean.',
        },
      ],
    },
    muscles: { triceps: 3, 'front-delts': 1 },
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'dumbbell-box-step-over',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['box', 'dumbbell'],
    pattern: 'lunge',
    warmupSets: false,
    level: 2,
    name: {
      en: 'Dumbbell box step-over',
      es: 'Paso sobre el cajón con mancuernas',
      eu: 'Kutxaren gaineko pausoa mankuernekin',
    },
    description: {
      en: 'Holding two dumbbells, step onto a box and down on the other side, then go back.',
      es: 'Con dos mancuernas en las manos, sube a un cajón, baja por el otro lado y vuelve.',
      eu: 'Bi mankuerna eskuetan, igo kutxa batera, jaitsi beste aldetik eta itzuli.',
    },
    benefits: {
      en: 'Strengthens thighs, glutes and grip while the heart rate goes up, without any jumping.',
      es: 'Fortalece muslos, glúteos y agarre mientras sube el pulso, sin saltar.',
      eu: 'Izterrak, gluteoak eta heltze-indarra lantzen ditu pultsua igotzen den bitartean, jauzirik egin gabe.',
    },
    risks: {
      en: 'You can trip on the box when tired. Use one that does not move, and lower it or leave the dumbbells before your steps get careless.',
      es: 'Con el cansancio puedes tropezar con el cajón. Usa uno que no se mueva, y bájalo o deja las mancuernas antes de pisar sin cuidado.',
      eu: 'Nekatuta zaudela kutxarekin estropezu egin dezakezu. Erabili mugitzen ez den bat, eta jarri baxuagoa edo utzi mankuernak pausoak zaindu gabe ematen hasi aurretik.',
    },
    instructions: {
      steps: [
        {
          en: 'Stand side-on to the box with a dumbbell in each hand, arms straight at your sides.',
          es: 'Ponte de lado al cajón con una mancuerna en cada mano y los brazos estirados a los lados.',
          eu: 'Jarri kutxaren alboan, mankuerna bat esku bakoitzean eta besoak luzatuta alboetan.',
        },
        {
          en: 'Put the whole near foot on the box, push through it and bring the other foot up beside it.',
          es: 'Apoya entero en el cajón el pie más cercano, empuja con él y sube el otro a su lado.',
          eu: 'Jarri gertuen duzun oin osoa kutxaren gainean, bultzatu harekin eta igo bestea ondora.',
        },
        {
          en: 'Step down on the far side with the leading foot, in control, and bring the other one down.',
          es: 'Baja por el otro lado con el pie que va delante, controlando, y después baja el otro.',
          eu: 'Jaitsi beste aldetik aurretik doan oinarekin, kontrolatuta, eta jaitsi gero bestea.',
        },
        {
          en: 'That is one rep; the next one goes back.',
          es: 'Eso es una repetición; la siguiente es de vuelta.',
          eu: 'Hori errepikapen bat da; hurrengoa itzulerakoa da.',
        },
      ],
      mistakes: [
        {
          en: 'Stepping on the edge.',
          es: 'Pisar el borde.',
          eu: 'Ertza zapaltzea.',
        },
        {
          en: 'Resting the dumbbells on the thighs.',
          es: 'Apoyar las mancuernas en los muslos.',
          eu: 'Mankuernak izterretan bermatzea.',
        },
        {
          en: 'Dropping down.',
          es: 'Dejarse caer.',
          eu: 'Kolpean jaistea.',
        },
      ],
      options: [
        {
          en: 'Start with a low box and no weight.',
          es: 'Empieza con un cajón bajo y sin peso.',
          eu: 'Hasi kutxa baxu batekin eta pisurik gabe.',
        },
      ],
    },
    muscles: { quads: 3, glutes: 3, calves: 1, forearms: 1 },
    sports: ['hiking', 'skiing', 'football', 'basketball'],
  },
  {
    id: 'bird-dog-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    perSide: true,
    equipment: ['dumbbell', 'bench'],
    pattern: 'h-pull',
    warmupSets: false,
    level: 2,
    name: {
      en: 'Bird dog row',
      es: 'Remo en bird dog',
      eu: 'Arrauna bird dog jarreran',
    },
    description: {
      en: 'On a bench on one knee and the opposite hand, with the other leg stretched back, row a dumbbell.',
      es: 'Sobre un banco, apoyado en una rodilla y la mano contraria y con la otra pierna estirada atrás, rema con una mancuerna.',
      eu: 'Banku baten gainean, belaun batean eta kontrako eskuan bermatuta eta beste hanka atzera luzatuta, egin arraun mankuerna batekin.',
    },
    benefits: {
      en: 'Trains the back while the belly and glutes work to keep the body level.',
      es: 'Entrena la espalda mientras el abdomen y los glúteos trabajan para que el cuerpo no se incline.',
      eu: 'Bizkarra lantzen du, sabelak eta gluteoek gorputza zuzen eusteko lan egiten duten bitartean.',
    },
    risks: {
      en: 'You can lose your balance on the bench. Learn it with a light weight, or on the floor, and lower the leg a little if you feel it in the lower back.',
      es: 'Puedes perder el equilibrio en el banco. Apréndelo con poco peso o en el suelo, y baja un poco la pierna si lo notas en la zona lumbar.',
      eu: 'Bankuan oreka gal dezakezu. Ikasi pisu gutxirekin edo lurrean, eta jaitsi hanka pixka bat gerrialdean nabaritzen baduzu.',
    },
    instructions: {
      steps: [
        {
          en: 'Kneel on a bench with one knee under the hip and the opposite hand under the shoulder.',
          es: 'Apóyate en un banco con una rodilla bajo la cadera y la mano contraria bajo el hombro.',
          eu: 'Bermatu banku batean, belaun bat aldakaren azpian eta kontrako eskua sorbaldaren azpian.',
        },
        {
          en: 'Stretch the other leg straight back, level with the body, and let the dumbbell hang from the free hand. Tighten the belly.',
          es: 'Estira la otra pierna hacia atrás, a la altura del cuerpo, y deja colgar la mancuerna de la mano libre. Aprieta el abdomen.',
          eu: 'Luzatu beste hanka atzera, gorputzaren altueran, eta utzi mankuerna zintzilik esku libretik. Estutu sabela.',
        },
        {
          en: 'Pull the elbow back toward the hip, stop for a moment and lower slowly.',
          es: 'Lleva el codo atrás, hacia la cadera, para un momento y baja despacio.',
          eu: 'Eraman ukondoa atzera, aldakarantz, gelditu une batez eta jaitsi poliki.',
        },
        {
          en: 'Finish, put the dumbbell down and switch.',
          es: 'Termina, deja la mancuerna y cambia de lado.',
          eu: 'Amaitu, utzi mankuerna eta aldatu aldez.',
        },
      ],
      mistakes: [
        {
          en: 'Using too much weight.',
          es: 'Usar demasiado peso.',
          eu: 'Pisu gehiegi erabiltzea.',
        },
        {
          en: 'Turning the hips.',
          es: 'Girar la cadera.',
          eu: 'Aldakak biratzea.',
        },
        {
          en: 'Arching the lower back.',
          es: 'Arquear la zona lumbar.',
          eu: 'Gerrialdea okertzea.',
        },
      ],
    },
    muscles: { lats: 3, 'upper-back': 3, biceps: 2, obliques: 2, 'rear-delts': 1, glutes: 1 },
    sports: ['climbing', 'rowing', 'surfing', 'swimming'],
  },
  {
    id: 'band-wood-chop',
    perSide: true,
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['resistance-band'],
    pattern: 'core',
    level: 1,
    name: { en: 'Band wood chop', es: 'Leñador con banda', eu: 'Egurra ebakitzea bandarekin' },
    description: {
      en: 'Pull a band from high on one side down to the opposite hip, as if chopping wood.',
      es: 'Tira de una banda desde arriba en un lado hasta la cadera contraria, como si cortaras leña.',
      eu: 'Ekarri banda bat alde bateko goialdetik kontrako aldakara, egurra ebakiko bazenu bezala.',
    },
    benefits: {
      en: 'Trains the legs, hips and waist to turn together without a cable machine, useful for racket, throwing and combat sports.',
      es: 'Entrena las piernas, la cadera y la cintura para girar juntas sin necesidad de una polea, útil en deportes de raqueta, lanzamiento y combate.',
      eu: 'Hankei, aldakei eta gerriari batera biratzen irakasten die polearik gabe, erraketa-, jaurtiketa- eta borroka-kiroletan erabilgarria.',
    },
    risks: {
      en: 'Low risk with a light band and a smooth movement. Check that the band has no tears and that its anchor is firm: it pulls toward your face.',
      es: 'Riesgo bajo con una banda ligera y un movimiento fluido. Comprueba que la banda no tenga cortes y que el anclaje sea firme: tira hacia tu cara.',
      eu: 'Arrisku txikia banda arin batekin eta mugimendu jarraituarekin. Egiaztatu bandak urraturik ez duela eta ainguratzea irmoa dela: aurpegirantz tiratzen du.',
    },
    instructions: {
      steps: [
        {
          en: 'Fix the band above head height, such as over a pull-up bar or at the top of a closed door with a door anchor.',
          es: 'Fija la banda por encima de la cabeza, por ejemplo en una barra de dominadas o en lo alto de una puerta cerrada con un anclaje de puerta.',
          eu: 'Finkatu banda buruaren gainetik, adibidez dominada-barra batean edo itxitako ate baten goialdean, aterako aingura batekin.',
        },
        {
          en: 'Stand side-on with the feet wider than the shoulders, hold the band with both hands and step away until it pulls.',
          es: 'Ponte de lado con los pies más separados que los hombros, coge la banda con las dos manos y aléjate hasta que tire.',
          eu: 'Jarri alboz, oinak sorbaldak baino zabalago, heldu bandari bi eskuekin eta urrundu tiraka hasi arte.',
        },
        {
          en: 'With almost straight arms, bring it down across the body to the opposite hip, turning the chest and hips and letting the back heel lift.',
          es: 'Con los brazos casi estirados, crúzala por delante hasta la cadera contraria, girando pecho y cadera y dejando que se levante el talón de atrás.',
          eu: 'Besoak ia luzatuta, eraman gorputzaren aurretik kontrako aldakara, bularra eta aldakak biratuz eta atzeko orpoa altxatzen utziz.',
        },
        {
          en: 'Return slowly, without letting the band pull you. Finish and switch.',
          es: 'Vuelve despacio, sin dejar que la banda te arrastre. Termina y cambia.',
          eu: 'Itzuli poliki, bandari zu eramaten utzi gabe. Amaitu eta aldatu.',
        },
      ],
      mistakes: [
        {
          en: 'Pulling only with the arms while the body stays still.',
          es: 'Tirar solo con los brazos y el cuerpo quieto.',
          eu: 'Besoekin bakarrik tiratzea gorputza geldi dela.',
        },
        {
          en: 'Turning the waist while the hips and the back foot stay fixed.',
          es: 'Girar la cintura con la cadera y el pie de atrás clavados.',
          eu: 'Gerria biratzea aldakak eta atzeko oina finko dituzula.',
        },
        {
          en: 'Going on when you no longer control the way back.',
          es: 'Seguir cuando ya no controlas la vuelta.',
          eu: 'Jarraitzea itzulera kontrolatzen ez duzunean.',
        },
      ],
      options: [
        {
          en: 'Stand further from the anchor or use a thicker band to make it harder.',
          es: 'Aléjate más del anclaje o usa una banda más gruesa para hacerlo más difícil.',
          eu: 'Urrundu gehiago ainguratik edo erabili banda lodiagoa zailagoa egiteko.',
        },
      ],
    },
    muscles: { obliques: 3, abs: 2 },
    sports: ['tennis', 'martial-arts', 'skiing', 'surfing', 'padel'],
  },
  {
    id: 'side-lying-external-rotation',
    perSide: true,
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    pattern: 'isolation',
    level: 1,
    name: {
      en: 'Side-lying external rotation',
      es: 'Rotación externa tumbado de lado',
      eu: 'Kanpo-biraketa alboz etzanda',
    },
    description: {
      en: 'Lying on one side with the top elbow at the ribs, turn the forearm up with a light dumbbell.',
      es: 'Tumbado de lado con el codo de arriba pegado a las costillas, gira el antebrazo hacia arriba con una mancuerna ligera.',
      eu: 'Alboz etzanda, goiko ukondoa saihetsen kontra duzula, biratu besaurrea gora mankuerna arin batekin.',
    },
    benefits: {
      en: 'Strengthens the small muscles that hold the shoulder in place, without a band or anything to fix it to. Lying down makes it easier to keep the elbow still.',
      es: 'Fortalece los músculos pequeños que sujetan el hombro en su sitio, sin banda ni dónde fijarla. Al estar tumbado es más fácil no mover el codo.',
      eu: 'Sorbalda bere lekuan eusten duten muskulu txikiak indartzen ditu, bandarik eta hura finkatzeko lekurik gabe. Etzanda errazagoa da ukondoa geldi edukitzea.',
    },
    risks: {
      en: 'Very low risk with a light weight: 1 or 2 kg is enough at first. Do not lie on a shoulder that hurts, and stop if the working one does.',
      es: 'Riesgo muy bajo con poco peso: al principio basta con 1 o 2 kg. No te tumbes sobre un hombro que duele, y para si te duele el que trabaja.',
      eu: 'Arrisku oso txikia pisu gutxirekin: hasieran nahikoa da 1 edo 2 kg. Ez etzan min duen sorbaldaren gainean, eta gelditu lan egiten duenak min ematen badizu.',
    },
    instructions: {
      steps: [
        {
          en: 'Lie on your side with the knees bent and the head on the lower arm or a pillow.',
          es: 'Túmbate de lado con las rodillas dobladas y la cabeza sobre el brazo de abajo o una almohada.',
          eu: 'Etzan alboz belaunak tolestuta eta burua beheko besoaren edo burko baten gainean.',
        },
        {
          en: 'Put a rolled towel between the top elbow and the ribs and bend the elbow to 90 degrees, with the dumbbell in front of the belly.',
          es: 'Pon una toalla enrollada entre el codo de arriba y las costillas y dobla el codo 90 grados, con la mancuerna delante de la tripa.',
          eu: 'Jarri eskuoihal biribildu bat goiko ukondoaren eta saihetsen artean eta tolestu ukondoa 90 gradu, mankuerna sabelaren aurrean duzula.',
        },
        {
          en: 'Turn the forearm up until the hand is a little higher than the elbow, without lifting the elbow from the towel.',
          es: 'Gira el antebrazo hacia arriba hasta que la mano quede algo por encima del codo, sin despegar el codo de la toalla.',
          eu: 'Biratu besaurrea gora eskua ukondoaren gainetik pixka bat geratu arte, ukondoa eskuoihaletik altxatu gabe.',
        },
        {
          en: 'Lower slowly. Finish the reps and switch sides.',
          es: 'Baja despacio. Termina las repeticiones y cambia de lado.',
          eu: 'Jaitsi poliki. Amaitu errepikapenak eta aldatu aldea.',
        },
      ],
      mistakes: [
        {
          en: 'Rolling the body back to lift the weight.',
          es: 'Girar el cuerpo hacia atrás para subir el peso.',
          eu: 'Gorputza atzera biratzea pisua igotzeko.',
        },
        {
          en: 'Using too much weight, so that the elbow lifts or the arm swings.',
          es: 'Usar demasiado peso, de modo que el codo se despega o el brazo se balancea.',
          eu: 'Pisu gehiegi erabiltzea: ukondoa altxatu edo besoa kulunkatu egiten da.',
        },
        { en: 'Bending the wrist.', es: 'Doblar la muñeca.', eu: 'Eskumuturra tolestea.' },
      ],
      options: [
        {
          en: 'Start with an empty hand if the lightest dumbbell is too heavy.',
          es: 'Empieza sin peso si la mancuerna más ligera pesa demasiado.',
          eu: 'Hasi pisurik gabe mankuernarik arinena astunegia bada.',
        },
      ],
    },
    muscles: { 'rotator-cuff': 4, 'rear-delts': 1 },
    sports: ['swimming', 'tennis', 'climbing', 'surfing', 'padel'],
  },
]

/** Catalog entries by id, for constant-time lookups. */
export const exerciseCatalogById: ReadonlyMap<string, CatalogExercise> = new Map(
  exerciseCatalog.map((entry) => [entry.id, entry]),
)

/** The steps of the family an exercise belongs to and its place in them, or null without a family. */
export function exerciseFamily(
  id: string,
): { steps: readonly (readonly string[])[]; step: number } | null {
  for (const steps of Object.values(exerciseFamilies)) {
    const step = steps.findIndex((ids) => ids.includes(id))
    if (step >= 0) {
      return { steps, step }
    }
  }
  return null
}

/** The choices that are no variant of an exercise the session has, or all when there is none. */
export function outsideFamilies<T extends { id: string }>(
  choices: readonly T[],
  session: Iterable<string>,
): readonly T[] {
  const relatives = new Set([...session].flatMap((id) => exerciseFamily(id)?.steps.flat() ?? []))
  const others = choices.filter(({ id }) => !relatives.has(id))
  return others.length > 0 ? others : choices
}

/**
 * Catalog entries that can replace an exercise: its family first, nearest steps before far ones, and
 * then every group it belongs to. The relation is symmetric: a group recorded once lists each member
 * as an alternative of the others.
 */
export function alternativeExercises(exercise: CatalogExercise): CatalogExercise[] {
  const family = exerciseFamily(exercise.id)
  const alternatives = new Set(
    family?.steps
      .map((ids, step) => ({ ids, distance: Math.abs(step - family.step) }))
      .sort((a, b) => a.distance - b.distance)
      .flatMap(({ ids }) => ids)
      .filter((id) => id !== exercise.id),
  )

  for (const group of exerciseAlternativeGroups) {
    if (!group.includes(exercise.id)) {
      continue
    }
    for (const id of group) {
      if (id !== exercise.id) {
        alternatives.add(id)
      }
    }
  }

  const found: CatalogExercise[] = []
  for (const id of alternatives) {
    const entry = exerciseCatalogById.get(id)
    if (entry) {
      found.push(entry)
    }
  }

  return found
}

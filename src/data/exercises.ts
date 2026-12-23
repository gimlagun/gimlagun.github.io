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
  'skiing',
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
  'stairs',
  'wall',
] as const

export type EquipmentId = (typeof equipmentIds)[number]

export type LocalizedText = {
  en: string
  es: string
  eu: string
}

export type CatalogExercise = {
  id: string
  name: LocalizedText
  description: LocalizedText
  category: ExerciseCategoryId
  metric: Metric
  defaultValue: number
  /** What you need to do it; `bodyweight` when nothing else is required. */
  equipment: EquipmentId[]
  /** Why the exercise is useful. */
  benefits?: LocalizedText
  /** Who should be careful with it, when that applies. */
  risks?: LocalizedText
  /** Step-by-step technique for exercises that need it. */
  instructions?: LocalizedText
  /** Muscles worked, from primary to supporting; the order drives the emphasis bars. */
  muscles: MuscleId[]
  /** Sports where the exercise is useful. */
  sports: SportId[]
}

/** Picks the catalog text for a language, falling back to English. */
export function localizedText(text: LocalizedText, language: string): string {
  const base = language.split('-')[0]
  return base === 'es' || base === 'eu' ? text[base] : text.en
}

/** One worked muscle with how much the exercise trains it, on a 0-100 scale. */
export type MuscleWork = {
  muscle: MuscleId
  level: number
}

const MUSCLE_WORK_LEVELS = [100, 70, 50, 35, 25, 20] as const

/**
 * Emphasis per worked muscle, for the muscle bars in the exercise details.
 * `muscles` is ordered from primary to supporting, so the first one gets the
 * full bar and each following one drops a step. An isolation exercise gives
 * its only muscle 100.
 */
export function muscleWork(muscles: MuscleId[]): MuscleWork[] {
  return muscles.map((muscle, index) => ({
    muscle,
    level: MUSCLE_WORK_LEVELS[Math.min(index, MUSCLE_WORK_LEVELS.length - 1)] ?? 20,
  }))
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
    'dumbbell-bench-press',
    'push-up',
    'incline-push-up',
    'chest-dip',
  ],
  ['chest-dip', 'triceps-dip'],
  // Pulls
  ['pull-up', 'chin-up', 'lat-pulldown', 'inverted-row'],
  ['barbell-row', 'dumbbell-row'],
  // Hinge
  ['deadlift', 'romanian-deadlift', 'kettlebell-swing'],
  // Squats
  ['back-squat', 'front-squat', 'leg-press', 'air-squat'],
  ['walking-lunge', 'bulgarian-split-squat', 'pistol-squat'],
  // Shoulders
  ['overhead-press', 'dumbbell-shoulder-press', 'pike-push-up'],
  ['reverse-fly', 'face-pull'],
  // Arms
  ['barbell-curl', 'hammer-curl', 'preacher-curl', 'band-curl'],
  ['triceps-pushdown', 'overhead-triceps-extension', 'skull-crusher'],
  // Core
  ['plank', 'side-plank'],
  ['plank', 'hollow-hold', 'ab-wheel-rollout', 'l-sit'],
  ['hollow-hold', 'hollow-body-rock'],
  ['dead-bug', 'hanging-leg-raise', 'hanging-knee-raise'],
  // Cardio
  ['running', 'rowing', 'cycling', 'assault-bike', 'stair-climbing', 'jump-rope'],
  // Mobility
  ['pigeon-stretch', 'butterfly-stretch', 'hip-90-90-switch'],
  ['hip-flexor-stretch', 'quad-stretch', 'world-greatest-stretch'],
  ['cat-cow', 'thoracic-rotation', 'supine-twist', 'cobra-press-up'],
  ['shoulder-dislocate', 'wall-slide', 'cross-body-shoulder-stretch', 'arm-circles'],
  ['hamstring-stretch', 'downward-dog', 'inchworm'],
  ['ankle-rock', 'calf-stretch'],
  ['leg-swings', 'hip-circles'],
  ['childs-pose', 'downward-dog'],
  // Conditioning
  ['thruster', 'wall-ball'],
]

export const exerciseCatalog: CatalogExercise[] = [
  {
    id: 'bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    name: { en: 'Bench press', es: 'Press de banca', eu: 'Bankako pressa' },
    description: {
      en: 'Barbell press from a flat bench, targeting the chest and triceps.',
      es: 'Press con barra en banco plano, enfocado en pecho y tríceps.',
      eu: 'Barra bidezko pressa banku lauan, bularra eta tricepsa lantzeko.',
    },
    benefits: {
      en: 'Builds pressing strength in the chest, front shoulders and triceps, and carries over to most upper-body pushes.',
      es: 'Desarrolla la fuerza de empuje de pecho, hombro anterior y tríceps, y se traslada a casi todos los empujes del tren superior.',
      eu: 'Bularraren, aurreko sorbaldaren eta trizepsaren bultzada-indarra garatzen du, eta goiko gorputzeko bultzada ia guztietara eramaten da.',
    },
    risks: {
      en: 'Heavy loads stress the shoulders and lower back; use a spotter or safety pins and stop if the shoulder pinches.',
      es: 'Las cargas altas cargan hombros y zona lumbar; usa un compañero o seguros y detente si el hombro pica.',
      eu: 'Karga handiek sorbaldak eta gerri-eremua kargatzen dituzte; erabili laguntzailea edo segurtasunak, eta utzi sorbaldak min egiten badu.',
    },
    instructions: {
      en: 'Lie with the eyes under the bar and the feet planted. Grip slightly wider than the shoulders, lower to mid-chest with the elbows around 45 degrees, then press up without bouncing.',
      es: 'Túmbate con los ojos bajo la barra y los pies apoyados. Agarra algo más ancho que los hombros, baja al pecho con los codos a unos 45 grados y empuja sin rebotar.',
      eu: 'Etzan begiak barraren azpian eta oinak zapalduta. Heldu sorbaldak baino pixka bat zabalago, jaitsi bularreraino ukondoak 45 gradu inguruan, eta bultzatu errebote egin gabe.',
    },
    muscles: ['chest', 'triceps', 'front-delts'],
    sports: ['basketball', 'football', 'martial-arts'],
  },
  {
    id: 'incline-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    name: {
      en: 'Incline bench press',
      es: 'Press de banca inclinado',
      eu: 'Bankako pressa inklinatua',
    },
    description: {
      en: 'Inclined barbell press that emphasizes the upper chest.',
      es: 'Press con barra inclinado que enfatiza la parte superior del pecho.',
      eu: 'Pressa inklinatua, bularraren goiko aldea nabarmentzeko.',
    },
    benefits: {
      en: 'Shifts the work to the upper chest and front shoulders, filling a gap the flat press leaves.',
      es: 'Desplaza el trabajo al pecho superior y al hombro anterior, cubriendo lo que el press plano deja de lado.',
      eu: 'Lana goiko bularrera eta aurreko sorbaldara eramaten du, press lauak estaltzen ez duena betez.',
    },
    risks: {
      en: 'The shoulder joint is still under load; keep the incline moderate (15-30 degrees) and warm up first.',
      es: 'El hombro sigue cargado; mantén la inclinación moderada (15-30 grados) y calienta antes.',
      eu: 'Sorbaldak karga jasaten du oraindik; mantendu inklinazioa neurriz (15-30 gradu) eta berotu lehenago.',
    },
    muscles: ['chest', 'front-delts', 'triceps'],
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'dumbbell-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell', 'bench'],
    name: {
      en: 'Dumbbell bench press',
      es: 'Press de banca con mancuernas',
      eu: 'Bankako pressa mankurnekin',
    },
    description: {
      en: 'Flat press with dumbbells for a deeper range of motion.',
      es: 'Press plano con mancuernas para un recorrido más amplio.',
      eu: 'Pressa lauan mankurnekin, ibilbide handiagoa lortzeko.',
    },
    benefits: {
      en: 'Works each side independently, adds range of motion and recruits the shoulder stabilizers.',
      es: 'Trabaja cada lado de forma independiente, amplía el recorrido y recluta estabilizadores del hombro.',
      eu: 'Alde bakoitza modu independentean lantzen du, ibilbidea handitzen du eta sorbaldako egonkortzaileak erabiltzen ditu.',
    },
    risks: {
      en: 'The dumbbells can drift out of position when tired; keep them controlled and ask for a hand to set up.',
      es: 'Las mancuernas pueden descolocarse con la fatiga; contrólalas y pide ayuda para colocarlas.',
      eu: 'Pisuek posizioa gal dezakete nekatuta; kontrolatu eta eskatu laguntza hasteko.',
    },
    instructions: {
      en: 'Lie flat with the dumbbells over the chest and palms forward. Lower until the elbows are level with the bench, then press up without clashing them.',
      es: 'Túmbate con las mancuernas sobre el pecho y las palmas al frente. Baja hasta que los codos queden a la altura del banco y empuja sin chocarlas.',
      eu: 'Etzan pisuak bularraren gainean eta esku-ahurrak aurrera. Jaitsi ukondoak bankuaren mailara arte eta bultzatu elkar jo gabe.',
    },
    muscles: ['chest', 'triceps', 'front-delts'],
    sports: ['basketball', 'football'],
  },
  {
    id: 'push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bodyweight'],
    name: { en: 'Push-up', es: 'Flexión', eu: 'Flexioa' },
    description: {
      en: 'Bodyweight press from the floor, keeping a straight line.',
      es: 'Flexión en el suelo manteniendo el cuerpo en línea recta.',
      eu: 'Lurreko flexioa, gorputza lerro zuzenean mantenduta.',
    },
    benefits: {
      en: 'Trains the chest, triceps and core anywhere, and scales easily by raising the hands or dropping to the knees.',
      es: 'Entrena pecho, tríceps y core en cualquier sitio, y se escala fácil subiendo las manos o apoyando las rodillas.',
      eu: 'Bularra, trizepsa eta nukleoa edonon lantzen ditu, eta erraz mailakatzen da eskuak altxatuta edo belauniko jarrita.',
    },
    risks: {
      en: 'Sagging hips overload the lower back; stop if the wrists or shoulders hurt.',
      es: 'La cadera caída sobrecarga la zona lumbar; detente si duelen muñecas u hombros.',
      eu: 'Aldaka eroritakoak gerri-eremua gainkargatzen du; utzi eskumuturrak edo sorbaldak min egiten badute.',
    },
    instructions: {
      en: 'Hands under the shoulders, body in one line from head to heels. Lower the chest near the floor with the elbows around 45 degrees, then push back up.',
      es: 'Manos bajo los hombros y cuerpo en línea de la cabeza a los talones. Baja el pecho cerca del suelo con los codos a unos 45 grados y vuelve a subir.',
      eu: 'Eskuak sorbalden azpian eta gorputza burutik orpoetara lerro berean. Jaitsi bularra zoruaren ondoan ukondoak 45 gradu inguruan, eta igo berriz.',
    },
    muscles: ['chest', 'triceps', 'abs', 'front-delts'],
    sports: ['martial-arts', 'basketball'],
  },
  {
    id: 'cable-fly',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    name: { en: 'Cable fly', es: 'Aperturas en polea', eu: 'Kableko irekitzeak' },
    description: {
      en: 'Cable crossover that isolates the chest through a wide arc.',
      es: 'Aperturas en polea que aíslan el pecho en un arco amplio.',
      eu: 'Kable bidezko irekitzeak, bularra arku zabalean isolatzeko.',
    },
    benefits: {
      en: 'Isolates the chest with continuous tension and a controlled stretch.',
      es: 'Aísla el pecho con tensión continua y un estiramiento controlado.',
      eu: 'Bularra isolatzen du tentsio jarraituarekin eta luzatze kontrolatuarekin.',
    },
    risks: {
      en: 'Stretching too far at the end can stress the front shoulder; keep the elbows softly bent.',
      es: 'Estirar demasiado al final puede castigar el hombro anterior; mantén los codos ligeramente flexionados.',
      eu: 'Amaieran gehiegi luzatzeak aurreko sorbalda karga dezake; mantendu ukondoak pixka bat tolestuta.',
    },
    instructions: {
      en: 'Set the pulleys at shoulder height, step forward with a slight stagger and hug an imaginary tree with soft elbows, returning slowly.',
      es: 'Coloca las poleas a la altura de los hombros, da un paso adelante y abraza un árbol imaginario con los codos suaves, volviendo despacio.',
      eu: 'Jarri poleak sorbalden altueran, eman urrats bat aurrera eta besarkatu imajinako zuhaitz bat ukondo bigunekin, poliki itzuliz.',
    },
    muscles: ['chest'],
    sports: ['swimming'],
  },
  {
    id: 'chest-dip',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['parallel-bars'],
    name: { en: 'Chest dip', es: 'Fondos en paralelas', eu: 'Bularreko dip-a' },
    description: {
      en: 'Dip on parallel bars leaning forward to load the chest.',
      es: 'Fondos en paralelas inclinando el cuerpo para cargar el pecho.',
      eu: 'Dip-a paraleloetan, gorputza aurrera makurtuta bularra kargatzeko.',
    },
    benefits: {
      en: 'A strong compound for the chest and triceps using bodyweight.',
      es: 'Compuesto potente para pecho y tríceps con el propio peso.',
      eu: 'Konposatu indartsua bularrerako eta trizepsarako, gorputz-pisuarekin.',
    },
    risks: {
      en: 'Deep dips load the shoulders heavily; stop at shoulder height if you feel pinching.',
      es: 'Los fondos profundos cargan mucho el hombro; quédate a la altura del hombro si notas pinzamiento.',
      eu: 'Dipp sakonek sorbaldak asko kargatzen dituzte; geratu sorbaldaren altueran kosk egiten baduzu.',
    },
    instructions: {
      en: 'Lean slightly forward, lower until the upper arms are nearly parallel to the floor and press back up without swinging.',
      es: 'Inclínate un poco hacia delante, baja hasta que los brazos queden casi paralelos al suelo y sube sin balancearte.',
      eu: 'Makurtu pixka bat aurrera, jaitsi besoak zoruarekiko ia paralelo egon arte, eta igo kulunka egin gabe.',
    },
    muscles: ['chest', 'triceps', 'front-delts'],
    sports: ['climbing', 'basketball'],
  },
  {
    id: 'pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    name: { en: 'Pull-up', es: 'Dominada', eu: 'Tiraketa' },
    description: {
      en: 'Overhand vertical pull from a bar, driven by the lats.',
      es: 'Dominada con agarre prono desde la barra, impulsada por los dorsales.',
      eu: 'Tiraketa gaineko heldulekua, bizkar-hegalek bultzatuta.',
    },
    benefits: {
      en: 'The best bodyweight builder for the lats and grip, and a solid marker of relative strength.',
      es: 'El mejor ejercicio a peso corporal para dorsales y agarre, y una buena referencia de fuerza relativa.',
      eu: 'Gorputz-pisuarekin dorsalerako eta heldulekurarako ariketa onena, eta indar erlatiboaren erreferentzia ona.',
    },
    risks: {
      en: 'Elbows and shoulders suffer if you kip or drop suddenly; lower under control.',
      es: 'Codos y hombros sufren si te impulsas o te dejas caer; baja con control.',
      eu: 'Ukondoek eta sorbaldek sufritzen dute bultzada edo erorketa bat eginez gero; jaitsi kontrolarekin.',
    },
    instructions: {
      en: 'Hang with the shoulder blades slightly engaged, pull the chest toward the bar leading with the elbows, then lower fully under control.',
      es: 'Cuélgate con las escápulas ligeramente activas, lleva el pecho a la barra dirigiendo con los codos y baja del todo con control.',
      eu: 'Zintzilikatu eskapulak pixka bat aktibatuta, eraman bularra barrara ukondoek gidatuta, eta jaitsi erabat kontrolarekin.',
    },
    muscles: ['lats', 'upper-back', 'biceps', 'forearms'],
    sports: ['climbing', 'swimming', 'rowing'],
  },
  {
    id: 'chin-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['pull-up-bar'],
    name: { en: 'Chin-up', es: 'Dominada supina', eu: 'Tiraketa supinua' },
    description: {
      en: 'Underhand vertical pull that also works the biceps.',
      es: 'Dominada supina que también trabaja el bíceps.',
      eu: 'Tiraketa supinua, bicepsa ere lantzen duena.',
    },
    benefits: {
      en: 'Like the pull-up but with more biceps involvement, often easier to start with.',
      es: 'Como el pull-up pero con más participación del bíceps, a menudo más fácil para empezar.',
      eu: 'Pull-uparen antzekoa baina bizepea gehiago inplikatuta, askotan errazagoa hasteko.',
    },
    risks: {
      en: 'Same shoulder and elbow load; do not drop from the top.',
      es: 'Misma carga de hombro y codo; no te dejes caer desde arriba.',
      eu: 'Sorbalda eta ukondoentzat karga bera; ez utzi erortzen goialdetik.',
    },
    instructions: {
      en: 'Grip with the palms facing you and pull until the chin passes the bar without swinging.',
      es: 'Agarra con las palmas hacia ti y tira hasta que la barbilla pase la barra sin balancearte.',
      eu: 'Heldu esku-ahurrak zuri begira eta tira kokotsa barratik pasa arte, kulunka egin gabe.',
    },
    muscles: ['lats', 'biceps', 'upper-back', 'forearms'],
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'lat-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    name: { en: 'Lat pulldown', es: 'Jalón al pecho', eu: 'Lat tiraketa' },
    description: {
      en: 'Cable vertical pull targeting the lats and upper back.',
      es: 'Jalón al pecho en polea para dorsales y espalda alta.',
      eu: 'Lat tiraketa kablean, bizkar-hegalak eta goiko bizkarra lantzeko.',
    },
    benefits: {
      en: 'A scalable way to train the lats and upper back before you can do pull-ups.',
      es: 'Forma escalable de entrenar dorsales y espalda alta antes de poder hacer dominadas.',
      eu: 'Dorsalak eta goiko bizkarra lantzeko modu mailakagarria, pull-upak egin ahal izan aurretik.',
    },
    risks: {
      en: 'Pulling behind the neck strains the shoulders; keep the bar in front.',
      es: 'Tirar por detrás del cuello castiga los hombros; mantén la barra delante.',
      eu: 'Lepoaren atzetik tiratzeak sorbaldak kargatzen ditu; mantendu barra aurretik.',
    },
    instructions: {
      en: 'Set the thigh pad, grip wider than the shoulders, pull the bar to the upper chest leading with the elbows and return slowly.',
      es: 'Ajusta el apoyo de muslos, agarra más ancho que los hombros, lleva la barra al pecho alto dirigiendo con los codos y vuelve despacio.',
      eu: 'Egokitu izterretako euskarria, heldu sorbaldak baino zabalago, eraman barra bular altura ukondoek gidatuta, eta itzuli poliki.',
    },
    muscles: ['lats', 'upper-back', 'biceps'],
    sports: ['swimming', 'climbing'],
  },
  {
    id: 'barbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    name: { en: 'Barbell row', es: 'Remo con barra', eu: 'Arrauna barrarekin' },
    description: {
      en: 'Bent-over row for the mid-back and lats.',
      es: 'Remo inclinado con barra para espalda media y dorsales.',
      eu: 'Arrauna barrarekin, bizkar erdialdea eta hegalak lantzeko.',
    },
    benefits: {
      en: 'Builds back thickness, rear shoulders and grip strength.',
      es: 'Desarrolla grosor de espalda, hombro posterior y fuerza de agarre.',
      eu: 'Bizkarraren lodiera, atzeko sorbalda eta heldulekuaren indarra garatzen ditu.',
    },
    risks: {
      en: 'Rounding the lower back under load is the main risk; keep the spine neutral and start light.',
      es: 'Redondear la zona lumbar con carga es el riesgo principal; mantén la columna neutra y empieza ligero.',
      eu: 'Kargarekin gerri-eremua biribiltzea da arrisku nagusia; mantendu bizkarrezurra neutroa eta hasi arin.',
    },
    instructions: {
      en: 'Hinge with a neutral spine until the bar hangs under the shoulders. Pull to the lower ribs, squeeze, and lower without jerking the torso.',
      es: 'Haz bisagra con la espalda neutra hasta que la barra cuelgue bajo los hombros. Tira a las costillas bajas, aprieta y baja sin dar tirones con el tronco.',
      eu: 'Egin bisagra bizkarra neutroarekin, barra sorbalden azpian zintzilik egon arte. Tira saihets baxuetara, estutu eta jaitsi tronkoari tira egin gabe.',
    },
    muscles: ['upper-back', 'lats', 'rear-delts', 'forearms'],
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'dumbbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell', 'bench'],
    name: { en: 'Dumbbell row', es: 'Remo con mancuerna', eu: 'Arrauna mankurnekin' },
    description: {
      en: 'Single-arm row supported on a bench.',
      es: 'Remo a una mano apoyado en el banco.',
      eu: 'Arrauna beso bakarraz, bankuan eutsita.',
    },
    benefits: {
      en: 'Trains each side of the back with support, which spares the lower back.',
      es: 'Entrena cada lado de la espalda con apoyo, cuidando la zona lumbar.',
      eu: 'Bizkarraren alde bakoitza lantzen du euskarriarekin, gerri-eremua zaintzen duela.',
    },
    risks: {
      en: 'Twisting the torso to lift heavier can strain the spine; keep the hips square.',
      es: 'Girar el tronco para levantar más puede dañar la columna; mantén la cadera cuadrada.',
      eu: 'Tronkoa biratzeak pisu handiagoa altxatzeko bizkarrezurra karga dezake; mantendu aldakak zuzen.',
    },
    instructions: {
      en: 'Support one hand, pull the dumbbell to the hip with the elbow close to the body and lower slowly.',
      es: 'Apóyate con una mano, lleva la mancuerna a la cadera con el codo cerca del cuerpo y baja despacio.',
      eu: 'Eutsi esku batekin, eraman pisua aldakara ukondoa gorputzetik gertu, eta jaitsi poliki.',
    },
    muscles: ['upper-back', 'lats', 'biceps', 'forearms'],
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'deadlift',
    category: 'back',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['barbell'],
    name: { en: 'Deadlift', es: 'Peso muerto', eu: 'Pisu-hilak' },
    description: {
      en: 'Hip hinge pulling the bar from the floor, loading the posterior chain.',
      es: 'Peso muerto que carga toda la cadena posterior desde el suelo.',
      eu: 'Pisu-hilak, atzeko katea osoa kargatzen duena.',
    },
    benefits: {
      en: 'Full-body strength: glutes, hamstrings, back, grip and core in one lift.',
      es: 'Fuerza de cuerpo completo: glúteos, isquios, espalda, agarre y core en un movimiento.',
      eu: 'Gorputz osoko indarra: gluteoak, hanken atzealdea, bizkarra, heldulekua eta nukleoa mugimendu bakarrean.',
    },
    risks: {
      en: 'High load on the spine; rounding the back or jerking the bar are the main injury risks. Learn it light and with guidance.',
      es: 'Gran carga para la columna; redondear la espalda o dar tirones a la barra son los riesgos principales. Aprende con poco peso y supervisión.',
      eu: 'Karga handia bizkarrezurrentzat; bizkarra biribiltzea edo barrari tira egitea dira arrisku nagusiak. Ikasi pisu arinarekin eta gainbegiratuta.',
    },
    instructions: {
      en: 'Bar over mid-foot, shins close, hips back and chest up. Brace, push the floor away and stand tall with the bar against the legs; reverse the path to lower.',
      es: 'Barra sobre el mediopié, espinillas cerca, cadera atrás y pecho arriba. Aprieta, empuja el suelo y sube estirado con la barra pegada a las piernas; invierte el camino para bajar.',
      eu: 'Barra oinaren erdian, bernak gertu, aldakak atzera eta bularra gora. Estutu, bultzatu zorua eta igo zuzen, barra hankei itsatsita; itzuli bide beretik jaisteko.',
    },
    muscles: ['glutes', 'hamstrings', 'lower-back', 'forearms', 'upper-back', 'quads'],
    sports: ['football', 'running', 'martial-arts'],
  },
  {
    id: 'back-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    name: { en: 'Back squat', es: 'Sentadilla trasera', eu: 'Squat-a' },
    description: {
      en: 'Barbell squat with the bar on the upper back.',
      es: 'Sentadilla con la barra apoyada en la espalda alta.',
      eu: 'Squat-a, barra bizkar gainean duela.',
    },
    benefits: {
      en: 'The main lower-body strength lift, working quads, glutes, hamstrings and trunk.',
      es: 'El principal ejercicio de fuerza del tren inferior: cuádriceps, glúteos, isquios y tronco.',
      eu: 'Beheko gorputzaren indar-ariketa nagusia: koadrizepsak, gluteoak, hanken atzealdea eta tronkoa.',
    },
    risks: {
      en: 'Knees and lower back carry the load; use a rack with safety bars and stop if the knees cave in or the back rounds.',
      es: 'Rodillas y zona lumbar soportan la carga; usa jaula con seguros y detente si las rodillas se hunden hacia dentro o la espalda se redondea.',
      eu: 'Belaunak eta gerri-eremua kargatzen dira; erabili jaula segurtasunekin, eta utzi belaunak barrura jotzen badute edo bizkarra biribiltzen bada.',
    },
    instructions: {
      en: 'Bar on the upper back, feet shoulder-width. Brace, sit down and back with the knees tracking over the toes, then drive up through mid-foot.',
      es: 'Barra en la espalda alta, pies a la anchura de hombros. Aprieta, baja sentándote atrás con las rodillas alineadas con los pies y sube empujando el mediopié.',
      eu: 'Barra bizkarrean goian, oinak sorbalden zabalera. Estutu, jaitsi atzera eseriz belaunak oinen gainean, eta igo oin-erdia bultzatuz.',
    },
    muscles: ['quads', 'glutes', 'hamstrings', 'abs', 'lower-back'],
    sports: ['running', 'basketball', 'football', 'skiing'],
  },
  {
    id: 'front-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    name: { en: 'Front squat', es: 'Sentadilla frontal', eu: 'Aurreko squat-a' },
    description: {
      en: 'Squat with the bar in front, emphasizing quads and trunk.',
      es: 'Sentadilla con la barra delante, enfocada en cuádriceps y tronco.',
      eu: 'Aurreko squat-a, barra aurrean, koadrizeps eta enborra lantzeko.',
    },
    benefits: {
      en: 'Emphasizes the quads and upper back, and the front load forces an upright posture.',
      es: 'Enfatiza cuádriceps y espalda alta; la carga delante obliga a mantener el tronco erguido.',
      eu: 'Koadrizepsak eta goiko bizkarra nabarmentzen ditu; aurreko karga zutik mantentzera behartzen du.',
    },
    risks: {
      en: 'Wrists and elbows take strain; use straps or a cross-arm grip if mobility is limited.',
      es: 'Muñecas y codos sufren; usa correas o agarre cruzado si te falta movilidad.',
      eu: 'Eskumuturrek eta ukondoek tentsioa jasaten dute; erabili uhalak edo gurutze-heldulekua mugikortasun gutxi baduzu.',
    },
    instructions: {
      en: 'Bar on the front shoulders with the elbows high, stay upright and squat between the hips, keeping the elbows lifted.',
      es: 'Barra en la parte delantera de los hombros con los codos altos, mantente erguido y baja entre las caderas sin bajar los codos.',
      eu: 'Barra sorbalda aurrean ukondoak goian, egon zuzen eta jaitsi aldaken artean, ukondoak altxatuta.',
    },
    muscles: ['quads', 'glutes', 'abs', 'upper-back'],
    sports: ['basketball', 'skiing', 'football'],
  },
  {
    id: 'romanian-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    name: {
      en: 'Romanian deadlift',
      es: 'Peso muerto rumano',
      eu: 'Pisu-hil errumaniarra',
    },
    description: {
      en: 'Hinge with a slight knee bend for hamstrings and glutes.',
      es: 'Peso muerto rumano para isquiotibiales y glúteos.',
      eu: 'Pisu-hil errumaniarra, hanken atzealdea eta gluteoak lantzeko.',
    },
    benefits: {
      en: 'Targets the hamstrings and glutes through a hip hinge with a strong stretch.',
      es: 'Dirige el trabajo a isquios y glúteos con una bisagra de cadera y un buen estiramiento.',
      eu: 'Hanken atzealdera eta gluteoei zuzentzen die lana, aldaka-bisagrarekin eta luzatze onarekin.',
    },
    risks: {
      en: 'The lower back rounds when the hamstrings run out of range; hinge only as far as you can control.',
      es: 'La zona lumbar se redondea cuando los isquios se acaban; baja solo hasta donde controles.',
      eu: 'Gerri-eremua biribiltzen da hanken atzealdeak muga jotzen duenean; jaitsi kontrolatzen duzun arte soilik.',
    },
    instructions: {
      en: 'Stand with the bar at the hips. Push the hips back with soft knees, lower the bar along the legs until the hamstrings pull, then stand by driving the hips forward.',
      es: 'De pie con la barra en la cadera. Lleva la cadera atrás con rodillas suaves, baja la barra por las piernas hasta notar el estiramiento y sube empujando la cadera adelante.',
      eu: 'Zutik barra aldakan. Eraman aldakak atzera belaunak apur bat tolestuta, jaitsi barra hanketatik behera hanken atzealdea luzatu arte, eta igo aldakak aurrera bultzatuz.',
    },
    muscles: ['hamstrings', 'glutes', 'lower-back'],
    sports: ['running', 'cycling', 'skiing'],
  },
  {
    id: 'leg-press',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['machine'],
    name: { en: 'Leg press', es: 'Prensa de piernas', eu: 'Hanketako pressa' },
    description: {
      en: 'Machine press for quads and glutes.',
      es: 'Prensa de piernas en máquina para cuádriceps y glúteos.',
      eu: 'Hanketako pressa makinan, koadrizeps eta gluteoak lantzeko.',
    },
    benefits: {
      en: 'Loads the legs heavily with back support, useful for volume or when squatting is limited.',
      es: 'Carga mucho las piernas con la espalda apoyada; útil para volumen o si la sentadilla no es posible.',
      eu: 'Hankak asko kargatzen ditu bizkarraren euskarriarekin; erabilgarria bolumenerako edo squata mugatuta dagoenean.',
    },
    risks: {
      en: 'Locking the knees at the top or letting the lower back peel off the pad in deep range can injure; keep the range controlled.',
      es: 'Bloquear las rodillas arriba o despegar la zona lumbar del respaldo en el fondo puede lesionar; controla el recorrido.',
      eu: 'Goian belaunak blokeatzeak edo sakonean gerri-eremua bizkarretik askatzeak lesioa eragin dezake; kontrolatu ibilbidea.',
    },
    instructions: {
      en: 'Feet shoulder-width on the platform, lower until the knees reach about 90 degrees without the hips lifting, then press without locking the knees.',
      es: 'Pies a la anchura de hombros en la plataforma, baja hasta que las rodillas lleguen a unos 90 grados sin que la cadera se despegue y empuja sin bloquear.',
      eu: 'Oinak sorbalden zabalera plataforman, jaitsi belaunak 90 gradu ingurura iritsi arte aldakak altxatu gabe, eta bultzatu belaunak blokeatu gabe.',
    },
    muscles: ['quads', 'glutes', 'hamstrings'],
    sports: ['basketball', 'skiing'],
  },
  {
    id: 'walking-lunge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    name: { en: 'Walking lunge', es: 'Zancadas', eu: 'Urratsak' },
    description: {
      en: 'Alternating forward lunges for legs and balance.',
      es: 'Zancadas alternas hacia delante para piernas y equilibrio.',
      eu: 'Aurrerako urrats txandakatuak, hankak eta oreka lantzeko.',
    },
    benefits: {
      en: 'Single-leg strength, balance and hip flexibility in one move.',
      es: 'Fuerza a una pierna, equilibrio y movilidad de cadera en un solo movimiento.',
      eu: 'Hanka bakarreko indarra, oreka eta aldakako malgutasuna mugimendu bakarrean.',
    },
    risks: {
      en: 'Knee and balance stress; shorten the step or hold support if the front knee hurts.',
      es: 'Carga en rodilla y equilibrio; acorta el paso o apóyate si duele la rodilla delantera.',
      eu: 'Belauneko karga eta oreka; laburtu urratsa edo eutsi zerbaiti aurreko belaunak min egiten badu.',
    },
    instructions: {
      en: 'Step forward, lower until both knees are near 90 degrees with the front knee over the foot, then push through the front heel into the next step.',
      es: 'Da un paso al frente, baja hasta que ambas rodillas lleguen a unos 90 grados con la delantera sobre el pie y empuja con el talón delantero al siguiente paso.',
      eu: 'Eman urrats bat aurrera, jaitsi belaun biak 90 gradu ingurura iritsi arte, aurrekoa oinaren gainean, eta bultzatu aurreko orpotik hurrengo urratsera.',
    },
    muscles: ['quads', 'glutes', 'hamstrings'],
    sports: ['running', 'hiking', 'tennis'],
  },
  {
    id: 'bulgarian-split-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bench'],
    name: {
      en: 'Bulgarian split squat',
      es: 'Sentadilla búlgara',
      eu: 'Squat bulgariarra',
    },
    description: {
      en: 'Rear-foot elevated split squat for single-leg strength.',
      es: 'Sentadilla búlgara con el pie trasero elevado.',
      eu: 'Squat bulgariarra, atzeko oina altxatuta.',
    },
    benefits: {
      en: 'Hard unilateral leg work with much less load on the back.',
      es: 'Trabajo unilateral exigente de pierna con mucha menos carga en la espalda.',
      eu: 'Hanka bakarreko lana gogorra, bizkarrean karga askoz gutxiagorekin.',
    },
    risks: {
      en: 'Balance and knee strain; start with a lower bench and hold support.',
      es: 'Equilibrio y tensión en la rodilla; empieza con un banco bajo y apóyate.',
      eu: 'Oreka eta belauneko tentsioa; hasi banku baxu batekin eta eutsi zerbaiti.',
    },
    instructions: {
      en: 'Place the rear foot on a bench with the front foot far enough forward. Lower straight down until the front thigh is near parallel, then drive up through the heel.',
      es: 'Pie trasero en un banco y delantero lo bastante adelante. Baja en vertical hasta que el muslo delantero quede casi paralelo y sube empujando el talón.',
      eu: 'Atzeko oina banku batean eta aurrekoa nahikoa aurreratuta. Jaitsi bertikalean, aurreko izterra ia paralelo egon arte, eta igo orpotik bultzatuz.',
    },
    muscles: ['quads', 'glutes'],
    sports: ['running', 'basketball', 'tennis'],
  },
  {
    id: 'overhead-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['barbell'],
    name: {
      en: 'Overhead press',
      es: 'Press militar',
      eu: 'Burutik gorako pressa',
    },
    description: {
      en: 'Standing barbell press from the shoulders to overhead.',
      es: 'Press militar de pie desde los hombros hasta arriba.',
      eu: 'Burutik gorako pressa zutik, sorbaldetatik gora.',
    },
    benefits: {
      en: 'Builds shoulder strength and overhead stability, plus the trunk that supports it.',
      es: 'Desarrolla fuerza de hombro y estabilidad por encima de la cabeza, además del tronco que lo sostiene.',
      eu: 'Sorbaldaren indarra eta buru gaineko egonkortasuna garatzen ditu, eta eusten duen tronkoa ere bai.',
    },
    risks: {
      en: 'Lower-back arching and shoulder impingement; press only what you can lift without leaning back.',
      es: 'Arqueo lumbar y pinzamiento de hombro; empuja solo lo que puedas sin echar el tronco atrás.',
      eu: 'Gerriaren arkuatzea eta sorbaldaren koskatzea; bultzatu atzera makurtu gabe altxa dezakezuna soilik.',
    },
    instructions: {
      en: 'Bar on the collarbones with the wrists over the elbows. Brace the core and press overhead, moving the head slightly back and finishing with the bar over the ears.',
      es: 'Barra sobre las clavículas con las muñecas sobre los codos. Aprieta el core y empuja por encima de la cabeza, apartando un poco la cabeza y terminando con la barra sobre las orejas.',
      eu: 'Barra lepauztaietan, eskumuturrak ukondoen gainean. Estutu nukleoa eta bultzatu buru gainetik, burua pixka bat atzera mugituz eta barra belarrien gainean amaituta.',
    },
    muscles: ['front-delts', 'triceps', 'side-delts', 'abs'],
    sports: ['swimming', 'basketball', 'martial-arts'],
  },
  {
    id: 'dumbbell-shoulder-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['dumbbell'],
    name: {
      en: 'Dumbbell shoulder press',
      es: 'Press de hombros con mancuernas',
      eu: 'Sorbaldako pressa mankurnekin',
    },
    description: {
      en: 'Seated or standing press with dumbbells.',
      es: 'Press con mancuernas sentado o de pie.',
      eu: 'Pressa mankurnekin, eserita edo zutik.',
    },
    benefits: {
      en: 'Trains each shoulder independently with more range than the bar allows.',
      es: 'Entrena cada hombro de forma independiente con más recorrido que la barra.',
      eu: 'Sorbalda bakoitza modu independentean lantzen du, barrak ematen duen ibilbidea baino handiagoarekin.',
    },
    risks: {
      en: 'The same lower-back arching if the load is too heavy; keep the ribs down.',
      es: 'El mismo arqueo lumbar si la carga es excesiva; mantén las costillas abajo.',
      eu: 'Gerriaren arkuatze bera karga handiegia bada; mantendu saihetsak behera.',
    },
    muscles: ['front-delts', 'triceps', 'side-delts'],
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'lateral-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell'],
    name: {
      en: 'Lateral raise',
      es: 'Elevaciones laterales',
      eu: 'Alboko jasotzeak',
    },
    description: {
      en: 'Raise dumbbells to the sides for the middle delts.',
      es: 'Elevaciones laterales para el deltoides medio.',
      eu: 'Alboko jasotzeak, sorbaldaren erdialdea lantzeko.',
    },
    benefits: {
      en: 'Isolates the side deltoid, the main driver of shoulder width.',
      es: 'Aísla el deltoides lateral, el principal responsable de la anchura de hombro.',
      eu: 'Alboko deltoidea isolatzen du, sorbaldaren zabaleraren erantzule nagusia.',
    },
    risks: {
      en: 'Shrugging or swinging turns it into a trap exercise and can pinch the shoulder; use light weight.',
      es: 'Encogerse o balancearse lo convierte en ejercicio de trapecio y puede pinzar el hombro; usa poco peso.',
      eu: 'Sorbaldak altxatu edo kulunka eginez gero trapezio-ariketa bihurtzen da eta sorbalda koska dezake; erabili pisu arina.',
    },
    muscles: ['side-delts'],
    sports: ['swimming', 'basketball', 'tennis'],
  },
  {
    id: 'front-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    name: { en: 'Front raise', es: 'Elevaciones frontales', eu: 'Aurreko jasotzeak' },
    description: {
      en: 'Raise the weight forward to target the front delts.',
      es: 'Elevaciones frontales para el deltoides anterior.',
      eu: 'Aurreko jasotzeak, sorbaldaren aurreko aldea lantzeko.',
    },
    benefits: {
      en: 'Direct work for the front deltoid.',
      es: 'Trabajo directo del deltoides anterior.',
      eu: 'Aurreko deltoidearentzako lan zuzena.',
    },
    risks: {
      en: 'Swinging with the torso; keep the weight light.',
      es: 'Balancearse con el tronco; mantén el peso ligero.',
      eu: 'Tronkoarekin kulunka egitea; mantendu pisua arin.',
    },
    muscles: ['front-delts'],
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'reverse-fly',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['dumbbell'],
    name: { en: 'Reverse fly', es: 'Pájaros', eu: 'Atzerako irekitzeak' },
    description: {
      en: 'Bent-over fly for the rear delts and upper back.',
      es: 'Pájaros inclinados para deltoides posterior y espalda alta.',
      eu: 'Atzerako irekitzeak, sorbaldaren atzealdea eta goiko bizkarra lantzeko.',
    },
    benefits: {
      en: 'Strengthens the rear deltoid and upper back, balancing all the pressing.',
      es: 'Fortalece el deltoides posterior y la espalda alta, equilibrando los empujes.',
      eu: 'Atzeko deltoidea eta goiko bizkarra indartzen ditu, bultzadak orekatuz.',
    },
    risks: {
      en: 'Momentum takes over easily; stay light and controlled.',
      es: 'El impulso toma el control fácilmente; quédate ligero y controlado.',
      eu: 'Bultzadak erraz hartzen du kontrola; jarraitu arin eta kontrolatuta.',
    },
    muscles: ['rear-delts', 'upper-back'],
    sports: ['swimming', 'tennis', 'rowing'],
  },
  {
    id: 'face-pull',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['cable'],
    name: { en: 'Face pull', es: 'Tirón a la cara', eu: 'Aurpegirako tiraketa' },
    description: {
      en: 'Cable pull toward the face for rear delts and posture.',
      es: 'Tirón a la cara con polea para deltoides posterior y postura.',
      eu: 'Aurpegirako tiraketa kablean, atzeko sorbalda eta jarrera lantzeko.',
    },
    benefits: {
      en: 'Works the rear shoulders, rotator cuff and upper back - solid shoulder-health work.',
      es: 'Trabaja hombro posterior, manguito rotador y espalda alta: buen trabajo preventivo.',
      eu: 'Atzeko sorbalda, errotadore-kaxa eta goiko bizkarra lantzen ditu: sorbaldaren osasunerako lana.',
    },
    risks: {
      en: 'Too much weight breaks the form; keep it light and strict.',
      es: 'Demasiado peso rompe la técnica; mantén la carga ligera y estricta.',
      eu: 'Pisu gehiegiak teknika hausten du; mantendu karga arin eta zorrotz.',
    },
    instructions: {
      en: 'Set the cable at face height, pull the rope toward the forehead while spreading the hands and squeezing the shoulder blades.',
      es: 'Coloca la polea a la altura de la cara, lleva la cuerda a la frente separando las manos y apretando las escápulas.',
      eu: 'Jarri polea aurpegiaren altueran, eraman soka kopetara eskuak zabalduz eta eskapulak estutuz.',
    },
    muscles: ['rear-delts', 'rotator-cuff', 'upper-back'],
    sports: ['swimming', 'tennis', 'climbing'],
  },
  {
    id: 'barbell-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['barbell'],
    name: {
      en: 'Barbell curl',
      es: 'Curl con barra',
      eu: 'Beso-tolestura barrarekin',
    },
    description: {
      en: 'Standing biceps curl with a straight bar.',
      es: 'Curl de bíceps de pie con barra recta.',
      eu: 'Beso-tolestura zutik, barra zuzenarekin.',
    },
    benefits: {
      en: 'Builds the biceps and grip strength.',
      es: 'Desarrolla bíceps y fuerza de agarre.',
      eu: 'Bizepea eta heldulekuaren indarra garatzen ditu.',
    },
    risks: {
      en: 'Elbow or wrist pain from swinging; keep the elbows still.',
      es: 'Dolor de codo o muñeca por balanceo; mantén los codos quietos.',
      eu: 'Ukondo edo eskumuturreko mina kulunkagatik; mantendu ukondoak geldi.',
    },
    muscles: ['biceps', 'forearms'],
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'hammer-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    name: { en: 'Hammer curl', es: 'Curl martillo', eu: 'Mailu-tolestura' },
    description: {
      en: 'Neutral-grip curl for biceps and forearms.',
      es: 'Curl martillo con agarre neutro para bíceps y antebrazo.',
      eu: 'Mailu-tolestura, helduleku neutroan, bicepsa eta besaurrea lantzeko.',
    },
    benefits: {
      en: 'Trains the biceps and the brachialis with a neutral grip, which adds thickness to the arm.',
      es: 'Entrena bíceps y braquial con agarre neutro, lo que da grosor al brazo.',
      eu: 'Bizepea eta brakiala lantzen ditu helduleku neutroarekin, besoa loditzen duela.',
    },
    risks: {
      en: 'The same swinging risk; keep it strict.',
      es: 'El mismo riesgo de balanceo; mantén la técnica estricta.',
      eu: 'Kulunkaren arrisku bera; mantendu teknika zorrotza.',
    },
    muscles: ['biceps', 'forearms'],
    sports: ['climbing', 'tennis'],
  },
  {
    id: 'triceps-pushdown',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['cable'],
    name: {
      en: 'Triceps pushdown',
      es: 'Extensión de tríceps en polea',
      eu: 'Triceps beheratzea',
    },
    description: {
      en: 'Cable pushdown for the triceps.',
      es: 'Extensión de tríceps en polea.',
      eu: 'Triceps beheratzea kablean.',
    },
    benefits: {
      en: 'Isolates the triceps with constant cable tension.',
      es: 'Aísla el tríceps con tensión constante de polea.',
      eu: 'Trizepsa isolatzen du polearen tentsio jarraituarekin.',
    },
    risks: {
      en: 'Leaning over the weight to push it down; keep the elbows pinned to the sides.',
      es: 'Inclinarse sobre el peso para empujarlo; mantén los codos pegados al cuerpo.',
      eu: 'Pisua bultzatzeko harengan makurtzea; mantendu ukondoak gorputzari itsatsita.',
    },
    muscles: ['triceps'],
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'overhead-triceps-extension',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['dumbbell'],
    name: {
      en: 'Overhead triceps extension',
      es: 'Extensión de tríceps sobre la cabeza',
      eu: 'Triceps luzapena buru gainetik',
    },
    description: {
      en: 'Overhead extension that stretches the long head of the triceps.',
      es: 'Extensión sobre la cabeza que estira la cabeza larga del tríceps.',
      eu: 'Triceps luzapena buru gainetik, tricepsaren buru luzea luzatzen duena.',
    },
    benefits: {
      en: 'Trains the long head of the triceps in a stretched position.',
      es: 'Trabaja la porción larga del tríceps en posición estirada.',
      eu: 'Trizepsaren buru luzea luzatuta lantzen du.',
    },
    risks: {
      en: 'Elbow and shoulder strain; warm up and never drop the weight behind the head.',
      es: 'Tensión en codo y hombro; calienta y nunca dejes caer el peso detrás de la cabeza.',
      eu: 'Ukondo eta sorbaldako tentsioa; berotu eta inoiz ez utzi pisua buruaren atzean erortzen.',
    },
    instructions: {
      en: 'Keep the elbows close to the head, lower behind the head with control and extend without flaring them out.',
      es: 'Mantén los codos cerca de la cabeza, baja detrás de ella con control y extiende sin abrirlos.',
      eu: 'Mantendu ukondoak buruaren ondoan, jaitsi haren atzean kontrolarekin eta luzatu zabaldu gabe.',
    },
    muscles: ['triceps'],
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'skull-crusher',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    name: {
      en: 'Skull crusher',
      es: 'Extensión de tríceps tumbado',
      eu: 'Triceps luzapena etzanda',
    },
    description: {
      en: 'Lying triceps extension with a bar or dumbbells.',
      es: 'Extensión de tríceps tumbado con barra o mancuernas.',
      eu: 'Triceps luzapena etzanda, barrarekin edo mankurnekin.',
    },
    benefits: {
      en: 'Heavy triceps isolation lying down.',
      es: 'Aislamiento pesado de tríceps tumbado.',
      eu: 'Trizepsaren isolamendu pisutsua etzanda.',
    },
    risks: {
      en: 'Elbow strain and the risk of hitting your head; use a spotter with heavy loads.',
      es: 'Tensión en el codo y riesgo de golpearte la cabeza; usa un compañero con cargas altas.',
      eu: 'Ukondoko tentsioa eta burua jotzeko arriskua; erabili laguntzailea karga handiekin.',
    },
    instructions: {
      en: 'Lie down with the elbows above the chest, lower the bar toward the forehead and extend without moving the upper arms.',
      es: 'Túmbate con los codos sobre el pecho, baja la barra hacia la frente y extiende sin mover los brazos.',
      eu: 'Etzan ukondoak bularraren gainean, jaitsi barra kopetara eta luzatu besoak mugitu gabe.',
    },
    muscles: ['triceps'],
    sports: ['swimming'],
  },
  {
    id: 'preacher-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell', 'bench'],
    name: {
      en: 'Preacher curl',
      es: 'Curl en banco Scott',
      eu: 'Beso-tolestura isolatua',
    },
    description: {
      en: 'Curl with the arms braced on a pad to isolate the biceps.',
      es: 'Curl en banco Scott para aislar el bíceps.',
      eu: 'Beso-tolestura isolatua, besoak euskarri batean jarrita.',
    },
    benefits: {
      en: 'Strict biceps work with the arms fixed on the pad.',
      es: 'Trabajo estricto de bíceps con los brazos fijados en el soporte.',
      eu: 'Bizeperako lan zorrotza, besoak euskarrian finkatuta.',
    },
    risks: {
      en: 'The bottom stretch stresses the elbows; do not bounce out of it.',
      es: 'El estiramiento del final tensa los codos; no rebotes desde abajo.',
      eu: 'Azpiko luzatzeak ukondoak tentsatzen ditu; ez egin errebotea behetik.',
    },
    muscles: ['biceps'],
    sports: ['climbing', 'rowing'],
  },
  {
    id: 'band-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['resistance-band'],
    name: {
      en: 'Band bicep curl',
      es: 'Curl de bíceps con banda',
      eu: 'Biceps-kurla bandarekin',
    },
    description: {
      en: 'Stand on a resistance band and curl the handles up, keeping the elbows at your sides.',
      es: 'Pisa una banda elástica y sube los extremos flexionando los codos, sin mover los hombros.',
      eu: 'Zapaldu banda elastiko bat eta igo muturrak ukondoak flexionatuz, sorbaldak mugitu gabe.',
    },
    benefits: {
      en: 'Trained with constant tension through the whole curl, and the resistance is easy to scale by stepping wider on the band.',
      es: 'Trabaja con tensión constante en todo el recorrido, y la resistencia se ajusta fácil pisando más la banda.',
      eu: 'Tentsio konstantea lantzen du ibilbide osoan, eta erresistentzia erraz egokitzen da banda gehiago zapalduta.',
    },
    risks: {
      en: 'Check the band for tears before using it.',
      es: 'Revisa la banda antes de usarla por si está rota.',
      eu: 'Egiaztatu goma erabili aurretik, urratuta ez dagoela.',
    },
    muscles: ['biceps', 'forearms'],
    sports: ['climbing'],
  },
  {
    id: 'plank',
    category: 'core',
    metric: 'time',
    defaultValue: 60,
    equipment: ['bodyweight'],
    name: { en: 'Plank', es: 'Plancha', eu: 'Plank-a' },
    description: {
      en: 'Isometric hold on forearms and toes with a neutral spine.',
      es: 'Plancha isométrica sobre antebrazos con la espalda neutra.',
      eu: 'Plank-a isometrikoa, besaurreetan, bizkarra neutroan.',
    },
    benefits: {
      en: 'Trains trunk stiffness and endurance, which carries over to every lift.',
      es: 'Entrena rigidez y resistencia del tronco, que se traslada a todos los ejercicios.',
      eu: 'Tronkoaren zurruntasuna eta erresistentzia lantzen ditu, ariketa guztietara eramaten dena.',
    },
    risks: {
      en: 'Sagging hips overload the lower back; end the set when the position breaks.',
      es: 'La cadera caída sobrecarga la zona lumbar; termina la serie cuando se rompa la posición.',
      eu: 'Aldaka eroritakoak gerri-eremua gainkargatzen du; amaitu seriea posizioa hautsi denean.',
    },
    instructions: {
      en: 'Elbows under the shoulders, hips in line with shoulders and heels, squeeze the glutes and brace for the whole hold.',
      es: 'Codos bajo los hombros, cadera alineada con hombros y talones, aprieta glúteos y abdomen durante toda la mantenida.',
      eu: 'Ukondoak sorbalden azpian, aldakak sorbalda eta orpoekin lerrokatuta, estutu gluteoak eta sabela eustaldi osoan.',
    },
    muscles: ['abs', 'obliques'],
    sports: ['running', 'swimming', 'martial-arts', 'climbing'],
  },
  {
    id: 'side-plank',
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: 'Side plank', es: 'Plancha lateral', eu: 'Alboko plank-a' },
    description: {
      en: 'Lateral isometric hold for the obliques and hips.',
      es: 'Plancha lateral para oblicuos y cadera.',
      eu: 'Alboko plank-a, zeharkako sabeleko eta aldaka lantzeko.',
    },
    benefits: {
      en: 'Targets the obliques and lateral hip stabilizers.',
      es: 'Trabaja oblicuos y estabilizadores laterales de cadera.',
      eu: 'Oblikuak eta aldakako albo-estabilizatzaileak lantzen ditu.',
    },
    risks: {
      en: 'Shoulder strain on the support arm; drop to the knee version if it hurts.',
      es: 'Carga en el hombro de apoyo; pasa a la versión con rodilla si duele.',
      eu: 'Euskarri-besoaren sorbaldako karga; pasa belauniko bertsiora min egiten badu.',
    },
    muscles: ['obliques', 'abs'],
    sports: ['running', 'tennis', 'martial-arts'],
  },
  {
    id: 'hanging-leg-raise',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    name: {
      en: 'Hanging leg raise',
      es: 'Elevación de piernas colgado',
      eu: 'Zintzilik hankak jasotzea',
    },
    description: {
      en: 'Raise the legs while hanging for the lower abs.',
      es: 'Elevación de piernas colgado para la zona baja del abdomen.',
      eu: 'Zintzilik hankak jasotzea, sabelaren beheko aldea lantzeko.',
    },
    benefits: {
      en: 'Loads the abs through a long range and trains grip at the same time.',
      es: 'Carga el abdomen en un recorrido amplio y entrena el agarre a la vez.',
      eu: 'Nukleoa ibilbide luzean kargatzen du eta heldulekua aldi berean lantzen du.',
    },
    risks: {
      en: 'Swinging stresses the lower back; keep the movement controlled.',
      es: 'Balancearse castiga la zona lumbar; controla el movimiento.',
      eu: 'Kulunkak gerri-eremua kargatzen du; kontrolatu mugimendua.',
    },
    instructions: {
      en: 'Hang with active shoulders, raise the legs without swinging and lower slowly; bend the knees if the straight version is too hard.',
      es: 'Cuélgate con hombros activos, sube las piernas sin balanceo y baja despacio; flexiona las rodillas si recto es demasiado.',
      eu: 'Zintzilikatu sorbaldak aktibo, igo hankak kulunka gabe eta jaitsi poliki; tolestu belaunak zuzen egitea zaila bada.',
    },
    muscles: ['abs', 'obliques', 'forearms'],
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'dead-bug',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['bodyweight'],
    name: { en: 'Dead bug', es: 'Bicho muerto', eu: 'Dead bug-a' },
    description: {
      en: 'Slow alternating limb extension keeping the lower back down.',
      es: 'Extensión alterna lenta de brazos y piernas con la lumbar pegada.',
      eu: 'Dead bug-a: beso eta hankak txandaka luzatzea, bizkarra lurrean.',
    },
    benefits: {
      en: 'Teaches core stability while the limbs move, and is gentle on the lower back.',
      es: 'Enseña estabilidad del core mientras se mueven las extremidades, y cuida la zona lumbar.',
      eu: 'Nukleoaren egonkortasuna irakasten du gorputz-adarrak mugitzen diren bitartean, eta gerri-eremua zaintzen du.',
    },
    risks: {
      en: 'No major risk, but keep the lower back pressed down or the set loses its point.',
      es: 'Sin riesgo importante, pero mantén la zona lumbar pegada al suelo o la serie pierde sentido.',
      eu: 'Arrisku handirik ez, baina mantendu gerri-eremua zoruari itsatsita, bestela serieak ez du zentzurik.',
    },
    instructions: {
      en: 'Lie on your back with the ribs down, extend one arm and the opposite leg slowly and return.',
      es: 'Túmbate boca arriba con las costillas abajo, extiende despacio un brazo y la pierna contraria y vuelve.',
      eu: 'Etzan ahoz gora saihetsak behera, luzatu poliki beso bat eta aurkako hanka, eta itzuli.',
    },
    muscles: ['abs', 'obliques'],
    sports: ['running', 'hiking'],
  },
  {
    id: 'hollow-hold',
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: 'Hollow hold', es: 'Hollow hold', eu: 'Hollow hold-a' },
    description: {
      en: 'Gymnastics-style isometric brace for the whole trunk.',
      es: 'Isométrico hueco que activa todo el tronco.',
      eu: 'Hollow hold-a: enbor osoa tentsioan mantentzen duen isometrikoa.',
    },
    benefits: {
      en: 'Builds the front line and the compression strength used in many skills.',
      es: 'Desarrolla la línea frontal y la fuerza de compresión que usan muchas habilidades.',
      eu: 'Aurreko lerroa eta gaitasun askok erabiltzen duten konpresio-indarra garatzen ditu.',
    },
    risks: {
      en: 'Lower-back strain if the back arches; regress by bending the knees.',
      es: 'Tensión lumbar si la espalda se arquea; regresa flexionando las rodillas.',
      eu: 'Gerriko tentsioa bizkarra arkuatzen bada; erraztu belaunak tolestuz.',
    },
    instructions: {
      en: 'Press the lower back into the floor, lift the shoulders and legs, and hold with the ribs down.',
      es: 'Pega la zona lumbar al suelo, levanta hombros y piernas y aguanta con las costillas abajo.',
      eu: 'Itsatsi gerri-eremua zorura, altxatu sorbaldak eta hankak, eta eutsi saihetsak behera.',
    },
    muscles: ['abs', 'hip-flexors', 'quads'],
    sports: ['swimming', 'climbing', 'martial-arts'],
  },
  {
    id: 'ab-wheel-rollout',
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['ab-wheel'],
    name: { en: 'Ab wheel rollout', es: 'Rueda abdominal', eu: 'Sabel-gurpila' },
    description: {
      en: 'Kneeling rollout that challenges anti-extension strength.',
      es: 'Rueda abdominal para controlar la extensión de la lumbar.',
      eu: 'Sabel-gurpila, bizkarraren luzatzea kontrolatzeko.',
    },
    benefits: {
      en: 'One of the strongest anti-extension core exercises.',
      es: 'Uno de los ejercicios abdominales anti-extensión más potentes.',
      eu: 'Nukleoarentzako anti-luzatze ariketarik indartsuenetako bat.',
    },
    risks: {
      en: 'The lower back overextends at full range; stop before the back sags.',
      es: 'La zona lumbar se arqueará en todo el recorrido; detente antes de que la espalda ceda.',
      eu: 'Gerri-eremua gehiegi luzatzen da ibilbide osoan; gelditu bizkarra erori aurretik.',
    },
    instructions: {
      en: 'Kneel with the wheel under the shoulders, roll forward only as far as you can keep the back flat, then pull back with the abs.',
      es: 'De rodillas con la rueda bajo los hombros, rueda solo hasta donde mantengas la espalda plana y vuelve tirando con el abdomen.',
      eu: 'Belauniko gurpila sorbalden azpian, egin aurrera bizkarra laua mantendu dezakezun arte soilik, eta itzuli sabeleko muskuluekin tiratuz.',
    },
    muscles: ['abs', 'obliques', 'lats'],
    sports: ['climbing', 'martial-arts', 'swimming'],
  },
  {
    id: 'running',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 5000,
    equipment: ['bodyweight'],
    name: { en: 'Running', es: 'Carrera', eu: 'Korrika' },
    description: {
      en: 'Outdoor or treadmill running at a steady effort.',
      es: 'Carrera al aire libre o en cinta a ritmo constante.',
      eu: 'Korrika kanpoan edo zintan, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Improves aerobic capacity, bone density and leg endurance with no equipment.',
      es: 'Mejora capacidad aeróbica, densidad ósea y resistencia de piernas sin material.',
      eu: 'Ahalmen aerobikoa, hezur-dentsitatea eta hanken erresistentzia hobetzen ditu tresnarik gabe.',
    },
    risks: {
      en: 'High impact; increase mileage gradually and watch for knee or shin pain.',
      es: 'Alto impacto; aumenta el volumen poco a poco y vigila el dolor de rodilla o espinilla.',
      eu: 'Talka handia; handitu distantzia poliki-poliki eta zaindu belaun edo bernahezurreko mina.',
    },
    muscles: ['quads', 'hamstrings', 'glutes', 'calves'],
    sports: ['running', 'football', 'basketball'],
  },
  {
    id: 'rowing',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 2000,
    equipment: ['rower'],
    name: { en: 'Rowing', es: 'Remo', eu: 'Arrauna' },
    description: {
      en: 'Row ergometer intervals or steady pieces.',
      es: 'Remo en máquina por intervalos o continuo.',
      eu: 'Arrauna ergometroan, tarteetan edo jarraian.',
    },
    benefits: {
      en: 'Full-body cardio with a strong leg drive and low impact.',
      es: 'Cardio de cuerpo completo con buen empuje de piernas y bajo impacto.',
      eu: 'Gorputz osoko kardioa, hanketako bultzada indartsuarekin eta talka baxuarekin.',
    },
    risks: {
      en: 'Rounding the back under fatigue; keep the sequence legs-hips-arms.',
      es: 'Redondear la espalda con la fatiga; mantén la secuencia piernas-cadera-brazos.',
      eu: 'Nekatuta bizkarra biribiltzea; mantendu hanken, aldaken eta besoen ordena.',
    },
    instructions: {
      en: 'Drive with the legs first, swing the torso back, then pull the handle to the ribs; return arms, torso, legs.',
      es: 'Empuja primero con las piernas, inclina el tronco atrás y lleva el mango a las costillas; vuelve brazos, tronco, piernas.',
      eu: 'Bultzatu lehenik hankekin, makurtu tronkoa atzera eta eraman heldulekua saihetsetara; itzuli besoak, tronkoa, hankak.',
    },
    muscles: ['upper-back', 'lats', 'quads', 'glutes', 'biceps'],
    sports: ['rowing', 'swimming'],
  },
  {
    id: 'cycling',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 10000,
    equipment: ['bike'],
    name: { en: 'Cycling', es: 'Ciclismo', eu: 'Bizikleta' },
    description: {
      en: 'Road, indoor bike or erg.',
      es: 'Bicicleta de ruta, estática o ergómetro.',
      eu: 'Bizikleta, kalean edo gelan.',
    },
    benefits: {
      en: 'Low-impact cardio that builds leg endurance, with intensity easy to control.',
      es: 'Cardio de bajo impacto que mejora la resistencia de piernas con intensidad fácil de controlar.',
      eu: 'Talka baxuko kardioa, hanketako erresistentzia hobetzen duena eta intentsitatea erraz kontrolatzen dena.',
    },
    risks: {
      en: 'Bike fit matters: a wrong saddle height often shows up as knee pain.',
      es: 'La posición importa: una altura de sillín incorrecta suele aparecer como dolor de rodilla.',
      eu: 'Posizioak axola du: eserlekuko altuera okerrak belauneko mina eragiten du normalean.',
    },
    muscles: ['quads', 'glutes', 'hamstrings', 'calves'],
    sports: ['cycling', 'running'],
  },
  {
    id: 'jump-rope',
    category: 'cardio',
    metric: 'time',
    defaultValue: 120,
    equipment: ['jump-rope'],
    name: { en: 'Jump rope', es: 'Comba', eu: 'Soka-saltoa' },
    description: {
      en: 'Skipping for coordination and conditioning.',
      es: 'Comba para coordinación y fondo.',
      eu: 'Soka-saltoa, koordinazioa eta erresistentzia lantzeko.',
    },
    benefits: {
      en: 'Coordination, calf conditioning and quick cardio in very little space.',
      es: 'Coordinación, tono de gemelo y cardio rápido en muy poco espacio.',
      eu: 'Koordinazioa, bikien prestakuntza eta kardio bizkorra leku gutxian.',
    },
    risks: {
      en: 'Calf and ankle strain; start with short sets on a forgiving surface.',
      es: 'Carga en gemelos y tobillos; empieza con series cortas en superficie blanda.',
      eu: 'Bikien eta orkatilen karga; hasi serie laburrekin gainazal bigunean.',
    },
    muscles: ['calves', 'ankles', 'forearms'],
    sports: ['running', 'basketball', 'tennis'],
  },
  {
    id: 'assault-bike',
    category: 'cardio',
    metric: 'calories',
    defaultValue: 15,
    equipment: ['bike'],
    name: { en: 'Assault bike', es: 'Bicicleta de aire', eu: 'Aire-bizikleta' },
    description: {
      en: 'Air bike intervals - measured in calories.',
      es: 'Intervalos de bicicleta de aire, medidos en calorías.',
      eu: 'Aire-bizikletako tarteak, kalorietan neurtuta.',
    },
    benefits: {
      en: 'Very high cardio output with arms and legs together, ideal for intervals.',
      es: 'Salida cardiovascular muy alta con brazos y piernas, ideal para intervalos.',
      eu: 'Irteera kardiobaskular oso handia besoekin eta hankekin, tarteetarako egokia.',
    },
    risks: {
      en: 'Easy to overdo; pace the intervals.',
      es: 'Fácil pasarse; dosifica los intervalos.',
      eu: 'Erraza da gehiegiz egitea; dosifikatu tarteak.',
    },
    muscles: ['quads', 'hamstrings', 'abs'],
    sports: ['cycling', 'running'],
  },
  {
    id: 'stair-climbing',
    category: 'cardio',
    metric: 'time',
    defaultValue: 300,
    equipment: ['stairs'],
    name: {
      en: 'Stair climbing',
      es: 'Subir escaleras',
      eu: 'Eskailerak igotzea',
    },
    description: {
      en: 'Stairs or stair machine at a steady pace.',
      es: 'Escaleras o máquina de escaleras a ritmo constante.',
      eu: 'Eskailerak edo eskailera-makina, erritmo egonkorrean.',
    },
    benefits: {
      en: 'Cardio plus glute and calf work, and it mimics everyday movement.',
      es: 'Cardio más trabajo de glúteo y gemelo, imitando el movimiento diario.',
      eu: 'Kardioa eta gluteo zein biki lana, eguneroko mugimendua imitatuz.',
    },
    risks: {
      en: 'Knee stress on the descent; use the rail if needed.',
      es: 'Carga en la rodilla al bajar; usa la barandilla si hace falta.',
      eu: 'Belauneko karga jaistean; erabili baranda behar bada.',
    },
    muscles: ['glutes', 'quads', 'calves'],
    sports: ['hiking', 'running', 'skiing'],
  },
  {
    id: 'world-greatest-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: {
      en: "World's greatest stretch",
      es: 'Estiramiento global',
      eu: 'Luzatze konbinatua',
    },
    description: {
      en: 'Lunge with rotation that opens hips, hamstrings and mid-back.',
      es: 'Zancada con rotación que abre cadera, isquios y espalda media.',
      eu: 'Urratsa biraketa eginez: aldaka, hanken atzealdea eta bizkar erdialdea irekitzeko.',
    },
    benefits: {
      en: 'Opens hips, hamstrings and mid-back in one move, ideal before training.',
      es: 'Abre cadera, isquios y espalda media en un solo movimiento, ideal antes de entrenar.',
      eu: 'Aldakak, hanken atzealdea eta bizkar erdialdea irekitzen ditu mugimendu bakarrean, entrenatu aurretik egokia.',
    },
    instructions: {
      en: 'From a lunge, drop the back knee, plant the opposite hand, rotate the free arm to the ceiling and switch sides.',
      es: 'Desde una zancada, apoya la rodilla trasera, planta la mano contraria, gira el brazo libre al techo y cambia de lado.',
      eu: 'Urrats batetik, jarri atzeko belauniko, landatu aurkako eskua, biratu beso librea sabaira eta aldatu aldea.',
    },
    muscles: ['hip-flexors', 'hamstrings', 'glutes', 'upper-back'],
    sports: ['running', 'cycling', 'hiking'],
  },
  {
    id: 'hip-flexor-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: {
      en: 'Hip flexor stretch',
      es: 'Estiramiento de flexores de cadera',
      eu: 'Aldakako flexoreen luzatzea',
    },
    description: {
      en: 'Half-kneeling stretch for the hip flexors.',
      es: 'Estiramiento de flexores de cadera de rodillas.',
      eu: 'Aldakako flexoreen luzatzea, belauniko.',
    },
    benefits: {
      en: 'Lengthens hip flexors tightened by sitting and helps posture in squats and lockouts.',
      es: 'Alarga los flexores de cadera acortados por estar sentado y ayuda en sentadillas y bloqueos.',
      eu: 'Eserita laburtutako aldakako flexoreak luzatzen ditu, eta squat eta blokeoetan laguntzen du.',
    },
    risks: {
      en: 'Arching the lower back fakes extra range; tuck the pelvis instead.',
      es: 'Arquear la zona lumbar finge más recorrido; mete la pelvis en cambio.',
      eu: 'Gerri-eremua arkuatzeak gezurrezko ibilbidea ematen du; sartu pelbisa ordez.',
    },
    instructions: {
      en: 'Half-kneel, squeeze the back glute and push the hips slightly forward.',
      es: 'De rodillas en semitándem, aprieta el glúteo trasero y lleva la cadera un poco adelante.',
      eu: 'Belauniko erdi-tandem, estutu atzeko gluteoa eta eraman aldakak pixka bat aurrera.',
    },
    muscles: ['hip-flexors', 'quads'],
    sports: ['running', 'cycling', 'hiking'],
  },
  {
    id: 'cat-cow',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Cat-cow', es: 'Gato-vaca', eu: 'Katu-behia' },
    description: {
      en: 'Flowing spinal flexion and extension.',
      es: 'Flexo-extensión fluida de la columna.',
      eu: 'Bizkarrezurra artez eta biribilduz mugitzea.',
    },
    benefits: {
      en: 'Warms the spine through flexion and extension and coordinates movement with breathing.',
      es: 'Calienta la columna en flexo-extensión y coordina el movimiento con la respiración.',
      eu: 'Bizkarrezurra berotzen du tolestze eta luzatzean, eta mugimendua arnasketarekin koordinatzen du.',
    },
    instructions: {
      en: 'Move slowly segment by segment, inhaling to arch and exhaling to round.',
      es: 'Muévete despacio vértebra a vértebra, inhalando al arquear y exhalando al redondear.',
      eu: 'Mugitu poliki ornoz orno, arkuatzean arnasa hartuz eta biribiltzean botaz.',
    },
    muscles: ['lower-back', 'upper-back'],
    sports: ['yoga', 'hiking'],
  },
  {
    id: 'thoracic-rotation',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    name: {
      en: 'Thoracic rotation',
      es: 'Rotación torácica',
      eu: 'Bizkar torazikoaren biraketa',
    },
    description: {
      en: 'Open-book or quadruped rotation for the mid-back.',
      es: 'Rotación torácica en cuadrupedia o tumbado.',
      eu: 'Bizkar torazikoaren biraketa, lau hanketan edo etzanda.',
    },
    benefits: {
      en: 'Restores mid-back rotation, which protects the lower back during twists.',
      es: 'Recupera la rotación torácica, que protege la zona lumbar en los giros.',
      eu: 'Bizkar erdiko biraketa berreskuratzen du, eta horrek gerri-eremua babesten du biraketetan.',
    },
    instructions: {
      en: 'In open-book or quadruped, rotate from the ribs rather than the hips.',
      es: 'En libro abierto o cuadrupedia, gira desde las costillas y no desde la cadera.',
      eu: 'Liburu irekia edo lau hanketan, biratu saihetsetatik aldaketatik baino.',
    },
    muscles: ['upper-back', 'obliques'],
    sports: ['swimming', 'tennis', 'climbing'],
  },
  {
    id: 'hamstring-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: {
      en: 'Hamstring stretch',
      es: 'Estiramiento de isquiotibiales',
      eu: 'Hanken atzealdeko luzatzea',
    },
    description: {
      en: 'Seated or standing stretch held for time.',
      es: 'Estiramiento de isquiotibiales sentado o de pie.',
      eu: 'Hanken atzealdeko luzatzea, eserita edo zutik.',
    },
    benefits: {
      en: 'Improves hamstring length for hinges and squats.',
      es: 'Mejora la longitud de isquios para bisagras y sentadillas.',
      eu: 'Hanken atzealdearen luzera hobetzen du bisagretarako eta squats egiteko.',
    },
    risks: {
      en: 'Rounding the back to reach further shifts the stretch to the lower back.',
      es: 'Redondear la espalda para llegar más traslada el estiramiento a la zona lumbar.',
      eu: 'Bizkarra biribiltzeak luzatzea gerri-eremura eramaten du.',
    },
    instructions: {
      en: 'Hinge from the hips with a long spine and stop at a strong but comfortable pull.',
      es: 'Haz bisagra desde la cadera con la espalda larga y detente en un estiramiento fuerte pero cómodo.',
      eu: 'Egin bisagra aldaketatik bizkarra luzera, eta gelditu luzatze sendo baina eroso batean.',
    },
    muscles: ['hamstrings', 'lower-back', 'calves'],
    sports: ['running', 'cycling', 'hiking'],
  },
  {
    id: 'shoulder-dislocate',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['resistance-band'],
    name: {
      en: 'Shoulder dislocate',
      es: 'Dislocaciones de hombro',
      eu: 'Sorbaldak makilarekin irekitzea',
    },
    description: {
      en: 'Pass a bar or band overhead and behind with straight arms.',
      es: 'Pasar un palo o banda por encima de la cabeza con brazos rectos.',
      eu: 'Makila edo goma buru gainetik atzealdera pasatzea, besoak zuzen.',
    },
    benefits: {
      en: 'Improves shoulder flexion and extension range.',
      es: 'Mejora el recorrido de flexión y extensión del hombro.',
      eu: 'Sorbaldaren tolestura eta luzatze ibilbidea hobetzen du.',
    },
    risks: {
      en: 'A too-narrow grip pinches; widen the hands and move slowly.',
      es: 'Un agarre demasiado estrecho pinza; abre las manos y muévete despacio.',
      eu: 'Helduegi estuak koskatzen du; zabaldu eskuak eta mugitu poliki.',
    },
    instructions: {
      en: 'Hold a bar or band wide, pass it overhead and behind with straight arms, then reverse.',
      es: 'Agarra un palo o banda amplio, pásalo por encima de la cabeza y detrás con brazos rectos, y vuelve.',
      eu: 'Heldu makila edo goma zabal, pasa buru gainetik eta atzera besoak zuzen, eta itzuli.',
    },
    muscles: ['rotator-cuff', 'front-delts', 'side-delts'],
    sports: ['swimming', 'climbing', 'tennis'],
  },
  {
    id: 'inchworm',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    name: { en: 'Inchworm', es: 'Oruga', eu: 'Harra' },
    description: {
      en: 'Hinge, walk the hands out to a plank and back to warm up hamstrings, shoulders and core.',
      es: 'Flexiona el tronco, camina con las manos hasta la plancha y vuelve para calentar isquios, hombros y core.',
      eu: 'Tronkoa tolestea, eskuak plank-era arte ibiltzea eta itzultzea, hanken atzealdea, sorbaldak eta nukleoa berotzeko.',
    },
    benefits: {
      en: 'Full-body warm-up for hamstrings, shoulders and core.',
      es: 'Calentamiento global para isquios, hombros y core.',
      eu: 'Gorputz osoko beroketa, hanken atzealderako, sorbaldetarako eta nukleorako.',
    },
    instructions: {
      en: 'Hinge, walk the hands to a plank, pause, walk them back and stand.',
      es: 'Flexiona el tronco, camina con las manos hasta la plancha, pausa, vuelve y levántate.',
      eu: 'Tolestu tronkoa, ibili eskuak plank-era arte, pausatu, itzuli eta zutitu.',
    },
    muscles: ['hamstrings', 'abs', 'front-delts'],
    sports: ['running', 'basketball', 'hiking'],
  },
  {
    id: 'ankle-rock',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['wall'],
    name: { en: 'Ankle rock', es: 'Balanceo de tobillo', eu: 'Orkatilaren kulunka' },
    description: {
      en: 'Knee-to-wall ankle rocks to improve dorsiflexion.',
      es: 'Balanceo de tobillo hacia la pared para mejorar la dorsiflexión.',
      eu: 'Orkatila hormarantz kulunkatu, dorsiflexioa hobetzeko.',
    },
    benefits: {
      en: 'Improves ankle dorsiflexion, needed for deep squats and a stable landing.',
      es: 'Mejora la dorsiflexión de tobillo, necesaria para sentadillas profundas y aterrizajes estables.',
      eu: 'Orkatilaren dorsiflexioa hobetzen du, squat sakonetarako eta lurreratze egonkorrerako beharrezkoa.',
    },
    instructions: {
      en: 'Kneel with the toes on the floor, rock the knee forward over the toes without lifting the heel.',
      es: 'De rodillas con los dedos en el suelo, lleva la rodilla adelante sobre los dedos sin levantar el talón.',
      eu: 'Belauniko behatzak lurrean, eraman belauna aurrera behatzen gainetik, orpoa altxatu gabe.',
    },
    muscles: ['ankles', 'calves'],
    sports: ['running', 'basketball', 'skiing'],
  },
  {
    id: 'hip-90-90-switch',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    name: {
      en: '90/90 hip switch',
      es: 'Cambio de cadera 90/90',
      eu: '90/90 aldaka-aldaketa',
    },
    description: {
      en: 'Seated switch between internal and external hip rotation.',
      es: 'Cambio sentado entre rotación interna y externa de cadera.',
      eu: 'Eserita, aldakaren barne eta kanpo biraketen arteko aldaketa.',
    },
    benefits: {
      en: 'Trains both internal and external hip rotation, a range most programs ignore.',
      es: 'Entrena rotación interna y externa de cadera, un rango que casi todos los programas olvidan.',
      eu: 'Aldakaren barne eta kanpo biraketa lantzen ditu, programa gehienek ahazten duten ibilbidea.',
    },
    instructions: {
      en: 'Sit with both knees at 90 degrees, lift and switch sides without using the hands if possible.',
      es: 'Sentado con ambas rodillas a 90 grados, levanta y cambia de lado sin usar las manos si puedes.',
      eu: 'Eserita belaun biak 90 gradutan, altxatu eta aldatu aldea eskuekin egin gabe ahal bada.',
    },
    muscles: ['glutes', 'hip-flexors', 'adductors'],
    sports: ['tennis', 'basketball', 'martial-arts'],
  },
  {
    id: 'deep-squat-hold',
    category: 'mobility',
    metric: 'time',
    defaultValue: 60,
    equipment: ['bodyweight'],
    name: {
      en: 'Deep squat hold',
      es: 'Sentadilla profunda mantenida',
      eu: 'Squat sakon eutsia',
    },
    description: {
      en: 'Held at the bottom of a squat to open ankles, hips and adductors.',
      es: 'Mantenida en el fondo de la sentadilla para abrir tobillos, cadera y aductores.',
      eu: 'Squat-aren behealdean eutsita, orkatilak, aldaka eta adduktoreak irekitzeko.',
    },
    benefits: {
      en: 'Opens ankles, adductors and hips, and builds comfort in the bottom position.',
      es: 'Abre tobillos, aductores y cadera, y da soltura en la posición baja.',
      eu: 'Orkatilak, adduktoreak eta aldakak irekitzen ditu, eta beheko posizioan erosotasuna ematen du.',
    },
    risks: {
      en: 'Knee or hip pinching is common; hold a support and shorten the range.',
      es: 'Es común notar pinzamiento en rodilla o cadera; apóyate y acorta el recorrido.',
      eu: 'Ohikoa da belaun edo aldakan koska sentitzea; eutsi zerbaiti eta laburtu ibilbidea.',
    },
    instructions: {
      en: 'Stand with the feet a bit wider than the hips, sit down as deep as feels good and hold while breathing.',
      es: 'De pie con los pies algo más anchos que la cadera, baja lo que puedas con comodidad y aguanta respirando.',
      eu: 'Zutik oinak aldakak baino pixka bat zabalago, jaitsi eroso duzun arte eta eutsi arnasten.',
    },
    muscles: ['adductors', 'glutes', 'ankles', 'quads'],
    sports: ['basketball', 'skiing', 'hiking'],
  },
  {
    id: 'pigeon-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: 'Pigeon stretch', es: 'Estiramiento de paloma', eu: 'Uso-luzatzea' },
    description: {
      en: 'Floor pigeon for the glutes and hip external rotators.',
      es: 'Paloma en el suelo para glúteos y rotadores externos de cadera.',
      eu: 'Usoa lurrean, gluteoak eta aldakako kanpo-errotatzaileak lantzeko.',
    },
    benefits: {
      en: 'Releases the glutes and hip external rotators after running or squatting.',
      es: 'Libera glúteos y rotadores externos de cadera tras correr o sentadillas.',
      eu: 'Gluteoak eta aldakako kanpo-errotatzaileak askatzen ditu korrika egin edo squats egin ondoren.',
    },
    risks: {
      en: 'Knee stress if the front shin is too close to the body; keep the foot flexed.',
      es: 'Tensión en la rodilla si la espinilla delantera está demasiado cerca; mantén el pie flexionado.',
      eu: 'Belauneko tentsioa aurreko bernahezurra gorputzetik hurbil badago; mantendu oina tolesta.',
    },
    instructions: {
      en: 'From all fours, bring one knee forward and the shin across, slide the back leg straight and fold forward over the hip.',
      es: 'Desde cuadrupedia, adelanta una rodilla y cruza la espinilla, estira la pierna trasera y pliega el tronco sobre la cadera.',
      eu: 'Lau hanketatik, aurreratu belaun bat eta gurutzatu bernahezurra, luzatu atzeko hanka eta tolestu tronkoa aldakaren gainean.',
    },
    muscles: ['glutes'],
    sports: ['running', 'cycling'],
  },
  {
    id: 'cobra-press-up',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Cobra press-up', es: 'Extensión de cobra', eu: 'Kobra luzatzea' },
    description: {
      en: 'Prone press-up that extends the spine and opens the chest.',
      es: 'Extensión boca abajo que arquea la columna y abre el pecho.',
      eu: 'Ahoz behera zabaltzea, bizkarrezurra luzatu eta bularra irekitzeko.',
    },
    benefits: {
      en: 'Restores spinal extension and opens the chest after sitting.',
      es: 'Recupera la extensión de la columna y abre el pecho tras estar sentado.',
      eu: 'Bizkarrezurraren luzatzea berreskuratzen du eta bularra irekitzen du eserita egon ondoren.',
    },
    risks: {
      en: 'Do not crank into the lower back; spread the movement through the spine.',
      es: 'No cargues la zona lumbar; reparte el movimiento por toda la columna.',
      eu: 'Ez kargatu gerri-eremua; banatu mugimendua bizkarrezur osoan.',
    },
    instructions: {
      en: 'Lie face down with the hands under the shoulders, press up gently and lift the chest while keeping the hips down.',
      es: 'Boca abajo con las manos bajo los hombros, empuja suavemente y levanta el pecho manteniendo la cadera abajo.',
      eu: 'Ahoz behera eskuak sorbalden azpian, bultzatu leunki eta altxatu bularra aldakak behera mantenduta.',
    },
    muscles: ['lower-back', 'chest', 'hip-flexors'],
    sports: ['swimming', 'cycling', 'yoga'],
  },
  {
    id: 'wall-slide',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['wall'],
    name: { en: 'Wall slide', es: 'Deslizamiento en pared', eu: 'Horman irristatzea' },
    description: {
      en: 'Back against the wall, slide the arms overhead for shoulder flexion and scapular control.',
      es: 'Espalda en la pared, desliza los brazos por encima de la cabeza para flexionar el hombro y controlar la escápula.',
      eu: 'Bizkarra horman, besoak buru gainetik irristatu, sorbalda-flexioa eta eskapularen kontrola lantzeko.',
    },
    benefits: {
      en: 'Trains overhead shoulder flexion with scapular control.',
      es: 'Entrena la flexión de hombro por encima de la cabeza con control escapular.',
      eu: 'Sorbaldaren tolestura buru gainetik lantzen du, eskapularen kontrolarekin.',
    },
    instructions: {
      en: 'Stand with the back and arms against the wall, slide the arms up and down without losing contact.',
      es: 'De pie con la espalda y los brazos en la pared, desliza los brazos arriba y abajo sin perder el contacto.',
      eu: 'Zutik bizkarra eta besoak horman, irristatu besoak gora eta behera ukipena galdu gabe.',
    },
    muscles: ['rotator-cuff', 'upper-back', 'front-delts'],
    sports: ['swimming', 'tennis', 'climbing'],
  },
  {
    id: 'childs-pose',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: "Child's pose", es: 'Postura del niño', eu: 'Haurraren jarrera' },
    description: {
      en: 'Kneeling forward fold that lengthens the spine and lats.',
      es: 'Flexión arrodillada que alarga la columna y los dorsales.',
      eu: 'Belauniko aurrerantz tolestea, bizkarrezurra eta dorsalak luzatzeko.',
    },
    benefits: {
      en: 'Relaxes the lower back and lengthens the lats after pressing or carrying.',
      es: 'Relaja la zona lumbar y alarga los dorsales tras empujar o cargar.',
      eu: 'Gerri-eremua lasaitzen du eta dorsalak luzatzen ditu bultzatu edo kargatu ondoren.',
    },
    instructions: {
      en: 'Kneel, sit the hips back, walk the hands forward and breathe into the ribs.',
      es: 'Arrodíllate, lleva la cadera atrás, camina con las manos adelante y respira en las costillas.',
      eu: 'Belauniko, eraman aldakak atzera, ibili eskuak aurrera eta arnastu saihetsetan.',
    },
    muscles: ['lats', 'lower-back', 'glutes'],
    sports: ['yoga', 'climbing', 'running'],
  },
  {
    id: 'arm-circles',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Arm circles', es: 'Círculos con los brazos', eu: 'Beso-zirkuluak' },
    description: {
      en: 'Small to large circles forward and back to warm up the shoulders.',
      es: 'Círculos de pequeños a grandes, hacia delante y atrás, para calentar los hombros.',
      eu: 'Zirkulu txikietatik handietara, aurrera eta atzera, sorbaldak berotzeko.',
    },
    benefits: {
      en: 'Fast shoulder warm-up that prepares the joint for pressing or pulling.',
      es: 'Calentamiento rápido de hombro que prepara la articulación para empujar o tirar.',
      eu: 'Sorbaldaren beroketa azkarra, bultzatu edo tiratu aurretik artikulazioa prestatzen duena.',
    },
    instructions: {
      en: 'Start with small circles and grow the range, forward first and then backward.',
      es: 'Empieza con círculos pequeños y amplía, primero hacia delante y luego hacia atrás.',
      eu: 'Hasi zirkulu txikiekin eta handitu, lehenik aurrera eta gero atzera.',
    },
    muscles: ['front-delts', 'side-delts', 'rotator-cuff'],
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'leg-swings',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Leg swings', es: 'Balanceos de pierna', eu: 'Hanken kulunka' },
    description: {
      en: 'Front-to-back and side-to-side swings for hips and hamstrings.',
      es: 'Balanceos adelante-atrás y de lado a lado para cadera e isquios.',
      eu: 'Aurrera-atzera eta alboetarako kulunkak, aldaka eta hanken atzealderako.',
    },
    benefits: {
      en: 'Dynamic hip warm-up that also primes balance.',
      es: 'Calentamiento dinámico de cadera que además activa el equilibrio.',
      eu: 'Aldakaren beroketa dinamikoa, oreka ere aktibatzen duena.',
    },
    instructions: {
      en: 'Hold a support and swing front to back, then across the body, increasing range gradually.',
      es: 'Apóyate y balancea la pierna adelante y atrás, luego cruzada, ampliando el rango poco a poco.',
      eu: 'Eutsi zerbaiti eta kulunkatu hanka aurrera eta atzera, gero gorputza zeharkatuz, ibilbidea poliki handituz.',
    },
    muscles: ['hip-flexors', 'hamstrings', 'glutes'],
    sports: ['running', 'basketball', 'martial-arts'],
  },
  {
    id: 'hip-circles',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    name: { en: 'Hip circles', es: 'Círculos de cadera', eu: 'Aldaka-zirkuluak' },
    description: {
      en: 'Standing circles that take the hips through their full range.',
      es: 'Círculos de pie que llevan la cadera por todo su rango.',
      eu: 'Zutik egindako zirkuluek aldaka bere ibilbide osoan zehar eramaten dute.',
    },
    benefits: {
      en: 'Warms the hip joint through its full range before squats or running.',
      es: 'Calienta la cadera en todo su rango antes de sentadillas o carrera.',
      eu: 'Aldaka bere ibilbide osoan berotzen du squat edo korrika egin aurretik.',
    },
    muscles: ['glutes', 'hip-flexors', 'adductors'],
    sports: ['running', 'basketball'],
  },
  {
    id: 'standing-side-bend',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: { en: 'Standing side bend', es: 'Inclinación lateral de pie', eu: 'Albo-flexio zutik' },
    description: {
      en: 'Reach overhead and lean to one side to open the ribcage and lats.',
      es: 'Estira por encima de la cabeza e inclínate a un lado para abrir la caja torácica y los dorsales.',
      eu: 'Buru gainetik luzatu eta albo batera makurtu, saihets-kaxa eta dorsalak irekitzeko.',
    },
    benefits: {
      en: 'Opens the ribcage and lats, which helps overhead positions.',
      es: 'Abre la caja torácica y los dorsales, lo que ayuda en posiciones sobre la cabeza.',
      eu: 'Saihets-kaxa eta dorsalak irekitzen ditu, buru gaineko posizioetan laguntzen du.',
    },
    instructions: {
      en: 'Reach one arm overhead and bend sideways without twisting, then switch sides.',
      es: 'Estira un brazo por encima de la cabeza e inclínate de lado sin girar, y cambia de lado.',
      eu: 'Luzatu beso bat buru gainetik eta makurtu albo batera biratu gabe, eta aldatu aldea.',
    },
    muscles: ['obliques', 'lats'],
    sports: ['swimming', 'basketball'],
  },
  {
    id: 'supine-twist',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: {
      en: 'Supine spinal twist',
      es: 'Torsión espinal tumbado',
      eu: 'Bizkarrezur-biraketa etzanda',
    },
    description: {
      en: 'Lying on your back, drop the knees to one side and breathe.',
      es: 'Tumbado boca arriba, deja caer las rodillas a un lado y respira.',
      eu: 'Ahoz gora etzanda, belaunak albo batera utzi eta arnastu.',
    },
    benefits: {
      en: 'Releases the lower back and gently rotates the spine.',
      es: 'Libera la zona lumbar y rota la columna suavemente.',
      eu: 'Gerri-eremua askatzen du eta bizkarrezurra leunki biratzen du.',
    },
    muscles: ['lower-back', 'obliques', 'glutes'],
    sports: ['yoga', 'running'],
  },
  {
    id: 'downward-dog',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: 'Downward dog', es: 'Perro boca abajo', eu: 'Txakurra buruz behera' },
    description: {
      en: 'Inverted V that lengthens hamstrings, calves and the shoulders.',
      es: 'V invertida que alarga isquios, gemelos y hombros.',
      eu: 'V alderantzikatua, hanken atzealdea, bikiak eta sorbaldak luzatzeko.',
    },
    benefits: {
      en: 'Lengthens hamstrings, calves and shoulders in one hold.',
      es: 'Alarga isquios, gemelos y hombros en una sola mantenida.',
      eu: 'Hanken atzealdea, bikiak eta sorbaldak luzatzen ditu eustaldi bakarrean.',
    },
    risks: {
      en: 'Wrist pressure; use a raised surface or bend the knees.',
      es: 'Carga en las muñecas; usa una superficie elevada o flexiona las rodillas.',
      eu: 'Eskumuturretako karga; erabili gainazal altuago bat edo tolestu belaunak.',
    },
    instructions: {
      en: 'From all fours, tuck the toes, lift the hips high and press the chest toward the thighs with the knees soft.',
      es: 'Desde cuadrupedia, apoya los dedos de los pies, sube la cadera y lleva el pecho hacia los muslos con rodillas suaves.',
      eu: 'Lau hanketatik, jarri behatzak lurrean, altxatu aldakak eta eraman bularra izterretara, belaunak apur bat tolestuta.',
    },
    muscles: ['hamstrings', 'calves', 'lats', 'front-delts'],
    sports: ['yoga', 'running', 'climbing'],
  },
  {
    id: 'butterfly-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
    equipment: ['bodyweight'],
    name: { en: 'Butterfly stretch', es: 'Estiramiento de mariposa', eu: 'Tximeleta-luzatzea' },
    description: {
      en: 'Soles together, knees open, for the adductors and groin.',
      es: 'Plantas juntas y rodillas abiertas para aductores e ingle.',
      eu: 'Oin-zolak elkartuta eta belaunak irekita, adduktore eta iztakoarentzat.',
    },
    benefits: {
      en: 'Opens the adductors and groin, useful for wide stances and squats.',
      es: 'Abre aductores e ingle, útil para posturas amplias y sentadillas.',
      eu: 'Adduktoreak eta iztakoa irekitzen ditu, jarrera zabaletarako eta squats egiteko erabilgarria.',
    },
    instructions: {
      en: 'Sit with the soles together, hold the feet and let the knees drop without pressing hard.',
      es: 'Sentado con las plantas juntas, sujeta los pies y deja caer las rodillas sin presionar fuerte.',
      eu: 'Eserita oin-zolak elkartuta, heldu oinak eta utzi belaunak erortzen gogor estutu gabe.',
    },
    muscles: ['adductors', 'glutes'],
    sports: ['basketball', 'martial-arts', 'tennis'],
  },
  {
    id: 'quad-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: { en: 'Quad stretch', es: 'Estiramiento de cuádriceps', eu: 'Koadrizeps-luzatzea' },
    description: {
      en: 'Standing or kneeling heel-to-glute stretch for the front of the thigh.',
      es: 'Estiramiento de pie o de rodillas, talón al glúteo, para la parte delantera del muslo.',
      eu: 'Zutik edo belauniko, orpoa gluteora, izterreko aurreko aldearentzat.',
    },
    benefits: {
      en: 'Lengthens the quads and hip flexors after cycling, running or squats.',
      es: 'Alarga cuádriceps y flexores de cadera tras bici, carrera o sentadillas.',
      eu: 'Koadrizepsak eta aldakako flexoreak luzatzen ditu bizikleta, korrika edo squats egin ondoren.',
    },
    risks: {
      en: 'Knee strain if you pull the heel hard; keep it gentle.',
      es: 'Tensión en la rodilla si tiras fuerte del talón; ve suave.',
      eu: 'Belauneko tentsioa orpoa gogor tiratzen baduzu; joan leunki.',
    },
    muscles: ['quads', 'hip-flexors'],
    sports: ['running', 'cycling'],
  },
  {
    id: 'cross-body-shoulder-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: {
      en: 'Cross-body shoulder stretch',
      es: 'Estiramiento de hombro cruzado',
      eu: 'Sorbalda-luzatzea besoa bularretik zeharkatuz',
    },
    description: {
      en: 'Pull one arm across the chest to stretch the rear shoulder.',
      es: 'Lleva un brazo cruzado sobre el pecho para estirar la parte trasera del hombro.',
      eu: 'Besoa bularraren gainetik eraman, sorbaldaren atzeko aldea luzatzeko.',
    },
    benefits: {
      en: 'Targets the rear shoulder after pressing or throwing.',
      es: 'Trabaja el hombro posterior tras empujar o lanzar.',
      eu: 'Atzeko sorbalda lantzen du bultzatu edo jaurti ondoren.',
    },
    muscles: ['rear-delts', 'rotator-cuff'],
    sports: ['swimming', 'tennis'],
  },
  {
    id: 'wrist-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: { en: 'Wrist stretch', es: 'Estiramiento de muñeca', eu: 'Eskumuturreko luzatzea' },
    description: {
      en: 'Palm-up and palm-down holds to mobilise the wrists.',
      es: 'Mantenidas con la palma arriba y abajo para movilizar las muñecas.',
      eu: 'Eskutxiki gora eta behera eutsita, eskumuturrak mugitzeko.',
    },
    benefits: {
      en: 'Mobilises the wrists for planks, push-ups and front squats.',
      es: 'Moviliza las muñecas para planchas, flexiones y sentadillas frontales.',
      eu: 'Eskumuturrak mugitzen ditu planks, push-up eta aurreko squats egiteko.',
    },
    instructions: {
      en: 'Kneel with the palms down, rock back and forth gently; then turn the palms up for the other side.',
      es: 'De rodillas con las palmas abajo, balancea suavemente; luego gira las palmas arriba para el otro lado.',
      eu: 'Belauniko esku-ahurrak behera, kulunkatu leunki; gero irauli esku-ahurrak gora beste alderako.',
    },
    muscles: ['wrists', 'forearms'],
    sports: ['climbing', 'yoga'],
  },
  {
    id: 'neck-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: { en: 'Neck stretch', es: 'Estiramiento de cuello', eu: 'Lepoko luzatzea' },
    description: {
      en: 'Gentle side tilt and rotation for the neck and upper traps.',
      es: 'Inclinación lateral y rotación suaves para cuello y trapecio superior.',
      eu: 'Albo-makurdura eta biraketa leunak, lepoa eta goiko trapezioarentzat.',
    },
    benefits: {
      en: 'Releases the upper traps after desk or screen work.',
      es: 'Libera el trapecio superior tras el trabajo de escritorio o pantalla.',
      eu: 'Goiko trapezioa askatzen du mahaian edo pantailan lan egin ondoren.',
    },
    risks: {
      en: 'Move gently and never force rotation with pain.',
      es: 'Muévete suave y nunca fuerces la rotación con dolor.',
      eu: 'Mugitu leunki eta inoiz ez behartu biraketa minarekin.',
    },
    muscles: ['neck', 'upper-back'],
    sports: ['swimming', 'martial-arts'],
  },
  {
    id: 'calf-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 30,
    equipment: ['bodyweight'],
    name: { en: 'Calf stretch', es: 'Estiramiento de gemelos', eu: 'Biki-luzatzea' },
    description: {
      en: 'Back leg straight and heel down against a wall or step.',
      es: 'Pierna trasera estirada y talón apoyado contra una pared o escalón.',
      eu: 'Atzeko hanka zuzen eta orpoa hormaren edo koskaren kontra.',
    },
    benefits: {
      en: 'Improves ankle range for running, squats and jumping.',
      es: 'Mejora el rango de tobillo para correr, sentadillas y saltos.',
      eu: 'Orkatilaren ibilbidea hobetzen du korrika, squats eta jauzietarako.',
    },
    muscles: ['calves', 'hamstrings'],
    sports: ['running', 'basketball', 'hiking'],
  },
  {
    id: 'burpee',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Burpee', es: 'Burpee', eu: 'Burpee-a' },
    description: {
      en: 'Squat, kick back, push-up, jump - full-body conditioning.',
      es: 'Flexión, salto y plancha: acondicionamiento de cuerpo entero.',
      eu: 'Burpee-a: flexioa, jauzia eta plank-a, gorputz osoko lana.',
    },
    benefits: {
      en: 'Full-body cardio and conditioning in one move: strength endurance without equipment.',
      es: 'Cardio y acondicionamiento de cuerpo completo en un movimiento: resistencia sin material.',
      eu: 'Gorputz osoko kardioa eta prestakuntza mugimendu bakarrean: erresistentzia tresnarik gabe.',
    },
    risks: {
      en: 'High impact on wrists, knees and lower back when tired; keep a steady pace.',
      es: 'Alto impacto en muñecas, rodillas y zona lumbar al cansarte; mantén un ritmo constante.',
      eu: 'Talka handia eskumuturretan, belaunetan eta gerri-eremuan nekatuta; mantendu erritmo egonkorra.',
    },
    instructions: {
      en: 'Squat, place the hands down, jump or step to a plank, optional push-up, jump the feet back in and stand or jump.',
      es: 'En cuclillas, apoya las manos, salta o camina a la plancha, flexión opcional, vuelve con los pies y levántate o salta.',
      eu: 'Kukubilkatu, jarri eskuak, salto edo pausua plankeraino, aukerako push-up, itzuli oinak eta zutitu edo salto.',
    },
    muscles: ['chest', 'quads', 'glutes', 'abs'],
    sports: ['running', 'martial-arts', 'basketball'],
  },
  {
    id: 'kettlebell-swing',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['kettlebell'],
    name: {
      en: 'Kettlebell swing',
      es: 'Swing con kettlebell',
      eu: 'Kettlebell kulunka',
    },
    description: {
      en: 'Hip hinge that snaps a kettlebell to chest height.',
      es: 'Swing de kettlebell con bisagra de cadera hasta el pecho.',
      eu: 'Kettlebell kulunka, aldakan oinarrituta bularreraino.',
    },
    benefits: {
      en: 'Explosive hip hinge for power plus a solid cardio hit.',
      es: 'Bisagra de cadera explosiva para potencia y un buen trabajo cardiovascular.',
      eu: 'Aldaka-bisagra lehergarria potentziarako eta kardio kolpe ona.',
    },
    risks: {
      en: 'Lower-back injury if you lift with the arms instead of the hips.',
      es: 'Lesión lumbar si levantas con los brazos en vez de con la cadera.',
      eu: 'Gerri-eremuko lesioa aldakekin baino besoekin altxatzen baduzu.',
    },
    instructions: {
      en: 'Hinge, hike the bell back, snap the hips forward and let the bell float to chest height; keep the arms relaxed.',
      es: 'Haz bisagra, lleva la pesa atrás, extiende la cadera y deja que la pesa suba al pecho; brazos relajados.',
      eu: 'Egin bisagra, eraman pisu atzera, tinkatu aldakak aurrera eta utzi pisua bularreraino igotzen; besoak erlaxatuta.',
    },
    muscles: ['glutes', 'hamstrings', 'lower-back', 'abs'],
    sports: ['running', 'martial-arts', 'football'],
  },
  {
    id: 'thruster',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['barbell'],
    name: { en: 'Thruster', es: 'Thruster', eu: 'Thruster-a' },
    description: {
      en: 'Front squat into an overhead press in one flow.',
      es: 'Sentadilla frontal seguida de press por encima de la cabeza.',
      eu: 'Aurreko squat-a eta burutik gorako pressa segidan.',
    },
    benefits: {
      en: 'Combines front squat and press, giving huge full-body conditioning.',
      es: 'Combina sentadilla frontal y empuje, con un acondicionamiento global enorme.',
      eu: 'Aurreko squata eta bultzada uztartzen ditu, gorputz osoko prestakuntza handia emanez.',
    },
    risks: {
      en: 'Fatigue makes the form slip; pace yourself and keep the core braced.',
      es: 'La fatiga rompe la técnica; dosifica y mantén el core firme.',
      eu: 'Nekak teknika hondatzen du; dosifikatu eta mantendu nukleoa tinko.',
    },
    instructions: {
      en: 'Front squat to full depth, then drive straight into an overhead press without pausing.',
      es: 'Haz sentadilla frontal completa y empuja directo sobre la cabeza sin pausa.',
      eu: 'Egin aurreko squat osoa eta bultzatu zuzen buru gainera, pausarik gabe.',
    },
    muscles: ['quads', 'glutes', 'front-delts', 'triceps'],
    sports: ['basketball', 'swimming', 'martial-arts'],
  },
  {
    id: 'wall-ball',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['medicine-ball', 'wall'],
    name: { en: 'Wall ball', es: 'Wall ball', eu: 'Wall ball-a' },
    description: {
      en: 'Squat and throw a medicine ball to a target on the wall.',
      es: 'Sentadilla y lanzamiento de balón medicinal contra la pared.',
      eu: 'Squat-a eta baloi medizinala hormako helburu batera botatzea.',
    },
    benefits: {
      en: 'Power, leg endurance and cardio with a coordination challenge.',
      es: 'Potencia, resistencia de piernas y cardio con un reto de coordinación.',
      eu: 'Potentzia, hanketako erresistentzia eta kardioa koordinazio-erronka batekin.',
    },
    risks: {
      en: 'Catching the ball overhead with an arched back; keep the ribs down.',
      es: 'Recibir la pelota arriba con la espalda arqueada; mantén las costillas abajo.',
      eu: 'Balota buru gainean bizkarra arkuatuta hartzea; mantendu saihetsak behera.',
    },
    instructions: {
      en: 'Squat deep with the ball at the chest and throw it to the target as you stand, catching it on the way down.',
      es: 'Baja en sentadilla con la pelota al pecho y lánzala al objetivo al subir, recibiéndola al bajar.',
      eu: 'Jaitsi squatean balota bularrean eta bota helburura zutitzean, jaisten duzun bitartean hartuz.',
    },
    muscles: ['quads', 'glutes', 'front-delts', 'triceps'],
    sports: ['basketball', 'running'],
  },
  {
    id: 'farmer-carry',
    category: 'fullBody',
    metric: 'distance',
    defaultValue: 40,
    equipment: ['dumbbell'],
    name: { en: 'Farmer carry', es: 'Paseo del granjero', eu: 'Nekazariaren pasea' },
    description: {
      en: 'Walk while carrying heavy weight in each hand.',
      es: 'Caminar cargando peso en cada mano.',
      eu: 'Pisua esku bakoitzean eramanda ibiltzea.',
    },
    benefits: {
      en: 'Grip, core and upper-back strength while walking - very transferable.',
      es: 'Fuerza de agarre, core y espalda alta caminando: muy transferible.',
      eu: 'Heldulekuaren, nukleoaren eta goiko bizkarraren indarra oinez, oso transferigarria.',
    },
    risks: {
      en: 'Posture collapses with heavy loads; keep the shoulders back and the ribs down.',
      es: 'La postura se hunde con cargas altas; mantén hombros atrás y costillas abajo.',
      eu: 'Postura hondatzen da karga handiekin; mantendu sorbaldak atzera eta saihetsak behera.',
    },
    instructions: {
      en: 'Pick up the weights with a flat back, walk tall with short steps and set them down with a hinge.',
      es: 'Recoge las pesas con la espalda plana, camina erguido con pasos cortos y déjalas con una bisagra.',
      eu: 'Jaso pisuak bizkar lauarekin, ibili zuzen urrats laburretan eta utzi bisagra eginez.',
    },
    muscles: ['forearms', 'upper-back', 'abs'],
    sports: ['hiking', 'climbing', 'rowing'],
  },
  {
    id: 'box-jump',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['box'],
    name: { en: 'Box jump', es: 'Salto al cajón', eu: 'Kaxara jauzia' },
    description: {
      en: 'Explosive jump onto a box or platform.',
      es: 'Salto explosivo sobre un cajón o plataforma.',
      eu: 'Kaxara jauzi lehergarria.',
    },
    benefits: {
      en: 'Lower-body power and cardio in a short burst.',
      es: 'Potencia del tren inferior y cardio en poco tiempo.',
      eu: 'Beheko gorputzeko potentzia eta kardioa denbora gutxian.',
    },
    risks: {
      en: 'High impact; landing stiff or clipping the box edge can hurt ankles and knees. Start low and step down.',
      es: 'Alto impacto; aterrizar rígido o golpear el borde puede dañar tobillos y rodillas. Empieza bajo y baja del cajón.',
      eu: 'Talka handia; gogor lurreratzeak edo ertza jotzeak orkatilak eta belaunak min ditzake. Hasi baxu eta jaitsi kutxatik.',
    },
    instructions: {
      en: 'Swing the arms, jump onto the box landing softly with the knees tracking, then step down; do not jump down from a high box.',
      es: 'Balancea los brazos, salta al cajón aterrizando suave con las rodillas alineadas y baja andando; no saltes abajo desde un cajón alto.',
      eu: 'Kulunkatu besoak, salto egin kutxara belaunak ondo lerrokatuta leunki lurreratuz, eta jaitsi oinez; ez salto egin behera kutxa altutik.',
    },
    muscles: ['quads', 'glutes', 'calves'],
    sports: ['basketball', 'running', 'skiing'],
  },
  {
    id: 'turkish-get-up',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 5,
    equipment: ['kettlebell'],
    name: { en: 'Turkish get-up', es: 'Levantamiento turco', eu: 'Turkiar jaikiera' },
    description: {
      en: 'From lying on your back with a weight held overhead, stand up step by step keeping it locked out, then reverse back down.',
      es: 'Tumbado boca arriba con el peso sobre la cabeza, levántate paso a paso sin bajar el brazo y vuelve a bajar.',
      eu: 'Bizkar gainean etzanda pisua buruaren gainean duzula, jaiki urratsez urrats besoa luzatuta mantenduz eta gero berriz jaitsi.',
    },
    benefits: {
      en: 'Full-body stability, shoulder control and coordination through a long range.',
      es: 'Estabilidad de cuerpo completo, control de hombro y coordinación en un recorrido largo.',
      eu: 'Gorputz osoko egonkortasuna, sorbaldaren kontrola eta koordinazioa ibilbide luzean.',
    },
    risks: {
      en: 'A complex movement; start with a shoe or an empty hand and follow each step carefully.',
      es: 'Movimiento complejo; empieza con un zapato o la mano vacía y sigue cada paso con cuidado.',
      eu: 'Mugimendu konplexua; hasi zapata batekin edo esku hutsik eta jarraitu urrats bakoitza arretaz.',
    },
    instructions: {
      en: 'From lying down with the weight over the chest: roll to the elbow, press to the hand, bridge the hips, sweep the leg to a half-kneel, stand, then reverse every step.',
      es: 'Desde tumbado con el peso sobre el pecho: rueda al codo, empuja a la mano, eleva la cadera, barre la pierna a semiarrodillado, levántate e invierte cada paso.',
      eu: 'Etzanda pisua bularrean: biratu ukondora, bultzatu eskura, altxatu aldakak, eraman hanka erdi-belauniko, zutitu eta itzuli urrats bakoitza.',
    },
    muscles: ['abs', 'obliques', 'glutes', 'rotator-cuff'],
    sports: ['martial-arts', 'swimming', 'climbing'],
  },
  {
    id: 'incline-push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bench'],
    name: { en: 'Incline push-up', es: 'Flexión inclinada', eu: 'Flexio inklinatua' },
    description: {
      en: 'Push-up with the hands elevated on a bench, the easiest way into the movement.',
      es: 'Flexión con las manos elevadas en un banco, la forma más fácil de empezar.',
      eu: 'Flexioa eskuak bankuan goian dituzula, mugimenduan hasteko biderik errazena.',
    },
    benefits: {
      en: 'Cuts the load of a push-up so the full range can be practised with good form.',
      es: 'Reduce la carga de la flexión para practicar el recorrido completo con buena técnica.',
      eu: 'Flexioaren karga txikiagotzen du, ibilbide osoa teknika onez praktikatzeko.',
    },
    risks: {
      en: 'A wobbling bench ruins the shoulder position; use a stable support.',
      es: 'Un banco que se mueve estropea la posición del hombro; usa un apoyo estable.',
      eu: 'Banku mugikor batek sorbaldaren posizioa hondatzen du; erabili euskarri egonkorra.',
    },
    instructions: {
      en: 'Hands on the bench a little wider than the shoulders, body in one line, lower the chest to the edge and press back up.',
      es: 'Manos en el banco algo más anchas que los hombros, cuerpo en línea, baja el pecho al borde y empuja hacia arriba.',
      eu: 'Eskuak bankuan sorbaldak baino pixka bat zabalago, gorputza lerro bakarrean, jaitsi bularra ertzeraino eta bultzatu gora.',
    },
    muscles: ['chest', 'triceps', 'front-delts'],
    sports: ['basketball', 'martial-arts'],
  },
  {
    id: 'pike-push-up',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    name: { en: 'Pike push-up', es: 'Flexión en pica', eu: 'Flexio pikuan' },
    description: {
      en: 'Push-up with the hips high, shifting the load onto the shoulders.',
      es: 'Flexión con la cadera alta, cargando el peso en los hombros.',
      eu: 'Flexioa aldakak gora, pisua sorbaldetara eramanez.',
    },
    benefits: {
      en: 'Builds overhead pressing strength with no equipment, a step toward the handstand.',
      es: 'Gana fuerza de empuje vertical sin material, un paso hacia el pino.',
      eu: 'Bultzada bertikaleko indarra irabazten du materialik gabe, handstand-arendako urratsa.',
    },
    risks: {
      en: 'The neck takes the load if the head drops; keep the crown of the head toward the floor.',
      es: 'El cuello carga si la cabeza cae; mantén la coronilla hacia el suelo.',
      eu: 'Lepoak karga hartzen du burua erortzen bada; mantendu buruaren gailurra zorurantz.',
    },
    instructions: {
      en: 'From a push-up position walk the feet in and lift the hips, bend the elbows to lower the head between the hands, then press back up.',
      es: 'Desde la posición de flexión, acerca los pies y sube la cadera, dobla los codos para bajar la cabeza entre las manos y empuja de vuelta.',
      eu: 'Flexio-posiziotik hurbildu oinak eta igo aldakak, tolestu ukondoak burua eskuen artean jaisteko eta bultzatu berriz.',
    },
    muscles: ['front-delts', 'triceps', 'upper-back'],
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'handstand-hold',
    category: 'shoulders',
    metric: 'time',
    defaultValue: 30,
    equipment: ['wall'],
    name: { en: 'Wall handstand', es: 'Pino en pared', eu: 'Handstand-a horman' },
    description: {
      en: 'Handstand held with the feet on a wall, building balance and shoulder strength.',
      es: 'Pino mantenido con los pies en la pared, ganando equilibrio y fuerza de hombro.',
      eu: 'Horman oinak dituen handstand-a, oreka eta sorbalda-indarra lantzeko.',
    },
    benefits: {
      en: 'Trains shoulder strength, balance and core control upside down, the base of many skills.',
      es: 'Entrena fuerza de hombro, equilibrio y control del core invertido, la base de muchas habilidades.',
      eu: 'Sorbalda-indarra, oreka eta core-kontrola lantzen ditu buruz behera, trebetasun askoren oinarria.',
    },
    risks: {
      en: 'Warm up the wrists and come down the way you went up; kicking down from high jars the elbows.',
      es: 'Calienta las muñecas y baja igual que subiste; dejarse caer desde arriba castiga los codos.',
      eu: 'Berotu eskumuturrak eta jaitsi igo zaren modu berean; goitik botatzeak ukondoak kargatzen ditu.',
    },
    instructions: {
      en: 'With the hands a shoulder-width from the wall, kick up one leg at a time, push the floor away, squeeze the glutes and step down.',
      es: 'Con las manos a la anchura de hombros de la pared, sube una pierna cada vez, empuja el suelo, aprieta los glúteos y baja andando.',
      eu: 'Eskuak sorbalda-zabaleran hormatik, igo hanka bat eta gero bestea, bultzatu zorua, estutu gluteoak eta jaitsi oinez.',
    },
    muscles: ['front-delts', 'triceps', 'abs', 'wrists'],
    sports: ['climbing', 'yoga'],
  },
  {
    id: 'triceps-dip',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['parallel-bars'],
    name: { en: 'Triceps dip', es: 'Fondos de tríceps', eu: 'Trizeps dip-a' },
    description: {
      en: 'Upright dip on parallel bars, keeping the chest tall to load the triceps.',
      es: 'Fondos en paralelas con el torso erguido, cargando el tríceps.',
      eu: 'Dip-a paraleloetan, enborra zuzen, trizepsa kargatzeko.',
    },
    benefits: {
      en: 'A direct bodyweight builder for the triceps and an easier step before the chest dip.',
      es: 'Un constructor directo de tríceps a peso corporal y un paso más fácil antes de los fondos de pecho.',
      eu: 'Trizepsarentzako gorputz-piseko eraikitzaile zuzena eta bularreko dippaken urrats errazagoa.',
    },
    risks: {
      en: 'Do not sink below shoulder height; the shoulder joint runs out of room there.',
      es: 'No bajes por debajo de la altura del hombro; ahí el hombro se queda sin espacio.',
      eu: 'Ez jaitsi sorbaldaren altueratik behera; han sorbaldak tokirik gabe geratzen da.',
    },
    instructions: {
      en: 'Support yourself on the bars with straight arms, lower with the elbows pointing back until the upper arms are parallel to the floor, then press up.',
      es: 'Sujétate en las paralelas con los brazos rectos, baja con los codos hacia atrás hasta que los brazos queden paralelos al suelo y empuja.',
      eu: 'Eutsitake paraleloetan besoak zutik, jaitsi ukondoak atzera begira goiko besoak zoruarekiko paralelo egon arte, eta bultzatu gora.',
    },
    muscles: ['triceps', 'chest', 'front-delts'],
    sports: ['climbing'],
  },
  {
    id: 'inverted-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    name: { en: 'Inverted row', es: 'Remo invertido', eu: 'Errenkada alderantzizkoa' },
    description: {
      en: 'Horizontal pull hanging under a low bar, the gateway to the pull-up.',
      es: 'Tirón horizontal colgado bajo una barra baja, la puerta a la dominada.',
      eu: 'Tira horizontal barra baxu baten azpian zintzilik, tiraketarako atea.',
    },
    benefits: {
      en: 'Trains the upper back and reinforces the pull pattern before vertical pulls are possible.',
      es: 'Trabaja la espalda alta y refuerza el patrón de tirón antes de poder hacer dominadas.',
      eu: 'Goiko bizkarra lantzen du eta tira-eredua sendotzen du tiraketa bertikalak egin baino lehen.',
    },
    risks: {
      en: 'The bar must be solid and low enough to reach with straight arms.',
      es: 'La barra debe ser sólida y lo bastante baja para llegar con los brazos rectos.',
      eu: 'Barrak sendo eta nahikoa baxua izan behar du besoak zutik iristeko.',
    },
    instructions: {
      en: 'Hang under the bar with the heels on the floor and the body straight, pull the chest to the bar squeezing the shoulder blades, then lower slowly.',
      es: 'Cuélgate bajo la barra con los talones en el suelo y el cuerpo recto, lleva el pecho a la barra juntando las escápulas y baja despacio.',
      eu: 'Zintzilikatu barraren azpian, orpoak lurrean eta gorputza zuzen, eraman bularra barrara eskapulak elkartuz, eta jaitsi poliki.',
    },
    muscles: ['upper-back', 'lats', 'biceps', 'rear-delts'],
    sports: ['rowing', 'climbing'],
  },
  {
    id: 'muscle-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 3,
    equipment: ['pull-up-bar'],
    name: { en: 'Muscle-up', es: 'Muscle-up', eu: 'Muscle-up' },
    description: {
      en: 'An explosive pull that turns over the bar into a dip, one of the classic calisthenics skills.',
      es: 'Un tirón explosivo que pasa la barra y termina en fondo, una de las habilidades clásicas de calistenia.',
      eu: 'Tiraketa lehergarria, barra gainditu eta dip-ean amaitzen dena, kalisteniako trebetasun klasiko bat.',
    },
    benefits: {
      en: 'Combines pulling and pressing strength with technique and timing.',
      es: 'Combina fuerza de tirón y empuje con técnica y timing.',
      eu: 'Tiraketa eta bultzada indarra uztartzen ditu teknikarekin eta denborarekin.',
    },
    risks: {
      en: 'High demands on the elbows and shoulders; attempt it only with solid pull-ups and dips.',
      es: 'Exige mucho de codos y hombros; inténtalo solo con dominadas y fondos sólidos.',
      eu: 'Ukondo eta sorbaldei asko eskatzen die; saiatu tiraketa eta dip sendoekin soilik.',
    },
    instructions: {
      en: 'Pull fast to the chest, lean forward over the bar as you turn the wrists, press to a straight support and lower under control.',
      es: 'Tira rápido al pecho, inclínate sobre la barra al girar las muñecas, empuja hasta el apoyo recto y baja con control.',
      eu: 'Tira azkar bularrera, makurtu barrara eskumuturrak biratzean, bultzatu euskarri zuzena arte eta jaitsi kontrolarekin.',
    },
    muscles: ['lats', 'chest', 'triceps', 'biceps'],
    sports: ['climbing'],
  },
  {
    id: 'front-lever',
    category: 'core',
    metric: 'time',
    defaultValue: 10,
    equipment: ['pull-up-bar'],
    name: { en: 'Front lever', es: 'Front lever', eu: 'Front lever' },
    description: {
      en: 'Hold the body straight and horizontal under the bar, a core and lat strength skill.',
      es: 'Mantén el cuerpo recto y horizontal bajo la barra, una habilidad de core y dorsales.',
      eu: 'Mantendu gorputza zuzen eta horizontalean barraren azpian, core eta dorsalen trebetasuna.',
    },
    benefits: {
      en: 'Builds a rigid core and strong lats, the base for levers and planches.',
      es: 'Construye un core rígido y dorsales fuertes, la base para palancas y planchas.',
      eu: 'Core tinkoa eta dorsalak indartsuak eraikitzen ditu, palankak eta planchearentzako oinarria.',
    },
    risks: {
      en: 'Progress through tuck variations; the lower back arches if you go straight to the full hold.',
      es: 'Progresa con variantes encogidas; la lumbar se arquea si vas directo al hold completo.',
      eu: 'Aurrera egin tuck-barianteekin; gerrialdea makurtzen da zuzenean hold osora bazoaz.',
    },
    instructions: {
      en: 'From a hollow hang, pull the bar toward the hips with straight arms and lift the legs until the body is horizontal, then lower slowly.',
      es: 'Desde un colgado hueco, lleva la barra a la cadera con los brazos rectos y sube las piernas hasta quedar horizontal, y baja despacio.',
      eu: 'Zintzilikaldi huts batetik, eraman barra aldakara besoak zutik eta igo hankak gorputza horizontal egon arte, eta jaitsi poliki.',
    },
    muscles: ['abs', 'lats', 'lower-back', 'glutes'],
    sports: ['climbing'],
  },
  {
    id: 'l-sit',
    category: 'core',
    metric: 'time',
    defaultValue: 20,
    equipment: ['parallel-bars'],
    name: { en: 'L-sit', es: 'L-sit', eu: 'L-sit' },
    description: {
      en: 'Support hold with the legs straight out in front, forming an L.',
      es: 'Apoyo mantenido con las piernas rectas al frente formando una L.',
      eu: 'Euskarria hankak zuzenean aurrean dituzula, L forma eginez.',
    },
    benefits: {
      en: 'Trains the abs, hip flexors and triceps at once, and carries over to many skills.',
      es: 'Trabaja abdomen, flexores de cadera y tríceps a la vez, y se transfiere a muchas habilidades.',
      eu: 'Sabela, aldaka-flexoreak eta trizepsa aldi berean lantzen ditu, eta trebetasun askotara eramaten da.',
    },
    risks: {
      en: 'Compresses the hip flexors; keep the shoulders pushed down and stop if the front of the hip pinches.',
      es: 'Comprime los flexores de cadera; mantén los hombros empujados abajo y para si la parte delantera de la cadera pinza.',
      eu: 'Aldaka-flexoreak konprimitzen ditu; mantendu sorbaldak behera bultzatuta eta utzi aldakaren aurreko aldeak kosk egiten badu.',
    },
    instructions: {
      en: 'Support yourself on the bars with locked arms, push the shoulders down, lift the straight legs to hip height and hold, then lower.',
      es: 'Apóyate en las paralelas con los brazos bloqueados, empuja los hombros abajo, sube las piernas rectas a la altura de la cadera y aguanta, y baja.',
      eu: 'Eutsitake paraleloetan besoak blokeatuta, bultzatu sorbaldak behera, igo hankak zuzen aldaka-altuerara eta eutsi, eta jaitsi.',
    },
    muscles: ['abs', 'hip-flexors', 'triceps', 'quads'],
    sports: ['climbing', 'martial-arts'],
  },
  {
    id: 'hanging-knee-raise',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    equipment: ['pull-up-bar'],
    name: {
      en: 'Hanging knee raise',
      es: 'Elevación de rodillas colgado',
      eu: 'Zintzilik daudela belaunak altxatzea',
    },
    description: {
      en: 'Knees to the chest from a hanging bar, an easier step to the leg raise.',
      es: 'Rodillas al pecho colgado de la barra, un paso más fácil que la elevación de piernas.',
      eu: 'Belaunak bularrera barran zintzilik, hanka-altxatzea baino urrats errazagoa.',
    },
    benefits: {
      en: 'Builds the abs and grip before the straight-leg version is possible.',
      es: 'Gana abdomen y agarre antes de poder hacer la versión con piernas rectas.',
      eu: 'Sabela eta heldulekua irabazten ditu hanka zuzeneko bertsioa egin baino lehen.',
    },
    risks: {
      en: 'Swinging takes the work out of the abs; control the way down.',
      es: 'El balanceo quita el trabajo al abdomen; controla la bajada.',
      eu: 'Kulunkak sabeletik kentzen du lana; kontrolatu jaitsiera.',
    },
    instructions: {
      en: 'Hang with the shoulders engaged, curl the knees toward the chest without swinging, hold a moment and lower slowly.',
      es: 'Cuélgate con los hombros activos, sube las rodillas al pecho sin balancearte, aguanta un momento y baja despacio.',
      eu: 'Zintzilikatu sorbaldak aktibatuta, bildu belaunak bularrerantz kulunka egin gabe, eutsi une bat eta jaitsi poliki.',
    },
    muscles: ['abs', 'hip-flexors', 'forearms'],
    sports: ['climbing'],
  },
  {
    id: 'hollow-body-rock',
    category: 'core',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    name: { en: 'Hollow body rock', es: 'Balanceo hollow', eu: 'Hollow kulunka' },
    description: {
      en: 'Rocking on the back in the hollow position, building a rigid midline.',
      es: 'Balanceo sobre la espalda en posición hueca, construyendo una línea media rígida.',
      eu: 'Bizkarrean kulunka egitea huts-forman, erdiko lerro zurruna eraikiz.',
    },
    benefits: {
      en: 'Teaches the core tension that every skill from handstands to levers relies on.',
      es: 'Enseña la tensión abdominal en la que se apoyan desde el pino hasta las palancas.',
      eu: 'Handstand-etatik palanketara trebetasun guztiek behar duten core-tentsioa irakasten du.',
    },
    risks: {
      en: 'The lower back takes it if it lifts off the floor; regress to a tuck.',
      es: 'La lumbar sufre si se despega del suelo; regresa a la posición encogida.',
      eu: 'Gerrialdeak sufritzen du zorutik askatzen bada; itzuli tuck posiziora.',
    },
    instructions: {
      en: 'Lie on your back, press the lower back into the floor, lift the shoulders and legs slightly and rock back and forth keeping the shape.',
      es: 'Túmbate boca arriba, pega la lumbar al suelo, eleva ligeramente hombros y piernas y balancéate manteniendo la forma.',
      eu: 'Etzan bizkarrean, itsatsi gerrialdea zorura, altxatu sorbaldak eta hankak pixka bat eta kulunkatu forma mantenduz.',
    },
    muscles: ['abs', 'hip-flexors', 'quads'],
    sports: [],
  },
  {
    id: 'air-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 20,
    equipment: ['bodyweight'],
    name: {
      en: 'Bodyweight squat',
      es: 'Sentadilla con peso corporal',
      eu: 'Gorputz-piseko kukubilkada',
    },
    description: {
      en: 'Squat with no load, the base of every leg movement.',
      es: 'Sentadilla sin carga, la base de todo movimiento de pierna.',
      eu: 'Kargarik gabeko kukubilkada, hankako mugimendu guztien oinarria.',
    },
    benefits: {
      en: 'Teaches the squat pattern and warms the legs and hips up for anything heavier.',
      es: 'Enseña el patrón de sentadilla y calienta piernas y caderas para cualquier cosa más pesada.',
      eu: 'Kukubilkada-eredua irakasten du eta hankak eta aldakak berotzen ditu astunagoa den edozertarako.',
    },
    risks: {
      en: 'Heels lift if the ankles are stiff; hold the floor with the whole foot.',
      es: 'Los talones se despegan si el tobillo está rígido; apoya el pie entero.',
      eu: 'Orpoak altxatzen dira orkatila zurruna bada; eutsi zorua oin osoarekin.',
    },
    instructions: {
      en: 'Feet shoulder-width, sit the hips back and down with the chest up, knees over the toes, then stand tall.',
      es: 'Pies a la anchura de hombros, lleva la cadera atrás y abajo con el pecho arriba, rodillas sobre los pies, y levántate.',
      eu: 'Oinak sorbalda-zabaleran, eraman aldakak atzera eta behera bularra gora duzula, belaunak oinen gainean, eta zutitu.',
    },
    muscles: ['quads', 'glutes', 'hamstrings'],
    sports: ['running', 'skiing'],
  },
  {
    id: 'pistol-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    equipment: ['bodyweight'],
    name: { en: 'Pistol squat', es: 'Sentadilla pistola', eu: 'Pistol kukubilkada' },
    description: {
      en: 'One-legged squat with the other leg straight in front, demanding balance and strength.',
      es: 'Sentadilla a una pierna con la otra estirada al frente, que exige equilibrio y fuerza.',
      eu: 'Hanka baten gaineko kukubilkada, bestea aurrean luzatuta, oreka eta indarra eskatzen dituena.',
    },
    benefits: {
      en: 'A strong unilateral leg builder with no load, great for balance and knee control.',
      es: 'Un gran constructor unilateral de pierna sin carga, ideal para equilibrio y control de rodilla.',
      eu: 'Hanka bakarreko indar-eraikitzaile ona kargarik gabe, oreka eta belaun-kontrolerako egokia.',
    },
    risks: {
      en: 'The knee can cave in under load; go slow and use a box or a support to regress.',
      es: 'La rodilla puede meterse hacia dentro; baja despacio y usa un cajón o apoyo para regresar.',
      eu: 'Belaunak barrura egin dezake; jaitsi poliki eta erabili kutxa edo euskarria atzera egiteko.',
    },
    instructions: {
      en: 'Stand on one leg, reach the other forward, sit down slowly keeping the heel planted, then stand back up; hold a door frame if needed.',
      es: 'De pie a una pierna, extiende la otra al frente, baja despacio manteniendo el talón apoyado y vuelve a subir; agárrate al marco si lo necesitas.',
      eu: 'Zutik hanka baten, luzatu bestea aurrera, jaitsi poliki orpoa lurrean mantenduz eta igo berriz; heldu ate-markoari behar izanez gero.',
    },
    muscles: ['quads', 'glutes', 'hamstrings', 'abs'],
    sports: ['skiing', 'martial-arts'],
  },
  {
    id: 'glute-bridge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 15,
    equipment: ['bodyweight'],
    name: { en: 'Glute bridge', es: 'Puente de glúteo', eu: 'Gluteo-zubia' },
    description: {
      en: 'Hip lift from the floor with the feet planted, targeting the glutes.',
      es: 'Elevación de cadera desde el suelo con los pies apoyados, enfocada en el glúteo.',
      eu: 'Aldaka altxatzea zorutik, oinak lurrean, gluteoetara bideratuta.',
    },
    benefits: {
      en: 'Opens the hip and builds the glutes with no equipment, a solid warm-up and rehab staple.',
      es: 'Abre la cadera y construye glúteo sin material, un buen calentamiento y básico de rehabilitación.',
      eu: 'Aldaka irekitzen du eta gluteoak eraikitzen ditu materialik gabe, beroketa eta erreabilitazioko oinarri ona.',
    },
    risks: {
      en: 'The lower back arches if the glutes do not do the work; keep the ribs down.',
      es: 'La lumbar se arquea si el glúteo no trabaja; mantén las costillas abajo.',
      eu: 'Gerrialdea makurtzen da gluteoek lana egiten ez badute; mantendu saihetsak behera.',
    },
    instructions: {
      en: 'Lie on your back with the knees bent and the feet close to the hips, push through the heels, lift the hips until shoulders and knees form a line, then lower.',
      es: 'Túmbate boca arriba con las rodillas dobladas y los pies cerca de la cadera, empuja con los talones, sube la cadera hasta que hombros y rodillas formen una línea y baja.',
      eu: 'Etzan bizkarrean belaunak tolestuta eta oinak aldakaren ondoan, bultzatu orpoetan, igo aldakak sorbaldek eta belaunek lerroa egin arte eta jaitsi.',
    },
    muscles: ['glutes', 'hamstrings', 'lower-back'],
    sports: ['running', 'cycling'],
  },
  {
    id: 'wall-sit',
    category: 'legs',
    metric: 'time',
    defaultValue: 60,
    equipment: ['wall'],
    name: {
      en: 'Wall sit',
      es: 'Sentadilla isométrica en pared',
      eu: 'Hormako eserlekua',
    },
    description: {
      en: 'Isometric squat hold with the back against a wall, burning the quads.',
      es: 'Sentadilla isométrica con la espalda en la pared, quemando el cuádriceps.',
      eu: 'Kukubilkada isometrikoa bizkarra horman duzula, koadrizepsa erretzen.',
    },
    benefits: {
      en: 'Builds quad endurance and teaches the squat position with a stable back.',
      es: 'Gana resistencia de cuádriceps y enseña la posición de sentadilla con la espalda estable.',
      eu: 'Koadrizeps-erresistentzia irabazten du eta kukubilkada-posizioa irakasten du bizkar egonkorrarekin.',
    },
    risks: {
      en: 'The knees must stay over the ankles; move the feet forward if they pass the toes.',
      es: 'Las rodillas deben quedar sobre los tobillos; adelanta los pies si pasan de los dedos.',
      eu: 'Belaunak orkatilen gainean egon behar dute; aurreratu oinak behatzak gainditzen badituzte.',
    },
    instructions: {
      en: 'Slide down the wall until the knees are at a right angle, back flat, and hold with the weight in the whole foot.',
      es: 'Deslízate por la pared hasta que las rodillas formen un ángulo recto, espalda plana, y aguanta con el peso en todo el pie.',
      eu: 'Irristatu horman behera belaunak angelu zuzenean egon arte, bizkarra laua, eta eutsi pisua oin osoan duzula.',
    },
    muscles: ['quads', 'glutes', 'calves'],
    sports: ['skiing', 'basketball'],
  },
]

/** Catalog entries by id, for constant-time lookups. */
export const exerciseCatalogById: ReadonlyMap<string, CatalogExercise> = new Map(
  exerciseCatalog.map((entry) => [entry.id, entry]),
)

/**
 * Catalog entries that can replace an exercise, from every group it belongs
 * to. The relation is symmetric: a group recorded once lists each member as an
 * alternative of the others.
 */
export function alternativeExercises(exercise: CatalogExercise): CatalogExercise[] {
  const alternatives = new Set<string>()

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

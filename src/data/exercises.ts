import type { Metric } from '../lib/routines'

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
}

/** Picks the catalog text for a language, falling back to English. */
export function localizedText(text: LocalizedText, language: string): string {
  const base = language.split('-')[0]
  return base === 'es' || base === 'eu' ? text[base] : text.en
}

export const exerciseCatalog: CatalogExercise[] = [
  {
    id: 'bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Bench press', es: 'Press de banca', eu: 'Bankako pressa' },
    description: {
      en: 'Barbell press from a flat bench, targeting the chest and triceps.',
      es: 'Press con barra en banco plano, enfocado en pecho y tríceps.',
      eu: 'Barra bidezko pressa banku lauan, bularra eta tricepsa lantzeko.',
    },
  },
  {
    id: 'incline-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'dumbbell-bench-press',
    category: 'chest',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'push-up',
    category: 'chest',
    metric: 'reps',
    defaultValue: 15,
    name: { en: 'Push-up', es: 'Flexión', eu: 'Beso-flexioa' },
    description: {
      en: 'Bodyweight press from the floor, keeping a straight line.',
      es: 'Flexión en el suelo manteniendo el cuerpo en línea recta.',
      eu: 'Lurreko flexioa, gorputza lerro zuzenean mantenduta.',
    },
  },
  {
    id: 'cable-fly',
    category: 'chest',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Cable fly', es: 'Aperturas en polea', eu: 'Kableko irekitzeak' },
    description: {
      en: 'Cable crossover that isolates the chest through a wide arc.',
      es: 'Aperturas en polea que aíslan el pecho en un arco amplio.',
      eu: 'Kable bidezko irekitzeak, bularra arku zabalean isolatzeko.',
    },
  },
  {
    id: 'chest-dip',
    category: 'chest',
    metric: 'reps',
    defaultValue: 8,
    name: { en: 'Chest dip', es: 'Fondos en paralelas', eu: 'Bularreko dip-a' },
    description: {
      en: 'Dip on parallel bars leaning forward to load the chest.',
      es: 'Fondos en paralelas inclinando el cuerpo para cargar el pecho.',
      eu: 'Dip-a paraleloetan, gorputza aurrera makurtuta bularra kargatzeko.',
    },
  },
  {
    id: 'pull-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    name: { en: 'Pull-up', es: 'Dominada', eu: 'Tiraketa' },
    description: {
      en: 'Overhand vertical pull from a bar, driven by the lats.',
      es: 'Dominada con agarre prono desde la barra, impulsada por los dorsales.',
      eu: 'Tiraketa gaineko heldulekua, bizkar-hegalek bultzatuta.',
    },
  },
  {
    id: 'chin-up',
    category: 'back',
    metric: 'reps',
    defaultValue: 8,
    name: { en: 'Chin-up', es: 'Dominada supina', eu: 'Tiraketa supinua' },
    description: {
      en: 'Underhand vertical pull that also works the biceps.',
      es: 'Dominada supina que también trabaja el bíceps.',
      eu: 'Tiraketa supinua, bicepsa ere lantzen duena.',
    },
  },
  {
    id: 'lat-pulldown',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Lat pulldown', es: 'Jalón al pecho', eu: 'Lat tiraketa' },
    description: {
      en: 'Cable vertical pull targeting the lats and upper back.',
      es: 'Jalón al pecho en polea para dorsales y espalda alta.',
      eu: 'Lat tiraketa kablean, bizkar-hegalak eta goiko bizkarra lantzeko.',
    },
  },
  {
    id: 'barbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Barbell row', es: 'Remo con barra', eu: 'Arrauna barrarekin' },
    description: {
      en: 'Bent-over row for the mid-back and lats.',
      es: 'Remo inclinado con barra para espalda media y dorsales.',
      eu: 'Arrauna barrarekin, bizkar erdialdea eta hegalak lantzeko.',
    },
  },
  {
    id: 'dumbbell-row',
    category: 'back',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Dumbbell row', es: 'Remo con mancuerna', eu: 'Arrauna mankurnekin' },
    description: {
      en: 'Single-arm row supported on a bench.',
      es: 'Remo a una mano apoyado en el banco.',
      eu: 'Arrauna beso bakarraz, bankuan eutsita.',
    },
  },
  {
    id: 'deadlift',
    category: 'back',
    metric: 'reps',
    defaultValue: 5,
    name: { en: 'Deadlift', es: 'Peso muerto', eu: 'Pisu-hilak' },
    description: {
      en: 'Hip hinge pulling the bar from the floor, loading the posterior chain.',
      es: 'Peso muerto que carga toda la cadena posterior desde el suelo.',
      eu: 'Pisu-hilak, atzeko katea osoa kargatzen duena.',
    },
  },
  {
    id: 'back-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    name: { en: 'Back squat', es: 'Sentadilla trasera', eu: 'Squat-a' },
    description: {
      en: 'Barbell squat with the bar on the upper back.',
      es: 'Sentadilla con la barra apoyada en la espalda alta.',
      eu: 'Squat-a, barra bizkar gainean duela.',
    },
  },
  {
    id: 'front-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 8,
    name: { en: 'Front squat', es: 'Sentadilla frontal', eu: 'Aurreko squat-a' },
    description: {
      en: 'Squat with the bar in front, emphasizing quads and trunk.',
      es: 'Sentadilla con la barra delante, enfocada en cuádriceps y tronco.',
      eu: 'Aurreko squat-a, barra aurrean, koadrizeps eta enborra lantzeko.',
    },
  },
  {
    id: 'romanian-deadlift',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'leg-press',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Leg press', es: 'Prensa de piernas', eu: 'Hanketako pressa' },
    description: {
      en: 'Machine press for quads and glutes.',
      es: 'Prensa de piernas en máquina para cuádriceps y glúteos.',
      eu: 'Hanketako pressa makinan, koadrizeps eta gluteoak lantzeko.',
    },
  },
  {
    id: 'walking-lunge',
    category: 'legs',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Walking lunge', es: 'Zancadas', eu: 'Urratsak' },
    description: {
      en: 'Alternating forward lunges for legs and balance.',
      es: 'Zancadas alternas hacia delante para piernas y equilibrio.',
      eu: 'Aurrerako urrats txandakatuak, hankak eta oreka lantzeko.',
    },
  },
  {
    id: 'bulgarian-split-squat',
    category: 'legs',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'overhead-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 8,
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
  },
  {
    id: 'dumbbell-shoulder-press',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'lateral-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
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
  },
  {
    id: 'front-raise',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Front raise', es: 'Elevaciones frontales', eu: 'Aurreko jasotzeak' },
    description: {
      en: 'Raise the weight forward to target the front delts.',
      es: 'Elevaciones frontales para el deltoides anterior.',
      eu: 'Aurreko jasotzeak, sorbaldaren aurreko aldea lantzeko.',
    },
  },
  {
    id: 'reverse-fly',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    name: { en: 'Reverse fly', es: 'Pájaros', eu: 'Atzerako irekitzeak' },
    description: {
      en: 'Bent-over fly for the rear delts and upper back.',
      es: 'Pájaros inclinados para deltoides posterior y espalda alta.',
      eu: 'Atzerako irekitzeak, sorbaldaren atzealdea eta goiko bizkarra lantzeko.',
    },
  },
  {
    id: 'face-pull',
    category: 'shoulders',
    metric: 'reps',
    defaultValue: 15,
    name: { en: 'Face pull', es: 'Tirón a la cara', eu: 'Aurpegirako tiraketa' },
    description: {
      en: 'Cable pull toward the face for rear delts and posture.',
      es: 'Tirón a la cara con polea para deltoides posterior y postura.',
      eu: 'Aurpegirako tiraketa kablean, atzeko sorbalda eta jarrera lantzeko.',
    },
  },
  {
    id: 'barbell-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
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
  },
  {
    id: 'hammer-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Hammer curl', es: 'Curl martillo', eu: 'Mailu-tolestura' },
    description: {
      en: 'Neutral-grip curl for biceps and forearms.',
      es: 'Curl martillo con agarre neutro para bíceps y antebrazo.',
      eu: 'Mailu-tolestura, helduleku neutroan, bicepsa eta besaurrea lantzeko.',
    },
  },
  {
    id: 'triceps-pushdown',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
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
  },
  {
    id: 'overhead-triceps-extension',
    category: 'arms',
    metric: 'reps',
    defaultValue: 12,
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
  },
  {
    id: 'skull-crusher',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'preacher-curl',
    category: 'arms',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'plank',
    category: 'core',
    metric: 'time',
    defaultValue: 60,
    name: { en: 'Plank', es: 'Plancha', eu: 'Plank-a' },
    description: {
      en: 'Isometric hold on forearms and toes with a neutral spine.',
      es: 'Plancha isométrica sobre antebrazos con la espalda neutra.',
      eu: 'Plank-a isometrikoa, besaurreetan, bizkarra neutroan.',
    },
  },
  {
    id: 'side-plank',
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    name: { en: 'Side plank', es: 'Plancha lateral', eu: 'Alboko plank-a' },
    description: {
      en: 'Lateral isometric hold for the obliques and hips.',
      es: 'Plancha lateral para oblicuos y cadera.',
      eu: 'Alboko plank-a, zeharkako sabeleko eta aldaka lantzeko.',
    },
  },
  {
    id: 'hanging-leg-raise',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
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
  },
  {
    id: 'dead-bug',
    category: 'core',
    metric: 'reps',
    defaultValue: 12,
    name: { en: 'Dead bug', es: 'Bicho muerto', eu: 'Dead bug-a' },
    description: {
      en: 'Slow alternating limb extension keeping the lower back down.',
      es: 'Extensión alterna lenta de brazos y piernas con la lumbar pegada.',
      eu: 'Dead bug-a: beso eta hankak txandaka luzatzea, bizkarra lurrean.',
    },
  },
  {
    id: 'hollow-hold',
    category: 'core',
    metric: 'time',
    defaultValue: 45,
    name: { en: 'Hollow hold', es: 'Hollow hold', eu: 'Hollow hold-a' },
    description: {
      en: 'Gymnastics-style isometric brace for the whole trunk.',
      es: 'Isométrico hueco que activa todo el tronco.',
      eu: 'Hollow hold-a: enbor osoa tentsioan mantentzen duen isometrikoa.',
    },
  },
  {
    id: 'ab-wheel-rollout',
    category: 'core',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Ab wheel rollout', es: 'Rueda abdominal', eu: 'Sabel-gurpila' },
    description: {
      en: 'Kneeling rollout that challenges anti-extension strength.',
      es: 'Rueda abdominal para controlar la extensión de la lumbar.',
      eu: 'Sabel-gurpila, bizkarraren luzatzea kontrolatzeko.',
    },
  },
  {
    id: 'running',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 5000,
    name: { en: 'Running', es: 'Carrera', eu: 'Korrika' },
    description: {
      en: 'Outdoor or treadmill running at a steady effort.',
      es: 'Carrera al aire libre o en cinta a ritmo constante.',
      eu: 'Korrika kanpoan edo zintan, erritmo egonkorrean.',
    },
  },
  {
    id: 'rowing',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 2000,
    name: { en: 'Rowing', es: 'Remo', eu: 'Arrauna' },
    description: {
      en: 'Row ergometer intervals or steady pieces.',
      es: 'Remo en máquina por intervalos o continuo.',
      eu: 'Arrauna ergometroan, tarteetan edo jarraian.',
    },
  },
  {
    id: 'cycling',
    category: 'cardio',
    metric: 'distance',
    defaultValue: 10000,
    name: { en: 'Cycling', es: 'Ciclismo', eu: 'Bizikleta' },
    description: {
      en: 'Road, indoor bike or erg.',
      es: 'Bicicleta de ruta, estática o ergómetro.',
      eu: 'Bizikleta, kalean edo gelan.',
    },
  },
  {
    id: 'jump-rope',
    category: 'cardio',
    metric: 'time',
    defaultValue: 120,
    name: { en: 'Jump rope', es: 'Comba', eu: 'Soka-saltoa' },
    description: {
      en: 'Skipping for coordination and conditioning.',
      es: 'Comba para coordinación y fondo.',
      eu: 'Soka-saltoa, koordinazioa eta erresistentzia lantzeko.',
    },
  },
  {
    id: 'assault-bike',
    category: 'cardio',
    metric: 'calories',
    defaultValue: 15,
    name: { en: 'Assault bike', es: 'Bicicleta de aire', eu: 'Aire-bizikleta' },
    description: {
      en: 'Air bike intervals - measured in calories.',
      es: 'Intervalos de bicicleta de aire, medidos en calorías.',
      eu: 'Aire-bizikletako tarteak, kalorietan neurtuta.',
    },
  },
  {
    id: 'stair-climbing',
    category: 'cardio',
    metric: 'time',
    defaultValue: 300,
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
  },
  {
    id: 'world-greatest-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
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
  },
  {
    id: 'hip-flexor-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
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
  },
  {
    id: 'cat-cow',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Cat-cow', es: 'Gato-vaca', eu: 'Katu-behia' },
    description: {
      en: 'Flowing spinal flexion and extension.',
      es: 'Flexo-extensión fluida de la columna.',
      eu: 'Bizkarrezurra artez eta biribilduz mugitzea.',
    },
  },
  {
    id: 'thoracic-rotation',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 8,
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
  },
  {
    id: 'hamstring-stretch',
    category: 'mobility',
    metric: 'time',
    defaultValue: 45,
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
  },
  {
    id: 'shoulder-dislocate',
    category: 'mobility',
    metric: 'reps',
    defaultValue: 10,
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
  },
  {
    id: 'burpee',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Burpee', es: 'Burpee', eu: 'Burpee-a' },
    description: {
      en: 'Squat, kick back, push-up, jump - full-body conditioning.',
      es: 'Flexión, salto y plancha: acondicionamiento de cuerpo entero.',
      eu: 'Burpee-a: flexioa, jauzia eta plank-a, gorputz osoko lana.',
    },
  },
  {
    id: 'kettlebell-swing',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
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
  },
  {
    id: 'thruster',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Thruster', es: 'Thruster', eu: 'Thruster-a' },
    description: {
      en: 'Front squat into an overhead press in one flow.',
      es: 'Sentadilla frontal seguida de press por encima de la cabeza.',
      eu: 'Aurreko squat-a eta burutik gorako pressa segidan.',
    },
  },
  {
    id: 'wall-ball',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 15,
    name: { en: 'Wall ball', es: 'Wall ball', eu: 'Wall ball-a' },
    description: {
      en: 'Squat and throw a medicine ball to a target on the wall.',
      es: 'Sentadilla y lanzamiento de balón medicinal contra la pared.',
      eu: 'Squat-a eta baloi medizinala hormako helburu batera botatzea.',
    },
  },
  {
    id: 'farmer-carry',
    category: 'fullBody',
    metric: 'distance',
    defaultValue: 40,
    name: { en: 'Farmer carry', es: 'Paseo del granjero', eu: 'Nekazariaren pasea' },
    description: {
      en: 'Walk while carrying heavy weight in each hand.',
      es: 'Caminar cargando peso en cada mano.',
      eu: 'Pisua esku bakoitzean eramanda ibiltzea.',
    },
  },
  {
    id: 'box-jump',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 10,
    name: { en: 'Box jump', es: 'Salto al cajón', eu: 'Kaxara jauzia' },
    description: {
      en: 'Explosive jump onto a box or platform.',
      es: 'Salto explosivo sobre un cajón o plataforma.',
      eu: 'Kaxara jauzi lehergarria.',
    },
  },
  {
    id: 'turkish-get-up',
    category: 'fullBody',
    metric: 'reps',
    defaultValue: 5,
    name: { en: 'Turkish get-up', es: 'Levantamiento turco', eu: 'Turkiar jaikiera' },
    description: {
      en: 'From lying on your back with a weight held overhead, stand up step by step keeping it locked out, then reverse back down.',
      es: 'Tumbado boca arriba con el peso sobre la cabeza, levántate paso a paso sin bajar el brazo y vuelve a bajar.',
      eu: 'Bizkar gainean etzanda pisua buruaren gainean duzula, jaiki urratsez urrats besoa luzatuta mantenduz eta gero berriz jaitsi.',
    },
  },
]

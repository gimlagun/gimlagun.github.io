import type { LocalizedText } from './exercises'
import type { SportPageId } from './sportsWithRoutines'

/**
 * The titles of the public pages in search results and in the browser tab: what people would search for. On screen, routines
 * and plans keep their short names. A title is at most 49 characters, because " - Gimlagun" goes after it.
 */
export const routineTitles: Record<string, LocalizedText> = {
  'full-body-a': {
    en: 'Full body workout A for gym beginners',
    es: 'Rutina de cuerpo completo A para principiantes',
    eu: 'Gorputz osoko errutina A, hasiberrientzat',
  },
  'full-body-b': {
    en: 'Full body workout B for gym beginners',
    es: 'Rutina de cuerpo completo B para principiantes',
    eu: 'Gorputz osoko errutina B, hasiberrientzat',
  },
  'barbell-basics': {
    en: 'Barbell workout for beginners: the four lifts',
    es: 'Rutina con barra para aprender los básicos',
    eu: 'Barra-errutina oinarrizko ariketak ikasteko',
  },
  'strength-5x5-a': {
    en: '5×5 workout A: strength with a barbell',
    es: 'Rutina 5×5 A: fuerza con barra',
    eu: '5×5 errutina A: indarra barrarekin',
  },
  'strength-5x5-b': {
    en: '5×5 workout B: overhead press and deadlift',
    es: 'Rutina 5×5 B: press militar y peso muerto',
    eu: '5×5 errutina B: press militarra eta pisu hila',
  },
  'squat-day': {
    en: 'Squat day workout: legs and core strength',
    es: 'Rutina de sentadilla: fuerza de pierna y tronco',
    eu: 'Squat errutina: hanken eta enborraren indarra',
  },
  'bench-day': {
    en: 'Bench press workout to get stronger',
    es: 'Rutina de press de banca para ganar fuerza',
    eu: 'Bankuko press-aren errutina indarra irabazteko',
  },
  'deadlift-day': {
    en: 'Deadlift workout: hamstrings and back',
    es: 'Rutina de peso muerto: isquios y espalda',
    eu: 'Pisu hilaren errutina: iskiotibialak eta bizkarra',
  },
  'upper-strength': {
    en: 'Upper body strength workout for the gym',
    es: 'Rutina de fuerza de tren superior',
    eu: 'Goiko gorputzeko indar-errutina',
  },
  'lower-strength': {
    en: 'Lower body strength workout for the gym',
    es: 'Rutina de fuerza de tren inferior',
    eu: 'Beheko gorputzeko indar-errutina',
  },
  'strength-express': {
    en: '20-minute strength workout for the gym',
    es: 'Rutina de fuerza de 20 minutos en el gimnasio',
    eu: '20 minutuko indar-errutina gimnasioan',
  },
  'barbell-power': {
    en: 'Barbell power workout with Olympic lifts',
    es: 'Rutina de potencia con barra y halterofilia',
    eu: 'Potentzia-errutina barrarekin: halterofilia',
  },
  'runner-strength-a': {
    en: 'Strength workout for runners A: single leg',
    es: 'Rutina de fuerza para correr A: a una pierna',
    eu: 'Korrikarako indar-errutina A: hanka bakarrean',
  },
  'runner-strength-b': {
    en: 'Strength workout for runners B: hips and calves',
    es: 'Rutina de fuerza para correr B: cadera y gemelos',
    eu: 'Korrikarako indar-errutina B: aldaka eta bikiak',
  },
  'upper-heavy': {
    en: 'Heavy upper body workout for advanced lifters',
    es: 'Rutina pesada de tren superior para avanzados',
    eu: 'Goiko gorputzeko errutina astuna, aurreratuentzat',
  },
  'lower-heavy': {
    en: 'Heavy leg workout for advanced lifters',
    es: 'Rutina pesada de pierna para avanzados',
    eu: 'Hanketako errutina astuna, aurreratuentzat',
  },
  'ski-strength': {
    en: 'Ski strength workout for the preseason',
    es: 'Rutina de fuerza para esquiar: pretemporada',
    eu: 'Eskirako indar-errutina denboraldi aurrerako',
  },
  'ski-season-strength': {
    en: 'Strength workout for the ski season',
    es: 'Rutina de fuerza para la temporada de esquí',
    eu: 'Eski-denboraldirako indar-errutina',
  },
  'ski-strength-gym': {
    en: 'Heavy ski workout with a barbell, at the gym',
    es: 'Rutina de gimnasio para esquiar, con barra',
    eu: 'Eskirako gimnasioko errutina, barrarekin',
  },
  'ski-season-strength-gym': {
    en: 'Gym workout for the ski season: 25 minutes',
    es: 'Gimnasio en temporada de esquí: 25 minutos',
    eu: 'Eski-denboraldirako gimnasio-saio laburra',
  },
  'surf-strength': {
    en: 'Surf strength workout: paddling and pop-up',
    es: 'Rutina de fuerza para surf: rema y ponte de pie',
    eu: 'Surferako indar-errutina: arrauna eta zutitzea',
  },
  'racket-strength': {
    en: 'Padel and tennis strength workout for the gym',
    es: 'Rutina de fuerza para pádel y tenis',
    eu: 'Padelerako eta tenisarako indar-errutina',
  },
  'swim-strength': {
    en: 'Strength workout for swimmers at the gym',
    es: 'Rutina de fuerza para nadadores en el gimnasio',
    eu: 'Igerilarientzako indar-errutina gimnasioan',
  },
  'cycling-strength': {
    en: 'Strength workout for cyclists at the gym',
    es: 'Rutina de fuerza para ciclistas en el gimnasio',
    eu: 'Txirrindularientzako indar-errutina gimnasioan',
  },
  'hiking-strength': {
    en: 'Strength workout for hiking: climbs and descents',
    es: 'Rutina de fuerza para senderismo y montaña',
    eu: 'Mendi-ibilietarako indar-errutina gimnasioan',
  },
  'football-strength': {
    en: 'Football strength workout for the gym',
    es: 'Rutina de fuerza para fútbol en el gimnasio',
    eu: 'Futbolerako indar-errutina gimnasioan',
  },
  'basketball-strength': {
    en: 'Basketball strength workout for the gym',
    es: 'Rutina de fuerza para baloncesto en el gimnasio',
    eu: 'Saskibaloirako indar-errutina gimnasioan',
  },
  'climbing-strength': {
    en: 'Strength workout for climbers at the gym',
    es: 'Rutina de fuerza para escaladores en el gimnasio',
    eu: 'Eskalatzaileentzako indar-errutina gimnasioan',
  },
  'all-sports-strength': {
    en: 'Gym workout for people who do several sports',
    es: 'Rutina de gimnasio para varios deportes',
    eu: 'Gimnasioko errutina hainbat kiroletarako',
  },
  'muscle-and-bone': {
    en: 'Strength workout for midlife and menopause',
    es: 'Fuerza en la mediana edad y la menopausia: rutina',
    eu: 'Indarra adin ertainean eta menopausian: errutina',
  },
  'physical-tests': {
    en: 'Workout for firefighter and other entry tests',
    es: 'Entrenamiento para pruebas físicas de oposición',
    eu: 'Oposizioetako proba fisikoetarako entrenamendua',
  },
  'rowing-strength': {
    en: 'Strength workout for rowers',
    es: 'Rutina de fuerza para remeros',
    eu: 'Arraunlarientzako indar-errutina',
  },
  'martial-arts-strength': {
    en: 'Martial arts strength workout for the gym',
    es: 'Rutina de fuerza para artes marciales',
    eu: 'Arte martzialetarako indar-errutina',
  },
  'push-day': {
    en: 'Push day workout: chest, shoulders and triceps',
    es: 'Rutina de empuje: pecho, hombros y tríceps',
    eu: 'Bultza-errutina: bularra, sorbaldak eta trizepsak',
  },
  'pull-day': {
    en: 'Pull day workout: back and biceps',
    es: 'Rutina de tirón: espalda y bíceps',
    eu: 'Tira-errutina: bizkarra eta bizepsak',
  },
  'leg-day': {
    en: 'Leg day workout: quads, glutes and hamstrings',
    es: 'Rutina de pierna: cuádriceps, glúteos e isquios',
    eu: 'Hanka-errutina: koadrizepsak eta gluteoak',
  },
  'upper-hypertrophy': {
    en: 'Upper body hypertrophy workout',
    es: 'Rutina de hipertrofia de tren superior',
    eu: 'Goiko gorputzeko hipertrofia-errutina',
  },
  'lower-hypertrophy': {
    en: 'Lower body hypertrophy workout: legs and glutes',
    es: 'Rutina de hipertrofia de piernas y glúteos',
    eu: 'Hanken eta gluteoen hipertrofia-errutina',
  },
  'chest-and-back': {
    en: 'Chest and back workout to build muscle',
    es: 'Rutina de pecho y espalda para ganar músculo',
    eu: 'Bularreko eta bizkarreko errutina',
  },
  'glutes-and-hamstrings': {
    en: 'Glutes and hamstrings workout',
    es: 'Rutina de glúteos e isquiotibiales',
    eu: 'Gluteoen eta iskiotibialen errutina',
  },
  'dumbbell-full-body': {
    en: 'Full body dumbbell workout to build muscle',
    es: 'Rutina de cuerpo completo con mancuernas',
    eu: 'Gorputz osoko errutina mankuernekin',
  },
  'arms-express': {
    en: '20-minute arm workout: biceps and triceps',
    es: 'Rutina de brazos de 20 minutos: bíceps y tríceps',
    eu: '20 minutuko beso-errutina: bizepsak eta trizepsak',
  },
  'legs-express': {
    en: '20-minute leg workout with dumbbells',
    es: 'Rutina de piernas de 20 minutos con mancuernas',
    eu: '20 minutuko hanka-errutina mankuernekin',
  },
  'upper-volume': {
    en: 'High-volume upper body workout',
    es: 'Rutina de tren superior con mucho volumen',
    eu: 'Goiko gorputzeko bolumen-errutina',
  },
  'lower-volume': {
    en: 'High-volume leg workout',
    es: 'Rutina de pierna con mucho volumen',
    eu: 'Hanketako bolumen-errutina',
  },
  'machines-a': {
    en: 'Gym machine workout A for beginners',
    es: 'Rutina en máquinas A para principiantes',
    eu: 'Makina-errutina A, hasiberrientzat',
  },
  'machines-b': {
    en: 'Gym machine workout B for beginners',
    es: 'Rutina en máquinas B para principiantes',
    eu: 'Makina-errutina B, hasiberrientzat',
  },
  'beginner-upper': {
    en: 'Upper body workout for beginners',
    es: 'Rutina de tren superior para principiantes',
    eu: 'Goiko gorputzeko errutina hasiberrientzat',
  },
  'beginner-lower': {
    en: 'Leg workout for beginners at the gym',
    es: 'Rutina de pierna para principiantes',
    eu: 'Hanka-errutina hasiberrientzat',
  },
  'home-upper': {
    en: 'Upper body workout at home with dumbbells',
    es: 'Rutina de tren superior en casa con mancuernas',
    eu: 'Goiko gorputza etxean, mankuernekin: errutina',
  },
  'home-lower': {
    en: 'Leg workout at home with dumbbells',
    es: 'Rutina de piernas en casa con mancuernas',
    eu: 'Hanka-errutina etxean, mankuernekin',
  },
  'low-impact-conditioning': {
    en: 'Low-impact cardio workout without jumps',
    es: 'Rutina de cardio de bajo impacto, sin saltos',
    eu: 'Inpaktu txikiko kardio-errutina, jauzirik gabe',
  },
  'dumbbell-amrap': {
    en: '20-minute dumbbell AMRAP workout',
    es: 'AMRAP de 20 minutos con mancuernas',
    eu: '20 minutuko AMRAPa mankuernekin',
  },
  'bodyweight-chipper': {
    en: 'Bodyweight chipper workout, no equipment',
    es: 'Chipper con peso corporal, sin material',
    eu: 'Chipper errutina gorputz-pisuarekin',
  },
  'sprint-and-row': {
    en: 'Sprint and rowing interval workout',
    es: 'Intervalos de sprint y remo',
    eu: 'Esprint- eta arraun-tarteen errutina',
  },
  'hybrid-race': {
    en: 'Hybrid race workout: running and strength',
    es: 'Simulacro de carrera híbrida: correr y fuerza',
    eu: 'Lasterketa hibridoa: korrika eta indarra',
  },
  'rowing-500s': {
    en: '500 m rowing intervals workout',
    es: 'Series de 500 m en la máquina de remo',
    eu: '500 metroko serieak arraun-makinan',
  },
  'bike-intervals': {
    en: 'Bike interval workout',
    es: 'Entrenamiento de series en bicicleta',
    eu: 'Bizikletako serieen entrenamendua',
  },
  'engine-builder': {
    en: 'Gym endurance workout without running',
    es: 'Rutina de resistencia en el gimnasio sin correr',
    eu: 'Erresistentzia gimnasioan, korrika egin gabe',
  },
  'run-intervals': {
    en: 'Running intervals to get faster over 5 km',
    es: 'Series de carrera para mejorar en 5 km',
    eu: 'Korrika-serieak 5 km azkarrago egiteko',
  },
  'walk-run': {
    en: 'Walk and run workout for beginners',
    es: 'Caminar y correr: empieza a correr desde cero',
    eu: 'Ibili eta korrika: hasi korrika hutsetik',
  },
  'easy-run': {
    en: 'Easy run: build endurance at a gentle pace',
    es: 'Rodaje suave: gana resistencia corriendo',
    eu: 'Korrika lasaia: irabazi erresistentzia',
  },
  'tempo-run': {
    en: 'Tempo run workout for 10 km and longer',
    es: 'Carrera a ritmo para 10 km o más',
    eu: 'Erritmoko korrika 10 km-rako edo gehiagorako',
  },
  'hill-sprints': {
    en: 'Hill sprints workout: leg power for runners',
    es: 'Sprints en cuesta: potencia para correr',
    eu: 'Esprintak aldapan gora: hanken potentzia',
  },
  'easy-cardio': {
    en: 'Easy cardio walk for beginners',
    es: 'Caminata de cardio suave para empezar',
    eu: 'Kardio arineko ibilaldia hasteko',
  },
  'bodyweight-cardio': {
    en: '15-minute cardio workout without equipment',
    es: 'Cardio en casa sin material: 15 minutos',
    eu: '15 minutuko kardioa materialik gabe',
  },
  'easy-intervals': {
    en: 'Interval workout for beginners',
    es: 'Entrenamiento de intervalos para principiantes',
    eu: 'Tarteko entrenamendua hasiberrientzat',
  },
  'ski-leg-endurance': {
    en: 'Ski workout: leg endurance for the slopes',
    es: 'Resistencia de piernas para esquiar: rutina',
    eu: 'Hanken erresistentzia eskirako: errutina',
  },
  'uphill-walk': {
    en: 'Uphill walk: endurance for ski touring',
    es: 'Resistencia para esquí de travesía: caminata',
    eu: 'Mendiko eskirako erresistentzia: ibilaldia',
  },
  'surf-endurance': {
    en: 'Surf workout: endurance for paddling',
    es: 'Resistencia para surf: entrenamiento de remada',
    eu: 'Surferako erresistentzia-errutina',
  },
  'group-circuit': {
    en: 'Circuit workout for groups and classes',
    es: 'Circuito de entrenamiento para grupos y clases',
    eu: 'Taldeentzako eta klaseetarako zirkuitua',
  },
  'mobility-reset': {
    en: 'Mobility workout after hours of sitting',
    es: 'Rutina de movilidad para quien pasa horas sentado',
    eu: 'Mugikortasun-errutina orduak eserita emanda',
  },
  'kettlebell-basics': {
    en: 'Kettlebell workout for beginners: the swing',
    es: 'Rutina con kettlebell para aprender el swing',
    eu: 'Kettlebell errutina kulunka ikasteko',
  },
  'dumbbell-complex': {
    en: '20-minute dumbbell complex: strength and cardio',
    es: 'Complejo con mancuernas de 20 minutos',
    eu: '20 minutuko mankuerna-konplexua',
  },
  'carries-and-core': {
    en: 'Carries and core workout: grip and trunk',
    es: 'Paseos con peso y core: agarre y tronco',
    eu: 'Zama-ibilaldiak eta corea: heldulekua eta enborra',
  },
  'core-basics': {
    en: 'Core workout for beginners',
    es: 'Rutina de core para principiantes',
    eu: 'Core-errutina hasiberrientzat',
  },
  'core-circuit': {
    en: '20-minute core circuit workout',
    es: 'Circuito de core de 20 minutos',
    eu: '20 minutuko core-zirkuitua',
  },
  'hanging-core': {
    en: 'Hanging core workout for climbers',
    es: 'Core colgado en barra: rutina avanzada',
    eu: 'Corea barratik zintzilik: errutina aurreratua',
  },
  'bodyweight-basics': {
    en: 'Bodyweight workout at home for beginners',
    es: 'Rutina en casa con peso corporal para empezar',
    eu: 'Etxeko errutina gorputz-pisuarekin, hasteko',
  },
  'first-pull-up': {
    en: 'How to do your first pull-up: workout',
    es: 'Cómo hacer tu primera dominada: rutina',
    eu: 'Nola egin zure lehen dominada: errutina',
  },
  calisthenics: {
    en: 'Calisthenics workout for the park',
    es: 'Rutina de calistenia para el parque',
    eu: 'Kalistenia-errutina parkerako',
  },
  'calisthenics-skills': {
    en: 'Calisthenics skills: handstand and front lever',
    es: 'Calistenia: pino, front lever y muscle-up',
    eu: 'Kalistenia: pinoa, front leverra eta muscle-upa',
  },
  'jump-power': {
    en: 'Jump workout to jump higher',
    es: 'Rutina de saltos para saltar más alto',
    eu: 'Jauzi-errutina altuago jauzi egiteko',
  },
  'kettlebell-full-body': {
    en: 'Full body kettlebell workout',
    es: 'Rutina de cuerpo completo con kettlebell',
    eu: 'Gorputz osoko errutina kettlebellarekin',
  },
  'bodyweight-basics-b': {
    en: 'Bodyweight workout at home B: more pulling',
    es: 'Rutina en casa con peso corporal B: más tirón',
    eu: 'Etxeko errutina gorputz-pisuarekin B',
  },
  'no-equipment-upper': {
    en: 'Upper body workout without equipment',
    es: 'Rutina de tren superior sin material',
    eu: 'Goiko gorputzeko errutina materialik gabe',
  },
  'shoulders-and-calves-care': {
    en: 'Shoulder, shin and calf add-on workout',
    es: 'Rutina extra para hombros, tibiales y gemelos',
    eu: 'Sorbalda eta beheko hankarako errutina osagarria',
  },
  'balance-basics': {
    en: 'Balance exercises workout for beginners',
    es: 'Ejercicios de equilibrio: rutina para empezar',
    eu: 'Oreka-ariketak: hasteko errutina',
  },
  'power-basics': {
    en: 'Power workout for beginners in small doses',
    es: 'Rutina de potencia para principiantes',
    eu: 'Potentzia-errutina hasiberrientzat',
  },
  'jump-and-land': {
    en: 'Jump and land workout: learn to land well',
    es: 'Aprende a saltar y caer bien: rutina',
    eu: 'Ikasi jauzi egiten eta lurreratzen: errutina',
  },
  'band-full-body-a': {
    en: 'Full body resistance band workout A',
    es: 'Rutina con banda elástica A: cuerpo completo',
    eu: 'Gorputz osoko errutina banda elastikoarekin A',
  },
  'band-full-body-b': {
    en: 'Full body resistance band workout B',
    es: 'Rutina con banda elástica B: cuerpo completo',
    eu: 'Gorputz osoko errutina banda elastikoarekin B',
  },
  'yoga-flow': {
    en: 'Gentle yoga flow for beginners',
    es: 'Yoga suave para principiantes',
    eu: 'Yoga lasaia hasiberrientzat',
  },
  'full-body-stretch': {
    en: '15-minute full body stretching routine',
    es: 'Estiramientos de cuerpo completo en 15 minutos',
    eu: 'Gorputz osoko luzaketak 15 minututan',
  },
  'runner-strength-home': {
    en: 'Strength workout for runners at home',
    es: 'Rutina de fuerza para correr, en casa',
    eu: 'Korrikarako indar-errutina etxean',
  },
  'ski-strength-home': {
    en: 'Ski workout at home: leg strength',
    es: 'Ejercicios para esquiar en casa: rutina de fuerza',
    eu: 'Eskirako indar-errutina etxean',
  },
  'ski-season-strength-home': {
    en: 'Ski season strength workout at home',
    es: 'Fuerza en casa para la temporada de esquí',
    eu: 'Eski-denboraldirako indar-errutina etxean',
  },
  'surf-strength-home': {
    en: 'Surf strength workout at home',
    es: 'Rutina de fuerza para surf en casa',
    eu: 'Surferako indar-errutina etxean',
  },
  'functional-upper': {
    en: 'Functional upper body workout',
    es: 'Rutina funcional de tren superior',
    eu: 'Goiko gorputzeko errutina funtzionala',
  },
  'functional-lower': {
    en: 'Functional leg workout: hips and single leg',
    es: 'Rutina funcional de tren inferior',
    eu: 'Beheko gorputzeko errutina funtzionala',
  },
  'strength-and-jumps': {
    en: 'Strength and jumps workout',
    es: 'Rutina de fuerza y saltos',
    eu: 'Indar- eta jauzi-errutina',
  },
  'upper-and-intervals': {
    en: 'Upper body and cardio intervals workout',
    es: 'Rutina de tren superior e intervalos de cardio',
    eu: 'Goiko gorputza eta kardio-tarteak: errutina',
  },
  'full-body-and-rotation': {
    en: 'Full body and rotation workout with cardio',
    es: 'Rutina de cuerpo completo, rotación y cardio',
    eu: 'Gorputz osoa, biraketak eta kardioa: errutina',
  },
  'racket-strength-home': {
    en: 'Padel and tennis strength workout at home',
    es: 'Rutina de fuerza para pádel y tenis en casa',
    eu: 'Padelerako eta tenisarako indarra etxean',
  },
  'swim-strength-home': {
    en: 'Strength workout for swimmers at home',
    es: 'Rutina de fuerza para nadadores en casa',
    eu: 'Igerilarientzako indar-errutina etxean',
  },
  'cycling-strength-home': {
    en: 'Strength workout for cyclists at home',
    es: 'Rutina de fuerza para ciclistas en casa',
    eu: 'Txirrindularientzako indar-errutina etxean',
  },
  'hiking-strength-home': {
    en: 'Strength workout for hiking, at home',
    es: 'Rutina de fuerza para senderismo en casa',
    eu: 'Mendi-ibilietarako indar-errutina etxean',
  },
  'football-strength-home': {
    en: 'Football strength workout at home',
    es: 'Rutina de fuerza para fútbol en casa',
    eu: 'Futbolerako indar-errutina etxean',
  },
  'basketball-strength-home': {
    en: 'Basketball strength workout at home',
    es: 'Rutina de fuerza para baloncesto en casa',
    eu: 'Saskibaloirako indar-errutina etxean',
  },
  'climbing-strength-home': {
    en: 'Strength workout for climbers at home',
    es: 'Rutina de fuerza para escaladores en casa',
    eu: 'Eskalatzaileentzako indar-errutina etxean',
  },
  'daily-life-strength': {
    en: 'Strength workout for older adults at home',
    es: 'Ejercicios de fuerza para mayores',
    eu: 'Indar-ariketak adinekoentzat',
  },
  'knee-friendly-strength': {
    en: 'Knee-friendly leg workout, no jumps or lunges',
    es: 'Rutina de pierna sin castigar las rodillas',
    eu: 'Hanka-errutina belaunak zainduz',
  },
  'quiet-dumbbells-a': {
    en: 'Quiet dumbbell workout at home A, no jumps',
    es: 'Rutina silenciosa en casa A, con mancuernas',
    eu: 'Etxeko errutina isila A, mankuernekin',
  },
  'quiet-dumbbells-b': {
    en: 'Quiet dumbbell workout at home B, no jumps',
    es: 'Rutina silenciosa en casa B, con mancuernas',
    eu: 'Etxeko errutina isila B, mankuernekin',
  },
  'runner-strength-express': {
    en: '20-minute strength workout for runners',
    es: 'Fuerza para correr en 20 minutos, sin material',
    eu: '20 minutuko indar-errutina korrikalarientzat',
  },
  'first-muscle-up': {
    en: 'How to do your first muscle-up: workout',
    es: 'Cómo hacer tu primer muscle-up: rutina',
    eu: 'Nola egin zure lehen muscle-upa: errutina',
  },
  'martial-arts-strength-home': {
    en: 'Martial arts strength workout at home',
    es: 'Rutina de fuerza para artes marciales en casa',
    eu: 'Arte martzialetarako indar-errutina etxean',
  },
}

export const planTitles: Record<string, LocalizedText> = {
  'beginner-full-body': {
    en: 'Full body workout plan for beginners',
    es: 'Plan de cuerpo completo para principiantes',
    eu: 'Gorputz osoko plana hasiberrientzat',
  },
  'barbell-5x5': {
    en: '5×5 workout plan: three days a week',
    es: 'Plan 5×5 con barra: tres días por semana',
    eu: '5×5 plana barrarekin: astean hiru egun',
  },
  'big-three': {
    en: 'Squat, bench and deadlift plan: three days',
    es: 'Plan de sentadilla, press de banca y peso muerto',
    eu: 'Squat, bankuko press eta pisu hilaren plana',
  },
  'home-dumbbells': {
    en: '4-day dumbbell workout plan at home',
    es: 'Plan con mancuernas en casa: cuatro días',
    eu: 'Etxeko plana mankuernekin: lau egun',
  },
  'upper-lower-strength': {
    en: '4-day upper lower split for strength',
    es: 'Plan torso-pierna de fuerza: cuatro días',
    eu: 'Goiko eta beheko gorputzeko indar-plana: lau egun',
  },
  'upper-lower-hypertrophy': {
    en: '4-day upper lower split for muscle',
    es: 'Plan torso-pierna de hipertrofia: cuatro días',
    eu: 'Goiko eta beheko gorputzeko hipertrofia-plana',
  },
  'push-pull-legs': {
    en: 'Push pull legs plan: 3 or 6 days a week',
    es: 'Plan push pull legs: 3 o 6 días por semana',
    eu: 'Push pull legs plana: astean 3 edo 6 egun',
  },
  'bodyweight-start': {
    en: 'Bodyweight workout plan for beginners',
    es: 'Plan en casa sin material para principiantes',
    eu: 'Materialik gabeko plana hasiberrientzat',
  },
  'machine-start': {
    en: 'Gym machine workout plan for beginners',
    es: 'Plan con máquinas de gimnasio para empezar',
    eu: 'Gimnasioko makinen plana hasiberrientzat',
  },
  'move-more': {
    en: 'Plan to start moving: walks and easy circuits',
    es: 'Plan para empezar a moverte, sin saltos',
    eu: 'Mugitzen hasteko plana, jauzirik gabe',
  },
  'one-kettlebell': {
    en: 'Workout plan with one kettlebell',
    es: 'Plan de entrenamiento con una sola kettlebell',
    eu: 'Kettlebell bakar bateko entrenamendu-plana',
  },
  'beginner-upper-lower': {
    en: '4-day upper lower split for beginners',
    es: 'Plan torso-pierna para principiantes: 4 días',
    eu: 'Goiko eta beheko gorputzeko plana hasteko',
  },
  'band-anywhere': {
    en: 'Resistance band workout plan for home or travel',
    es: 'Plan con banda elástica para casa o de viaje',
    eu: 'Banda elastikoko plana, etxerako edo bidaietarako',
  },
  'runner-strength': {
    en: 'Strength training plan for runners',
    es: 'Plan de fuerza para corredores: dos días',
    eu: 'Korrikalarientzako indar-plana: bi egun',
  },
  'heavy-and-volume': {
    en: '4-day heavy and volume plan for advanced lifters',
    es: 'Plan de fuerza y volumen para avanzados',
    eu: 'Indar- eta bolumen-plana aurreratuentzat',
  },
  'start-running': {
    en: 'Plan to start running from zero, with strength',
    es: 'Plan para empezar a correr desde cero',
    eu: 'Korrika hutsetik hasteko plana',
  },
  'run-and-strength': {
    en: 'Running and strength training plan: 3 days',
    es: 'Plan de carrera y fuerza: tres días por semana',
    eu: 'Korrika- eta indar-plana: astean hiru egun',
  },
  'ski-preseason': {
    en: 'Ski training plan for the preseason',
    es: 'Plan de pretemporada de esquí y snowboard',
    eu: 'Eski eta snowboard denboraldi aurreko plana',
  },
  'first-ski-preseason': {
    en: 'Ski training plan for beginners, at home',
    es: 'Plan para empezar a esquiar: fuerza en casa',
    eu: 'Eskian hasteko plana: indarra etxean',
  },
  'ski-touring': {
    en: 'Ski touring training plan for the preseason',
    es: 'Plan de entrenamiento para esquí de travesía',
    eu: 'Mendiko eskirako entrenamendu-plana',
  },
  'surf-training': {
    en: 'Surf training plan: strength and endurance',
    es: 'Plan de entrenamiento para surf',
    eu: 'Surferako entrenamendu-plana',
  },
  'first-waves': {
    en: 'Surf training plan for beginners, at home',
    es: 'Plan para empezar a surfear: fuerza en casa',
    eu: 'Surfean hasteko plana: indarra etxean',
  },
  'strong-and-fast': {
    en: 'Strength and speed plan: three days a week',
    es: 'Plan de fuerza y velocidad: tres días por semana',
    eu: 'Indar- eta abiadura-plana: astean hiru egun',
  },
  'padel-and-tennis': {
    en: 'Strength training plan for padel and tennis',
    es: 'Plan de fuerza para pádel y tenis',
    eu: 'Padelerako eta tenisarako indar-plana',
  },
  'swim-and-strength': {
    en: 'Strength training plan for swimmers',
    es: 'Plan de fuerza para nadadores',
    eu: 'Igerilarientzako indar-plana',
  },
  'ride-and-strength': {
    en: 'Strength training plan for cyclists',
    es: 'Plan de fuerza para ciclistas',
    eu: 'Txirrindularientzako indar-plana',
  },
  'hike-and-strength': {
    en: 'Strength training plan for hiking',
    es: 'Plan de fuerza para senderismo y montaña',
    eu: 'Mendi-ibilietarako indar-plana',
  },
  'football-and-strength': {
    en: 'Strength training plan for football',
    es: 'Plan de fuerza para fútbol',
    eu: 'Futbolerako indar-plana',
  },
  'basketball-and-strength': {
    en: 'Strength training plan for basketball',
    es: 'Plan de fuerza para baloncesto',
    eu: 'Saskibaloirako indar-plana',
  },
  'climb-and-strength': {
    en: 'Strength training plan for climbers',
    es: 'Plan de fuerza para escaladores',
    eu: 'Eskalatzaileentzako indar-plana',
  },
}

/** The same for the pages of the sports. */
export const sportTitles: Record<SportPageId, LocalizedText> = {
  running: {
    en: 'Strength training for runners: plans and workouts',
    es: 'Fuerza para corredores: planes y rutinas',
    eu: 'Korrikalarientzako indarra: planak eta errutinak',
  },
  cycling: {
    en: 'Strength training for cyclists: plan and workouts',
    es: 'Fuerza para ciclistas: plan y rutinas',
    eu: 'Txirrindularientzako indarra: plana eta errutinak',
  },
  swimming: {
    en: 'Strength training for swimmers: plan and workouts',
    es: 'Fuerza para nadadores: plan y rutinas',
    eu: 'Igerilarientzako indarra: plana eta errutinak',
  },
  hiking: {
    en: 'Strength training for hiking: plan and workouts',
    es: 'Fuerza para senderismo y montaña: plan y rutinas',
    eu: 'Mendirako indarra: plana eta errutinak',
  },
  football: {
    en: 'Strength training for football: plan and workouts',
    es: 'Fuerza para fútbol: plan y rutinas',
    eu: 'Futbolerako indarra: plana eta errutinak',
  },
  basketball: {
    en: 'Basketball strength training: plan and workouts',
    es: 'Fuerza para baloncesto: plan y rutinas',
    eu: 'Saskibaloirako indarra: plana eta errutinak',
  },
  climbing: {
    en: 'Strength training for climbing: plan and workouts',
    es: 'Fuerza para escalada: plan y rutinas',
    eu: 'Eskaladarako indarra: plana eta errutinak',
  },
  skiing: {
    en: 'Ski and snowboard training: plans and workouts',
    es: 'Entrenamiento para esquiar: planes y rutinas',
    eu: 'Eskirako entrenamendua: planak eta errutinak',
  },
  surfing: {
    en: 'Training for surfing: plans and workouts',
    es: 'Entrenamiento para surfear: planes y rutinas',
    eu: 'Surferako entrenamendua: planak eta errutinak',
  },
  'padel-and-tennis': {
    en: 'Strength training for padel and tennis players',
    es: 'Fuerza para pádel y tenis: plan y rutinas',
    eu: 'Padelerako eta tenisarako indarra: plana',
  },
}

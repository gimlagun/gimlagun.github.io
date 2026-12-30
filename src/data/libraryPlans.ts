import {
  defaultRoutineEstimatedMinutes,
  libraryRoutine,
  type DefaultRoutine,
  type RoutineLevelId,
} from './defaultRoutines'
import type { EquipmentId, LocalizedText, SportId } from './exercises'
import type { GeneratorGoal } from './planTemplates'

/**
 * A curated plan built only from library routines. Equipment, sports and the
 * longest session are derived from the rotation, never written by hand, so
 * they cannot drift from the library.
 */
export type LibraryPlan = {
  id: string
  goals: GeneratorGoal[]
  levels: RoutineLevelId[]
  /** The times a week it suits. */
  dayCounts: number[]
  /** Library routine ids, in the order they take turns. */
  rotation: string[]
  name: LocalizedText
  description: LocalizedText
}

export const libraryPlans: LibraryPlan[] = [
  {
    id: 'beginner-full-body',
    goals: ['strength', 'fitness'],
    levels: ['beginner'],
    dayCounts: [2, 3],
    rotation: ['full-body-a', 'full-body-b'],
    name: {
      en: 'Beginner full body',
      es: 'Cuerpo completo para empezar',
      eu: 'Gorputz osoa hasteko',
    },
    description: {
      en: 'Two full-body days that cover every movement, rotating through the week. When you complete every set, add 2.5 kg or a rep next time.',
      es: 'Dos días de cuerpo completo que cubren todos los patrones, rotando por la semana. Cuando completes todas las series, sube 2,5 kg o una repetición.',
      eu: 'Astean zehar txandakatzen diren gorputz osoko bi egun, eredu guztiak estaltzeko. Serie guztiak osatzean, igo 2,5 kg edo errepikapen bat.',
    },
  },
  {
    id: 'barbell-5x5',
    goals: ['strength'],
    levels: ['intermediate'],
    dayCounts: [3],
    rotation: ['strength-5x5-a', 'strength-5x5-b'],
    name: { en: 'Barbell 5×5', es: '5×5 con barra', eu: '5×5 barrarekin' },
    description: {
      en: 'The classic 5×5: squat, bench press and row, alternating with the press day. When you complete every set, add 2.5 kg next time.',
      es: 'El 5×5 clásico: sentadilla, press de banca y remo, alternando con el día de press militar. Cuando completes todas las series, sube 2,5 kg.',
      eu: '5×5 klasikoa: squata, bankuko press-a eta arrauna, press militarraren egunarekin txandakatuta. Serie guztiak osatzean, igo 2,5 kg.',
    },
  },
  {
    id: 'big-three',
    goals: ['strength'],
    levels: ['intermediate', 'advanced'],
    dayCounts: [3],
    rotation: ['squat-day', 'bench-day', 'deadlift-day'],
    name: { en: 'Big three', es: 'Los tres grandes', eu: 'Hiru handiak' },
    description: {
      en: 'One day each for the squat, the bench press and the deadlift, with supporting work. When you complete every set, add 2.5 kg next time.',
      es: 'Un día para la sentadilla, otro para el press de banca y otro para el peso muerto, con trabajo de apoyo. Cuando completes todas las series, sube 2,5 kg.',
      eu: 'Egun bat squatarako, beste bat bankuko press-erako eta beste bat pisu hilarenerako, laguntza-lanarekin. Serie guztiak osatzean, igo 2,5 kg.',
    },
  },
  {
    id: 'home-dumbbells',
    goals: ['muscle', 'fitness'],
    levels: ['intermediate'],
    dayCounts: [4],
    rotation: ['home-upper', 'home-lower'],
    name: {
      en: 'Home dumbbells',
      es: 'Mancuernas en casa',
      eu: 'Mankuernak etxean',
    },
    description: {
      en: 'Two upper-body and two lower-body days with a pair of dumbbells and no bench or rack. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de tren superior y dos de tren inferior con un par de mancuernas, sin banco ni rack. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Goiko gorputzeko bi egun eta beheko gorputzeko bi, mankuerna-pare batekin eta bankurik edo euskarririk gabe. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'upper-lower-strength',
    goals: ['strength'],
    levels: ['intermediate'],
    dayCounts: [4],
    rotation: ['upper-strength', 'lower-strength'],
    name: {
      en: 'Upper / lower strength',
      es: 'Fuerza torso / piernas',
      eu: 'Goiko / beheko indarra',
    },
    description: {
      en: 'Two upper-body and two lower-body strength days. When you complete every set, add 2.5 kg next time.',
      es: 'Dos días de fuerza de tren superior y dos de tren inferior. Cuando completes todas las series, sube 2,5 kg.',
      eu: 'Goiko gorputzeko bi indar-egun eta beheko gorputzeko bi. Serie guztiak osatzean, igo 2,5 kg.',
    },
  },
  {
    id: 'upper-lower-hypertrophy',
    goals: ['muscle'],
    levels: ['intermediate'],
    dayCounts: [4],
    rotation: ['upper-hypertrophy', 'lower-hypertrophy'],
    name: {
      en: 'Upper / lower hypertrophy',
      es: 'Hipertrofia torso / piernas',
      eu: 'Goiko / beheko hipertrofia',
    },
    description: {
      en: 'Two upper-body and two lower-body hypertrophy days. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de hipertrofia de tren superior y dos de tren inferior. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Goiko gorputzeko bi hipertrofia-egun eta beheko gorputzeko bi. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'push-pull-legs',
    goals: ['muscle'],
    levels: ['intermediate'],
    dayCounts: [3, 6],
    rotation: ['push-day', 'pull-day', 'leg-day'],
    name: {
      en: 'Push / pull / legs',
      es: 'Empuje / tirón / piernas',
      eu: 'Bultzada / tiraketa / hankak',
    },
    description: {
      en: 'Push, pull and legs days, repeating through the week. When you complete every set, add a rep or a little weight next time.',
      es: 'Días de empuje, tirón y piernas que se repiten durante la semana. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bultzada, tiraketa eta hanken egunak, astean zehar errepikatzen direnak. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'bodyweight-start',
    goals: ['fitness'],
    levels: ['beginner'],
    dayCounts: [2, 3],
    rotation: ['bodyweight-basics', 'bodyweight-basics-b'],
    name: {
      en: 'Bodyweight start',
      es: 'Empieza con tu peso',
      eu: 'Hasi gorputz-pisuarekin',
    },
    description: {
      en: 'Start with your own body: two full-body sessions that need no equipment. When every set feels easy, pick a harder variation.',
      es: 'Empieza con tu propio cuerpo: dos sesiones de cuerpo completo que no necesitan material. Cuando todo te resulte fácil, elige una variante más difícil.',
      eu: 'Hasi zeure gorputzarekin: materialik behar ez duten gorputz osoko bi saio. Dena erraz gertatzean, aukeratu aldaera zailago bat.',
    },
  },
  {
    id: 'machine-start',
    goals: ['muscle', 'fitness'],
    levels: ['beginner'],
    dayCounts: [2, 3],
    rotation: ['machines-a', 'machines-b'],
    name: {
      en: 'Machine start',
      es: 'Empieza con máquinas',
      eu: 'Hasi makinekin',
    },
    description: {
      en: 'Two whole-body days on gym machines, easy to learn and to load. When you complete every set, add a little weight next time, or take some help away on the assisted pull-up.',
      es: 'Dos días de cuerpo completo en máquinas, fáciles de aprender y de cargar. Cuando completes todas las series, sube un poco el peso, o quita algo de ayuda en la dominada asistida.',
      eu: 'Gorputz osoko bi egun makinetan, ikasteko eta kargatzeko errazak. Serie guztiak osatzean, igo pixka bat pisua, edo kendu laguntza pixka bat dominada lagunduan.',
    },
  },
  {
    id: 'move-more',
    goals: ['conditioning'],
    levels: ['beginner'],
    dayCounts: [2, 3, 4],
    rotation: ['low-impact-conditioning', 'easy-cardio'],
    name: {
      en: 'Move more',
      es: 'Muévete más',
      eu: 'Mugitu gehiago',
    },
    description: {
      en: 'A circuit without jumps and a brisk walk, taking turns through the week. When it feels easy, add a round or 5 more minutes.',
      es: 'Un circuito sin saltos y una caminata a paso vivo que se alternan durante la semana. Cuando te resulte fácil, añade una ronda o 5 minutos más.',
      eu: 'Jauzirik gabeko zirkuitua eta ibilaldi bizkorra, astean zehar txandakatuta. Erraza egiten zaizunean, gehitu erronda bat edo 5 minutu.',
    },
  },
  {
    id: 'one-kettlebell',
    goals: ['fitness'],
    levels: ['intermediate'],
    dayCounts: [2, 3],
    rotation: ['kettlebell-full-body', 'kettlebell-basics'],
    name: {
      en: 'One kettlebell',
      es: 'Una kettlebell',
      eu: 'Kettlebell bakarra',
    },
    description: {
      en: 'Two full-body days that need a single kettlebell. When every set feels easy, add a rep or move to a heavier bell.',
      es: 'Dos días de cuerpo completo con una sola kettlebell. Cuando todas las series te resulten fáciles, añade una repetición o usa una más pesada.',
      eu: 'Gorputz osoko bi egun kettlebell bakar batekin. Serie guztiak erraz egiten dituzunean, gehitu errepikapen bat edo erabili astunago bat.',
    },
  },
  {
    id: 'beginner-upper-lower',
    goals: ['strength', 'muscle', 'fitness'],
    levels: ['beginner'],
    dayCounts: [4],
    rotation: ['beginner-upper', 'beginner-lower'],
    name: {
      en: 'Beginner upper / lower',
      es: 'Torso / piernas para empezar',
      eu: 'Goiko / beheko gorputza hasteko',
    },
    description: {
      en: 'Two upper-body and two lower-body days on machines, cables and dumbbells. When you complete every set, add a little weight next time.',
      es: 'Dos días de tren superior y dos de tren inferior con máquinas, poleas y mancuernas. Cuando completes todas las series, sube un poco el peso.',
      eu: 'Goiko gorputzeko bi egun eta beheko gorputzeko bi, makinekin, poleekin eta mankuernekin. Serie guztiak osatzean, igo pixka bat pisua.',
    },
  },
  {
    id: 'band-anywhere',
    goals: ['fitness'],
    levels: ['beginner', 'intermediate'],
    dayCounts: [2, 3],
    rotation: ['band-full-body-a', 'band-full-body-b'],
    name: { en: 'One band, anywhere', es: 'Una banda, donde sea', eu: 'Banda bat, edonon' },
    description: {
      en: 'Two full-body days with one long band, for home or travel. When every set feels easy, add reps or use a stronger band.',
      es: 'Dos días de cuerpo completo con una banda larga, para casa o de viaje. Cuando todas las series te resulten fáciles, añade repeticiones o usa una banda más fuerte.',
      eu: 'Gorputz osoko bi egun banda luze batekin, etxerako edo bidaietarako. Serie guztiak erraz egiten dituzunean, gehitu errepikapenak edo erabili banda gogorrago bat.',
    },
  },
  {
    id: 'runner-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['runner-strength-a', 'runner-strength-b'],
    name: {
      en: 'Strength for runners',
      es: 'Fuerza para corredores',
      eu: 'Indarra korrikalarientzat',
    },
    description: {
      en: 'Two strength days to do alongside your running, away from your hardest runs. When you complete every set, add a little weight next time.',
      es: 'Dos días de fuerza para acompañar tus carreras, lejos de los entrenamientos más duros. Cuando completes todas las series, sube un poco el peso.',
      eu: 'Zure korrika-saioekin batera egiteko bi indar-egun, saio gogorrenetatik urrun. Serie guztiak osatzean, igo pixka bat pisua.',
    },
  },
  {
    id: 'heavy-and-volume',
    goals: ['strength', 'muscle'],
    levels: ['advanced'],
    dayCounts: [4],
    rotation: ['upper-heavy', 'lower-heavy', 'upper-volume', 'lower-volume'],
    name: { en: 'Heavy and volume', es: 'Pesado y volumen', eu: 'Astuna eta bolumena' },
    description: {
      en: 'Four days for experienced lifters: a heavy upper and lower day, then the same split with more reps. When you complete every set, add 2.5 kg on the heavy days and a rep on the others.',
      es: 'Cuatro días para avanzados: un día pesado de tren superior y otro de inferior, y después lo mismo con más repeticiones. Cuando completes todas las series, sube 2,5 kg en los días pesados y una repetición en los otros.',
      eu: 'Lau egun aurreratuentzat: goiko eta beheko gorputzeko egun astun bana, eta ondoren gauza bera errepikapen gehiagorekin. Serie guztiak osatzean, igo 2,5 kg egun astunetan eta errepikapen bat besteetan.',
    },
  },
  {
    id: 'start-running',
    goals: ['sport'],
    levels: ['beginner'],
    dayCounts: [3, 4],
    rotation: ['walk-run', 'runner-strength-home'],
    name: { en: 'Start running', es: 'Empieza a correr', eu: 'Hasi korrika' },
    description: {
      en: 'Walk-and-run sessions taking turns with strength at home, no equipment needed. When the running feels easy, add a round or run a little longer each time.',
      es: 'Sesiones de caminar y correr que se alternan con fuerza en casa, sin material. Cuando correr te resulte fácil, añade una ronda o alarga un poco cada carrera.',
      eu: 'Ibiltzeko eta korrika egiteko saioak, etxeko indar-lanarekin txandakatuta eta materialik gabe. Korrika erraza egiten zaizunean, gehitu erronda bat edo luzatu pixka bat tarte bakoitza.',
    },
  },
  {
    id: 'run-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [3],
    rotation: ['tempo-run', 'runner-strength-home', 'easy-run'],
    name: { en: 'Run and strength', es: 'Carrera y fuerza', eu: 'Korrika eta indarra' },
    description: {
      en: 'A balanced running week: one harder run, one strength day and one easy run. When the easy run feels easy, add 5 minutes to it.',
      es: 'Una semana de carrera equilibrada: una carrera más exigente, un día de fuerza y un rodaje suave. Cuando el rodaje te resulte fácil, añádele 5 minutos.',
      eu: 'Korrikako aste orekatua: saio gogorrago bat, indar-egun bat eta korrika lasaiko beste bat. Saio lasaia erraz egiten duzunean, gehitu 5 minutu.',
    },
  },
  {
    id: 'ski-preseason',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2, 3],
    rotation: ['ski-strength', 'ski-leg-endurance'],
    name: { en: 'Ski preseason', es: 'Pretemporada de esquí', eu: 'Eski-denboraldi aurrekoa' },
    description: {
      en: 'Strength and leg endurance taking turns, for skiers and snowboarders. Start 6 to 8 weeks before the snow, and once you are on it, change to “Ski season strength” one day a week. When you complete every set, add a little weight or a few seconds.',
      es: 'Fuerza y resistencia de piernas que se alternan, para esquí y snowboard. Empieza entre 6 y 8 semanas antes de la nieve y cuando ya estés en pistas cambia a «Fuerza para la temporada de esquí», un día por semana. Cuando completes todas las series, añade un poco de peso o unos segundos.',
      eu: 'Indarra eta hanken erresistentzia txandaka, eskirako eta snowboarderako. Hasi elurra baino 6-8 aste lehenago, eta pistetan hastean, aldatu «Eski-denboraldirako indarra» errutinara, astean egun batean. Serie guztiak osatzean, gehitu pisu pixka bat edo segundo batzuk.',
    },
  },
  {
    id: 'first-ski-preseason',
    goals: ['sport'],
    levels: ['beginner'],
    dayCounts: [3, 4],
    rotation: ['ski-strength-home', 'easy-cardio'],
    name: {
      en: 'Get ready for the snow',
      es: 'Prepárate para la nieve',
      eu: 'Prestatu elurrerako',
    },
    description: {
      en: 'Leg strength at home and brisk walks taking turns, for new skiers and snowboarders. No equipment and no jumps. When every set feels easy, add reps or hold the wall sit longer. Once you are on the snow, change to “Ski season strength at home” one day a week.',
      es: 'Fuerza de piernas en casa y caminatas a paso vivo que se alternan, para quien empieza con el esquí o el snowboard. Sin material y sin saltos. Cuando todas las series te resulten fáciles, añade repeticiones o aguanta más en la pared. Cuando ya estés en la nieve, cambia a «Fuerza en casa para la temporada de esquí», un día por semana.',
      eu: 'Hanken indarra etxean eta ibilaldi bizkorrak txandaka, eskian edo snowboardean hasten direnentzat. Materialik eta jauzirik gabe. Serie guztiak erraz egiten dituzunean, gehitu errepikapenak edo eutsi gehiago horman. Elurretan hastean, aldatu «Eski-denboraldirako indarra etxean» errutinara, astean egun batean.',
    },
  },
  {
    id: 'surf-training',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2, 3],
    rotation: ['surf-strength', 'surf-endurance'],
    name: {
      en: 'Surf training',
      es: 'Entrenamiento para surf',
      eu: 'Surferako entrenamendua',
    },
    description: {
      en: 'Paddling strength and endurance taking turns, for surfers. Put the sessions on days without waves, and drop to one day in weeks with a lot of surfing. When you complete every set, add a rep or a little weight.',
      es: 'Fuerza y resistencia de remada que se alternan, para surfistas. Pon las sesiones en los días sin olas y baja a un día en las semanas con mucho surf. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Arraun egiteko indarra eta erresistentzia txandaka, surflarientzat. Jarri saioak olarik gabeko egunetan, eta jaitsi egun batera surf asko egiten duzun asteetan. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'first-waves',
    goals: ['sport'],
    levels: ['beginner'],
    dayCounts: [3, 4],
    rotation: ['surf-strength-home', 'easy-cardio'],
    name: {
      en: 'Get ready for the waves',
      es: 'Prepárate para las olas',
      eu: 'Prestatu olatuetarako',
    },
    description: {
      en: 'Strength at home and easy cardio taking turns, for new surfers. No equipment. When every set feels easy, add reps. It does not replace being able to swim comfortably.',
      es: 'Fuerza en casa y cardio suave que se alternan, para quien empieza a surfear. Sin material. Cuando todas las series te resulten fáciles, añade repeticiones. No sustituye saber nadar con soltura.',
      eu: 'Etxeko indarra eta kardio arina txandaka, surfean hasten direnentzat. Materialik gabe. Serie guztiak erraz egiten dituzunean, gehitu errepikapenak. Ez du ordezkatzen eroso igeri egiten jakitea.',
    },
  },
  {
    id: 'strong-and-fast',
    goals: ['fitness'],
    levels: ['intermediate'],
    dayCounts: [3],
    rotation: ['strength-and-jumps', 'upper-and-intervals', 'full-body-and-rotation'],
    name: { en: 'Strong and fast', es: 'Fuerza y velocidad', eu: 'Indartsu eta azkar' },
    description: {
      en: 'Strength, jumps, intervals and easy cardio joined in one week: a strength day that opens with jumps, an upper-body day that ends with intervals and a full-body day with rotation. Leave a rest day between sessions if you can. When you complete every set, add a rep or a little weight next time.',
      es: 'Fuerza, saltos, intervalos y cardio suave en una misma semana: un día de fuerza que empieza con saltos, uno de tren superior que acaba con intervalos y uno de cuerpo completo con rotación. Si puedes, deja un día de descanso entre sesiones. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Indarra, jauziak, intervaloak eta kardio arina aste berean: jauziekin hasten den indar-egun bat, intervaloekin amaitzen den goiko gorputzeko bat eta biraketak dituen gorputz osoko bat. Ahal baduzu, utzi atseden-egun bat saioen artean. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'padel-and-tennis',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['racket-strength', 'racket-strength-home'],
    name: {
      en: 'Strong for padel and tennis',
      es: 'Fuerte para el pádel y el tenis',
      eu: 'Indartsu padelerako eta tenisarako',
    },
    description: {
      en: 'Two strength days for people who play padel or tennis: one at the gym and a shorter one at home. Put them on days without a match, and not the day before one. In a week with many matches, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien juega al pádel o al tenis: uno en el gimnasio y otro más corto en casa. Ponlos en días sin partido, y no el día antes de uno. En una semana con muchos partidos, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun padelean edo tenisean jokatzen dutenentzat: bata gimnasioan eta bestea, laburragoa, etxean. Jarri partidarik gabeko egunetan, eta ez partida baten aurrekoan. Partida asko dituzun astean, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'swim-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['swim-strength', 'swim-strength-home'],
    name: {
      en: 'Strong for swimming',
      es: 'Fuerte para nadar',
      eu: 'Indartsu igeri egiteko',
    },
    description: {
      en: 'Two strength days for people who already swim: one at the gym and a shorter one at home. Put them on days without a hard swim, or after swimming. In a week with a lot of swimming, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien ya nada: uno en el gimnasio y otro más corto en casa. Ponlos en días sin una sesión dura en el agua, o después de nadar. En una semana con mucha natación, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun dagoeneko igeri egiten dutenentzat: bata gimnasioan eta bestea, laburragoa, etxean. Jarri uretan saio gogorrik ez duzun egunetan, edo igeri egin ondoren. Igeriketa asko duzun astean, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'ride-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['cycling-strength', 'cycling-strength-home'],
    name: {
      en: 'Strong for cycling',
      es: 'Fuerte para la bici',
      eu: 'Indartsu bizikletarako',
    },
    description: {
      en: 'Two strength days for people who already ride: a heavy one at the gym and a shorter one at home. Put them on days without a hard ride, and not the day before one. In the weeks when you ride the most, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien ya monta en bici: uno con cargas altas en el gimnasio y otro más corto en casa. Ponlos en días sin una salida dura, y no el día antes de una. En las semanas con más bici, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun dagoeneko bizikletan ibiltzen direnentzat: astuna gimnasioan eta laburragoa etxean. Jarri irteera gogorrik gabeko egunetan, eta ez horrelako baten aurrekoan. Bizikletan gehien zabiltzan asteetan, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'hike-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['hiking-strength', 'hiking-strength-home'],
    name: {
      en: 'Strong for hiking',
      es: 'Fuerte para el monte',
      eu: 'Indartsu mendirako',
    },
    description: {
      en: 'Two strength days to prepare for long hikes: one at the gym and a shorter one at home. Start six to eight weeks before a big one, keep walking on other days, and leave the last days before it without strength. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para preparar rutas largas: uno en el gimnasio y otro más corto en casa. Empieza de seis a ocho semanas antes de una grande, sigue caminando otros días y deja los últimos días antes de ella sin fuerza. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun ibilaldi luzeak prestatzeko: bata gimnasioan eta bestea, laburragoa, etxean. Hasi ibilaldi handi bat baino sei edo zortzi aste lehenago, jarraitu beste egunetan oinez, eta utzi haren aurreko azken egunak indar-lanik gabe. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'football-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['football-strength', 'football-strength-home'],
    name: { en: 'Strong for football', es: 'Fuerte para el fútbol', eu: 'Indartsu futbolerako' },
    description: {
      en: 'Two strength days for people who play football: one at the gym and a shorter one at home. Start some weeks before the season, and put them on days without a match, and not the day before one. In a week with two matches, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien juega al fútbol: uno en el gimnasio y otro más corto en casa. Empieza unas semanas antes de la temporada y ponlos en días sin partido, y no el día antes de uno. En una semana con dos partidos, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun futbolean jokatzen dutenentzat: bata gimnasioan eta bestea, laburragoa, etxean. Hasi denboraldia baino aste batzuk lehenago, eta jarri partidarik gabeko egunetan, eta ez partida baten aurrekoan. Bi partida dituzun astean, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'basketball-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['basketball-strength', 'basketball-strength-home'],
    name: {
      en: 'Strong for basketball',
      es: 'Fuerte para el baloncesto',
      eu: 'Indartsu saskibaloirako',
    },
    description: {
      en: 'Two strength days for people who play basketball: one at the gym, with a few jumps, and a shorter one at home without them. Put them on days without a game, and not the day before one. In a week with two games, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien juega al baloncesto: uno en el gimnasio, con unos pocos saltos, y otro más corto en casa, sin ellos. Ponlos en días sin partido, y no el día antes de uno. En una semana con dos partidos, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun saskibaloian jokatzen dutenentzat: bata gimnasioan, jauzi gutxi batzuekin, eta bestea, laburragoa, etxean, jauzirik gabe. Jarri partidarik gabeko egunetan, eta ez partida baten aurrekoan. Bi partida dituzun astean, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
  {
    id: 'climb-and-strength',
    goals: ['sport'],
    levels: ['intermediate'],
    dayCounts: [2],
    rotation: ['climbing-strength', 'climbing-strength-home'],
    name: { en: 'Strong for climbing', es: 'Fuerte para escalar', eu: 'Indartsu eskaladarako' },
    description: {
      en: 'Two strength days for people who already climb: one at the gym and a shorter one at home. Put them on days without climbing, or after an easy climb, and not the day before a hard one. In a week with a lot of climbing, do only the first. When you complete every set, add a rep or a little weight next time.',
      es: 'Dos días de fuerza para quien ya escala: uno en el gimnasio y otro más corto en casa. Ponlos en días sin escalada, o después de una sesión suave, y no el día antes de una dura. En una semana con mucha escalada, haz solo el primero. Cuando completes todas las series, añade una repetición o un poco de peso.',
      eu: 'Bi indar-egun dagoeneko eskalatzen dutenentzat: bata gimnasioan eta bestea, laburragoa, etxean. Jarri eskaladarik gabeko egunetan, edo saio arin baten ondoren, eta ez saio gogor baten aurrekoan. Eskalada asko duzun astean, egin lehenengoa bakarrik. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat.',
    },
  },
]

export function libraryPlanById(id: string): LibraryPlan | undefined {
  return libraryPlans.find((plan) => plan.id === id)
}

/** The plan's rotation resolved to library routines, skipping unknown ids. */
export function libraryPlanRoutines(plan: LibraryPlan): DefaultRoutine[] {
  return plan.rotation.flatMap((id) => {
    const routine = libraryRoutine(id)
    return routine ? [routine] : []
  })
}

/** Every piece of equipment the rotation needs. */
export function libraryPlanEquipment(plan: LibraryPlan): EquipmentId[] {
  return [...new Set(libraryPlanRoutines(plan).flatMap((routine) => routine.equipment))]
}

/** Sports the rotation clearly helps. */
export function libraryPlanSports(plan: LibraryPlan): SportId[] {
  return [...new Set(libraryPlanRoutines(plan).flatMap((routine) => routine.sports))]
}

/** Longest routine estimate in the rotation, in minutes; 0 without routines. */
export function libraryPlanLongestMinutes(plan: LibraryPlan): number {
  return libraryPlanRoutines(plan).reduce(
    (longest, routine) => Math.max(longest, defaultRoutineEstimatedMinutes(routine)),
    0,
  )
}

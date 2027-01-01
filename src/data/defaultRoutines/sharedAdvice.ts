import type { LocalizedText } from '../exercises'

/** Points that several library routines give in the same words. */
export const sharedAdvice = {
  easyStart: {
    en: 'Start with 5 easy minutes of walking or cycling, and do one light set of the first exercise.',
    es: 'Empieza con 5 minutos tranquilos de caminata o bicicleta, y haz una serie ligera del primer ejercicio.',
    eu: 'Hasi 5 minutu lasaitan oinez edo bizikletan, eta egin lehen ariketaren serie arin bat.',
  },
  lightFirstRound: {
    en: 'Do your first round with lighter weights, as a warm-up.',
    es: 'Haz la primera ronda con pesos más ligeros, como calentamiento.',
    eu: 'Egin lehen erronda pisu arinagoekin, berotze gisa.',
  },
  benchInRack: {
    en: 'Do the bench press inside a rack with the safety bars set, or with somebody watching you.',
    es: 'Haz el press de banca dentro de un rack con las barras de seguridad puestas, o con alguien que te vigile.',
    eu: 'Egin bankuko press-a rack baten barruan, segurtasun-barrak jarrita, edo norbaitek zaintzen zaituela.',
  },
  noPullUps: {
    en: 'No pull-ups yet? Swap them for the lat pulldown or the band-assisted pull-up.',
    es: '¿Aún no haces dominadas? Cámbialas por el jalón al pecho o la dominada asistida con banda.',
    eu: 'Oraindik ez dituzu dominadak egiten? Ordeztu itzazu polea altuko tiraketarekin edo bandarekin lagundutako dominadarekin.',
  },
  noChinUps: {
    en: 'No chin-ups yet? Swap them for the lat pulldown or the band-assisted pull-up.',
    es: '¿Aún no haces dominadas supinas? Cámbialas por el jalón al pecho o la dominada asistida con banda.',
    eu: 'Oraindik ez dituzu dominada supinuak egiten? Ordeztu itzazu polea altuko tiraketarekin edo bandarekin lagundutako dominadarekin.',
  },
  fewPushUps: {
    en: 'Cannot do 8 push-ups yet? Do them on your knees or against a wall.',
    es: '¿Aún no puedes hacer 8 flexiones? Hazlas con las rodillas apoyadas o contra la pared.',
    eu: 'Oraindik ezin dituzu 8 flexio egin? Egin itzazu belaunak lurrean jarrita edo horma baten kontra.',
  },
  kneePushUps: {
    en: 'If push-ups are too hard, put your knees on the floor.',
    es: 'Si las flexiones te cuestan demasiado, apoya las rodillas.',
    eu: 'Flexioak zailegiak bazaizkizu, jarri belaunak lurrean.',
  },
  copenhagenPlank: {
    en: 'In the Copenhagen plank, start with the knee on the bench for 10-15 seconds, and straighten the leg when 20 is easy.',
    es: 'En la plancha Copenhague, empieza con la rodilla sobre el banco durante 10-15 segundos, y estira la pierna cuando 20 te resulte fácil.',
    eu: 'Kopenhageko oholean, hasi belauna bankuan jarrita 10-15 segundoz, eta luzatu hanka 20 erraza egiten zaizunean.',
  },
  twoTowels: {
    en: 'The leg curls need two towels and a floor where they slide.',
    es: 'Para el curl femoral necesitas dos toallas y un suelo que deslice.',
    eu: 'Hankako curl-erako bi eskuoihal eta irristatzen uzten duen zoru bat behar dituzu.',
  },
  slidingFloor: {
    en: 'You need a towel and a floor where you can slide.',
    es: 'Necesitas una toalla y un suelo que deslice.',
    eu: 'Eskuoihal bat eta irristatzen uzten duen zoru bat behar dituzu.',
  },
  steadyLunges: {
    en: 'Do the lunges without weight until the step feels steady.',
    es: 'Haz las zancadas sin peso hasta que el paso te resulte firme.',
    eu: 'Egin atzerako urratsak pisurik gabe, urratsa sendo sentitu arte.',
  },
  notBeforeMatch: {
    en: 'Not the day before a match.',
    es: 'No la hagas el día antes de un partido.',
    eu: 'Ez egin partida baten aurreko egunean.',
  },
  notBeforeHardRide: {
    en: 'Not the day before a hard ride.',
    es: 'No la hagas el día antes de una salida dura.',
    eu: 'Ez egin irteera gogor baten aurreko egunean.',
  },
  notBeforeHardClimb: {
    en: 'Not the day before a hard climb.',
    es: 'No la hagas el día antes de escalar fuerte.',
    eu: 'Ez egin gogor eskalatu aurreko egunean.',
  },
  notBeforeSparring: {
    en: 'Not the day before hard sparring.',
    es: 'No la hagas el día antes de un sparring duro.',
    eu: 'Ez egin sparring gogor baten aurreko egunean.',
  },
  beforeBigHike: {
    en: 'Start some weeks before a big hike, and not the day before one.',
    es: 'Empieza unas semanas antes de una ruta larga, y no la hagas el día antes.',
    eu: 'Hasi ibilaldi luze bat baino aste batzuk lehenago, eta ez egin bezperan.',
  },
  skiSeason: {
    en: 'Once a week is enough for most people, and from about 60 two days may be better. Not the day before or after skiing.',
    es: 'Con una vez por semana basta para la mayoría, y a partir de los 60 pueden venir mejor dos. No la hagas el día antes ni el día después de esquiar.',
    eu: 'Gehienentzat nahikoa da astean behin, eta 60 urtetik aurrera bi egun hobeak izan daitezke. Ez egin eskiatu aurreko edo ondorengo egunean.',
  },
  squatInRack: {
    en: 'Squat inside a rack with the safety bars set, or with somebody watching you.',
    es: 'Haz la sentadilla dentro de un rack con las barras de seguridad puestas, o con alguien que te vigile.',
    eu: 'Egin squata rack baten barruan, segurtasun-barrak jarrita, edo norbaitek zaintzen zaituela.',
  },
  squatAndBenchInRack: {
    en: 'Squat and bench press inside a rack with the safety bars set, or with somebody watching you.',
    es: 'Haz la sentadilla y el press de banca dentro de un rack con las barras de seguridad puestas, o con alguien que te vigile.',
    eu: 'Egin squata eta bankuko press-a rack baten barruan, segurtasun-barrak jarrita, edo norbaitek zaintzen zaituela.',
  },
  notBeforeHardRun: {
    en: 'Not the day before a hard or a long run.',
    es: 'No la hagas el día antes de una carrera dura o larga.',
    eu: 'Ez egin korrikaldi gogor edo luze baten aurreko egunean.',
  },
  awayFromHardRuns: {
    en: 'On a day when your legs are fresh, and not the day after another hard run.',
    es: 'Un día en que tengas las piernas descansadas, y no el día después de otra carrera dura.',
    eu: 'Hankak atsedenduta dituzun egun batean, eta ez beste korrikaldi gogor baten biharamunean.',
  },
  notBeforeHardSwim: {
    en: 'Not just before a hard swim.',
    es: 'No la hagas justo antes de nadar fuerte.',
    eu: 'Ez egin gogor igeri egin baino lehentxeago.',
  },
  beforeSnow: {
    en: 'Start 6 to 8 weeks before the snow.',
    es: 'Empieza entre 6 y 8 semanas antes de la nieve.',
    eu: 'Hasi elurra baino 6-8 aste lehenago.',
  },
  withoutWaves: {
    en: 'On days without waves.',
    es: 'En los días sin olas.',
    eu: 'Olarik gabeko egunetan.',
  },
  jumpDays: {
    en: 'Once or twice a week, with at least two days between.',
    es: 'Una o dos veces por semana, con al menos dos días entre medias.',
    eu: 'Astean behin edo bitan, tartean gutxienez bi egun utzita.',
  },
  bandProgress: {
    en: 'When every set feels easy, add reps or use a stronger band.',
    es: 'Cuando todas las series te resulten fáciles, añade repeticiones o usa una banda más fuerte.',
    eu: 'Serie guztiak erraz egiten dituzunean, gehitu errepikapenak edo erabili banda gogorrago bat.',
  },
  kettlebellProgress: {
    en: 'When every set feels easy, add a rep, and later move to a heavier kettlebell.',
    es: 'Cuando todas las series te resulten fáciles, añade una repetición, y más adelante usa una kettlebell más pesada.',
    eu: 'Serie guztiak erraz egiten dituzunean, gehitu errepikapen bat, eta geroago erabili kettlebell astunago bat.',
  },
  keepStrength: {
    en: 'The aim is to keep your strength, not to add to it.',
    es: 'El objetivo es mantener tu fuerza, no aumentarla.',
    eu: 'Helburua indarra mantentzea da, ez handitzea.',
  },
  restBetween: {
    en: 'Two or three days a week, with a day of rest between them.',
    es: 'Dos o tres días a la semana, con un día de descanso entre ellos.',
    eu: 'Astean bi edo hiru egun, haien artean atseden-egun bat utzita.',
  },
} satisfies Record<string, LocalizedText>

import { defaultRoutines, type DefaultRoutine } from './defaultRoutines'
import type { LocalizedText, SportId } from './exercises'
import { libraryPlanGroup, libraryPlans, libraryPlanSports, type LibraryPlan } from './libraryPlans'
import { sportPageIds, type SportPageId } from './sportsWithRoutines'

/**
 * What the page of a sport says. The facts and how sure they are come from "Sport by sport" in
 * `docs/routine-criteria.md`: no promises about injuries, and nothing about technique.
 */
export type SportPageText = {
  title: LocalizedText
  /** One sentence, which is also the description in search results. */
  intro: LocalizedText
  why: LocalizedText
  train: LocalizedText
  when: LocalizedText
}

export const sportPageTexts: Record<SportPageId, SportPageText> = {
  running: {
    title: {
      en: 'Strength training for runners',
      es: 'Entrenamiento de fuerza para corredores',
      eu: 'Korrikalarientzako indar-entrenamendua',
    },
    intro: {
      en: 'Strength days and running sessions, at the gym or at home, from your first minutes of running to races of 10 km or more.',
      es: 'Días de fuerza y sesiones de carrera, en el gimnasio o en casa, desde tus primeros minutos corriendo hasta carreras de 10 km o más.',
      eu: 'Indar-egunak eta korrika-saioak, gimnasioan edo etxean, korrikako lehen minutuetatik 10 km-ko edo gehiagoko lasterketetara.',
    },
    why: {
      en: 'In studies, runners who added heavy strength work used less energy at the same pace and did better in time trials. Light weights did not show the same.',
      es: 'En los estudios, quienes añadieron fuerza con cargas altas gastaban menos energía al mismo ritmo y mejoraron en pruebas contrarreloj. Con cargas ligeras no se vio lo mismo.',
      eu: 'Ikerketetan, karga handiekin indarra landu zuten korrikalariek energia gutxiago erabili zuten erritmo berean, eta hobetu egin zuten erlojupeko probetan. Karga arinekin ez zen gauza bera ikusi.',
    },
    train: {
      en: 'Heavy leg lifts, work on one leg, calves, and a few jumps once you land well. Without a gym, working one leg at a time makes your own weight harder.',
      es: 'Ejercicios de pierna con carga alta, trabajo a una pierna, gemelos y unos pocos saltos cuando ya aterrizas bien. Sin gimnasio, trabajar a una pierna hace más exigente tu propio peso.',
      eu: 'Hanketako ariketak karga handiarekin, hanka bakarreko lana, bikiak eta jauzi gutxi batzuk, ondo lurreratzen ikasi ondoren. Gimnasiorik gabe, hanka bakarrean lan egiteak gogorragoa egiten du zure pisua.',
    },
    when: {
      en: 'Once or twice a week, away from your hardest runs and not the day before a race. Start well before a key date, because new exercises leave your legs sore.',
      es: 'Una o dos veces por semana, lejos de tus carreras más duras y nunca el día antes de competir. Empieza bastante antes de una fecha importante, porque los ejercicios nuevos dejan agujetas.',
      eu: 'Astean behin edo bitan, korrika-saio gogorrenetatik urrun eta inoiz ez lasterketa baten aurreko egunean. Hasi data garrantzitsu bat baino dezente lehenago, ariketa berriek giharretako mina uzten baitute.',
    },
  },
  cycling: {
    title: {
      en: 'Strength training for cyclists',
      es: 'Entrenamiento de fuerza para ciclistas',
      eu: 'Txirrindularientzako indar-entrenamendua',
    },
    intro: {
      en: 'A two-day strength plan and routines for people who ride, with heavy legs at the gym or one leg at a time at home.',
      es: 'Un plan de fuerza de dos días y rutinas para quien monta en bici, con carga alta en el gimnasio o a una pierna en casa.',
      eu: 'Bi eguneko indar-plana eta errutinak bizikletan ibiltzen direnentzat: karga handiarekin gimnasioan, edo hanka bakarrean etxean.',
    },
    why: {
      en: 'Heavy strength work improved efficiency and performance in studies with cyclists, although the evidence is not strong yet. Riding gives you the endurance: each pedal stroke is a light effort, repeated thousands of times.',
      es: 'La fuerza con cargas altas mejoró la eficiencia y el rendimiento en estudios con ciclistas, aunque la evidencia todavía no es sólida. La bici ya te da la resistencia: cada pedalada es un esfuerzo ligero que se repite miles de veces.',
      eu: 'Karga handiko indar-lanak eraginkortasuna eta errendimendua hobetu zituen txirrindulariekin egindako ikerketetan, baina ebidentzia ez da oraindik sendoa. Bizikletak erresistentzia ematen dizu: pedalkada bakoitza milaka aldiz errepikatzen den ahalegin arina da.',
    },
    train: {
      en: 'Squats and hip hinges with few repetitions and long rests, work on one leg, and the trunk. The routine for home is lighter: it keeps you going when you cannot get to a gym.',
      es: 'Sentadillas y bisagras de cadera con pocas repeticiones y descansos largos, trabajo a una pierna y tronco. La rutina de casa es más ligera: sirve para mantener el hábito cuando no puedes ir al gimnasio.',
      eu: 'Squatak eta aldaka-tolesturak, errepikapen gutxirekin eta atseden luzeekin, hanka bakarreko lana eta enborra. Etxeko errutina arinagoa da: gimnasiora ezin zarenean joan, ohiturari eusteko balio du.',
    },
    when: {
      en: 'Two days a week when you ride less, and one in the weeks when you ride the most. Not the day before a hard ride.',
      es: 'Dos días por semana cuando montas menos, y uno en las semanas de más bici. Nunca el día antes de una salida dura.',
      eu: 'Astean bi egun bizikletan gutxiago zabiltzanean, eta bat gehien zabiltzan asteetan. Inoiz ez irteera gogor baten aurreko egunean.',
    },
  },
  swimming: {
    title: {
      en: 'Strength training for swimmers',
      es: 'Entrenamiento de fuerza para nadadores',
      eu: 'Igerilarientzako indar-entrenamendua',
    },
    intro: {
      en: 'Dry-land strength for people who already swim: a two-day plan, a gym routine and one for home with just a towel.',
      es: 'Fuerza fuera del agua para quien ya nada: un plan de dos días, una rutina de gimnasio y otra para casa con solo una toalla.',
      eu: 'Uretatik kanpoko indarra dagoeneko igeri egiten dutenentzat: bi eguneko plana, gimnasiorako errutina eta eskuoihal batekin etxean egiteko beste bat.',
    },
    why: {
      en: 'Strength training helped swimmers in studies, and no method was clearly better than the others. So there is no need to copy the stroke at the gym: get stronger there, and use it in the pool.',
      es: 'El entrenamiento de fuerza ayudó a los nadadores en los estudios, y ningún método fue claramente mejor que los demás. Así que no hace falta imitar la brazada en el gimnasio: gana fuerza allí y úsala en la piscina.',
      eu: 'Indar-entrenamenduak lagundu egin zien igerilariei ikerketetan, eta metodo bat ere ez zen besteak baino argi eta garbi hobea izan. Beraz, ez dago besokada gimnasioan imitatu beharrik: indartu han, eta erabili igerilekuan.',
    },
    train: {
      en: 'Pulling down and rowing for the stroke, the small muscles behind the shoulder, the trunk, and legs too, for the push off the wall.',
      es: 'Jalones y remos para la brazada, los músculos pequeños de detrás del hombro, el tronco y también las piernas, para el empuje en la pared.',
      eu: 'Goitik beherako tiraketak eta arraunak besokadarako, sorbaldaren atzeko gihar txikiak, enborra eta hankak ere bai, hormako bultzadarako.',
    },
    when: {
      en: 'On days without a hard swim, or after swimming, so that you do not reach the water with tired shoulders.',
      es: 'En días sin una sesión dura de natación, o después de nadar, para no llegar al agua con los hombros cansados.',
      eu: 'Igeriketa-saio gogorrik gabeko egunetan, edo igeri egin ondoren, uretara sorbaldak nekatuta ez iristeko.',
    },
  },
  hiking: {
    title: {
      en: 'Strength training for hikers',
      es: 'Entrenamiento de fuerza para senderismo',
      eu: 'Mendi-ibilietarako indar-entrenamendua',
    },
    intro: {
      en: 'Get your legs ready for long climbs and, above all, for the way down, with a two-day plan for the gym and home.',
      es: 'Prepara las piernas para las subidas largas y, sobre todo, para las bajadas, con un plan de dos días para el gimnasio y casa.',
      eu: 'Prestatu hankak igoera luzeetarako eta, batez ere, jaitsieretarako, gimnasiorako eta etxerako bi eguneko plan batekin.',
    },
    why: {
      en: 'Going down is what leaves your legs sore: the thighs brake every step. Muscles that have already done that kind of work suffer less the next time. We know of no study that tried a strength program with hikers, so this is what we can say.',
      es: 'Lo que deja las piernas doloridas es la bajada: los muslos frenan cada paso. Un músculo que ya ha hecho ese trabajo sufre menos la siguiente vez. No conocemos ningún estudio que haya probado un programa de fuerza con senderistas, así que hasta ahí podemos decir.',
      eu: 'Jaitsierak uzten ditu hankak minduta: izterrek urrats bakoitza balaztatzen dute. Lan hori lehendik egin duen giharrak gutxiago sufritzen du hurrengoan. Ez dugu ezagutzen mendizaleekin indar-programa bat probatu duen ikerketarik; beraz, horraino esan dezakegu.',
    },
    train: {
      en: 'Slow step-downs, lunges, calves, carrying weight, and balance for uneven ground.',
      es: 'Bajadas lentas de un escalón, zancadas, gemelos, caminar con peso y equilibrio para los terrenos irregulares.',
      eu: 'Maila batetik poliki jaistea, luzaketak, bikiak, pisuarekin ibiltzea eta oreka, lur irregularretarako.',
    },
    when: {
      en: 'Start six to eight weeks before a big hike and keep walking on other days. Leave the last days before it without strength.',
      es: 'Empieza entre seis y ocho semanas antes de una ruta grande y sigue caminando otros días. Deja los últimos días previos sin fuerza.',
      eu: 'Hasi ibilaldi handi bat baino sei edo zortzi aste lehenago, eta jarraitu beste egunetan oinez. Utzi haren aurreko azken egunak indar-lanik gabe.',
    },
  },
  football: {
    title: {
      en: 'Strength training for football',
      es: 'Entrenamiento de fuerza para fútbol',
      eu: 'Futbolerako indar-entrenamendua',
    },
    intro: {
      en: 'Stronger legs to sprint, stop and change direction, with a two-day plan that fits around your matches.',
      es: 'Piernas más fuertes para esprintar, frenar y cambiar de dirección, con un plan de dos días que encaja con tus partidos.',
      eu: 'Hanka indartsuagoak esprintatzeko, gelditzeko eta norabidez aldatzeko, partidekin bat datorren bi eguneko plan batekin.',
    },
    why: {
      en: 'Hamstrings and inner thighs work hard in sprints, kicks and turns. In studies, teams that trained them all season had fewer problems there. No routine can promise you that, and ours use easier exercises than those studies.',
      es: 'Los isquiotibiales y los aductores trabajan mucho en esprints, golpeos y giros. En los estudios, los equipos que los entrenaron toda la temporada tuvieron menos problemas en esas zonas. Ninguna rutina puede prometértelo, y las nuestras usan ejercicios más fáciles que los de esos estudios.',
      eu: 'Iskiotibialek eta aduktoreek lan handia egiten dute esprintetan, jaurtiketetan eta biraketetan. Ikerketetan, denboraldi osoan landu zituzten taldeek arazo gutxiago izan zituzten hor. Errutina batek ere ezin dizu hori agindu, eta gureek ikerketa haietakoak baino ariketa errazagoak dituzte.',
    },
    train: {
      en: 'Hamstrings, inner thighs, strength on one leg, calves, and a few landings held still.',
      es: 'Isquiotibiales, aductores, fuerza a una pierna, gemelos y unos pocos aterrizajes sin moverte al caer.',
      eu: 'Iskiotibialak, aduktoreak, hanka bakarreko indarra, bikiak eta lurreratze gutxi batzuk, erortzean geldi geratuz.',
    },
    when: {
      en: 'Start some weeks before the season. Once it begins, train on days without a match and not the day before one. With two matches in a week, one strength day is enough.',
      es: 'Empieza unas semanas antes de la temporada. Después, entrena en días sin partido y nunca el día antes. Con dos partidos en una semana, basta un día de fuerza.',
      eu: 'Hasi denboraldia baino aste batzuk lehenago. Gero, entrenatu partidarik gabeko egunetan, eta inoiz ez partida baten aurrekoan. Astean bi partida badituzu, nahikoa da indar-egun bat.',
    },
  },
  basketball: {
    title: {
      en: 'Strength training for basketball',
      es: 'Entrenamiento de fuerza para baloncesto',
      eu: 'Saskibaloirako indar-entrenamendua',
    },
    intro: {
      en: 'Stronger legs to jump, land and hold your place on the court, at the gym or at home between games.',
      es: 'Piernas más fuertes para saltar, aterrizar y aguantar tu sitio en la pista, en el gimnasio o en casa entre partidos.',
      eu: 'Hanka indartsuagoak jauzi egiteko, lurreratzeko eta pistan zure lekuari eusteko, gimnasioan edo etxean, partiden artean.',
    },
    why: {
      en: 'Jump training improved speed, strength and balance in studies with players, and balance work went with fewer ankle sprains. You already jump a lot when you play, so strength adds what the games do not.',
      es: 'Entrenar saltos mejoró la velocidad, la fuerza y el equilibrio en estudios con jugadores, y con el trabajo de equilibrio hubo menos esguinces de tobillo. Jugando ya saltas mucho, así que la fuerza aporta lo que no dan los partidos.',
      eu: 'Jauziak entrenatzeak abiadura, indarra eta oreka hobetu zituen jokalariekin egindako ikerketetan, eta oreka-lanarekin orkatilako bihurritu gutxiago izan ziren. Jokatzean jauzi asko egiten duzu jada; beraz, indarrak partidek ematen ez dutena gehitzen du.',
    },
    train: {
      en: 'Squats, strength on one leg, calves, balance, and a few jumps where you hold the landing.',
      es: 'Sentadillas, fuerza a una pierna, gemelos, equilibrio y unos pocos saltos en los que aguantas el aterrizaje.',
      eu: 'Squatak, hanka bakarreko indarra, bikiak, oreka eta jauzi gutxi batzuk, lurreratzeari eutsiz.',
    },
    when: {
      en: 'On days without a game, and not the day before one. Leave the jumps out in a week with a lot of play.',
      es: 'En días sin partido, y nunca el día antes. Deja fuera los saltos en las semanas en que juegas mucho.',
      eu: 'Partidarik gabeko egunetan, eta inoiz ez partida baten aurrekoan. Utzi jauziak egin gabe asko jokatzen duzun asteetan.',
    },
  },
  climbing: {
    title: {
      en: 'Strength training for climbers',
      es: 'Entrenamiento de fuerza para escalada',
      eu: 'Eskaladarako indar-entrenamendua',
    },
    intro: {
      en: 'Train what the wall leaves out, such as pushing, legs and shoulders, and get stronger on the bar.',
      es: 'Entrena lo que la pared no trabaja, como el empuje, las piernas y los hombros, y gana fuerza en la barra.',
      eu: 'Landu hormak lantzen ez duena, hala nola bultzada, hankak eta sorbaldak, eta indartu barran.',
    },
    why: {
      en: 'Climbers who added strength training improved more in climbing tests than those who only climbed, in the few studies there are. Climbing is mostly pulling, and coaches advise pushing and shoulder work to balance it.',
      es: 'En los pocos estudios que hay, quienes añadieron fuerza mejoraron más en pruebas de escalada que quienes solo escalaban. Escalar es sobre todo tirar, y los entrenadores aconsejan empujes y trabajo de hombros para compensarlo.',
      eu: 'Dauden ikerketa apurretan, indarra gehitu zuten eskalatzaileek gehiago hobetu zuten eskalada-probetan, eskalatu besterik egin ez zutenek baino. Eskalatzea tira egitea da batez ere, eta entrenatzaileek bultzadak eta sorbalda-lana gomendatzen dituzte hori orekatzeko.',
    },
    train: {
      en: 'Some hard pulling, presses, shoulders, legs and trunk. Fingers are not here: hanging from small holds needs its own plan and rest.',
      es: 'Algo de tracción exigente, presses, hombros, piernas y tronco. Los dedos no están aquí: colgarse de regletas necesita su propio plan y su descanso.',
      eu: 'Tiraketa gogor batzuk, pressak, sorbaldak, hankak eta enborra. Hatzak ez daude hemen: heldule txikietatik zintzilikatzeak bere plana eta atsedena behar ditu.',
    },
    when: {
      en: 'On days without climbing, or after an easy climb. Not the day before a hard one.',
      es: 'En días sin escalada, o después de una sesión suave. Nunca el día antes de una dura.',
      eu: 'Eskaladarik gabeko egunetan, edo saio arin baten ondoren. Inoiz ez saio gogor baten aurreko egunean.',
    },
  },
  skiing: {
    title: {
      en: 'Training for skiing and snowboarding',
      es: 'Entrenamiento para esquí y snowboard',
      eu: 'Eskirako eta snowboarderako entrenamendua',
    },
    intro: {
      en: 'Strong legs for the first day on the snow, and short routines to keep them strong during the season.',
      es: 'Piernas fuertes para el primer día de nieve, y rutinas cortas para mantenerlas así durante la temporada.',
      eu: 'Hanka indartsuak elurreko lehen egunerako, eta errutina laburrak denboraldian horrela mantentzeko.',
    },
    why: {
      en: 'Your thighs work mostly as brakes, turn after turn, and few other activities ask that of them. After four hours on the slopes, fit skiers had weaker legs even the next day. Getting used to that effort before the trip is the point.',
      es: 'Los muslos trabajan sobre todo frenando, giro tras giro, y pocas actividades más les piden eso. Tras cuatro horas en las pistas, esquiadores en forma tenían menos fuerza en las piernas incluso al día siguiente. Se trata de acostumbrarse a ese esfuerzo antes del viaje.',
      eu: 'Izterrek balazta-lana egiten dute batez ere, biraz bira, eta beste jarduera gutxik eskatzen diete hori. Pistetan lau ordu eman ondoren, sasoian zeuden eskiatzaileek hanketan indar gutxiago zuten hurrengo egunean ere. Helburua bidaiaren aurretik ahalegin horretara ohitzea da.',
    },
    train: {
      en: 'Squats lowered slowly, sideways work, leg endurance, balance, hamstrings and trunk.',
      es: 'Sentadillas bajando despacio, trabajo lateral, resistencia de piernas, equilibrio, isquiotibiales y tronco.',
      eu: 'Squatak poliki jaitsiz, alboetarako lana, hanken erresistentzia, oreka, iskiotibialak eta enborra.',
    },
    when: {
      en: 'Start six to eight weeks before the snow. During the season, once a week with your usual loads is enough to keep your strength, but not the day before or after skiing.',
      es: 'Empieza entre seis y ocho semanas antes de la nieve. En temporada, una vez por semana con tus cargas habituales basta para mantener la fuerza, pero no el día antes ni el día después de esquiar.',
      eu: 'Hasi elurra baino sei edo zortzi aste lehenago. Denboraldian, astean behin ohiko kargekin egitea nahikoa da indarrari eusteko, baina ez eskiatu aurreko edo ondorengo egunean.',
    },
  },
  surfing: {
    title: {
      en: 'Training for surfing',
      es: 'Entrenamiento para surf',
      eu: 'Surferako entrenamendua',
    },
    intro: {
      en: 'Paddle for longer and get to your feet with more strength, with plans for surfers and for your first waves.',
      es: 'Rema durante más tiempo y ponte de pie con más fuerza, con planes para surfistas y para tus primeras olas.',
      eu: 'Egin arraun denbora gehiagoz eta zutitu indar gehiagorekin, surflarientzako eta lehen olatuetarako planekin.',
    },
    why: {
      en: 'In one small study, five weeks of heavy pull-ups and dips made surfers paddle faster over a longer distance. Those who were already very strong may gain less.',
      es: 'En un estudio pequeño, cinco semanas de dominadas y fondos con carga alta hicieron que los surfistas remaran más rápido en una distancia larga. Quien ya tiene mucha fuerza puede ganar menos.',
      eu: 'Ikerketa txiki batean, bost astez karga handiko dominadak eta dipak eginda, surflariek azkarrago egin zuten arraun distantzia luzean. Lehendik oso indartsu daudenek gutxiago irabaz dezakete.',
    },
    train: {
      en: 'Pulling for the paddle, pushing for the pop-up, shoulders, trunk, legs and balance, plus endurance for long sessions.',
      es: 'Tracción para la remada, empuje para ponerte de pie, hombros, tronco, piernas y equilibrio, además de resistencia para los baños largos.',
      eu: 'Tiraketak arraunerako, bultzadak zutitzeko, sorbaldak, enborra, hankak eta oreka, eta erresistentzia saio luzeetarako.',
    },
    when: {
      en: 'On days without waves, and only once in weeks with a lot of surfing. It does not replace being able to swim comfortably.',
      es: 'En días sin olas, y solo una vez en las semanas de mucho surf. No sustituye a saber nadar con soltura.',
      eu: 'Olaturik gabeko egunetan, eta behin bakarrik surf asko egiten duzun asteetan. Ez du ordezten igeri eroso egiten jakitea.',
    },
  },
  'padel-and-tennis': {
    title: {
      en: 'Strength training for padel and tennis',
      es: 'Entrenamiento de fuerza para pádel y tenis',
      eu: 'Padelerako eta tenisarako indar-entrenamendua',
    },
    intro: {
      en: 'Stronger side steps, turns and shoulders for the court, with a two-day plan for the gym and home.',
      es: 'Más fuerza en los pasos laterales, los giros y los hombros, con un plan de dos días para el gimnasio y casa.',
      eu: 'Indar gehiago alboko urratsetan, biraketetan eta sorbaldetan, gimnasiorako eta etxerako bi eguneko plan batekin.',
    },
    why: {
      en: 'In tennis, strength training made serves a little faster, and trunk work alone did not. Padel has very few studies, but it asks for much the same: moving sideways, turning and hitting overhead.',
      es: 'En tenis, entrenar la fuerza hizo los saques un poco más rápidos, y trabajar solo el tronco no. En pádel hay muy pocos estudios, pero pide casi lo mismo: moverse de lado, girar y golpear por encima de la cabeza.',
      eu: 'Tenisean, indarra entrenatzeak sakeak pixka bat azkartu zituen; enborra bakarrik lantzeak, ez. Padelean oso ikerketa gutxi dago, baina ia gauza bera eskatzen du: albora mugitzea, biratzea eta buru gainetik jotzea.',
    },
    train: {
      en: 'Legs first, with sideways work. Then rotation, shoulders, and calves or forearms, on both sides and not only the one that holds the racket.',
      es: 'Primero las piernas, con trabajo lateral. Después rotación, hombros y gemelos o antebrazos, en los dos lados y no solo en el de la pala o la raqueta.',
      eu: 'Lehenik hankak, alboetarako lanarekin. Gero biraketa, sorbaldak eta bikiak edo besaurreak, bi aldeetan, ez bakarrik palarena edo erraketarena.',
    },
    when: {
      en: 'On days without a match, and not the day before one. In a week with many matches, one strength day is enough.',
      es: 'En días sin partido, y nunca el día antes. En una semana con muchos partidos, basta un día de fuerza.',
      eu: 'Partidarik gabeko egunetan, eta inoiz ez partida baten aurrekoan. Partida asko dituzun astean, nahikoa da indar-egun bat.',
    },
  },
}

export type SportPage = SportPageText & {
  id: SportPageId
  sports: readonly SportId[]
  plans: LibraryPlan[]
  /** Those written only for the sport first, then those that it shares with others. */
  routines: DefaultRoutine[]
}

export function sportPageById(id: string | undefined): SportPage | undefined {
  const pageId = sportPageIds.find((item) => item === id)
  if (!pageId) return undefined

  const sports: readonly SportId[] = pageId === 'padel-and-tennis' ? ['padel', 'tennis'] : [pageId]
  const isForSport = (ids: readonly SportId[]) => ids.some((sport) => sports.includes(sport))
  const routines = defaultRoutines.filter((routine) => isForSport(routine.sports))
  const isOwn = (routine: DefaultRoutine) => routine.sports.every((sport) => sports.includes(sport))
  return {
    ...sportPageTexts[pageId],
    id: pageId,
    sports,
    plans: libraryPlans.filter(
      (plan) => libraryPlanGroup(plan) === 'sport' && isForSport(libraryPlanSports(plan)),
    ),
    routines: [...routines.filter(isOwn), ...routines.filter((routine) => !isOwn(routine))],
  }
}

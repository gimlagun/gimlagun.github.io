import type { SportHub, SportLink } from './model'

const atTheGym = { en: 'At the gym', es: 'En el gimnasio', eu: 'Gimnasioan' }
const withoutEquipment = { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' }

const strengthAtHome: SportLink = {
  to: 'routine',
  id: 'runner-strength-home',
  when: withoutEquipment,
}

/** The facts and how sure they are come from "Running" in `docs/routine-criteria.md`. */
export const runningHub: SportHub = {
  stages: [
    {
      id: 'starting',
      label: {
        en: 'I am starting, or coming back',
        es: 'Empiezo, o vuelvo tras un parón',
        eu: 'Hasten ari naiz, edo itzultzen',
      },
      advice: {
        en: 'Walk and run in turns, and add minutes little by little. Two short strength days at home get your legs used to the work.',
        es: 'Alterna caminar y correr, y añade minutos poco a poco. Dos días cortos de fuerza en casa acostumbran las piernas al trabajo.',
        eu: 'Txandakatu ibiltzea eta korrika egitea, eta gehitu minutuak pixkanaka. Etxeko bi indar-egun laburrek hankak lanera ohitzen dituzte.',
      },
      links: [{ to: 'plan', id: 'start-running' }],
    },
    {
      id: 'regular',
      label: {
        en: 'I run every week',
        es: 'Corro todas las semanas',
        eu: 'Astero egiten dut korrika',
      },
      advice: {
        en: 'With no race near, this is the time to get stronger. If you already have your runs, add two strength days. If you want the whole week made, take the plan with both.',
        es: 'Sin una carrera cerca, es el momento de ganar fuerza. Si ya tienes tus salidas, añade dos días de fuerza. Si quieres la semana entera hecha, elige el plan con las dos cosas.',
        eu: 'Lasterketarik hurbil ez duzula, indartzeko unea da. Zure korrika-saioak badituzu, gehitu bi indar-egun. Aste osoa prest nahi baduzu, aukeratu biak dituen plana.',
      },
      links: [
        {
          to: 'plan',
          id: 'runner-strength',
          when: { en: 'Strength only', es: 'Solo fuerza', eu: 'Indarra bakarrik' },
        },
        {
          to: 'plan',
          id: 'run-and-strength',
          when: { en: 'Runs and strength', es: 'Carrera y fuerza', eu: 'Korrika eta indarra' },
        },
      ],
    },
    {
      id: 'busy',
      label: {
        en: 'I am running a lot these weeks',
        es: 'Estas semanas corro mucho',
        eu: 'Aste hauetan asko ari naiz korrika',
      },
      advice: {
        en: 'One strength day a week keeps what you have, if you do not make it lighter. Do fewer sets, with the same weight.',
        es: 'Un día de fuerza por semana mantiene lo que tienes, si no lo haces más ligero. Haz menos series, con el mismo peso.',
        eu: 'Astean indar-egun batek duzunari eusten dio, arinagoa egiten ez baduzu. Egin serie gutxiago, pisu berarekin.',
      },
      links: [
        { to: 'routine', id: 'runner-strength-a', when: atTheGym },
        {
          to: 'routine',
          id: 'runner-strength-express',
          when: { en: 'In 20 minutes', es: 'En 20 minutos', eu: '20 minututan' },
        },
      ],
    },
    {
      id: 'race',
      label: {
        en: 'I have a race in a week or two',
        es: 'Tengo una carrera en una o dos semanas',
        eu: 'Lasterketa bat dut astebete edo bi barru',
      },
      advice: {
        en: 'Nothing new now: unfamiliar exercises leave you sore. Do one short session that you already know, and leave the last days before the race without strength.',
        es: 'Ahora, nada nuevo: los ejercicios que no conoces dejan agujetas. Haz una sesión corta que ya conozcas y no hagas fuerza los últimos días antes de la carrera.',
        eu: 'Orain, ezer berririk ez: ezagutzen ez dituzun ariketek giharretako mina uzten dute. Egin lehendik ezagutzen duzun saio labur bat, eta utzi lasterketaren aurreko azken egunak indar-lanik gabe.',
      },
      links: [{ to: 'routine', id: 'runner-strength-express' }],
    },
  ],
  qualitiesTitle: {
    en: 'What running asks for',
    es: 'Qué te pide correr',
    eu: 'Zer eskatzen duen korrika egiteak',
  },
  qualities: [
    {
      name: {
        en: 'Strong legs, one at a time',
        es: 'Piernas fuertes, de una en una',
        eu: 'Hanka indartsuak, banan-banan',
      },
      why: {
        en: 'Every stride lands on one leg and pushes off from it. In studies, runners who added heavy strength work used less energy at the same pace and did better in tests of performance. Light weights did not show the same.',
        es: 'En cada zancada caes sobre una pierna y te impulsas con ella. En los estudios, quienes añadieron fuerza con cargas altas gastaban menos energía al mismo ritmo y rindieron más en las pruebas. Con cargas ligeras no se vio lo mismo.',
        eu: 'Urrats bakoitza hanka baten gainean erortzen da, eta hanka horrekin bultzatzen duzu. Ikerketetan, karga handiekin indarra landu zuten korrikalariek energia gutxiago erabili zuten erritmo berean, eta hobeto aritu ziren probetan. Karga arinekin ez zen gauza bera ikusi.',
      },
      dose: {
        en: 'Once or twice a week. Two or three leg exercises, 3 sets of 5 to 8, with a weight that leaves you one or two repetitions to spare. Then 2 or 3 sets of calf raises on each leg. Learn the movements with light weights first.',
        es: 'Una o dos veces por semana. Dos o tres ejercicios de pierna, 3 series de 5 a 8, con un peso que te deje una o dos repeticiones de margen. Después, 2 o 3 series de gemelos con cada pierna. Aprende antes los movimientos con poco peso.',
        eu: 'Astean behin edo bitan. Hankako bizpahiru ariketa, 5-8 errepikapeneko 3 serie, errepikapen bat edo bi gehiago egiteko moduan uzten zaituen pisu batekin. Gero, bikietarako 2 edo 3 serie hanka bakoitzarekin. Ikasi lehenago mugimenduak pisu gutxirekin.',
      },
      exerciseIds: ['goblet-squat', 'single-leg-romanian-deadlift', 'single-leg-calf-raise'],
      links: [
        {
          to: 'routine',
          id: 'runner-strength-a',
          when: { en: 'With dumbbells', es: 'Con mancuernas', eu: 'Mankuernekin' },
        },
        {
          to: 'routine',
          id: 'lower-strength',
          when: { en: 'With a barbell', es: 'Con barra', eu: 'Barrarekin' },
        },
        strengthAtHome,
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'Many trials in runners, from moderately to highly trained. Most used heavier weights than our routines, and we do not know how much of this you get at home without weights.',
        es: 'Muchos ensayos con corredores, de nivel medio a muy alto. La mayoría usó pesos mayores que los de nuestras rutinas, y no sabemos cuánto de esto se consigue en casa sin pesas.',
        eu: 'Korrikalariekin egindako saiakuntza asko, maila ertainetik oso altura. Gehienek gure errutinek baino pisu handiagoak erabili zituzten, eta ez dakigu etxean pisurik gabe horren zenbat lortzen den.',
      },
    },
    {
      name: {
        en: 'Hips and trunk that hold you',
        es: 'Cadera y tronco que te sostienen',
        eu: 'Eusten zaituzten aldakak eta enborra',
      },
      why: {
        en: 'On each landing, the hip and trunk keep your body from dropping to one side. In a study of 325 new runners, those who trained them with a physiotherapist before running had about a third fewer leg injuries than those who stretched.',
        es: 'En cada apoyo, la cadera y el tronco evitan que el cuerpo caiga hacia un lado. En un estudio con 325 personas que empezaban a correr, quienes los entrenaron con un fisioterapeuta antes de correr tuvieron cerca de un tercio menos de lesiones en las piernas que quienes estiraban.',
        eu: 'Oina jartzen duzun bakoitzean, aldakak eta enborrak gorputza albo batera erortzea saihesten dute. Korrikan hasiberriak ziren 325 pertsonarekin egindako ikerketa batean, korrika egin aurretik fisioterapeuta batekin horiek landu zituztenek hankako lesioen heren bat gutxiago inguru izan zuten, luzaketak egin zituztenek baino.',
      },
      dose: {
        en: 'Two or three times a week, 10 minutes: one exercise for the side of the hip, one bridge and one plank, 2 sets each. They fit before an easy run or at the end of your strength day.',
        es: 'Dos o tres veces por semana, 10 minutos: un ejercicio para el lateral de la cadera, un puente y una plancha, 2 series de cada uno. Caben antes de un rodaje suave o al final del día de fuerza.',
        eu: 'Astean bi edo hiru aldiz, 10 minutu: ariketa bat aldakaren alboetarako, zubi bat eta ohola bat, bakoitzetik 2 serie. Korrikaldi lasai baten aurretik edo indar-egunaren amaieran sartzen dira.',
      },
      exerciseIds: ['clamshell', 'single-leg-glute-bridge', 'side-plank'],
      links: [
        {
          to: 'routine',
          id: 'runner-strength-home',
          when: { en: 'With leg strength', es: 'Con fuerza de piernas', eu: 'Hanken indarrarekin' },
        },
        {
          to: 'routine',
          id: 'core-basics',
          when: { en: 'Trunk only', es: 'Solo tronco', eu: 'Enborra bakarrik' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'One good trial in new runners, with a physiotherapist. Programs that people follow on their own have given mixed results, so this is no promise.',
        es: 'Un buen ensayo con personas que empezaban a correr, con fisioterapeuta. Los programas que cada cual sigue por su cuenta han dado resultados dispares, así que no es una promesa.',
        eu: 'Saiakuntza on bat korrikan hasiberriekin, fisioterapeuta batekin. Bakoitzak bere kabuz egiten dituen programek askotariko emaitzak eman dituzte; beraz, ez da promesa bat.',
      },
    },
    {
      name: {
        en: 'Spring in your ankles',
        es: 'Tobillos con rebote',
        eu: 'Errebotea orkatiletan',
      },
      why: {
        en: 'This is the power that running uses: calves and tendons store energy on landing and give it back. A few small jumps train it, and short sprints uphill are another way.',
        es: 'Es la potencia que usas al correr: los gemelos y los tendones guardan energía al caer y la devuelven. Unos pocos saltos pequeños la entrenan, y los sprints cortos cuesta arriba son otra forma.',
        eu: 'Korrika egitean erabiltzen duzun potentzia da: bikiek eta tendoiek energia gordetzen dute lurreratzean, eta itzuli egiten dute. Jauzi txiki gutxi batzuek lantzen dute, eta aldapan gorako esprint laburrak beste modu bat dira.',
      },
      dose: {
        en: 'After the warm-up, 2 sets of 15 small jumps. Twice a week at most, with two days between, and never when your calf or Achilles tendon hurts. If you are new to running, wait until you have run for a few weeks without pain. The sprints count as a hard run.',
        es: 'Tras el calentamiento, 2 series de 15 saltos pequeños. Dos veces por semana como mucho, con dos días entre medias, y nunca si te duele el gemelo o el tendón de Aquiles. Si acabas de empezar a correr, espera a llevar unas semanas corriendo sin dolor. Los sprints cuentan como una carrera dura.',
        eu: 'Berotzearen ondoren, 15 jauzi txikiko 2 serie. Astean bitan gehienez, tartean bi egun utzita, eta inoiz ez bikiak edo Akilesen tendoiak min ematen badizu. Korrikan hasi berria bazara, itxaron aste batzuk minik gabe korrika egin arte. Esprintak saio gogortzat hartu.',
      },
      exerciseIds: ['pogo-jump', 'a-skip', 'hill-sprint'],
      links: [
        {
          to: 'routine',
          id: 'runner-strength-a',
          when: {
            en: 'A few jumps, then strength',
            es: 'Unos pocos saltos y fuerza',
            eu: 'Jauzi gutxi batzuk, eta indarra',
          },
        },
        {
          to: 'routine',
          id: 'jump-and-land',
          when: { en: 'Learn to jump', es: 'Aprender a saltar', eu: 'Jauzi egiten ikasteko' },
        },
        {
          to: 'routine',
          id: 'hill-sprints',
          when: { en: 'Uphill', es: 'Cuesta arriba', eu: 'Aldapan gora' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'In small trials with people who run for fun, jumps lowered the energy they used at some paces. Faster races were not clearly seen. Our dose is smaller than the ones studied.',
        es: 'En ensayos pequeños con gente que corre por afición, los saltos redujeron la energía que gastaba a algunos ritmos. No se vio con claridad que corriera más rápido. Nuestra cantidad es menor que las estudiadas.',
        eu: 'Zaletasunez korrika egiten dutenekin egindako saiakuntza txikietan, jauziek erritmo batzuetan erabiltzen zuten energia murriztu zuten. Ez zen argi ikusi azkarrago egiten zutenik. Gure kopurua aztertutakoak baino txikiagoa da.',
      },
    },
    {
      name: {
        en: 'Many easy runs, a few hard ones',
        es: 'Mucho rodaje suave y poca carrera dura',
        eu: 'Korrika lasai asko, gogor gutxi',
      },
      why: {
        en: 'Running already trains your endurance. What you can choose is the mix. Easy runs let you add time without wearing you out, and a hard one now and then teaches you to hold a faster pace.',
        es: 'Correr ya entrena tu resistencia. Lo que puedes elegir es la mezcla. Los rodajes suaves te dejan sumar tiempo sin agotarte, y una dura de vez en cuando te enseña a aguantar un ritmo más rápido.',
        eu: 'Korrika egiteak berak lantzen du erresistentzia. Nahasketa da aukera dezakezuna. Korrikaldi lasaiek denbora gehitzen uzten dizute nekatuegi amaitu gabe, eta noizean behin saio gogor bat egiteak erritmo azkarragoari eusten irakasten dizu.',
      },
      dose: {
        en: 'Most runs at a pace at which you can talk. One harder run a week once you run easily for half an hour. Make your long run only a little longer than the longest of the last month.',
        es: 'La mayoría, a un ritmo al que puedas hablar. Una carrera más dura por semana cuando ya corras media hora con facilidad. Que la tirada larga sea solo un poco más larga que la mayor del último mes.',
        eu: 'Gehienak, hitz egiteko moduko erritmoan. Saio gogorrago bat astean, ordu erdiz erraz korrika egiten duzunean. Korrikaldi luzea azken hilabeteko luzeena baino pixka bat luzeagoa izan dadila, ez gehiago.',
      },
      exerciseIds: ['running', 'running-intervals'],
      links: [
        {
          to: 'routine',
          id: 'walk-run',
          when: { en: 'To start', es: 'Para empezar', eu: 'Hasteko' },
        },
        {
          to: 'routine',
          id: 'easy-run',
          when: { en: 'Easy', es: 'Suave', eu: 'Lasaia' },
        },
        {
          to: 'routine',
          id: 'tempo-run',
          when: { en: 'Harder', es: 'Más intensa', eu: 'Gogorragoa' },
        },
        {
          to: 'routine',
          id: 'run-intervals',
          when: { en: 'Hardest', es: 'La más dura', eu: 'Gogorrena' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'In people who run for fun, mostly easy training and harder training both made a 10 km faster, with no clear difference between them. In 5205 runners, a run much longer than usual went with more injuries. One hard run a week is our choice.',
        es: 'En gente que corre por afición, entrenar casi todo suave y entrenar más fuerte mejoraron los 10 km, sin una diferencia clara. En 5205 corredores, una carrera mucho más larga de lo habitual se asoció a más lesiones. Lo de una carrera dura por semana lo hemos elegido nosotros.',
        eu: 'Zaletasunez korrika egiten dutenengan, ia dena lasai entrenatzeak eta gogorrago entrenatzeak 10 km-ko denbora hobetu zuten, alde argirik gabe. 5205 korrikalarirengan, ohikoa baino askoz luzeagoa zen saio batekin lesio gehiago izan ziren. Astean saio gogor bat egitea guk aukeratu dugu.',
      },
    },
    {
      name: {
        en: 'Sure and agile feet',
        es: 'Pies seguros y ágiles',
        eu: 'Oin seguruak eta arinak',
      },
      why: {
        en: 'Running goes in a straight line, so it hardly trains you to step sideways, brake or save a bad step. On trails you need it in every run. On the road it is a small extra.',
        es: 'Al correr vas en línea recta, así que apenas te entrenas para pisar de lado, frenar o salvar un mal paso. En el monte lo necesitas en cada salida. En asfalto es un pequeño extra.',
        eu: 'Korrika zuzen egiten da; beraz, ia ez zaitu prestatzen albora urratsa emateko, balaztatzeko edo urrats txar bat zuzentzeko. Mendian irteera guztietan behar duzu. Asfaltoan osagarri txiki bat da.',
      },
      dose: {
        en: 'Five minutes, twice a week, after the warm-up: 2 sets of 30 seconds on each leg, near something to hold, and 3 bouts of 15 seconds of quick side steps.',
        es: 'Cinco minutos, dos veces por semana, tras el calentamiento: 2 series de 30 segundos con cada pierna, cerca de algo a lo que agarrarte, y 3 tandas de 15 segundos de pasos laterales rápidos.',
        eu: 'Bost minutu, astean bitan, berotzearen ondoren: 30 segundoko 2 serie hanka bakoitzarekin, heltzeko zerbait gertu duzula, eta alboko urrats azkarren 15 segundoko 3 txanda.',
      },
      exerciseIds: ['single-leg-balance', 'single-leg-reach', 'lateral-shuffle'],
      links: [
        {
          to: 'routine',
          id: 'balance-basics',
          when: { en: 'Balance', es: 'Equilibrio', eu: 'Oreka' },
        },
        {
          to: 'routine',
          id: 'all-sports-strength',
          when: {
            en: 'With strength in every direction, at the gym',
            es: 'Con fuerza en todas las direcciones, en el gimnasio',
            eu: 'Norabide guztietako indarrarekin, gimnasioan',
          },
        },
      ],
      certainty: 'others',
      certaintyNote: {
        en: 'In other sports, balance work went with fewer ankle sprains. In runners we found no trial showing that balance or agility makes you faster or avoids injuries. The dose is our choice.',
        es: 'En otros deportes, el trabajo de equilibrio se asoció a menos esguinces de tobillo. En corredores no hemos encontrado ningún ensayo que muestre que el equilibrio o la agilidad te hagan más rápido o eviten lesiones. La cantidad la hemos elegido nosotros.',
        eu: 'Beste kirol batzuetan, oreka-lanarekin orkatilako bihurritu gutxiago izan ziren. Korrikalariekin ez dugu aurkitu orekak edo arintasunak azkartzen zaituela edo lesioak saihesten dituela erakusten duen saiakuntzarik. Kopurua guk aukeratu dugu.',
      },
    },
  ],
  mobility: {
    en: 'You need enough to run comfortably, not to do the splits. Before running, move your ankles and hips for a few minutes. Leave long stretches for afterwards or for a rest day, if you like them: in studies, stretching just before did not clearly change the energy that running takes.',
    es: 'Necesitas la suficiente para correr con comodidad, no para hacer el spagat. Antes de correr, mueve tobillos y caderas unos minutos. Deja los estiramientos largos para después o para un día de descanso, si te gustan: en los estudios, estirar justo antes no cambió con claridad la energía que gastas al correr.',
    eu: 'Eroso korrika egiteko adina behar duzu, ez hankak guztiz zabaltzeko adina. Korrika egin aurretik, mugitu orkatilak eta aldakak minutu batzuez. Utzi luzaketa luzeak ondorengorako edo atseden-egun baterako, gustatzen bazaizkizu: ikerketetan, justu aurretik luzatzeak ez zuen argi aldatu korrikak eskatzen duen energia.',
  },
  mobilityTraining: {
    exerciseIds: ['ankle-rock', 'leg-swings', 'hip-flexor-stretch'],
    links: [
      {
        to: 'routine',
        id: 'mobility-reset',
        when: { en: 'For a rest day', es: 'Para un día de descanso', eu: 'Atseden-egun baterako' },
      },
      {
        to: 'routine',
        id: 'full-body-stretch',
        when: { en: 'Long stretches', es: 'Estiramientos largos', eu: 'Luzaketa luzeak' },
      },
    ],
  },
  variantsTitle: {
    en: 'For your way of running',
    es: 'Según tu forma de correr',
    eu: 'Zure korrika egiteko moduaren arabera',
  },
  variants: [
    {
      name: {
        en: 'Your first months',
        es: 'Tus primeros meses',
        eu: 'Zure lehen hilabeteak',
      },
      text: {
        en: 'Your breath improves sooner than your tendons and bones get used to the impacts. Keep the walking breaks for as long as you need, and start with hips, trunk and legs without weights. Jumps can wait.',
        es: 'El fondo se gana antes de que los tendones y los huesos se acostumbren a los impactos. Mantén los tramos caminando todo el tiempo que necesites, y empieza por cadera, tronco y piernas sin pesas. Los saltos pueden esperar.',
        eu: 'Erresistentzia azkar hobetzen da; tendoiek eta hezurrek denbora gehiago behar dute kolpeetara ohitzeko. Eutsi oinezko tarteei behar duzun denbora guztian, eta hasi aldakatik, enborretik eta hanketatik, pisurik gabe. Jauziek itxaron dezakete.',
      },
    },
    {
      name: { en: 'Trails and mountains', es: 'Monte y senderos', eu: 'Mendia eta bidezidorrak' },
      text: {
        en: 'Going down, your thighs brake at every step. Add step-downs and lunges, lowering for about three seconds, some weeks before your first long descent. Balance and side steps matter more here: in very long races, the ankle is what gets hurt most.',
        es: 'Al bajar, los muslos frenan en cada paso. Añade bajadas del cajón y zancadas, bajando en unos tres segundos, algunas semanas antes de tu primera bajada larga. El equilibrio y los pasos laterales importan más aquí: en las carreras muy largas, el tobillo es lo que más se lesiona.',
        eu: 'Jaistean, izterrek urrats bakoitzean balaztatzen dute. Gehitu kutxatik jaitsierak eta aurrerapausoak, hiru bat segundotan jaitsiz, zure lehen jaitsiera luzea baino aste batzuk lehenago. Orekak eta alboko urratsek garrantzi handiagoa dute hemen: oso lasterketa luzeetan, orkatila da gehien lesionatzen dena.',
      },
    },
    {
      name: {
        en: 'Half marathon and longer',
        es: 'Media maratón y más',
        eu: 'Maratoi erdia eta luzeagoak',
      },
      text: {
        en: 'In 28 well-trained men, 10 weeks of heavy strength and jumps helped them keep their economy and hold a fast pace for longer after 90 minutes of running. Build strength before the weeks with most running, and then keep it with one day a week.',
        es: 'En 28 hombres bien entrenados, 10 semanas de fuerza con cargas altas y saltos les ayudaron a no gastar más energía y a aguantar más un ritmo rápido tras 90 minutos corriendo. Gana fuerza antes de las semanas con más carrera, y después mantenla con un día por semana.',
        eu: 'Ondo entrenatutako 28 gizonengan, karga handiko indarra eta jauziak 10 astez lantzeak lagundu zuen 90 minutuz korrika egin ondoren energia gehiago ez gastatzen eta erritmo azkar bati denbora gehiagoz eusten. Indartu korrika gehien egingo duzun asteen aurretik, eta gero eutsi astean egun batekin.',
      },
    },
    {
      name: { en: 'From about 50', es: 'A partir de los 50', eu: '50 urtetik aurrera' },
      text: {
        en: 'In a survey, older runners had more injuries of the calf, Achilles tendon and back of the thigh than younger ones. Keep those exercises all year and take longer to add jumps or distance. The trials that we found in older runners had people of about 45, so after 50 this is our reasoning.',
        es: 'En una encuesta, los corredores mayores tenían más lesiones de gemelo, tendón de Aquiles e isquiotibiales que los jóvenes. Mantén esos ejercicios todo el año y tómate más tiempo para añadir saltos o distancia. Los ensayos que hemos encontrado con corredores veteranos eran con personas de unos 45 años, así que a partir de los 50 esto es razonamiento nuestro.',
        eu: 'Inkesta batean, korrikalari zaharragoek lesio gehiago zituzten bikietan, Akilesen tendoian eta iskiotibialetan gazteagoek baino. Eutsi ariketa horiei urte osoan, eta hartu denbora gehiago jauziak edo distantzia gehitzeko. Korrikalari beteranoekin aurkitu ditugun saiakuntzetan 45 urte inguruko pertsonak zeuden; beraz, 50etik aurrera hau gure arrazoiketa da.',
      },
    },
  ],
  sportDay: {
    en: 'Hard or long run',
    es: 'Carrera dura o larga',
    eu: 'Korrika gogorra edo luzea',
  },
  cardioDay: { en: 'Easy run', es: 'Rodaje suave', eu: 'Korrika lasaia' },
  weeks: [
    {
      name: {
        en: 'If you are starting',
        es: 'Si estás empezando',
        eu: 'Hasten ari bazara',
      },
      days: ['cardio', 'rest', 'strength', 'rest', 'cardio', 'strength', 'rest'],
    },
    {
      name: {
        en: 'To get stronger, with two runs',
        es: 'Para ganar fuerza, con dos carreras',
        eu: 'Indartzeko, korrikako bi saiorekin',
      },
      days: ['sport', 'rest', 'strength', 'cardio', 'rest', 'strength', 'rest'],
    },
    {
      name: {
        en: 'With four runs',
        es: 'Con cuatro carreras',
        eu: 'Korrikako lau saiorekin',
      },
      days: ['sport', 'cardio', 'strength', 'rest', 'sport', 'cardio', 'rest'],
    },
  ],
  questions: [
    {
      question: {
        en: 'Can I run and do strength on the same day?',
        es: '¿Puedo correr y hacer fuerza el mismo día?',
        eu: 'Egun berean korrika eta indarra egin ditzaket?',
      },
      answer: {
        en: 'Yes, and with many runs it helps: coaches put both on a hard day, so that easy days stay easy. Run first, and leave some hours before the strength work if you can. For a day or more after it, your legs may feel heavy in a fast run.',
        es: 'Sí, y si corres muchos días ayuda: los entrenadores juntan las dos cosas en un día duro, para que los suaves sigan siendo suaves. Corre primero y deja unas horas antes de la fuerza, si puedes. Durante un día o más puedes notar las piernas pesadas si corres rápido.',
        eu: 'Bai, eta egun askotan korrika egiten baduzu, lagungarria da: entrenatzaileek egun gogor batean jartzen dituzte biak, egun lasaiak lasai izan daitezen. Egin korrika lehenengo, eta utzi ordu batzuk indarraren aurretik, ahal baduzu. Egun batez edo gehiagoz hankak astun sentitu ditzakezu azkar korrika egitean.',
      },
    },
    {
      question: {
        en: 'Will strength make me heavier and slower?',
        es: '¿La fuerza me hará más pesado y más lento?',
        eu: 'Indarrak astunago eta motelago egingo nau?',
      },
      answer: {
        en: 'It is not what the studies show. With heavy weights and few repetitions, runners did better in tests of performance, and in two small trials that measured it their body weight or composition did not change.',
        es: 'No es lo que muestran los estudios. Con pesos altos y pocas repeticiones, los corredores rindieron más en las pruebas, y en dos ensayos pequeños que lo midieron no cambió su peso o su composición corporal.',
        eu: 'Ikerketek ez dute hori erakusten. Pisu handiekin eta errepikapen gutxirekin, korrikalariak hobeto aritu ziren probetan, eta hori neurtu zuten bi saiakuntza txikitan ez zen aldatu haien pisua edo gorputz-osaera.',
      },
    },
    {
      question: {
        en: 'Do I need to train my upper body?',
        es: '¿Tengo que entrenar el tren superior?',
        eu: 'Gorputzaren goialdea ere landu behar dut?',
      },
      answer: {
        en: 'For your running, little depends on it. For your health, yes: the general advice is to work all the main muscles two days a week, and running leaves out your back, chest and arms. One push and one pull on each strength day are enough to start.',
        es: 'Para correr, influye poco. Para tu salud, sí: el consejo general es trabajar todos los músculos principales dos días por semana, y correr deja fuera espalda, pecho y brazos. Para empezar bastan un empuje y un tirón en cada día de fuerza.',
        eu: 'Korrika egiteko, gutxi dago horren mende. Osasunerako, bai: aholku orokorra gihar nagusi guztiak astean bi egunetan lantzea da, eta korrikak bizkarra, bularra eta besoak kanpoan uzten ditu. Hasteko, nahikoa dira bultzada bat eta tiraketa bat indar-egun bakoitzean.',
      },
      links: [
        {
          to: 'routine',
          id: 'full-body-a',
          when: { en: 'At the gym', es: 'En el gimnasio', eu: 'Gimnasioan' },
        },
        {
          to: 'routine',
          id: 'bodyweight-basics',
          when: { en: 'At home', es: 'En casa', eu: 'Etxean' },
        },
      ],
    },
    {
      question: {
        en: 'How do I warm up before a run?',
        es: '¿Cómo caliento antes de correr?',
        eu: 'Nola berotu behar dut korrika egin aurretik?',
      },
      answer: {
        en: 'Before an easy run, start slowly and that is enough. Before a hard one, run easily for ten minutes, swing your legs, do some skips, and finish with three or four short runs that get faster.',
        es: 'Antes de un rodaje suave, basta con empezar despacio. Antes de una carrera dura, corre suave diez minutos, balancea las piernas, haz algo de skipping y termina con tres o cuatro carreras cortas cada vez más rápidas.',
        eu: 'Korrikaldi lasai baten aurretik, nahikoa da poliki hastea. Saio gogor baten aurretik, egin hamar minutuz korrika lasai, kulunkatu hankak, egin skipping pixka bat, eta amaitu gero eta azkarragoak diren hiru edo lau lasterraldi laburrekin.',
      },
    },
    {
      question: {
        en: 'Should I train my feet?',
        es: '¿Debo entrenar los pies?',
        eu: 'Oinak landu behar ditut?',
      },
      answer: {
        en: 'The studies disagree. In one with 118 runners, eight weeks of foot exercises and then more at home went with fewer injuries over a year. In another with new runners, ankle and foot work did not lower them, and there were more sudden injuries. Calf raises and balance on one leg are a calm way to begin.',
        es: 'Los estudios no coinciden. En uno con 118 corredores, ocho semanas de ejercicios de pies y después más en casa se asociaron a menos lesiones durante un año. En otro, con gente que empezaba, trabajar tobillo y pie no las redujo, y hubo más lesiones repentinas. Las elevaciones de talón y el equilibrio a una pierna son una forma tranquila de empezar.',
        eu: 'Ikerketak ez datoz bat. 118 korrikalarirekin egindako batean, zortzi astez oinetako ariketak egin eta gero etxean jarraitzearekin lesio gutxiago izan ziren urtebetean. Beste batean, hasiberriekin, orkatila eta oina lantzeak ez zituen murriztu, eta bat-bateko lesio gehiago izan ziren. Orpo-igoerak eta hanka baten gaineko oreka hasteko modu lasaia dira.',
      },
    },
    {
      question: {
        en: 'Will this stop me from getting hurt?',
        es: '¿Esto evitará que me lesione?',
        eu: 'Honek lesioak saihestuko dizkit?',
      },
      answer: {
        en: 'We cannot promise it. Over nine trials, exercise did not clearly lower running injuries, except when somebody supervised it. How fast you add distance counts too. If a pain changes the way you run or lasts more than a week or two, run less and see a physiotherapist.',
        es: 'No podemos prometerlo. En el conjunto de nueve ensayos, el ejercicio no redujo con claridad las lesiones al correr, salvo cuando alguien lo supervisaba. También cuenta lo rápido que añades distancia. Si un dolor cambia tu forma de correr o dura más de una o dos semanas, corre menos y consulta a un fisioterapeuta.',
        eu: 'Ezin dugu hori agindu. Bederatzi saiakuntza batera hartuta, ariketak ez zituen argi murriztu korrikako lesioak, norbaitek gainbegiratzen zuenean izan ezik. Distantzia zein azkar gehitzen duzun ere kontuan hartzekoa da. Min batek korrika egiteko modua aldatzen badizu edo aste bat edo bi baino gehiago irauten badu, egin korrika gutxiago eta joan fisioterapeuta batengana.',
      },
    },
  ],
  known: [
    {
      text: {
        en: 'In runners from moderately to highly trained, heavy strength work, alone or mixed with other kinds, improved running economy and performance. Medium loads did not improve economy.',
        es: 'En corredores de nivel medio a muy alto, la fuerza con cargas altas, sola o combinada con otros métodos, mejoró la economía de carrera y el rendimiento. Las cargas medias no mejoraron la economía.',
        eu: 'Maila ertainetik oso altura bitarteko korrikalariengan, karga handiko indarrak, bakarrik edo beste metodo batzuekin nahasita, korrikaren ekonomia eta errendimendua hobetu zituen. Karga ertainek ez zuten ekonomia hobetu.',
      },
      sources: [1, 2],
    },
    {
      text: {
        en: 'In 41 women who run for fun, 30 minutes of strength a week were enough to last longer in a treadmill test, even with a little less running. Their economy did not change.',
        es: 'En 41 mujeres que corren por afición, 30 minutos de fuerza por semana bastaron para aguantar más en una prueba en cinta, incluso corriendo algo menos. Su economía de carrera no cambió.',
        eu: 'Zaletasunez korrika egiten duten 41 emakumerengan, astean 30 minutu indar nahikoa izan ziren zintako proba batean gehiago irauteko, baita korrika pixka bat gutxiago eginda ere. Haien ekonomia ez zen aldatu.',
      },
      sources: [3],
    },
    {
      text: {
        en: 'In 20 middle-aged people who run for fun, jumps and weights lowered the energy used by 2% in both cases. Neither made their 5 km faster.',
        es: 'En 20 personas de mediana edad que corren por afición, los saltos y las pesas redujeron un 2% la energía gastada en ambos casos. Ninguno mejoró su tiempo en 5 km.',
        eu: 'Zaletasunez korrika egiten duten adin ertaineko 20 pertsonarengan, jauziek eta pisuek % 2 murriztu zuten erabilitako energia, bi kasuetan. Batek ere ez zuen 5 km-ko denbora hobetu.',
      },
      sources: [4],
    },
    {
      text: {
        en: 'Five minutes of small jumps a day for six weeks lowered the energy used at 12 and 14 km/h, but not at 10, in 34 amateur runners. It is more than we advise.',
        es: 'Cinco minutos diarios de saltos pequeños durante seis semanas redujeron la energía gastada a 12 y 14 km/h, pero no a 10, en 34 corredores aficionados. Es más de lo que aconsejamos.',
        eu: 'Sei astez egunean bost minutu jauzi txiki egiteak erabilitako energia murriztu zuen 12 eta 14 km/h-ko abiaduran, baina ez 10ekoan, 34 korrikalari amateurrengan. Guk gomendatzen duguna baino gehiago da.',
      },
      sources: [5],
    },
    {
      text: {
        en: 'In 16 marathon runners of about 44, heavy strength work improved economy and light work did not. Only six people did the heavy work, and their weight did not change.',
        es: 'En 16 corredores de maratón de unos 44 años, la fuerza con cargas altas mejoró la economía y la ligera no. Solo seis hicieron la de cargas altas, y su peso no cambió.',
        eu: '44 urte inguruko 16 maratoi-korrikalarirengan, karga handiko indarrak ekonomia hobetu zuen, eta arinak ez. Sei pertsonak baino ez zuten egin karga handikoa, eta haien pisua ez zen aldatu.',
      },
      sources: [6],
    },
    {
      text: {
        en: 'In 28 well-trained men, strength and jumps improved economy at the end of a 90-minute run, and how long they held a fast pace after it.',
        es: 'En 28 hombres bien entrenados, la fuerza y los saltos mejoraron la economía al final de una carrera de 90 minutos, y el tiempo que aguantaban después a un ritmo rápido.',
        eu: 'Ondo entrenatutako 28 gizonengan, indarrak eta jauziek ekonomia hobetu zuten 90 minutuko korrikaldi baten amaieran, eta baita ondoren erritmo azkar bati eusteko denbora ere.',
      },
      sources: [7],
    },
    {
      text: {
        en: 'Over nine trials with 1904 runners, exercise programs did not clearly lower injuries. Those with supervision did. Seven of the nine were of low quality.',
        es: 'En nueve ensayos con 1904 corredores, los programas de ejercicios no redujeron con claridad las lesiones. Los supervisados sí. Siete de los nueve eran de baja calidad.',
        eu: '1904 korrikalarirekin egindako bederatzi saiakuntzatan, ariketa-programek ez zituzten lesioak argi murriztu. Gainbegiratutakoek bai. Bederatzietatik zazpi kalitate baxukoak ziren.',
      },
      sources: [8],
    },
    {
      text: {
        en: 'In 325 new runners, hip and trunk work with a physiotherapist lowered the risk of a leg injury by about a third. Ankle and foot work did not.',
        es: 'En 325 personas que empezaban a correr, el trabajo de cadera y tronco con fisioterapeuta redujo cerca de un tercio el riesgo de lesión en las piernas. El de tobillo y pie, no.',
        eu: 'Korrikan hasiberriak ziren 325 pertsonarengan, aldaka eta enborra fisioterapeuta batekin lantzeak heren bat inguru murriztu zuen hanketan lesionatzeko arriskua. Orkatila eta oina lantzeak, ez.',
      },
      sources: [9],
    },
    {
      text: {
        en: 'On their own, people got opposite results: an online program for 264 runners went with about half the injuries, but 10 minutes three times a week did nothing for 720 first-time marathon runners.',
        es: 'Por su cuenta, los resultados fueron opuestos: un programa en línea para 264 corredores se asoció a cerca de la mitad de lesiones, pero 10 minutos tres veces por semana no cambiaron nada en 720 personas que preparaban su primera maratón.',
        eu: 'Nork bere kabuz eginda, emaitzak kontrakoak izan ziren: 264 korrikalarirentzako online programa batekin lesioen erdiak inguru izan ziren, baina astean hiru aldiz 10 minutuk ez zuten ezer aldatu lehen maratoia prestatzen ari ziren 720 pertsonarengan.',
      },
      sources: [10, 11],
    },
    {
      text: {
        en: 'Foot exercises went with fewer injuries over a year in 118 runners.',
        es: 'Los ejercicios de pies se asociaron a menos lesiones durante un año en 118 corredores.',
        eu: 'Oinetako ariketekin lesio gutxiago izan ziren urtebetean 118 korrikalarirengan.',
      },
      sources: [12],
    },
    {
      text: {
        en: 'Four weeks of walking and hopping before starting to run did not change injuries in 432 new runners. Neither did strength at home, with or without balance, in a smaller trial with 129.',
        es: 'Cuatro semanas de caminar y dar saltos antes de empezar a correr no cambiaron las lesiones en 432 principiantes. Tampoco la fuerza en casa, con o sin equilibrio, en un ensayo menor con 129.',
        eu: 'Korrikan hasi aurretik lau astez ibiltzeak eta jauziak egiteak ez zituen lesioak aldatu 432 hasiberrirengan. Etxeko indarrak ere ez, orekarekin edo gabe, 129 pertsonarekin egindako saiakuntza txikiago batean.',
      },
      sources: [13, 14],
    },
    {
      text: {
        en: 'In studies of runners, the knee, ankle and lower leg got hurt most. In ultramarathons, the ankle came first.',
        es: 'En los estudios con corredores, lo que más se lesionaba eran la rodilla, el tobillo y la parte baja de la pierna. En las ultramaratones, primero el tobillo.',
        eu: 'Korrikalariekin egindako ikerketetan, belauna, orkatila eta hankaren behealdea ziren gehien lesionatzen zirenak. Ultramaratoietan, orkatila lehenengo.',
      },
      sources: [15],
    },
    {
      text: {
        en: 'In a survey, older runners had more injuries of the calf, Achilles tendon and back of the thigh, and younger ones more of the knee and leg.',
        es: 'En una encuesta, los corredores mayores tenían más lesiones de gemelo, tendón de Aquiles e isquiotibiales, y los jóvenes más de rodilla y pierna.',
        eu: 'Inkesta batean, korrikalari zaharragoek lesio gehiago zituzten bikietan, Akilesen tendoian eta iskiotibialetan, eta gazteagoek belaunean eta hankan.',
      },
      sources: [16],
    },
    {
      text: {
        en: 'In 5205 runners, a run over 10% longer than the longest of the last 30 days went with more injuries.',
        es: 'En 5205 corredores, una carrera más de un 10% más larga que la mayor de los últimos 30 días se asoció a más lesiones.',
        eu: '5205 korrikalarirengan, azken 30 egunetako luzeena baino % 10 baino gehiago luzeagoa zen saio batekin lesio gehiago izan ziren.',
      },
      sources: [17],
    },
    {
      text: {
        en: 'In people who run for fun, ten weeks of mostly easy training improved a 10 km by 5%, and harder training by 3.6%. The difference could be chance.',
        es: 'En gente que corre por afición, diez semanas de entrenamiento sobre todo suave mejoraron el tiempo en 10 km un 5%, y uno más fuerte un 3,6%. La diferencia pudo ser azar.',
        eu: 'Zaletasunez korrika egiten dutenengan, hamar astez batez ere lasai entrenatzeak % 5 hobetu zuen 10 km-ko denbora, eta gogorrago entrenatzeak % 3,6. Aldea kasualitatea izan zitekeen.',
      },
      sources: [18],
    },
    {
      text: {
        en: 'Stretching before running did not clearly change running economy, in 15 small studies with 181 people.',
        es: 'Estirar antes de correr no cambió con claridad la economía de carrera, en 15 estudios pequeños con 181 personas.',
        eu: 'Korrika egin aurretik luzatzeak ez zuen argi aldatu korrikaren ekonomia, 181 pertsonarekin egindako 15 ikerketa txikitan.',
      },
      sources: [19],
    },
    {
      text: {
        en: 'After a strength session, runners were sore and weaker, and every run felt harder. An easy pace suffered little, and efforts to exhaustion did.',
        es: 'Tras una sesión de fuerza, los corredores tenían agujetas y menos fuerza, y correr les costaba más. El ritmo suave apenas se resentía, y los esfuerzos hasta el agotamiento sí.',
        eu: 'Indar-saio baten ondoren, korrikalariek giharretako mina eta indar gutxiago zuten, eta korrika egitea gogorragoa egiten zitzaien. Erritmo lasaiak ia ez zuen kalterik izan, baina nekatu arteko ahaleginek bai.',
      },
      sources: [20],
    },
    {
      text: {
        en: 'One session a week kept strength for up to 32 weeks, when the weights did not drop. It was not tested in runners in particular.',
        es: 'Una sesión por semana mantuvo la fuerza hasta 32 semanas, siempre que no se bajaran los pesos. No se probó en corredores en particular.',
        eu: 'Astean saio batek 32 astera arte eutsi zion indarrari, pisuak jaitsi gabe. Ez zen bereziki korrikalariekin probatu.',
      },
      sources: [21],
    },
    {
      text: {
        en: 'In other sports, balance work went with fewer ankle sprains. Nobody has tested our routines.',
        es: 'En otros deportes, el trabajo de equilibrio se asoció a menos esguinces de tobillo. Nadie ha probado nuestras rutinas.',
        eu: 'Beste kirol batzuetan, oreka-lanarekin orkatilako bihurritu gutxiago izan ziren. Inork ez ditu gure errutinak probatu.',
      },
      sources: [22],
    },
  ],
  sources: [
    {
      name: 'Llanos-Lagos et al., 2024 (1)',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11052887/',
    },
    {
      name: 'Llanos-Lagos et al., 2024 (2)',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11258194/',
    },
    { name: 'Štohanzl et al., 2018', url: 'https://doi.org/10.23736/S0022-4707.17.07124-9' },
    { name: 'Eihara et al., 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11621386/' },
    { name: 'Engeroff et al., 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10011548/' },
    { name: 'Piacentini et al., 2013', url: 'https://doi.org/10.1519/JSC.0b013e3182794485' },
    { name: 'Zanini et al., 2025', url: 'https://doi.org/10.1249/MSS.0000000000003685' },
    { name: 'Wu et al., 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11127851/' },
    { name: 'Leppänen et al., 2024', url: 'https://doi.org/10.1136/bjsports-2023-107926' },
    { name: 'Naderi et al., 2026', url: 'https://doi.org/10.1080/15438627.2025.2558950' },
    { name: 'Toresdahl et al., 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6931177/' },
    { name: 'Taddei et al., 2020', url: 'https://doi.org/10.1177/0363546520969205' },
    { name: 'Bredeweg et al., 2012', url: 'https://doi.org/10.1136/bjsports-2012-091397' },
    { name: 'Baltich et al., 2017', url: 'https://doi.org/10.1111/sms.12743' },
    { name: 'Kakouris et al., 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8500811/' },
    { name: 'McKean et al., 2006', url: 'https://doi.org/10.1097/00042752-200603000-00011' },
    {
      name: 'Schuster Brandt Frandsen et al., 2025',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110/',
    },
    { name: 'Muñoz et al., 2014', url: 'https://doi.org/10.1123/ijspp.2012-0350' },
    { name: 'Warneke et al., 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12122984/' },
    {
      name: 'de Carvalho e Silva et al., 2022',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9385928/',
    },
    { name: 'Spiering et al., 2021', url: 'https://doi.org/10.1519/JSC.0000000000003964' },
    { name: 'de Vasconcelos et al., 2018', url: 'https://doi.org/10.1177/0269215518788683' },
  ],
}

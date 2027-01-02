import type { SportHub } from './model'

/** The facts and how sure they are come from "Preparing for skiing" in `docs/routine-criteria.md`. */
export const skiingHub: SportHub = {
  stages: [
    {
      id: 'before',
      label: {
        en: 'The snow is weeks away',
        es: 'Faltan semanas para la nieve',
        eu: 'Asteak falta dira elurrerako',
      },
      advice: {
        en: 'Six to eight weeks give you time to build up. Strength and leg endurance take turns.',
        es: 'Con seis u ocho semanas tienes tiempo de ir poco a poco. La fuerza y la resistencia de piernas se alternan.',
        eu: 'Sei edo zortzi astek pixkanaka indartzeko denbora ematen dizute. Indarra eta hanken erresistentzia txandakatu egiten dira.',
      },
      links: [
        {
          to: 'plan',
          id: 'ski-preseason',
          when: {
            en: 'If you already train',
            es: 'Si ya entrenas',
            eu: 'Lehendik entrenatzen baduzu',
          },
        },
        {
          to: 'plan',
          id: 'first-ski-preseason',
          when: {
            en: 'If you are new to training',
            es: 'Si empiezas a entrenar',
            eu: 'Entrenatzen hasiberria bazara',
          },
        },
        {
          to: 'plan',
          id: 'ski-touring',
          when: {
            en: 'If you climb on your skis',
            es: 'Si subes con los esquís puestos',
            eu: 'Eskiekin gora igotzen bazara',
          },
        },
      ],
    },
    {
      id: 'soon',
      label: {
        en: 'I go in a week or two',
        es: 'Voy en una o dos semanas',
        eu: 'Astebete edo bi barru noa',
      },
      advice: {
        en: 'It is late to build much. Get used to the movements, stop well short of your limit, and arrive rested.',
        es: 'Ya es tarde para ganar mucho. Acostúmbrate a los movimientos, quédate lejos de tu límite y llega con las piernas descansadas.',
        eu: 'Berandu da asko indartzeko. Ohitu mugimenduetara, gelditu zure mugatik urrun, eta iritsi atsedenduta.',
      },
      links: [{ to: 'routine', id: 'ski-season-strength-home' }],
    },
    {
      id: 'season',
      label: { en: 'I am already skiing', es: 'Ya estoy esquiando', eu: 'Eskiatzen ari naiz jada' },
      advice: {
        en: 'One short session a week keeps your strength, if you do not lower the weights.',
        es: 'Una sesión corta por semana mantiene tu fuerza, si no bajas los pesos.',
        eu: 'Astean saio labur batek indarrari eusten dio, pisuak jaisten ez badituzu.',
      },
      links: [
        {
          to: 'routine',
          id: 'ski-season-strength',
          when: { en: 'With dumbbells', es: 'Con mancuernas', eu: 'Mankuernekin' },
        },
        {
          to: 'routine',
          id: 'ski-season-strength-gym',
          when: { en: 'With a barbell', es: 'Con barra', eu: 'Barrarekin' },
        },
        {
          to: 'routine',
          id: 'ski-season-strength-home',
          when: { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' },
        },
      ],
    },
    {
      id: 'after',
      label: {
        en: 'The season is over',
        es: 'La temporada ha terminado',
        eu: 'Denboraldia amaitu da',
      },
      advice: {
        en: 'The best time to get stronger: there is no snow to save your legs for. Choose strength as your goal, and come back to the ski plan in the autumn.',
        es: 'El mejor momento para ganar fuerza: no hay nieve para la que reservar las piernas. Elige la fuerza como objetivo y vuelve al plan de esquí en otoño.',
        eu: 'Indartzeko unerik onena: elurrik ez dagoenez, ez duzu hankak gorde beharrik. Aukeratu indarra helburu gisa, eta itzuli eskiko planera udazkenean.',
      },
      links: [{ to: 'generator' }],
    },
  ],
  qualitiesTitle: {
    en: 'What skiing asks for',
    es: 'Qué te pide el esquí',
    eu: 'Zer eskatzen duen eskiak',
  },
  qualities: [
    {
      name: { en: 'Legs that brake', es: 'Piernas que frenan', eu: 'Balaztatzen duten hankak' },
      why: {
        en: 'Your thighs work mostly as brakes, turn after turn, and few other activities ask that of them. Muscles that have already done that kind of work get less sore the next time.',
        es: 'Los muslos trabajan sobre todo frenando, giro tras giro, y pocas actividades más les piden eso. Un músculo que ya ha hecho ese trabajo tiene menos agujetas la siguiente vez.',
        eu: 'Izterrek balazta-lana egiten dute batez ere, biraz bira, eta beste jarduera gutxik eskatzen diete hori. Lan hori lehendik egin duen giharrak min gutxiago izaten du hurrengoan.',
      },
      dose: {
        en: 'Two or three exercises, 3 sets of about 8, lowering for about three seconds. Include one for the back of the thigh.',
        es: 'Dos o tres ejercicios, 3 series de unas 8 repeticiones, bajando en unos tres segundos. Incluye uno para la parte de atrás del muslo.',
        eu: 'Bizpahiru ariketa, 8 errepikapen inguruko 3 serie, hiru bat segundotan jaitsiz. Sartu bat izterraren atzealderako.',
      },
      exerciseIds: [
        'goblet-squat',
        'air-squat',
        'dumbbell-romanian-deadlift',
        'single-leg-glute-bridge',
      ],
      links: [
        {
          to: 'routine',
          id: 'ski-strength',
          when: { en: 'With dumbbells', es: 'Con mancuernas', eu: 'Mankuernekin' },
        },
        {
          to: 'routine',
          id: 'ski-strength-gym',
          when: { en: 'With a barbell', es: 'Con barra', eu: 'Barrarekin' },
        },
        {
          to: 'routine',
          id: 'ski-strength-home',
          when: { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' },
        },
      ],
      certainty: 'others',
      certaintyNote: {
        en: 'Skiers do end up with weaker legs for a day. That this training helps was seen in other people, not in skiers.',
        es: 'Quien esquía sí acaba con menos fuerza en las piernas durante un día. Que este entrenamiento ayude se ha visto en otras personas, no en esquiadores.',
        eu: 'Eskiatzaileek indar gutxiago izaten dute hanketan egun batez. Entrenamendu honek laguntzen duela beste pertsona batzuetan ikusi da, ez eskiatzaileetan.',
      },
    },
    {
      name: { en: 'Legs that last', es: 'Piernas que aguantan', eu: 'Irauten duten hankak' },
      why: {
        en: 'A long run is an effort that you hold and repeat. Train for that too, so that your legs still answer in the last turns.',
        es: 'Una bajada larga es un esfuerzo que se mantiene y se repite. Entrena también eso, para que las piernas respondan en los últimos giros.',
        eu: 'Jaitsiera luze bat eutsi eta errepikatu egiten den ahalegina da. Landu hori ere, hankek azken biretan erantzun dezaten.',
      },
      dose: {
        en: 'Once a week, on another day than your strength work. Holds of 30 to 60 seconds, or a circuit.',
        es: 'Una vez por semana, en un día distinto al de fuerza. Posturas mantenidas de 30 a 60 segundos, o un circuito.',
        eu: 'Astean behin, indar-egunaz besteko batean. 30-60 segundoko eusteak, edo zirkuitu bat.',
      },
      exerciseIds: ['wall-sit', 'cossack-squat'],
      links: [
        {
          to: 'routine',
          id: 'ski-leg-endurance',
          when: {
            en: 'With jumps',
            es: 'Con saltos',
            eu: 'Jauziekin',
          },
        },
        {
          to: 'routine',
          id: 'ski-strength-home',
          when: {
            en: 'Without jumps, with wall sits',
            es: 'Sin saltos, con sentadilla en la pared',
            eu: 'Jauzirik gabe, hormako squat isometrikoarekin',
          },
        },
      ],
      certainty: 'reasoned',
      certaintyNote: {
        en: 'We found no study that tried it with people who ski for fun.',
        es: 'No hemos encontrado ningún estudio que lo probara con gente que esquía por afición.',
        eu: 'Ez dugu aurkitu zaletasunez eskiatzen dutenekin probatu duen ikerketarik.',
      },
    },
    {
      name: {
        en: 'Balance on one leg',
        es: 'Equilibrio a una pierna',
        eu: 'Oreka hanka bakarrean',
      },
      why: {
        en: 'Your weight moves from side to side on ground that changes. In a study of 117 skiers, those with weaker balance or agility had more injuries.',
        es: 'Tu peso pasa de un lado a otro sobre un terreno que cambia. En un estudio con 117 esquiadores, quienes tenían peor equilibrio o agilidad sufrieron más lesiones.',
        eu: 'Zure pisua alde batetik bestera doa, aldatzen den lurraren gainean. 117 eskiatzaileko ikerketa batean, oreka edo arintasun eskasagoa zutenek lesio gehiago izan zituzten.',
      },
      dose: {
        en: 'One exercise in every session, at the start, near something to hold.',
        es: 'Un ejercicio en cada sesión, al principio y cerca de algo donde agarrarte.',
        eu: 'Ariketa bat saio bakoitzean, hasieran, eta heltzeko zerbait gertu duzula.',
      },
      exerciseIds: ['single-leg-reach', 'single-leg-balance'],
      links: [{ to: 'routine', id: 'balance-basics' }],
      certainty: 'sport',
      certaintyNote: {
        en: 'It is a link, not a proven cause: it does not show that training your balance avoids injuries.',
        es: 'Es una relación, no una causa demostrada: no prueba que entrenar el equilibrio evite lesiones.',
        eu: 'Lotura bat da, ez frogatutako kausa: ez du erakusten oreka lantzeak lesioak saihesten dituenik.',
      },
    },
    {
      name: {
        en: 'Quick from side to side',
        es: 'Rapidez de lado a lado',
        eu: 'Bizkor alde batetik bestera',
      },
      why: {
        en: 'Once your legs are strong and you land quietly, sideways jumps prepare them to push and stop fast. You can leave them out and still prepare well.',
        es: 'Cuando ya tienes fuerza en las piernas y caes sin ruido, los saltos laterales las preparan para empujar y frenar rápido. Puedes dejarlos fuera y prepararte bien igualmente.',
        eu: 'Hankak indartsu dituzunean eta zaratarik gabe lurreratzen zarenean, alboko jauziek azkar bultzatzeko eta gelditzeko prestatzen dituzte. Jauzirik gabe ere ondo presta zaitezke.',
      },
      dose: {
        en: 'A few jumps after the warm-up, twice a week at most and with two days between. Hold each landing for two seconds. Start with the lunge, which has no jump. The plan “Ski preseason” already has its two days of jumps, and once you are skiing you need none.',
        es: 'Unos pocos saltos tras el calentamiento, dos veces por semana como mucho y con dos días entre medias. Aguanta cada caída dos segundos. Empieza por la zancada, que no tiene salto. El plan «Pretemporada de esquí» ya trae sus dos días de saltos, y cuando ya estés esquiando no necesitas ninguno.',
        eu: 'Jauzi gutxi batzuk berotzearen ondoren, astean bitan gehienez eta tartean bi egun utzita. Eutsi lurreratze bakoitzari bi segundoz. Hasi aurrerapausotik, ez baitu jauzirik. «Eski-denboraldi aurrekoa» planak baditu bere bi jauzi-egunak, eta eskiatzen hasita ez duzu bat ere behar.',
      },
      exerciseIds: ['lateral-lunge', 'snap-down', 'skater-jump'],
      links: [{ to: 'routine', id: 'jump-and-land' }],
      certainty: 'reasoned',
      certaintyNote: {
        en: 'Skiing goes from side to side, so we train that way too.',
        es: 'Al esquiar vas de lado a lado, así que entrenamos también así.',
        eu: 'Eskia alde batetik bestera doa, eta horregatik entrenatzen dugu horrela ere.',
      },
    },
    {
      name: {
        en: 'Breath for the whole day',
        es: 'Fondo para todo el día',
        eu: 'Erresistentzia egun osorako',
      },
      why: {
        en: 'On the slopes the legs suffer more than the lungs. So easy cardio comes after strength, unless you get out of breath on the stairs or you climb on your skis.',
        es: 'En las pistas sufren más las piernas que los pulmones. Por eso el cardio suave va después de la fuerza, salvo que te falte el aire en las escaleras o subas con los esquís puestos.',
        eu: 'Pistetan hankek birikek baino gehiago sufritzen dute. Horregatik doa kardio arina indarraren ondoren, eskaileretan arnasarik gabe geratzen ez bazara edo eskiekin gora igotzen ez bazara behintzat.',
      },
      dose: {
        en: '20 to 40 minutes once or twice a week, at a pace at which you can talk.',
        es: 'De 20 a 40 minutos una o dos veces por semana, a un ritmo al que puedas hablar.',
        eu: '20-40 minutu astean behin edo bitan, hitz egiteko moduko erritmoan.',
      },
      exerciseIds: ['incline-walk', 'stair-climbing'],
      links: [{ to: 'routine', id: 'easy-cardio' }],
      certainty: 'sport',
      certaintyNote: {
        en: 'The effort was measured in 21 people on skis. The dose is our choice, and some guides ask for more.',
        es: 'El esfuerzo se midió en 21 personas esquiando. La cantidad la hemos elegido nosotros, y algunas guías piden más.',
        eu: 'Ahalegina eskiatzen ari ziren 21 pertsonatan neurtu zen. Kopurua guk aukeratu dugu, eta gida batzuek gehiago eskatzen dute.',
      },
    },
  ],
  mobility: {
    en: 'A few minutes for ankles and hips in the warm-up. Every routine written for skiing starts with them.',
    es: 'Unos minutos para tobillos y caderas en el calentamiento. Todas las rutinas escritas para el esquí empiezan así.',
    eu: 'Minutu batzuk orkatiletarako eta aldaketarako, berotzean. Eskirako idatzitako errutina guztiak horrela hasten dira.',
  },
  variantsTitle: {
    en: 'For your way of skiing',
    es: 'Según tu forma de esquiar',
    eu: 'Zure eskiatzeko moduaren arabera',
  },
  variants: [
    {
      name: { en: 'Snowboard', es: 'Snowboard', eu: 'Snowboarda' },
      text: {
        en: 'The same plans. You stand sideways, so train both legs the same, and do the lateral lunges to both sides. Research on snowboarding is scarce, and nearly all on competitors.',
        es: 'Los mismos planes. Vas de lado, así que entrena igual las dos piernas y haz las zancadas laterales hacia ambos lados. Hay poca investigación sobre snowboard, y casi toda con gente que compite.',
        eu: 'Plan berberak. Alboz joaten zara; beraz, landu bi hankak berdin, eta egin alboko aurrerapausoak bi aldeetara. Snowboardari buruzko ikerketa gutxi dago, eta ia guztiak lehiatzen direnekin.',
      },
    },
    {
      name: { en: 'Ski touring', es: 'Esquí de travesía', eu: 'Mendiko eskia' },
      text: {
        en: 'You climb for hours before you go down, so endurance counts as much as strength: two easy sessions a week, one of them long and uphill. Keep the strength work: after one day of touring, 50 amateurs had weaker thighs, front and back. The plan “Ski touring preseason” has both.',
        es: 'Subes durante horas antes de bajar, así que la resistencia cuenta tanto como la fuerza: dos sesiones suaves por semana, una de ellas larga y cuesta arriba. Mantén la fuerza: tras un día de travesía, 50 aficionados tenían menos fuerza en los muslos, por delante y por detrás. El plan «Pretemporada de esquí de travesía» tiene las dos cosas.',
        eu: 'Orduak ematen dituzu igotzen jaitsi aurretik; beraz, erresistentziak indarrak beste balio du: bi saio arin astean, bat luzea eta aldapan gora. Eutsi indar-lanari: mendiko eskian egun bat egin ondoren, 50 eskiatzaile amateurrek indar gutxiago zuten izterretan, aurrean eta atzean. «Mendiko eskiaren denboraldi aurrekoa» planak biak ditu.',
      },
    },
    {
      name: { en: 'Cross-country', es: 'Esquí de fondo', eu: 'Iraupen-eskia' },
      text: {
        en: 'This page does not cover it. It asks for much more endurance, and for your arms.',
        es: 'Esta página no lo cubre. Pide mucha más resistencia, y también los brazos.',
        eu: 'Orri honek ez du lantzen. Askoz erresistentzia gehiago eskatzen du, eta besoak ere bai.',
      },
    },
    {
      name: { en: 'From about 60', es: 'A partir de los 60', eu: '60 urtetik aurrera' },
      text: {
        en: 'The same training, with more time to build up. During the season, two short days a week may keep your strength better than one.',
        es: 'El mismo entrenamiento, con más tiempo para progresar. En temporada, dos días cortos por semana pueden mantener tu fuerza mejor que uno.',
        eu: 'Entrenamendu bera, aurrera egiteko denbora gehiagorekin. Denboraldian, astean bi egun laburrek batek baino hobeto eutsi diezaiokete zure indarrari.',
      },
    },
  ],
  sportDay: { en: 'Ski', es: 'Esquí', eu: 'Eskia' },
  weeks: [
    {
      name: { en: 'Before the snow', es: 'Antes de la nieve', eu: 'Elurraren aurretik' },
      days: ['strength', 'rest', 'cardio', 'rest', 'endurance', 'rest', 'rest'],
    },
    {
      name: {
        en: 'When you ski at weekends',
        es: 'Cuando esquías los fines de semana',
        eu: 'Asteburuetan eskiatzen duzunean',
      },
      days: ['sport', 'sport', 'rest', 'strength', 'rest', 'rest', 'rest'],
    },
    {
      name: { en: 'On a ski trip', es: 'En un viaje de esquí', eu: 'Eski-bidaia batean' },
      days: ['sport', 'sport', 'sport', 'sport', 'sport'],
    },
  ],
  questions: [
    {
      question: {
        en: 'When should I start?',
        es: '¿Cuándo empiezo?',
        eu: 'Noiz hasi behar dut?',
      },
      answer: {
        en: 'Six to eight weeks before the snow. With less time, start gently: new exercises leave your legs sore, and you do not want that on the first day.',
        es: 'Entre seis y ocho semanas antes de la nieve. Con menos tiempo, empieza con suavidad: los ejercicios nuevos dejan agujetas, y no las quieres el primer día.',
        eu: 'Elurra baino sei edo zortzi aste lehenago. Denbora gutxiagorekin, hasi lasai: ariketa berriek giharretako mina uzten dute, eta ez duzu hori nahi lehen egunean.',
      },
    },
    {
      question: {
        en: 'Can I prepare without a gym?',
        es: '¿Puedo prepararme sin gimnasio?',
        eu: 'Presta naiteke gimnasiorik gabe?',
      },
      answer: {
        en: 'Yes, and without equipment. Lower slowly and work one leg at a time to make it harder.',
        es: 'Sí, y sin material. Baja despacio y trabaja a una pierna para que cueste más.',
        eu: 'Bai, eta materialik gabe. Jaitsi poliki eta egin lan hanka bakarrean, gogorragoa izan dadin.',
      },
      links: [{ to: 'routine', id: 'ski-strength-home' }],
    },
    {
      question: {
        en: 'Are running or cycling enough?',
        es: '¿Basta con correr o montar en bici?',
        eu: 'Nahikoa da korrika edo bizikletan ibiltzea?',
      },
      answer: {
        en: 'They help you last, but they do not ask your thighs to brake as skiing does. Keep them, and add strength once or twice a week.',
        es: 'Te ayudan a aguantar, pero no piden a los muslos que frenen como al esquiar. Sigue con ello y añade fuerza una o dos veces por semana.',
        eu: 'Irauten laguntzen dizute, baina ez diete izterrei eskian bezala balaztatzeko eskatzen. Jarraitu horiekin, eta gehitu indarra astean behin edo bitan.',
      },
    },
    {
      question: {
        en: 'My legs burn halfway down. What do I train?',
        es: 'Me arden las piernas a mitad de bajada. ¿Qué entreno?',
        eu: 'Hankak erretzen zaizkit jaitsieraren erdian. Zer landu behar dut?',
      },
      answer: {
        en: 'Strength first, then leg endurance. Stopping to rest on the way down is fine too: technique and speed change how hard your legs work.',
        es: 'Primero fuerza y después resistencia de piernas. Parar a descansar durante la bajada también está bien: la técnica y la velocidad cambian cuánto trabajan las piernas.',
        eu: 'Lehenik indarra, eta gero hanken erresistentzia. Jaitsieran atseden hartzeko gelditzea ere ondo dago: teknikak eta abiadurak eragina dute hanken lanean.',
      },
    },
    {
      question: {
        en: 'What if my knees bother me?',
        es: '¿Y si me molestan las rodillas?',
        eu: 'Eta belaunetan eragozpenak baditut?',
      },
      answer: {
        en: 'Start with strength that is kind to your knees, and leave the jumps out. If it hurts when you ski, or after a fall, see a physiotherapist before the trip.',
        es: 'Empieza con ejercicios de fuerza suaves para las rodillas y deja fuera los saltos. Si te duele al esquiar, o después de una caída, consulta a un fisioterapeuta antes del viaje.',
        eu: 'Hasi belaunak zaintzen dituen indar-lanarekin, eta utzi jauziak. Eskiatzean min ematen badizute, edo erori ondoren, joan fisioterapeuta batengana bidaiaren aurretik.',
      },
      links: [{ to: 'routine', id: 'knee-friendly-strength' }],
    },
    {
      question: {
        en: 'Will this stop me from getting hurt?',
        es: '¿Esto evitará que me lesione?',
        eu: 'Honek lesioak saihestuko dizkit?',
      },
      answer: {
        en: 'Nobody can promise that. It gets your body used to the effort. Falls, speed and snow count too.',
        es: 'Nadie puede prometerlo. Acostumbra tu cuerpo al esfuerzo. Las caídas, la velocidad y la nieve también cuentan.',
        eu: 'Inork ezin du hori agindu. Gorputza ahaleginera ohitzen du. Erorikoek, abiadurak eta elurrak ere badute zerikusia.',
      },
    },
  ],
  known: [
    {
      text: {
        en: 'A day after four hours of skiing, 24 fit skiers still had less strength while lowering, in the back of both thighs and the front of the left one.',
        es: 'Un día después de cuatro horas de esquí, 24 esquiadores en forma aún tenían menos fuerza al bajar, en la parte de atrás de los dos muslos y en la de delante del izquierdo.',
        eu: 'Lau orduz eskiatu eta hurrengo egunean, sasoian zeuden 24 eskiatzailek oraindik indar gutxiago zuten jaistean: bi izterren atzealdean eta ezkerrekoaren aurrealdean.',
      },
      sources: [1],
    },
    {
      text: {
        en: 'Weaker balance or agility went with injuries in 117 skiers of 18 to 40.',
        es: 'Un peor equilibrio o agilidad se asoció a más lesiones en 117 esquiadores de 18 a 40 años.',
        eu: 'Oreka edo arintasun eskasagoa lesio gehiagorekin lotuta zegoen 18-40 urteko 117 eskiatzailetan.',
      },
      sources: [2],
    },
    {
      text: {
        en: 'One session a week kept strength for up to 32 weeks, when the weights did not drop. It was not tested in skiers.',
        es: 'Una sesión por semana mantuvo la fuerza hasta 32 semanas, siempre que no se bajaran los pesos. No se probó con esquiadores.',
        eu: 'Astean saio batek 32 astera arte eutsi zion indarrari, pisuak jaitsi gabe. Ez zen eskiatzaileekin probatu.',
      },
      sources: [3],
    },
    {
      text: {
        en: 'Two programs for teenage racers went with fewer injuries than in earlier years. Racers are not people who ski for fun, and the groups were not drawn by lot.',
        es: 'Con dos programas para corredores adolescentes hubo menos lesiones que en años anteriores. Quien compite no es quien esquía por afición, y los grupos no se sortearon.',
        eu: 'Lehiatzen diren nerabeentzako bi programarekin aurreko urteetan baino lesio gutxiago izan ziren. Lehiatzen direnak ez dira zaletasunez eskiatzen dutenak, eta taldeak ez ziren zozketaz egin.',
      },
      sources: [4, 5],
    },
    {
      text: {
        en: 'In 21 people, at least two and a half hours of skiing used the energy of one hour on an exercise bike. But it was harder on the legs than cross-country skiing.',
        es: 'En 21 personas, hicieron falta al menos dos horas y media de esquí para gastar la energía de una hora de bici estática. Pero cargó más las piernas que el esquí de fondo.',
        eu: '21 pertsonatan, gutxienez bi ordu eta erdiko eskia behar izan zen bizikleta estatikoko ordubeteko energia gastatzeko. Baina iraupen-eskia baino gogorragoa izan zen hanketarako.',
      },
      sources: [6],
    },
    {
      text: {
        en: 'After a day of ski touring, 50 amateurs had weaker thighs. It did not add up over five days in a row.',
        es: 'Tras un día de esquí de travesía, 50 aficionados tenían menos fuerza en los muslos. No se fue acumulando en cinco días seguidos.',
        eu: 'Mendiko eskian egun bat egin ondoren, 50 eskiatzaile amateurrek indar gutxiago zuten izterretan. Ez zen metatu jarraian egindako bost egunetan.',
      },
      sources: [7],
    },
    {
      text: {
        en: 'Nobody has tested our routines, nor any like them in adults who ski for fun, as far as we found. For snowboarding we know even less.',
        es: 'Nadie ha probado nuestras rutinas, ni otras parecidas en adultos que esquían por afición, que sepamos. Del snowboard sabemos aún menos.',
        eu: 'Dakigunez, inork ez ditu gure errutinak probatu, ezta antzekorik ere zaletasunez eskiatzen duten helduekin. Snowboardaz are gutxiago dakigu.',
      },
      sources: [8],
    },
  ],
  sources: [
    { name: 'Koller et al., 2015', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5117052/' },
    { name: 'Wang et al., 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9408581/' },
    { name: 'Spiering et al., 2021', url: 'https://doi.org/10.1519/JSC.0000000000003964' },
    { name: 'Schoeb et al., 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8929391/' },
    { name: 'Westin et al., 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7739649/' },
    { name: 'Stöggl et al., 2016', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4763839/' },
    { name: 'Haslinger et al., 2018', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6277900/' },
    { name: 'Vernillo et al., 2018', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6019472/' },
  ],
}

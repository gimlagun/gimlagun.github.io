import type { SportHub } from './model'

/** The facts and how sure they are come from "Padel and tennis" in `docs/routine-criteria.md`. */
export const padelAndTennisHub: SportHub = {
  stages: [
    {
      id: 'starting',
      label: {
        en: 'I am starting, or coming back',
        es: 'Empiezo, o vuelvo tras un parón',
        eu: 'Hasten ari naiz, edo itzultzen',
      },
      advice: {
        en: 'Add matches little by little, and get your legs used to side steps first. One or two short sessions a week at home are enough to begin.',
        es: 'Añade partidos poco a poco y acostumbra antes las piernas a los pasos laterales. Para empezar bastan una o dos sesiones cortas por semana en casa.',
        eu: 'Gehitu partidak pixkanaka, eta ohitu lehenago hankak alboko urratsetara. Hasteko, nahikoa da astean etxeko saio labur bat edo bi egitea.',
      },
      links: [{ to: 'routine', id: 'racket-strength-home' }],
    },
    {
      id: 'weekly',
      label: {
        en: 'I play once or twice a week',
        es: 'Juego una o dos veces por semana',
        eu: 'Astean behin edo bitan jokatzen dut',
      },
      advice: {
        en: 'You have room for two strength days. This is the time to get stronger.',
        es: 'Te caben dos días de fuerza. Es el momento de ganar fuerza.',
        eu: 'Bi indar-egunetarako tokia duzu. Indartzeko unea da.',
      },
      links: [{ to: 'plan', id: 'padel-and-tennis' }],
    },
    {
      id: 'often',
      label: {
        en: 'I play three times or more',
        es: 'Juego tres veces o más',
        eu: 'Hiru aldiz edo gehiago jokatzen dut',
      },
      advice: {
        en: 'One strength day a week keeps what you have, if you do not lower the weights. Put it where you have a free day on each side.',
        es: 'Un día de fuerza por semana mantiene lo que tienes, si no bajas los pesos. Ponlo donde tengas un día libre a cada lado.',
        eu: 'Astean indar-egun batek duzunari eusten dio, pisuak jaisten ez badituzu. Jarri aurreko eta ondorengo egunak libre dituzun egun batean.',
      },
      links: [
        {
          to: 'routine',
          id: 'racket-strength',
          when: { en: 'At the gym', es: 'En el gimnasio', eu: 'Gimnasioan' },
        },
        {
          to: 'routine',
          id: 'racket-strength-home',
          when: { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' },
        },
      ],
    },
    {
      id: 'tournament',
      label: {
        en: 'I have a tournament soon',
        es: 'Tengo un torneo pronto',
        eu: 'Laster txapelketa bat dut',
      },
      advice: {
        en: 'Nothing new now: unfamiliar exercises leave you sore. Do a session you already know, with one set less of each exercise, and leave the last two days before it free of strength.',
        es: 'Ahora, nada nuevo: los ejercicios que no conoces dejan agujetas. Haz una sesión que ya conozcas, con una serie menos de cada ejercicio, y no hagas fuerza los dos últimos días antes del torneo.',
        eu: 'Orain, ezer berririk ez: ezagutzen ez dituzun ariketek giharretako mina uzten dute. Egin lehendik ezagutzen duzun saio bat, ariketa bakoitzean serie bat gutxiagorekin, eta utzi txapelketaren aurreko bi egunak indar-lanik gabe.',
      },
      links: [
        {
          to: 'routine',
          id: 'racket-strength',
          when: { en: 'At the gym', es: 'En el gimnasio', eu: 'Gimnasioan' },
        },
        {
          to: 'routine',
          id: 'racket-strength-home',
          when: { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' },
        },
      ],
    },
  ],
  qualitiesTitle: {
    en: 'What padel and tennis ask for',
    es: 'Qué te piden el pádel y el tenis',
    eu: 'Zer eskatzen duten padelak eta tenisak',
  },
  qualities: [
    {
      name: {
        en: 'Legs that push sideways',
        es: 'Piernas que empujan de lado',
        eu: 'Albora bultzatzen duten hankak',
      },
      why: {
        en: 'You reach the ball, brake and come back, almost always sideways and on one leg. The calves start every step, and in padel they are among the places that get hurt most.',
        es: 'Llegas a la bola, frenas y vuelves, casi siempre de lado y sobre una pierna. Los gemelos inician cada paso, y en pádel son una de las zonas que más se lesionan.',
        eu: 'Pilotara iritsi, balaztatu eta itzuli egiten zara, ia beti albora eta hanka baten gainean. Bikiek hasten dute urrats bakoitza, eta padelean gehien lesionatzen diren guneetako bat dira.',
      },
      dose: {
        en: 'Twice a week, or once if you play a lot. Two or three leg exercises, 2 or 3 sets of about 8, one of them to the side. Then 2 sets of calf raises on each leg.',
        es: 'Dos veces por semana, o una si juegas mucho. Dos o tres ejercicios de pierna, 2 o 3 series de unas 8 repeticiones, uno de ellos lateral. Después, 2 series de gemelos con cada pierna.',
        eu: 'Astean bitan, edo behin asko jokatzen baduzu. Hankako bizpahiru ariketa, 8 errepikapen inguruko 2 edo 3 serie, horietako bat albora. Gero, bikietarako 2 serie hanka bakoitzarekin.',
      },
      exerciseIds: ['lateral-lunge', 'goblet-squat', 'single-leg-calf-raise'],
      links: [
        {
          to: 'routine',
          id: 'racket-strength',
          when: { en: 'At the gym', es: 'En el gimnasio', eu: 'Gimnasioan' },
        },
        {
          to: 'routine',
          id: 'racket-strength-home',
          when: { en: 'Without equipment', es: 'Sin material', eu: 'Materialik gabe' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'In tennis, strength training made players stronger. Most of them were teenagers. We found no studies on whether calf raises protect you on the court.',
        es: 'En tenis, entrenar la fuerza hizo más fuertes a los jugadores. La mayoría eran adolescentes. No hemos encontrado estudios sobre si los ejercicios de gemelo te protegen en la pista.',
        eu: 'Tenisean, indarra entrenatzeak jokalariak indartu zituen. Gehienak nerabeak ziren. Ez dugu aurkitu bikiak lantzeak pistan babesten zaituen aztertzen duen ikerketarik.',
      },
    },
    {
      name: {
        en: 'Turning to hit',
        es: 'Girar para golpear',
        eu: 'Biratu kolpatzeko',
      },
      why: {
        en: 'The force of a stroke starts in your legs and goes through the trunk to the arm. In tennis, strength training made serves a little faster, and trunk work alone did not.',
        es: 'La fuerza de un golpe nace en las piernas y pasa por el tronco hasta el brazo. En tenis, entrenar la fuerza hizo los saques un poco más rápidos, y trabajar solo el tronco no.',
        eu: 'Kolpearen indarra hanketan sortzen da, eta enborretik igarotzen da besora. Tenisean, indarra entrenatzeak sakeak pixka bat azkartu zituen; enborra bakarrik lantzeak, ez.',
      },
      dose: {
        en: 'One fast exercise after the warm-up, 3 sets of 4 throws on each side. Another, slower one at the end. Work both sides, not only your racket side.',
        es: 'Un ejercicio rápido tras el calentamiento, 3 series de 4 lanzamientos por lado. Otro más lento al final. Trabaja los dos lados, no solo el de la pala o la raqueta.',
        eu: 'Ariketa azkar bat berotzearen ondoren, 4 jaurtiketako 3 serie alde bakoitzean. Beste bat, motelagoa, amaieran. Landu bi aldeak, ez bakarrik palarena edo erraketarena.',
      },
      exerciseIds: ['medicine-ball-rotational-throw', 'wood-chop', 'side-plank'],
      links: [
        {
          to: 'routine',
          id: 'racket-strength',
          when: { en: 'With throws', es: 'Con lanzamientos', eu: 'Jaurtiketekin' },
        },
        {
          to: 'routine',
          id: 'racket-strength-home',
          when: {
            en: 'With side planks',
            es: 'Con plancha lateral',
            eu: 'Alboko oholarekin',
          },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'Studied in the tennis serve. In padel there is one trial, with 24 trained men, and no group without training to compare.',
        es: 'Estudiado en el saque de tenis. En pádel hay un ensayo, con 24 hombres entrenados y sin un grupo que no entrenara para comparar.',
        eu: 'Teniseko sakean aztertua. Padelean saiakuntza bat dago, entrenatutako 24 gizonekin, eta entrenatu gabeko talderik gabe konparatzeko.',
      },
    },
    {
      name: {
        en: 'Shoulder and forearm care',
        es: 'Hombros y antebrazos cuidados',
        eu: 'Sorbaldak eta besaurreak zaintzea',
      },
      why: {
        en: 'The elbow is where padel players get hurt most, and the shoulder is not far behind. The arm repeats the same movement hundreds of times, and the muscles that brake it need strength too.',
        es: 'El codo es lo que más se lesiona quien juega al pádel, y el hombro no anda lejos. El brazo repite el mismo gesto cientos de veces, y los músculos que lo frenan también necesitan fuerza.',
        eu: 'Ukondoa da padelean gehien lesionatzen dena, eta sorbalda ez dabil urrun. Besoak ehunka aldiz errepikatzen du mugimendu bera, eta hura balaztatzen duten giharrek ere indarra behar dute.',
      },
      dose: {
        en: 'Two light exercises at the end of each session, 2 sets of 12, slowly. One for the back of the shoulder and one for the forearm. It should not hurt.',
        es: 'Dos ejercicios ligeros al final de cada sesión, 2 series de 12, despacio. Uno para la parte de atrás del hombro y otro para el antebrazo. No debería doler.',
        eu: 'Bi ariketa arin saio bakoitzaren amaieran, 12 errepikapeneko 2 serie, poliki. Bat sorbaldaren atzealderako eta bestea besaurrerako. Ez luke minik eman behar.',
      },
      exerciseIds: ['side-lying-external-rotation', 'y-t-w-raise', 'reverse-wrist-curl'],
      links: [
        {
          to: 'routine',
          id: 'racket-strength',
          when: {
            en: 'Shoulder and forearm',
            es: 'Hombro y antebrazo',
            eu: 'Sorbalda eta besaurrea',
          },
        },
        {
          to: 'routine',
          id: 'shoulders-and-calves-care',
          when: {
            en: 'Shoulder and calves, as an extra',
            es: 'Hombro y gemelos, como extra',
            eu: 'Sorbalda eta bikiak, osagarri gisa',
          },
        },
      ],
      certainty: 'others',
      certaintyNote: {
        en: 'In handball and volleyball, shoulder programs went with about half the injuries, but the evidence is very weak. For the elbow, exercise helps a little once it hurts. We found no trial on avoiding the pain.',
        es: 'En balonmano y voleibol, los programas de hombro se asociaron a cerca de la mitad de lesiones, pero la evidencia es muy débil. En el codo, el ejercicio ayuda un poco cuando ya duele. No hemos encontrado ningún ensayo sobre cómo evitar el dolor.',
        eu: 'Eskubaloian eta boleibolean, sorbaldako programekin lesioen erdiak inguru izan ziren, baina ebidentzia oso ahula da. Ukondoan, ariketak pixka bat laguntzen du mina dagoenean. Ez dugu aurkitu mina saihesteari buruzko saiakuntzarik.',
      },
    },
    {
      name: {
        en: 'Quick feet and good brakes',
        es: 'Pies rápidos y buenos frenos',
        eu: 'Oin azkarrak eta balazta onak',
      },
      why: {
        en: 'Most runs on the court are a few steps long: start, stop, and change direction. In tennis, jumps and trunk work made players more agile, so with the rest of your training a little of this is enough.',
        es: 'Casi todas las carreras en la pista son de pocos pasos: arrancar, frenar y cambiar de dirección. En tenis, los saltos y el trabajo de tronco hicieron más ágiles a los jugadores, así que, con el resto del entrenamiento, basta con un poco de esto.',
        eu: 'Pistako lasterraldi gehienak urrats gutxikoak dira: abiatu, gelditu eta norabidez aldatu. Tenisean, jauziek eta enborreko lanak arinago egin zituzten jokalariak; beraz, gainerako entrenamenduarekin, honetatik pixka bat nahikoa da.',
      },
      dose: {
        en: 'After the warm-up, 3 or 4 bouts of 15 seconds with 45 of rest. Jumps are optional: twice a week at most, with two days between, and not in a week full of matches.',
        es: 'Tras el calentamiento, 3 o 4 tandas de 15 segundos con 45 de descanso. Los saltos son opcionales: dos veces por semana como mucho, con dos días entre medias, y no en una semana llena de partidos.',
        eu: 'Berotzearen ondoren, 15 segundoko 3 edo 4 txanda, 45 segundoko atsedenarekin. Jauziak aukerakoak dira: astean bitan gehienez, tartean bi egun utzita, eta ez partidaz betetako aste batean.',
      },
      exerciseIds: ['lateral-shuffle', 'snap-down', 'skater-jump'],
      links: [
        {
          to: 'routine',
          id: 'racket-strength-home',
          when: { en: 'Without jumps', es: 'Sin saltos', eu: 'Jauzirik gabe' },
        },
        {
          to: 'routine',
          id: 'jump-and-land',
          when: { en: 'With jumps', es: 'Con saltos', eu: 'Jauziekin' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'Seen in tennis, in tests of agility and not in matches, mostly with teenagers. Nobody has tried our dose.',
        es: 'Visto en tenis, en pruebas de agilidad y no en partidos, sobre todo con adolescentes. Nadie ha probado nuestra cantidad.',
        eu: 'Tenisean ikusia, arintasun-probetan eta ez partidetan, batez ere nerabeekin. Inork ez du gure kopurua probatu.',
      },
    },
    {
      name: {
        en: 'Breath for the third set',
        es: 'Fondo para el tercer set',
        eu: 'Erresistentzia hirugarren seterako',
      },
      why: {
        en: 'Playing already trains it: an hour of singles is real cardio. Padel and doubles ask for less. Add some if you play only once a week, or if you lose your breath before your opponents do.',
        es: 'Jugar ya lo entrena: una hora de individuales es cardio de verdad. El pádel y los dobles piden menos. Añade algo si juegas solo una vez por semana o si te falta el aire antes que a tus rivales.',
        eu: 'Jokatzeak berak lantzen du: banakako ordubete benetako kardioa da. Padelak eta bikoteek gutxiago eskatzen dute. Gehitu zerbait astean behin bakarrik jokatzen baduzu, edo aurkariak baino lehenago geratzen bazara arnasarik gabe.',
      },
      dose: {
        en: 'Once a week, on a day without a match. Short hard efforts with easy rests, or half an hour of brisk walking if you are starting.',
        es: 'Una vez por semana, en un día sin partido. Esfuerzos cortos e intensos con descansos suaves, o media hora a paso ligero si estás empezando.',
        eu: 'Astean behin, partidarik gabeko egun batean. Ahalegin labur eta biziak atseden arinekin, edo ordu erdi bizkor oinez, hasten ari bazara.',
      },
      exerciseIds: ['jump-rope', 'shuttle-run'],
      links: [
        {
          to: 'routine',
          id: 'easy-cardio',
          when: { en: 'To start', es: 'Para empezar', eu: 'Hasteko' },
        },
        {
          to: 'routine',
          id: 'easy-intervals',
          when: { en: 'First intervals', es: 'Primeros intervalos', eu: 'Lehen tarteak' },
        },
        {
          to: 'routine',
          id: 'bodyweight-cardio',
          when: { en: 'Harder', es: 'Más intenso', eu: 'Gogorragoa' },
        },
      ],
      certainty: 'sport',
      certaintyNote: {
        en: 'In a study with 31 men who compete at tennis, six weeks of intervals improved endurance. For people who play for fun, the dose is our choice.',
        es: 'En un estudio con 31 hombres que compiten en tenis, seis semanas de intervalos mejoraron la resistencia. Para quien juega por afición, la cantidad la hemos elegido nosotros.',
        eu: 'Tenisean lehiatzen diren 31 gizonekin egindako ikerketa batean, sei asteko kardio-tarteek erresistentzia hobetu zuten. Zaletasunez jokatzen dutenentzat, kopurua guk aukeratu dugu.',
      },
    },
  ],
  mobility: {
    en: 'A few minutes for your upper back and hips, which turn in every stroke. Both routines written for padel and tennis start with them.',
    es: 'Unos minutos para la parte alta de la espalda y las caderas, que giran en cada golpe. Las dos rutinas escritas para pádel y tenis empiezan así.',
    eu: 'Minutu batzuk bizkarraren goialderako eta aldaketarako, kolpe bakoitzean biratzen baitute. Padelerako eta tenisarako idatzitako bi errutinak horrela hasten dira.',
  },
  alsoUseful: [
    'power-basics',
    'functional-lower',
    'shoulders-and-calves-care',
    'easy-intervals',
    'bodyweight-cardio',
  ],
  variantsTitle: {
    en: 'For your way of playing',
    es: 'Según tu forma de jugar',
    eu: 'Zure jokatzeko moduaren arabera',
  },
  variants: [
    {
      name: { en: 'Padel', es: 'Pádel', eu: 'Padela' },
      text: {
        en: 'The ball is in play for longer, with more volleys, smashes and lobs than in tennis. Look after your shoulder, elbow and calves. Nearly everything we know about training comes from tennis.',
        es: 'La bola está más tiempo en juego, con más voleas, remates y globos que en tenis. Cuida el hombro, el codo y los gemelos. Casi todo lo que sabemos sobre cómo entrenar viene del tenis.',
        eu: 'Pilotak denbora gehiago ematen du jokoan, tenisean baino bolea, erremate eta globo gehiagorekin. Zaindu sorbalda, ukondoa eta bikiak. Entrenatzeari buruz dakigun ia guztia tenisetik dator.',
      },
    },
    {
      name: { en: 'Tennis singles', es: 'Tenis individual', eu: 'Banakako tenisa' },
      text: {
        en: 'You run more and your heart works harder than in doubles or padel. Count a match as your hard cardio of the week.',
        es: 'Corres más y el corazón trabaja más que en dobles o en pádel. Cuenta el partido como tu cardio intenso de la semana.',
        eu: 'Gehiago egiten duzu korrika, eta bihotzak bikoteka edo padelean baino lan gehiago egiten du. Hartu partida asteko kardio bizitzat.',
      },
    },
    {
      name: { en: 'Tennis doubles', es: 'Tenis en dobles', eu: 'Bikoteko tenisa' },
      text: {
        en: 'In effort it is closer to padel than to singles, with short sprints and longer pauses. If it is your only exercise, add a day of easy cardio.',
        es: 'Por esfuerzo se parece más al pádel que al individual, con esprints cortos y pausas más largas. Si es tu único ejercicio, añade un día de cardio suave.',
        eu: 'Ahaleginean, padelaren antz handiagoa du banakakoarena baino, esprint laburrekin eta geldialdi luzeagoekin. Zure ariketa bakarra bada, gehitu kardio arineko egun bat.',
      },
    },
    {
      name: { en: 'From about 50', es: 'A partir de los 50', eu: '50 urtetik aurrera' },
      text: {
        en: 'In other sports, calf strains are more common with age and after an earlier one. Keep the calf raises all year, warm up well, and take longer to add matches or jumps.',
        es: 'En otros deportes, las roturas de gemelo son más frecuentes con la edad y cuando ya has tenido una. Mantén el trabajo de gemelos todo el año, calienta bien y tómate más tiempo para añadir partidos o saltos.',
        eu: 'Beste kirol batzuetan, bikietako zuntz-hausturak ohikoagoak dira adinarekin eta lehendik bat izan dutenengan. Eutsi bikien lanari urte osoan, berotu ondo, eta hartu denbora gehiago partidak edo jauziak gehitzeko.',
      },
    },
  ],
  sportDay: { en: 'Match', es: 'Partido', eu: 'Partida' },
  weeks: [
    {
      name: { en: 'With one match', es: 'Con un partido', eu: 'Partida batekin' },
      days: ['sport', 'rest', 'strength', 'rest', 'strength', 'rest', 'rest'],
    },
    {
      name: { en: 'With three matches', es: 'Con tres partidos', eu: 'Hiru partidarekin' },
      days: ['sport', 'rest', 'strength', 'rest', 'sport', 'rest', 'sport'],
    },
    {
      name: {
        en: 'With a tournament at the weekend',
        es: 'Con un torneo el fin de semana',
        eu: 'Asteburuan txapelketa duzunean',
      },
      days: ['rest', 'strength', 'rest', 'cardio', 'rest', 'sport', 'sport'],
    },
  ],
  questions: [
    {
      question: {
        en: 'I already play a lot. Do I need strength too?',
        es: 'Ya juego mucho. ¿Necesito también fuerza?',
        eu: 'Asko jokatzen dut jada. Indarra ere behar dut?',
      },
      answer: {
        en: 'Playing gives you practice and some cardio, but it hardly makes you stronger. One day a week is enough when you play a lot.',
        es: 'Jugar te da práctica y algo de cardio, pero apenas te hace más fuerte. Con un día por semana basta cuando juegas mucho.',
        eu: 'Jokatzeak praktika eta kardio pixka bat ematen dizkizu, baina ia ez zaitu indartzen. Asko jokatzen duzunean, astean egun bat nahikoa da.',
      },
    },
    {
      question: {
        en: 'My elbow hurts. What do I do?',
        es: 'Me duele el codo. ¿Qué hago?',
        eu: 'Ukondoko mina dut. Zer egin behar dut?',
      },
      answer: {
        en: 'Play less for a while, and see a physiotherapist if it lasts more than a couple of weeks or you lose strength when you grip. Exercise for the forearm helped a little more than waiting or injections in the studies, but the right load depends on you.',
        es: 'Juega menos durante un tiempo y consulta a un fisioterapeuta si dura más de un par de semanas o pierdes fuerza al agarrar. En los estudios, el ejercicio de antebrazo ayudó algo más que esperar o que las infiltraciones, pero la carga adecuada depende de ti.',
        eu: 'Jokatu gutxiago aldi batez, eta joan fisioterapeuta batengana bi aste baino gehiago irauten badu edo heltzean indarra galtzen baduzu. Ikerketetan, besaurreko ariketak itxaroteak edo infiltrazioek baino pixka bat gehiago lagundu zuen, baina karga egokia zure araberakoa da.',
      },
    },
    {
      question: {
        en: 'Will I hit harder?',
        es: '¿Golpearé más fuerte?',
        eu: 'Gogorrago joko dut?',
      },
      answer: {
        en: 'A little, maybe. Strength and jumps made tennis serves faster, but not clearly more accurate. Technique still decides most of it.',
        es: 'Un poco, quizá. La fuerza y los saltos hicieron más rápidos los saques de tenis, pero no claramente más precisos. Lo que más cuenta sigue siendo la técnica.',
        eu: 'Pixka bat, agian. Indarrak eta jauziek teniseko sakeak azkartu zituzten, baina ez zuten zehaztasuna argi eta garbi hobetu. Teknika da oraindik garrantzitsuena.',
      },
    },
    {
      question: {
        en: 'Should I train only my racket arm?',
        es: '¿Entreno solo el brazo de la pala o la raqueta?',
        eu: 'Palaren edo erraketaren besoa bakarrik landu behar dut?',
      },
      answer: {
        en: 'No, train both. The racket arm already gets plenty of work on the court, and the other side helps you turn and brake.',
        es: 'No, entrena los dos. El brazo de la pala o la raqueta ya trabaja mucho en la pista, y el otro lado te ayuda a girar y a frenar.',
        eu: 'Ez, landu biak. Palaren edo erraketaren besoak nahikoa lan egiten du pistan, eta beste aldeak biratzen eta balaztatzen laguntzen dizu.',
      },
    },
    {
      question: {
        en: 'How do I warm up before a match?',
        es: '¿Cómo caliento antes de un partido?',
        eu: 'Nola berotu behar dut partida baten aurretik?',
      },
      answer: {
        en: 'Ten minutes: an easy jog around the court, squats and lunges to the side, a few quick runs, and then gentle strokes before the hard ones.',
        es: 'Diez minutos: trote suave alrededor de la pista, sentadillas y zancadas laterales, unas pocas carreras rápidas y después golpes suaves antes de los fuertes.',
        eu: 'Hamar minutu: trosta arina pistaren inguruan, squatak eta alboko aurrerapausoak, lasterraldi bizkor gutxi batzuk, eta gero kolpe leunak gogorren aurretik.',
      },
    },
    {
      question: {
        en: 'Will this stop me from getting hurt?',
        es: '¿Esto evitará que me lesione?',
        eu: 'Honek lesioak saihestuko dizkit?',
      },
      answer: {
        en: 'We cannot promise it. In a trial with 579 tennis players, an exercise program that they followed on their own did not lower injuries, and few of them kept to it. Train to play better and to feel stronger.',
        es: 'No podemos prometerlo. En un ensayo con 579 tenistas, un programa de ejercicios que seguían por su cuenta no redujo las lesiones, y pocos lo cumplieron. Entrena para jugar mejor y sentirte más fuerte.',
        eu: 'Ezin dugu hori agindu. 579 tenislarirekin egindako saiakuntza batean, beren kabuz egiten zuten ariketa-programa batek ez zituen lesioak murriztu, eta gutxik bete zuten. Entrenatu hobeto jokatzeko eta indartsuago sentitzeko.',
      },
    },
  ],
  known: [
    {
      text: {
        en: 'In 23 trials with 743 tennis players, strength, jump and trunk training improved serve speed, agility, sprints and strength. The serve did not clearly become more accurate. In half of the trials the average age was under 16.',
        es: 'En 23 ensayos con 743 tenistas, entrenar fuerza, saltos y tronco mejoró la velocidad del saque, la agilidad, los esprints y la fuerza. La precisión del saque no mejoró con claridad. En la mitad de los ensayos la edad media no llegaba a 16 años.',
        eu: '743 tenislarirekin egindako 23 saiakuntzatan, indarra, jauziak eta enborra entrenatzeak sakearen abiadura, arintasuna, esprintak eta indarra hobetu zituen. Sakea ez zen argi eta garbi zehatzagoa bihurtu. Saiakuntzen erdietan, batez besteko adina 16 urtetik beherakoa zen.',
      },
      sources: [1],
    },
    {
      text: {
        en: 'Strength work made serves a little faster. Trunk work alone did not.',
        es: 'La fuerza hizo los saques un poco más rápidos. Trabajar solo el tronco, no.',
        eu: 'Indar-lanak sakeak pixka bat azkartu zituen. Enborra bakarrik lantzeak, ez.',
      },
      sources: [2],
    },
    {
      text: {
        en: 'A program without supervision did not lower injuries in 579 adults who play tennis: 37% had one with it, and 38% without it.',
        es: 'Un programa sin supervisión no redujo las lesiones en 579 adultos que juegan al tenis: tuvieron alguna el 37% con él y el 38% sin él.',
        eu: 'Gainbegiratu gabeko programa batek ez zituen lesioak murriztu tenisean jokatzen duten 579 heldutan: % 37k izan zuten lesioren bat harekin, eta % 38k hura gabe.',
      },
      sources: [3],
    },
    {
      text: {
        en: 'In 317 adults who play tennis for fun, those who kept to a warm-up had no fewer injuries in all, but fewer from overuse after a year. They chose how much to do, so it proves little.',
        es: 'En 317 adultos que juegan al tenis por afición, quienes cumplieron con un calentamiento no tuvieron menos lesiones en total, pero sí menos por sobrecarga al cabo de un año. Cada cual eligió cuánto hacer, así que demuestra poco.',
        eu: 'Tenisean zaletasunez jokatzen duten 317 heldutan, berotze bat bete zutenek ez zuten guztira lesio gutxiago izan, baina bai gainkargak eragindako gutxiago urtebeteren buruan. Bakoitzak aukeratu zuen zenbat egin; beraz, gutxi frogatzen du.',
      },
      sources: [4],
    },
    {
      text: {
        en: 'In eight studies with 2022 padel players, the elbow got hurt most, then the knee, the shoulder and the lower back. In 127 Italian players it was the lower leg and the Achilles tendon first.',
        es: 'En ocho estudios con 2022 jugadores de pádel, lo que más se lesionaba era el codo, y después la rodilla, el hombro y la zona lumbar. En 127 jugadores italianos, primero fueron la parte baja de la pierna y el tendón de Aquiles.',
        eu: '2022 padel-jokalarirekin egindako zortzi ikerketatan, ukondoa zen gehien lesionatzen zena, eta ondoren belauna, sorbalda eta gerrialdea. 127 jokalari italiarretan, hankaren behealdea eta Akilesen tendoia izan ziren lehenak.',
      },
      sources: [5, 6],
    },
    {
      text: {
        en: 'In 12 people who played all three for an hour, singles asked most of the heart. Padel was close to tennis doubles.',
        es: 'En 12 personas que jugaron una hora a cada cosa, el tenis individual fue lo que más exigió al corazón. El pádel se pareció a los dobles de tenis.',
        eu: 'Hiruretan ordubetez jokatu zuten 12 pertsonatan, banakako tenisak eskatu zion gehien bihotzari. Padela bikoteko tenisaren antzekoa izan zen.',
      },
      sources: [7],
    },
    {
      text: {
        en: 'Shoulder programs went with about half the injuries in handball and volleyball, with very low certainty. None was on racket sports.',
        es: 'Los programas de hombro se asociaron a cerca de la mitad de lesiones en balonmano y voleibol, con una certeza muy baja. Ninguno era de deportes de raqueta.',
        eu: 'Sorbaldako programekin lesioen erdiak inguru izan ziren eskubaloian eta boleibolean, oso ziurtasun txikiarekin. Bat ere ez zen erraketa-kiroletakoa.',
      },
      sources: [8],
    },
    {
      text: {
        en: 'In 30 trials with 2123 people with tennis elbow, exercise helped more than other treatments, but the effect was small.',
        es: 'En 30 ensayos con 2123 personas con codo de tenista, el ejercicio ayudó más que otros tratamientos, pero el efecto fue pequeño.',
        eu: 'Tenislariaren ukondoa zuten 2123 pertsonarekin egindako 30 saiakuntzatan, ariketak beste tratamendu batzuek baino gehiago lagundu zuen, baina eragina txikia izan zen.',
      },
      sources: [9],
    },
    {
      text: {
        en: 'Age and an earlier strain were what best predicted calf strains, in football, rugby and other sports. Racket sports were not among them.',
        es: 'La edad y una rotura anterior eran lo que mejor predecía las roturas de gemelo, en fútbol, rugby y otros deportes. No había deportes de raqueta.',
        eu: 'Adina eta aurreko zuntz-haustura bat ziren bikietako zuntz-hausturak ondoen iragartzen zituztenak, futbolean, errugbian eta beste kirol batzuetan. Ez zegoen erraketa-kirolik.',
      },
      sources: [10],
    },
    {
      text: {
        en: 'Six weeks of intervals raised the endurance of men who compete at tennis by 5 to 6%.',
        es: 'Seis semanas de intervalos subieron entre un 5 y un 6% la resistencia de hombres que compiten en tenis.',
        eu: 'Sei asteko kardio-tarteek % 5-6 igo zuten tenisean lehiatzen diren gizonen erresistentzia.',
      },
      sources: [11],
    },
    {
      text: {
        en: 'One session a week kept strength for up to 32 weeks, when the weights did not drop. It was not tested in these sports.',
        es: 'Una sesión por semana mantuvo la fuerza hasta 32 semanas, siempre que no se bajaran los pesos. No se probó en estos deportes.',
        eu: 'Astean saio batek 32 astera arte eutsi zion indarrari, pisuak jaitsi gabe. Ez zen kirol hauetan probatu.',
      },
      sources: [12],
    },
    {
      text: {
        en: 'Only one trial that we found tried strength training in padel players: 24 trained men, for 8 weeks. Nobody has tested our routines.',
        es: 'Solo hemos encontrado un ensayo que probara el entrenamiento de fuerza con jugadores de pádel: 24 hombres entrenados, durante 8 semanas. Nadie ha probado nuestras rutinas.',
        eu: 'Padel-jokalariekin indar-entrenamendua probatu duen saiakuntza bakarra aurkitu dugu: entrenatutako 24 gizon, 8 astez. Inork ez ditu gure errutinak probatu.',
      },
      sources: [13],
    },
  ],
  sources: [
    { name: 'Zhou et al., 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12219898/' },
    { name: 'Deng et al., 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11747802/' },
    { name: 'Pas et al., 2020', url: 'https://doi.org/10.1136/bjsports-2019-101142' },
    { name: 'Render et al., 2026', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12660129/' },
    { name: 'Dahmen et al., 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10277135/' },
    { name: 'Thomas et al., 2023', url: 'https://doi.org/10.23736/S0022-4707.23.15221-2' },
    { name: 'Armstrong et al., 2023', url: 'https://doi.org/10.1123/ijspp.2022-0330' },
    { name: 'Heming et al., 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12703339/' },
    { name: 'Karanasios et al., 2021', url: 'https://doi.org/10.1136/bjsports-2020-102525' },
    { name: 'Green and Pizzari, 2017', url: 'https://doi.org/10.1136/bjsports-2016-097177' },
    {
      name: 'Fernandez-Fernandez et al., 2012',
      url: 'https://doi.org/10.1519/JSC.0b013e318220b4ff',
    },
    { name: 'Spiering et al., 2021', url: 'https://doi.org/10.1519/JSC.0000000000003964' },
    { name: 'Sáez de Villarreal et al., 2023', url: 'https://doi.org/10.26582/k.55.1.5' },
  ],
}

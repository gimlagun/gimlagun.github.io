# Basque sports terminology

Which Basque words the app uses for exercises, equipment, muscles and training, why, and what else could be said. The words
themselves live in `src/data/exercises.ts` and `src/i18n/locales/eu.json`.

A shorter version in Basque, for readers outside the project, is in [euskarazko-terminologia.md](euskarazko-terminologia.md):
change both together.

Dictionaries were consulted on 2027-01-01. No Basque-speaking coach or terminologist has reviewed these choices.

## In short

- **Base:** the [Nudo Cero glossary][nudo]. It covers gym words that the dictionaries lack, and one source keeps the app consistent.
- **It is not an authority.** It is one website's list of the words its own guides use. Where the dictionaries disagree with
  it, this page says so.
- **Well supported:** `luzaketa`, `berotzea`, `sokasaltoa`, `flexioa`, `baloi medizinala`, `orkatila`, `bikiak`, `ahalegina`, `tartea`.
- **Our most debatable choices:** `squata`, `mankuerna`, `ohola`, `aurrerapausoa`. See [The debatable ones](#the-debatable-ones).
- **Still open:** the squat, the lunge, the dip and the rotator cuff. See [Findings by word](#findings-by-word) and [Open questions](#open-questions).

## How a word is chosen

1. If the Nudo Cero glossary has it, use that.
2. If not, look in Euskaltzaindia, Euskalterm and Elhuyar, in that order. Read the definition, not only the headword: several have
   the word with another meaning (below).
3. If there is no Basque word, and people in gyms know the English one, keep the English name: `clean`, `thruster`,
   `wall ball`.
4. Otherwise describe the movement: `squat isometrikoa horman`, `orpo-igoerak`.
5. One word per idea everywhere, on screen and in the voice.

Rules 1 and 3 were decided at the time. For individual words, the history seldom records a reason, so the reasons below are
mostly reconstructed by comparing the sources.

## The sources

| Source                                           | What it is                                                           | Good for                           | Limits                                            |
| ------------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------- |
| [Nudo Cero][nudo]                                | Spanish–Basque list of 178 sport and health terms, from a sport blog | Gym words, one clear answer        | Not normative; no curl, row, dip, push-up or core |
| [Euskaltzaindiaren Hiztegia][eh]                 | Dictionary of the Basque language academy                            | Whether a word is standard         | Few gym words                                     |
| [Euskalterm][euskalterm]                         | Public terminology bank of the Basque Government                     | Official terms, by subject         | No entry for squat or pull-up                     |
| [Elhuyar][elhuyar]                               | General bilingual dictionaries                                       | Everyday equivalents and examples  | Gym senses often missing                          |
| [Physical education dictionary][pe], 2012        | Official terms of the Basque Government                              | Movements and positions            | No squat, lunge, plank or dumbbell                |
| [Sports equipment dictionary][equipment], 2006   | Official terms of the Basque Government                              | Names of equipment                 | Little gym equipment                              |
| [Traumatology dictionary][trauma], 2017          | Official terms of the Basque Government                              | Muscles and joints                 | No rotator cuff                                   |
| [Coach training manual][coach]                   | Common block of the Basque School of Sport, level I                  | What coaches are taught            | Running text, not a list of terms                 |
| [Mondragon Unibertsitatea, fitball sheet][mond]  | Exercise sheet of the university sports service                      | What people really write           | One sheet, a handful of names                     |
| [Elgoibar][elgoibar], [Binke][binke]             | A town hall on its calisthenics park; a magazine on CrossFit         | What people really write           | One text each                                     |
| [Vivifrail passport E][vivifrail], 2023          | Exercise program for older people                                    | Names of barbell exercises in use  | Five exercises                                    |
| [Osakidetza, physiotherapists][osakidetza], 2016 | Handbook of the public health service, with a short glossary         | How movements are told to patients | Few gym words                                     |
| [Basque Wikipedia][wiki]                         | Encyclopedia anyone can edit                                         | Alternatives                       | Not a dictionary                                  |

Euskalterm shows a number beside each term, such as (4), the highest seen here.

## The debatable ones

### Squat: `squata`

- **Why:** it is the glossary's word, it is short, and it combines easily: `aurreko squata`, `goblet squata`, `jauzizko squata`.
- **Against:** Euskaltzaindia has no `squat`, and Elhuyar's Basque entry for it means a squatter of houses. The physical education
  dictionary has no word for the exercise, only `kokoriko` (4), crouching.

| Alternative                   | Support                                                                                                                           | Problem                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `sentadilla`                  | Elhuyar (marked southern); [Bizkaia][bizkaia]; [Elgoibar][elgoibar]; [Vivifrail][vivifrail]; Mondragon, spelled `sentadilak`      | A Spanish loan, unfamiliar in the north                                                                       |
| `kokorikatze`, `kukubilkatze` | Elhuyar's first two equivalents; `kokorikatze` is the title in [Wikipedia][wiki-squat], where `squat` and `sentadilla` lead to it | Long in compounds, and suggests staying down in a crouch: `kokoriko` is "crouching" in all three dictionaries |
| `eserialdi`                   | [Binke][binke]                                                                                                                    | Found only there                                                                                              |

Nobody has measured which word people search for.

### Dumbbell: `mankuerna`

- **Why:** it is the glossary's word and it can only mean a dumbbell. The coach training manual writes `mankuerna txikiak`, once.
- **Against:** neither Euskaltzaindia nor Elhuyar's Basque side has it.

| Alternative | Support                                                                                                                | Problem                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `haltera`   | Euskalterm (`halterak`, 4), the sports equipment dictionary, [Osakidetza][osakidetza] and Elhuyar, all for _mancuerna_ | Euskaltzaindia defines it as the bar with discs at both ends used in weightlifting, so, a barbell |
| `pisua`     | Elhuyar, for the English _dumbbell_                                                                                    | Also "weight" in general, which the app needs for loads                                           |

The app must tell dumbbell and barbell exercises apart, and `haltera` blurs exactly that. [Wikipedia][wiki-dumbbell] gives `haltera`, `eskuko pisua` and `mankuerna` as names of the same thing, in that order.

### Plank: `ohola`

- **Why:** it is the glossary's word, and the same image as in English: a board. It replaced `plank-a`.
- **Against:** the dictionaries have only the wooden board, not the exercise. A newcomer may need the picture to understand it.
- **Alternatives:** `plank-a`, known from English. `plantxa` would copy Spanish, and Elhuyar has it for the iron and the grill.

### Lunge: `aurrerapausoa`

- **Why:** it is the glossary's word and it describes the movement: a step forward.
- **Against:** in general use it also means "progress", and "forward" does not suit every variant. The glossary itself
  changes to `atzerako urratsa` for the reverse lunge, and so do we.
- **Rule:** `aurrerapausoa` forward, to the side and with a jump; `urratsa` when the step goes back, as in the reverse and the curtsy
  lunge.

| Alternative         | Support                                                                                      | Problem                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `zangokada`         | Euskalterm (4) and the physical education dictionary of 2012, for _zancada_                  | There it is only the stride of a runner, in length and frequency, and the coach training manual uses it the same way; not in Euskaltzaindia |
| `urratsa`, `pausoa` | Elhuyar, for _zancada_; [Vivifrail][vivifrail] calls the barbell lunge `urratsak barrarekin` | Any step at all                                                                                                                             |

The official sources have `zangokada` only for running. Never use
`luzaketa` for a lunge, as some of our texts once did: it is a stretch.

### Deadlift: `pisu hila`

- **Why:** it is the glossary's word (in `pisu hil errumaniarra`), a literal translation of _peso muerto_ that bilingual gym users recognize.
- **Beware:** Euskalterm has `pisu hil` (4) under sport, but there it is a ship's deadweight tonnage. It does not support our use.
- **Use:** [Vivifrail][vivifrail], [Binke][binke] and the strength training article of [Wikipedia][wiki] write it.
- **Alternatives:** `lurretiko jasoaldi`, the title of Wikipedia's own article, where `pisu hil` leads to it; `deadlift-a`.

### Pull-up: `dominada`

- **Why:** it is the glossary's word. It replaced `tiraketa` (a pull), which is still needed for the pulldown,
  `tiraketa polea altuan`.
- **Against:** Elhuyar has no entry, and in Euskalterm we only found _clase dominada_, from sociology.
- **Use:** [Elgoibar][elgoibar] and the strength training article of [Wikipedia][wiki] write it.
- **Alternatives:** `besozko altxaldi`, the title of Wikipedia's own article, where `dominada` leads to it; `tiraketa` with an
  explanation; `pull-up-a`.

### Extension: `estentsioa`

- **Why:** it is the term of the physical education dictionary (4), the pair of `flexioa`, and the coach training manual teaches
  `flexio-estentsioa` as the basic movement.
- **Against:** the traumatology dictionary prefers `hedapena` (4).

| Alternative | Support                           | Problem                                                                  |
| ----------- | --------------------------------- | ------------------------------------------------------------------------ |
| `hedapena`  | Traumatology dictionary (4)       | In general use it means spread or expansion                              |
| `luzatzea`  | Physical education dictionary (4) | There it is a stretch. We keep it for stretches, as in `kobra luzatzea`  |
| `luzapena`  | Elhuyar                           | A prolongation. We keep it for a reach, as in `hanka bakarreko luzapena` |

### Curl: `curl-a`, and dip: `dip-a`

- **Why:** no source has a Basque name, so they stay in English by rule 3.
- [Vivifrail][vivifrail] calls the barbell curl `bizeps barrarekin`, with no word for the movement.
- **Against `beso-tolestura`:** it cannot name the leg and wrist curls, and in Elhuyar `tolestura` is a fold or a pleat. We still use
  `aldaka-tolestura` for the hip hinge.
- **Against `fondoa`:** it comes from Spanish, where _fondos_ may also be push-ups.
- [Elgoibar][elgoibar] writes `fondoak`, and no source we could read supports `dip-a`.

## The well-supported ones

| English              | We use                               | Support                                                                                                                          | Alternatives                                                                                 |
| -------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Warm-up              | `berotzea`                           | Glossary; Euskalterm (4); Elhuyar                                                                                                | `beroketa`, equally correct (4); dropped to have one word                                    |
| Cool-down            | `lasaitzea`                          | Glossary only; Euskalterm has no _vuelta a la calma_                                                                             | None found                                                                                   |
| Stretch              | `luzaketa`                           | Euskaltzaindia and Elhuyar, as a sports word; Euskalterm (4); glossary                                                           | `luzatze` (4), `tiramendu` (3)                                                               |
| Push-up              | `flexioa`                            | Elhuyar; Mondragon; a Euskaltzaindia example                                                                                     | None needed                                                                                  |
| Jump rope            | `sokasaltoa`                         | Glossary; Euskaltzaindia; Euskalterm (4); Elhuyar                                                                                | `sokadantza` (Elhuyar)                                                                       |
| Medicine ball        | `baloi medizinala`                   | Euskalterm (4)                                                                                                                   | None needed                                                                                  |
| Row                  | `arrauna`                            | The sport, in Euskaltzaindia and Elhuyar; [Vivifrail][vivifrail] has `arrauna barrarekin` for the gym exercise                   | `arraunketa`, for the sport                                                                  |
| Effort               | `ahalegina`                          | Glossary; Elhuyar                                                                                                                | `esfortzua`; dropped to have one word                                                        |
| Interval             | `tartea`                             | Elhuyar; Euskalterm (4)                                                                                                          | Interval training is `entrenamendu txandakatu` in Euskalterm                                 |
| Set, rep, rest       | `seriea`, `errepikapena`, `atsedena` | Glossary for the first two; Elhuyar for all three                                                                                | `atsedenaldia` for a break                                                                   |
| Round                | `erronda`                            | Transparent from Spanish and English                                                                                             | `txanda`, which Elhuyar has as a sports word; `erronda` there is a night watch or drinks     |
| Calves               | `bikiak`                             | Glossary; Euskalterm (4); Elhuyar                                                                                                | `muskulu gastroknemio` (4), anatomical                                                       |
| Hamstrings           | `iskiotibialak`                      | Glossary; Elhuyar                                                                                                                | `izterren atzealdea`, plainer, used in some descriptions                                     |
| Lower back           | `gerrialdea`                         | Glossary; Elhuyar (`gerrialdeko`)                                                                                                | `lunbar`, anatomical                                                                         |
| Ankle, hip, shoulder | `orkatila`, `aldaka`, `sorbalda`     | Glossary; Elhuyar                                                                                                                | `mokor` for hip, `besaburu` for shoulder                                                     |
| Grip strength        | `heltze-indarra`                     | `heltze` is the act of gripping in Elhuyar, and Euskalterm has `heltze simetriko` (4)                                            | `heldulekua` was replaced: it is mainly the handle                                           |
| Raise                | `jasotzea`                           | The traumatology dictionary has `muskulu jasotzaile` (4) for _músculo elevador_; [Vivifrail][vivifrail] has `sorbalda-jasotzeak` | `altxatzea`; kept for the shrug, `sorbaldak altxatzea`, as the coach training manual says it |
| Grip, in a name      | `heltzea`                            | Elhuyar's first equivalent of _agarre_                                                                                           | `heldura`; in the dictionaries, a northern word for help or progress                         |
| Resistance band      | `banda elastikoa`                    | Glossary, which also has `minibanda` for the loop                                                                                | None found                                                                                   |
| Cable machine        | `kablea`                             | Our choice, from the English _cable machine_                                                                                     | `polea` is the pulley itself, in descriptions; `txirrika` (both 4)                           |

## Names kept in English

`burpeea`, `press-a`, `clean-a`, `thruster-a`, `wall ball-a`, `muscle-up`, `front lever`, `L-sit`, `hollow hold-a`, `curl-a`, `dip-a`,
`dead bug-a`, `bird dog-a`, `push press`, `devil press-a`, `man maker-a`, `kettlebell`, and the formats `AMRAP` and `EMOM`.

- **Why:** we know no established Basque name, and a translation nobody uses would be harder to recognize or search for. The
  glossary does the same with `burpeeak` and `bankuko press-a`.
- **Price:** whoever does not know the English name learns nothing from it, so the animation and description must explain it.
  The Basque voice cannot read English either, so these words are respelled for it when its clips are made.
- **Endings:** `press-a` with a hyphen but `squata` and `burpeea` without, as the glossary writes them. We have not checked this
  against Euskaltzaindia's spelling rules.
- **Kettlebell** takes its endings without a hyphen: `kettlebellarekin`. The address `kettlebell-aren-oinarriak` is live and keeps it.
- **Snatch** is the exception: `arrankada`, from Spanish _arrancada_, beside an English `clean`. Elhuyar and Euskalterm have
  _arrancada_ only as a rush, a start or a boat's momentum, so nothing we found supports it for the lift. [Binke][binke] glosses the snatch as
  `erauzketa` and the clean as `kargatzea`.

## Words we replaced

| Before                                       | Now                                     | Reason                                                                              |
| -------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------- |
| `Squat-a`, `Pisu-hila`, `Soka-saltoa`        | `Squata`, `Pisu hila`, `Sokasaltoa`     | Spelling of the glossary                                                            |
| `Plank-a`, `Tiraketa` (pull-up)              | `Ohola`, `Dominada`                     | Words of the glossary                                                               |
| `mankurna`                                   | `mankuerna`                             | Word of the glossary                                                                |
| `gerri-eremua`                               | `gerrialdea`                            | Word of the glossary                                                                |
| `beroketa`, `esfortzua`                      | `berotzea`, `ahalegina`                 | One word per idea                                                                   |
| `intervaloak`                                | `tarteak`                               | A Basque word exists                                                                |
| `heldulekua` (grip strength)                 | `heltze-indarra`                        | The old word is the handle                                                          |
| `Hormako eserlekua` (wall sit)               | `Squat isometrikoa horman`              | The old name was a seat on a wall                                                   |
| `Denborarako` (for time)                     | `Erlojuaren kontra`                     | "Against the clock" says what to do                                                 |
| `Ez.` / `Es.` (left, right)                  | `Ezk.` / `Esk.`                         | One letter apart, and _ez_ means "no"                                               |
| `Erremu-tarteak` (rowing intervals)          | `Arraun-tarteak`                        | In Elhuyar `erremu` is an old northern word for alms                                |
| `Bizepea`                                    | `Bizepsa`                               | All the dictionaries have `bizeps`                                                  |
| `beso-tolestura`, `mailu-tolestura`          | `curl-a`, `mailu-curl-a`                | One word per idea                                                                   |
| `fondoa`                                     | `dip-a`                                 | One word per idea                                                                   |
| `altxatzea` (raise)                          | `jasotzea`                              | One word per idea                                                                   |
| `luzapena`, `luzatzea` (extension)           | `estentsioa`                            | The official term; the old ones are a prolongation and a stretch                    |
| `Jauzizko urratsa` (jump lunge)              | `Jauzizko aurrerapausoa`                | One word per idea                                                                   |
| `pisuarekin` (with a dumbbell)               | `mankuernarekin`, `mankuernekin`        | One word per idea                                                                   |
| `heldura` (grip)                             | `heltzea`                               | The old word means help or progress                                                 |
| `Lat tiraketa` (lat pulldown)                | `Tiraketa polea altuan`                 | "Lat" means nothing in Basque; no source for the new name either                    |
| `Cuban press-a`                              | `Press kubatarra`                       | A Basque word exists                                                                |
| `Shrimp squata`                              | `Ganba-squata`                          | Elhuyar has `ganba` for _gamba_, as in the Spanish name; `izkira` is the other word |
| `Trizeps estentsioa etzanda` (skull crusher) | `Press frantsesa`                       | The name gyms use, from Spanish _press francés_                                     |
| `Archer dominada`, `Archer flexioa`          | `Arkulari-dominada`, `Arkulari-flexioa` | Elhuyar has `arkulari` for the sport                                                |
| `Errotadore-kaxa` (rotator cuff)             | `Errotatzaileen zorroa`                 | The old name was a box                                                              |

## Findings by word

What each source writes, read on 2027-01-01. This is a record, not a choice: nothing here is decided.

| Word         | In the source                                                | Source                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Squat        | `squata`                                                     | [Nudo Cero][nudo]                                                                                                                                                                                                       |
|              | `sentadilla`, `sentadilak`                                   | [Elhuyar](https://hiztegiak.elhuyar.eus/es_eu/sentadilla), [Bizkaia][bizkaia], [Elgoibar][elgoibar], [Vivifrail][vivifrail], [Mondragon][mond]                                                                          |
|              | `kokorikatze`                                                | [Elhuyar](https://hiztegiak.elhuyar.eus/es_eu/sentadilla); [Wikipedia, its article][wiki-squat]; [Wikipedia, strength training][wiki], as `kokorikatzeak (squatak)`                                                     |
|              | `sentadilla`, _front squat_                                  | [Wikipedia, weightlifting][wiki-lifting]                                                                                                                                                                                |
|              | `eserialdiak`                                                | [Binke][binke]                                                                                                                                                                                                          |
|              | `kokoriko`, only for crouching                               | [Physical education dictionary][pe], [Osakidetza][osakidetza]                                                                                                                                                           |
| Lunge        | `aurrerapausoa`; `atzerako urratsa` to the back              | [Nudo Cero][nudo]                                                                                                                                                                                                       |
|              | `urratsak barrarekin`                                        | [Vivifrail][vivifrail]                                                                                                                                                                                                  |
|              | `zangokada`, only for a running stride                       | [Physical education dictionary][pe], [coach training manual][coach]                                                                                                                                                     |
| Dip          | `fondoak`                                                    | [Elgoibar][elgoibar]                                                                                                                                                                                                    |
| Curl         | `bizeps barrarekin`                                          | [Vivifrail][vivifrail]                                                                                                                                                                                                  |
|              | `kurl alternoa`                                              | [Wikipedia, Ronnie Coleman][wiki-coleman]                                                                                                                                                                               |
| Deadlift     | `pisu hila`                                                  | [Vivifrail][vivifrail], [Binke][binke], [Wikipedia, strength training][wiki]                                                                                                                                            |
|              | `lurretiko jasoaldi`                                         | [Wikipedia, its article][wiki-deadlift]                                                                                                                                                                                 |
| Pull-up      | `dominadak`                                                  | [Elgoibar][elgoibar], [Wikipedia, strength training][wiki]                                                                                                                                                              |
|              | `besozko altxaldi`                                           | [Wikipedia, its article][wiki-pullup]                                                                                                                                                                                   |
| Row          | `arrauna barrarekin`                                         | [Vivifrail][vivifrail]                                                                                                                                                                                                  |
| Snatch       | `erauzketa`                                                  | [Binke][binke]                                                                                                                                                                                                          |
|              | `abiada`                                                     | [Wikipedia, weightlifting][wiki-lifting]                                                                                                                                                                                |
| Clean        | `kargatzea`                                                  | [Binke][binke]                                                                                                                                                                                                          |
| Dumbbell     | `mankuerna`                                                  | [Nudo Cero][nudo]; [coach training manual][coach], once; [Wikipedia, strength training][wiki]                                                                                                                           |
|              | `haltera`                                                    | [Sports equipment dictionary][equipment], [Osakidetza][osakidetza], [Elhuyar](https://hiztegiak.elhuyar.eus/es_eu/mancuerna), [Euskalterm][euskalterm]; [Wikipedia][wiki-dumbbell], with `eskuko pisua` and `mankuerna` |
| Raise        | `muskulu jasotzaile`, the muscle that raises                 | [Traumatology dictionary][trauma]                                                                                                                                                                                       |
|              | `sorbalda-jasotzeak`                                         | [Vivifrail][vivifrail]                                                                                                                                                                                                  |
|              | `jaso`, `igo` for _elevar_; `altxatu`, `jaso` for _levantar_ | [Osakidetza][osakidetza]                                                                                                                                                                                                |
|              | `sorbaldak altxatzen ditu`, of the trapezius                 | [Coach training manual][coach]                                                                                                                                                                                          |
| Extension    | `estentsio`                                                  | [Physical education dictionary][pe], [coach training manual][coach]                                                                                                                                                     |
|              | `hedapen`                                                    | [Traumatology dictionary][trauma]                                                                                                                                                                                       |
| Grip         | `heltze`, `oratze`                                           | [Elhuyar](https://hiztegiak.elhuyar.eus/es_eu/agarre)                                                                                                                                                                   |
|              | `oratu`, `heldu` for _agarrar_                               | [Osakidetza][osakidetza]                                                                                                                                                                                                |
| Pulley       | `txirrika`, `polea`                                          | [Osakidetza][osakidetza], [Euskalterm][euskalterm]                                                                                                                                                                      |
| Rotator cuff | `errotatzaileen zorroa`                                      | [San Juan de Dios hospital][sjd], [IMQ][imq], [Hi Mugi][himugi]                                                                                                                                                         |
|              | `errotadoreen zorroa`                                        | [Azula][azula]                                                                                                                                                                                                          |
|              | `birakarien zorroa`                                          | [Bizkaia talk on the shoulder][shoulder], slide 25                                                                                                                                                                      |
|              | `biratzaileen mahukatxoa`                                    | [Coach training manual][coach]                                                                                                                                                                                          |
|              | `errotatzaileen mahuka`, `errotatzaileen mahukatxoa`         | [Wikipedia, subacromial bursitis][wiki-bursitis]                                                                                                                                                                        |
|              | `mahuka birakaria`                                           | [Miren Altuna][altuna]                                                                                                                                                                                                  |
|              | No entry                                                     | [Traumatology dictionary][trauma], [Elhuyar][elhuyar], [Euskalterm][euskalterm]                                                                                                                                         |

Notes on the sources:

- The shoulder talk lists `biribil handia` (teres major) under the cuff, a muscle that is not part of it.
- The pages in Basque of four gyms name no exercise: [Sparta Zarautz](https://spartasportcenter.com/zarautz/eu/cross-training/),
  [CDO](https://cdo-fitness.com/eu/servicio/cross-training/), [KS CrossFit](https://kscrossfit.eus/eu/) and
  [Komunity Errenteria](https://www.komunityfitness.com/eu/komunity-errenteria-box).

Not read:

- [Gipuzkoa Council, strength exercises for teenagers][gipuzkoa]: the site was down. A search engine quotes `Bizeps Curl-a`, `Tricep dips`
  and `sentadilak` from the council's material, not checked.
- Theses of the university, in its repository ADDI: it asks for a human check.
- [A manual of the Basque School of Sport][manual]: it did not open.

## Open questions

- **For Basque-speaking coaches:** what they say in class for the squat, the lunge and the dip.
- **For a Basque-speaking health professional:** the name of the rotator cuff. The app has `errotatzaileen zorroa`.

**Changing a name** means a new voice clip as well (`docs/workout-model.md`, the voice section), and the Basque address of a page
never changes once live.

## References

- [Nudo Cero, _Glosario deportivo castellano-euskera_][nudo]
- [Euskaltzaindia, _Euskaltzaindiaren Hiztegia_][eh]: `haltera`, `luzaketa`, `luzatze`, `berotze`, `beroketa`, `sokasalto`, `flexio`,
  `ohol`, `arraun`, `heldura`, `heltze`, `helduleku`, `kokoriko`, `aurrerapauso`, `bizeps`, `biki`; without an entry: `squat`, `mankuerna`,
  `zangokada`, `burpee`
- [Euskalterm][euskalterm]: _mancuernas_, _calentamiento_, _estiramiento_, _zancada_, _peso muerto_, _arrancada_, _balón medicinal_,
  _saltar a la cuerda_, _agarre_, _polea_, _intervalo_, _músculos gemelos_; without an entry: _sentadilla_, _isquiotibial_, _rotador_,
  _vuelta a la calma_
- [Elhuyar hiztegiak][elhuyar]: [_sentadilla_](https://hiztegiak.elhuyar.eus/es_eu/sentadilla),
  [_mancuerna_](https://hiztegiak.elhuyar.eus/es_eu/mancuerna), [_zancada_](https://hiztegiak.elhuyar.eus/es_eu/zancada),
  [`erremu`](https://hiztegiak.elhuyar.eus/eu_es/erremu), [`heldura`](https://hiztegiak.elhuyar.eus/eu_es/heldura) and others
- [Basque Government, _Gorputz Hezkuntzaren Hiztegia_][pe], 2012: `estentsio`, `flexio`, `luzatze`, `kokoriko`, `zangokaden luzera`,
  `zangokaden maiztasun`
- [Basque Government, _Kirol Materialen Hiztegia_][equipment], 2006: `halterak`, `pisuak`, `disko-barra`, `baloi medizinala`, `zinta elastikoa`
- [Basque Government, _Traumatologia Hiztegia_][trauma], 2017: `hedapen`, `muskulu jasotzaile`, `muskulu hedatzaile`
- [Basque School of Sport, coach training manual, level I, common block][coach]: `flexio-estentsioa`, `mankuerna txikiak`, `halterak`,
  `zangokadaren luzera`, `biratzaileen mahukatxoa`
- [Mondragon Unibertsitatea, _Fitball_][mond]: `sentadilak`, `flexioak`, `abdominalak`, `bizepsak`
- [Bizkaia.eus, an article on squats][bizkaia], 2025-06-10: `sentadillekin`

[nudo]: https://nudocero.es/glosario-deportivo-castellano-euskera/
[eh]: https://www.euskaltzaindia.eus/index.php?option=com_hiztegianbilatu&view=frontpage&Itemid=410&lang=eu
[euskalterm]: https://www.euskadi.eus/euskalterm/
[elhuyar]: https://hiztegiak.elhuyar.eus/
[mond]: https://etorkizuna.mondragon.edu/documents/20182/634420/Fitball+taula+osoa.pdf/bf8d4c8d-bc33-4475-97a4-6fc42bc36f3b
[bizkaia]: https://www.bizkaia.eus/eu/kirolbidepro/argitalpen-xehetasuna/-/asset_publisher/hAfe1q5ipej5/content/mugimendu-txikiak-onura-handiak-nola-egin-aurre-sedentarismoari-sentadillekin/880303
[pe]: https://www.euskadi.eus:443/contenidos/informacion/6503/es_2415/adjuntos/Hiztegiak/Maketa_GorputzHezkuntza_Df.pdf
[equipment]: https://www.euskadi.eus/gobierno-vasco/contenidos/informacion/hiztegiak_glosategiak/es_00213/adjuntos/LanHitzAD45_KirolMaterHiztegia_zk_20061031.pdf
[trauma]: https://www.euskadi.eus/contenidos/informacion/6503/es_2415/adjuntos/Hiztegiak/Traumatologia%20Hiztegia.pdf
[coach]: https://www.euskadi.eus/contenidos/informacion/kirol_eskola_argitalpenak/eu_def/adjuntos/Imailakoentrenatzaileikastaroetakoblokekomunaedizioa.pdf
[sjd]: https://www.hospital-sanjuandedios.es/eu/sorbaldaren-unitatea/
[imq]: https://www.imq.es/corporativo/eu_ES/bezeroa/imq-korporatiboa/prentsa-aretoa/Albisteak/euskadiko-bost-herritarretik-batek-sorbaldako-nahasmendu-muskuloeskeletiko-bat-izango-du-bizitzan-zehar
[himugi]: https://himugifisioterapia.com/eu/sorbaldako-mina/
[azula]: https://azula.eus/eu/lesio-muskulo-eskeletikoak/errotadoreen-zorroko-lesioak/
[elgoibar]: https://elgoibar.eus/altzolak-kirol-espazio-berri-bat-izango-du/
[binke]: https://binke.eus/crossfit-a-moda-bat-baino-gehiago/
[wiki]: https://eu.wikipedia.org/wiki/Indar-entrenamendu
[wiki-squat]: https://eu.wikipedia.org/wiki/Kokorikatze
[wiki-dumbbell]: https://eu.wikipedia.org/wiki/Haltera_(argipena)
[gipuzkoa]: https://www.gipuzkoa.eus/documents/4004868/19215966/06+indarra.pdf
[vivifrail]: https://vivifrail.com/wp-content/uploads/2023/06/pasaporte-E-fit-EUSKERAZWEB.pdf
[osakidetza]: https://www.osakidetza.euskadi.eus/contenidos/informacion/osk_ii_euskara_plana/eu_def/adjuntos/Fisioterapeutak-euskaraz.pdf
[shoulder]: https://www.bizkaia.eus/Home2/archivos/DPTO4/Temas/CHARLA%20CINTURA%20ESCAPULAR%20eusk.pdf?idioma=EU
[manual]: https://www.euskadi.eus/contenidos/informacion/kirol_eskola_prestakuntza_jard/eu_def/adjuntos/manual-EUSK-ULTIMA.pdf
[wiki-lifting]: https://eu.wikipedia.org/wiki/Halterofilia
[wiki-coleman]: https://eu.wikipedia.org/wiki/Ronnie_Coleman
[wiki-deadlift]: https://eu.wikipedia.org/wiki/Lurretiko_jasoaldi
[wiki-pullup]: https://eu.wikipedia.org/wiki/Besozko_altxaldi
[wiki-bursitis]: https://eu.wikipedia.org/wiki/Burtsitis_subakromial
[altuna]: https://www.fisioterapia.eus/sorbalda-fisioterapia-donostia/

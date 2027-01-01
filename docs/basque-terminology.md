# Basque sports terminology

Which Basque words the app uses for exercises, equipment, muscles and training, why, and what else could be said. The words
themselves live in `src/data/exercises.ts` and `src/i18n/locales/eu.json`.

Dictionaries were consulted on 2027-01-01. No Basque-speaking coach or terminologist has reviewed these choices.

## In short

- **Base:** the [Nudo Cero glossary][nudo]. It covers gym words that the dictionaries lack, and one source keeps the app consistent.
- **It is not an authority.** It is one website's list of the words its own guides use. Where the dictionaries disagree with
  it, this page says so.
- **Well supported:** `luzaketa`, `berotzea`, `sokasaltoa`, `flexioa`, `baloi medizinala`, `orkatila`, `bikiak`, `ahalegina`, `tartea`.
- **Our most debatable choices:** `squata`, `mankuerna`, `ohola`, `aurrerapausoa`. See [The debatable ones](#the-debatable-ones).
- **Probably wrong today:** `Errotadore-kaxa`. See [Known problems](#known-problems).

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

| Source                                          | What it is                                                           | Good for                          | Limits                                            |
| ----------------------------------------------- | -------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------- |
| [Nudo Cero][nudo]                               | Spanish–Basque list of 178 sport and health terms, from a sport blog | Gym words, one clear answer       | Not normative; no curl, row, dip, push-up or core |
| [Euskaltzaindiaren Hiztegia][eh]                | Dictionary of the Basque language academy                            | Whether a word is standard        | Few gym words                                     |
| [Euskalterm][euskalterm]                        | Public terminology bank of the Basque Government                     | Official terms, by subject        | No entry for squat or pull-up                     |
| [Elhuyar][elhuyar]                              | General bilingual dictionaries                                       | Everyday equivalents and examples | Gym senses often missing                          |
| [Mondragon Unibertsitatea, fitball sheet][mond] | Exercise sheet of the university sports service                      | What people really write          | One sheet, a handful of names                     |

Euskalterm shows a number beside each term, such as (4), the highest seen here.

## The debatable ones

### Squat: `squata`

- **Why:** it is the glossary's word, it is short, and it combines easily: `aurreko squata`, `goblet squata`, `jauzizko squata`.
- **Against:** Euskaltzaindia has no `squat`, and Elhuyar's Basque entry for it means a squatter of houses.

| Alternative                   | Support                                                                              | Problem                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `sentadilla`                  | Elhuyar (marked southern); [Bizkaia][bizkaia]; Mondragon, spelled `sentadilak`       | A Spanish loan, unfamiliar in the north                  |
| `kokorikatze`, `kukubilkatze` | Elhuyar's first two equivalents; `kokoriko` is "crouching" in all three dictionaries | Long in compounds, and suggests staying down in a crouch |

`sentadilla` is the strongest rival: it is what the two institutions we found write. Search engines may favor it too, but
nobody has measured that.

### Dumbbell: `mankuerna`

- **Why:** it is the glossary's word and it can only mean a dumbbell.
- **Against:** neither Euskaltzaindia nor Elhuyar's Basque side has it.

| Alternative | Support                                                      | Problem                                                                                           |
| ----------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `haltera`   | Euskalterm (`halterak`, 4) and Elhuyar, both for _mancuerna_ | Euskaltzaindia defines it as the bar with discs at both ends used in weightlifting, so, a barbell |
| `pisua`     | Elhuyar, for the English _dumbbell_                          | Also "weight" in general, which the app needs for loads                                           |

The app must tell dumbbell and barbell exercises apart, and `haltera` blurs exactly that. This is a good reason to stay, although
two sources prefer the other word.

### Plank: `ohola`

- **Why:** it is the glossary's word, and the same image as in English: a board. It replaced `plank-a`.
- **Against:** the dictionaries have only the wooden board, not the exercise. A newcomer may need the picture to understand it.
- **Alternatives:** `plank-a`, known from English. `plantxa` would copy Spanish, and Elhuyar has it for the iron and the grill.

### Lunge: `aurrerapausoa`

- **Why:** it is the glossary's word and it describes the movement: a step forward.
- **Against:** in general use it also means "progress", and "forward" does not suit every variant. The glossary itself
  changes to `atzerako urratsa` for the reverse lunge, and so do we.

| Alternative         | Support                                                                                | Problem                                                                |
| ------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `zangokada`         | Euskalterm (4), from the official physical education dictionary of 2012, for _zancada_ | There it is the stride, in length and frequency; not in Euskaltzaindia |
| `urratsa`, `pausoa` | Elhuyar, for _zancada_                                                                 | Any step at all                                                        |

`zangokada` deserves a question to a Basque-speaking coach: it has official support and would serve every direction. Never use
`luzaketa` for a lunge, as some of our texts once did: it is a stretch.

### Deadlift: `pisu hila`

- **Why:** it is the glossary's word (in `pisu hil errumaniarra`), a literal translation of _peso muerto_ that bilingual gym users recognize.
- **Beware:** Euskalterm has `pisu hil` (4) under sport, but there it is a ship's deadweight tonnage. It does not support our use.
- **Alternative:** `deadlift-a`.

### Pull-up: `dominada`

- **Why:** it is the glossary's word. It replaced `tiraketa` (a pull), which is still needed for the pulldown, `lat tiraketa`.
- **Against:** Elhuyar has no entry, and in Euskalterm we only found _clase dominada_, from sociology.
- **Alternatives:** `tiraketa` with an explanation, or `pull-up-a`.

## The well-supported ones

| English              | We use                               | Support                                                                               | Alternatives                                                                             |
| -------------------- | ------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Warm-up              | `berotzea`                           | Glossary; Euskalterm (4); Elhuyar                                                     | `beroketa`, equally correct (4); dropped to have one word                                |
| Cool-down            | `lasaitzea`                          | Glossary only; Euskalterm has no _vuelta a la calma_                                  | None found                                                                               |
| Stretch              | `luzaketa`                           | Euskaltzaindia and Elhuyar, as a sports word; Euskalterm (4); glossary                | `luzatze` (4), `tiramendu` (3)                                                           |
| Push-up              | `flexioa`                            | Elhuyar; Mondragon; a Euskaltzaindia example                                          | None needed                                                                              |
| Jump rope            | `sokasaltoa`                         | Glossary; Euskaltzaindia; Euskalterm (4); Elhuyar                                     | `sokadantza` (Elhuyar)                                                                   |
| Medicine ball        | `baloi medizinala`                   | Euskalterm (4)                                                                        | None needed                                                                              |
| Row                  | `arrauna`                            | The sport, in Euskaltzaindia and Elhuyar; the gym exercise takes its name             | `arraunketa`, for the sport                                                              |
| Effort               | `ahalegina`                          | Glossary; Elhuyar                                                                     | `esfortzua`; dropped to have one word                                                    |
| Interval             | `tartea`                             | Elhuyar; Euskalterm (4)                                                               | Interval training is `entrenamendu txandakatu` in Euskalterm                             |
| Set, rep, rest       | `seriea`, `errepikapena`, `atsedena` | Glossary for the first two; Elhuyar for all three                                     | `atsedenaldia` for a break                                                               |
| Round                | `erronda`                            | Transparent from Spanish and English                                                  | `txanda`, which Elhuyar has as a sports word; `erronda` there is a night watch or drinks |
| Calves               | `bikiak`                             | Glossary; Euskalterm (4); Elhuyar                                                     | `muskulu gastroknemio` (4), anatomical                                                   |
| Hamstrings           | `iskiotibialak`                      | Glossary; Elhuyar                                                                     | `izterren atzealdea`, plainer, used in some descriptions                                 |
| Lower back           | `gerrialdea`                         | Glossary; Elhuyar (`gerrialdeko`)                                                     | `lunbar`, anatomical                                                                     |
| Ankle, hip, shoulder | `orkatila`, `aldaka`, `sorbalda`     | Glossary; Elhuyar                                                                     | `mokor` for hip, `besaburu` for shoulder                                                 |
| Grip strength        | `heltze-indarra`                     | `heltze` is the act of gripping in Elhuyar, and Euskalterm has `heltze simetriko` (4) | `heldulekua` was replaced: it is mainly the handle                                       |
| Resistance band      | `banda elastikoa`                    | Glossary, which also has `minibanda` for the loop                                     | None found                                                                               |
| Pulley, cable        | `kablea`                             | Our choice, from the English _cable machine_                                          | `polea` or `txirrika` (both 4), and `polea` is what Spanish speakers say                 |

## Names kept in English

`burpeea`, `press-a`, `clean-a`, `thruster-a`, `wall ball-a`, `muscle-up`, `front lever`, `L-sit`, `hollow hold-a`,
`dead bug-a`, `bird dog-a`, `push press`, `devil press-a`, `man maker-a`, `kettlebell`, and the formats `AMRAP` and `EMOM`.

- **Why:** we know no established Basque name, and a translation nobody uses would be harder to recognize or search for. The
  glossary does the same with `burpeeak` and `bankuko press-a`.
- **Price:** whoever does not know the English name learns nothing from it, so the animation and description must explain it.
  The Basque voice cannot read English either, so these words are respelled for it when its clips are made.
- **Endings:** `press-a` with a hyphen but `squata` and `burpeea` without, as the glossary writes them. We have not checked this
  against Euskaltzaindia's spelling rules.
- **Snatch** is the exception: `arrankada`, from Spanish _arrancada_, beside an English `clean`. Elhuyar and Euskalterm have
  _arrancada_ only as a rush, a start or a boat's momentum, so nothing we found supports it for the lift.

## Words we replaced

| Before                                | Now                                 | Reason                                               |
| ------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| `Squat-a`, `Pisu-hila`, `Soka-saltoa` | `Squata`, `Pisu hila`, `Sokasaltoa` | Spelling of the glossary                             |
| `Plank-a`, `Tiraketa` (pull-up)       | `Ohola`, `Dominada`                 | Words of the glossary                                |
| `mankurna`                            | `mankuerna`                         | Word of the glossary                                 |
| `gerri-eremua`                        | `gerrialdea`                        | Word of the glossary                                 |
| `beroketa`, `esfortzua`               | `berotzea`, `ahalegina`             | One word per idea                                    |
| `intervaloak`                         | `tarteak`                           | A Basque word exists                                 |
| `heldulekua` (grip strength)          | `heltze-indarra`                    | The old word is the handle                           |
| `Hormako eserlekua` (wall sit)        | `Squat isometrikoa horman`          | The old name was a seat on a wall                    |
| `Denborarako` (for time)              | `Erlojuaren kontra`                 | "Against the clock" says what to do                  |
| `Ez.` / `Es.` (left, right)           | `Ezk.` / `Esk.`                     | One letter apart, and _ez_ means "no"                |
| `Erremu-tarteak` (rowing intervals)   | `Arraun-tarteak`                    | In Elhuyar `erremu` is an old northern word for alms |
| `Bizepea`                             | `Bizepsa`                           | All the dictionaries have `bizeps`                   |

## Known problems

What the comparison showed in the current texts.

**Probably wrong**

- **`Errotadore-kaxa`** (rotator cuff): literally a box, where English and Spanish have a cuff. No source we consulted has the
  Basque term. Ask someone in health care before changing it.

**Two words for one idea**

- **Curl:** `beso-tolestura`, `mailu-tolestura` and `curl`.
- **Dip:** `dip-a` and `fondoa`.
- **Raise:** `jasotzeak` and `altxatzea`, even for the lateral raise and its cable version.
- **Extension:** `luzapena` and `luzatzea`, even for the triceps.
- **Lunge:** `aurrerapausoa` to the side, but `urratsa` with a jump or as a curtsy.
- **Dumbbell:** `mankuerna`, but only `pisuarekin` in three names.
- **Kettlebell:** `kettlebell-arekin`, `kettlebellarekin` and `kettlebellekin`.
- **Cable:** `kablean`, and once `polean`.
- **Grip:** `heldura estua` and `heldura neutroa`. In Euskaltzaindia and Elhuyar, `heldura` is a northern word for help or progress;
  `heltze` has better support.

**Changing a name** means a new voice clip as well (`docs/workout-model.md`, the voice section), and the Basque address of a page
never changes once live.

## Not consulted yet

Two official dictionaries would be the next step. We found them but could not read them: [physical education][pe] and
[sports equipment][equipment], both from the Basque Government. Some of their terms appear in Euskalterm.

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

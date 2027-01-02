# Routine generator

Builds one routine on the device from a few answers: what to train, how long, with what. It reuses the
engine of the plan generator ([plan-generator.md](plan-generator.md)), which already picks exercises,
sets, reps and rest for a week. What a good routine is, beyond strength, and how the profile should shape it
are in [routine-criteria.md](routine-criteria.md).

**Status:** built: all five packages and the first round of step 6. Update this file in the same change as the code.

## What the user does

> **Make me a routine** → Upper body, 45 minutes, home equipment → a routine to read → "Another one", or
> swap an exercise → **Start**.

The answers are remembered, so the second time it is one tap to a new routine.

## Principles

- **No AI and no network.** It is instant, free and works offline in the three languages.
- **Library first.** A hand-written routine that fits the answers is offered above the generated one.
- **Fill the time with useful work, or say so.** A shorter routine is better than padding.
- **Rules are data**, in `src/data/planTemplates.ts`, each with its reason. No coach reviews them:
  they follow published guidance and the checks in [Quality](#quality).
- **Pure and seeded.** The same answers and seed give the same routine.

## Where the engine stands

Measured on 2026-12-26 by asking `generatePlan` for one training day, without library plans: every goal
except sport, every level, equipment preset and area to go easy on, three seeds (540 per length).

| Session | Average time filled | Under 70% | Over 110% |
| ------- | ------------------- | --------- | --------- |
| 20 min  | 90%                 | 0         | 28        |
| 30 min  | 79%                 | 10        | 0         |
| 45 min  | 75%                 | 162       | 0         |
| 60 min  | 65%                 | 322       | 0         |
| 75 min  | 54%                 | 425       | 0         |

1. **It can only shrink.** `fitDay` trims a template of fixed size. At full size, with a warm-up, a push
   day for general fitness takes 18 to 26 minutes depending on the level, and full body 24 to 39.
2. **One day is always full body A**, or the conditioning circuit. The upper, lower, push, pull and
   mobility templates exist but nobody can ask for them.
3. **Only straight sets**, apart from the conditioning circuit. In 20 minutes it drops exercises that
   would fit in pairs.
4. **It does not know what was trained yesterday.** History only makes known exercises more likely.
5. **Few choices without equipment.** After the skill lifts, bodyweight leaves 1 vertical pull, 4 rows
   and 1 or 2 vertical presses. "Another one" will repeat there, whatever the algorithm. See
   [Gaps without equipment](#gaps-without-equipment).

The library covers part of it: 45 minutes in a gym well, but no routine lists the advanced level at 20
to 30 minutes at home, and nothing at all fits 75 minutes at home. That is where generating helps most.

## Design

### Answers

| Question                                                                               | Options                                                                                            | Default                           |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------- |
| Focus                                                                                  | Surprise me, full body, upper, lower, push, pull, core, conditioning, easy cardio, mobility, sport | Surprise me                       |
| Goal                                                                                   | Strength, muscle, general fitness; hidden for conditioning, easy cardio, mobility and sport        | Last answer, else general fitness |
| Time                                                                                   | 20, 30, 45, 60, 75 minutes                                                                         | Last answer, else the generator's |
| About you: level, equipment, areas to go easy on, cardio outside the app, balance work | The plan generator's (`PersonalQuestionsFold`). Always folded, with a summary line and "Change"    | What the app already knows        |

Only focus, goal and time are asked up front. The known answers come from `suggestionPreferences`. They are
stored under their own key, so a quick routine never changes the answers behind the user's plan.

```ts
export type RoutineRequest = {
  focus: RoutineFocus // 'auto' is resolved before generating
  sport?: SportId // what a 'sport' routine is for
  goal: 'strength' | 'muscle' | 'fitness'
  minutes: number
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
  balance?: boolean // a balance exercise always or never; missing goes by age
  otherCardio?: 'little' | 'some' | 'plenty' // cardio outside the app; missing means not said
}

export function generateRoutine(
  request: RoutineRequest,
  context: GeneratorContext & { recentMuscles: ReadonlyMap<MuscleId, number> },
): { routine: RoutineInput; notes: GeneratorNote[] }
```

### Pipeline

```
request + context
  1. resolve focus     "Surprise me" -> what the week lacks, what works the regions that are behind, or what was trained least recently
  2. choose template   A or B variant, by the seed
  3. fill slots        pickExercise, as in plans, avoiding what was just trained
  4. prescribe         prescriptionFor, as in plans
  5. warm-up           warmupBlock, as in plans
  6. fit the time      pair, then trim; or grow
  7. name, describe    i18n keys, without the weekly progression text of plans
```

`buildDay` is split so that both generators share steps 3 to 5. The output of plans must not change in
that step: their snapshots prove it.

### Focus

- Full body, upper, lower, push and pull use today's templates and their B variants. Legs is the same as
  lower, so it is not offered twice.
- **Core** is new: anti-extension, rotation or side work, hip flexion or lower back, and a carry when
  there is equipment. The catalog has one `core` pattern, so its slots use `focus` muscles and `onlyIds`.
- **Conditioning** picks between the circuit and the intervals templates.
- **Easy cardio** is one steady effort for the whole time, with no warm-up block: at a pace where you can still talk it is its own.
  Balance work still comes before it when due. A run stays within the [limit](#longest-run);
  past it, it proposes another movement. Plans cap the time by level, but here the user chose it.
- **Mobility** has three slots today, too few for 20 minutes. It becomes a circuit of holds and moves
  covering hips, ankles, spine and shoulders.
- **Sport** has rules of its own: see [Sport focus](#sport-focus).
- **Surprise me** scores each focus by the days since its muscles did real work (`muscleWork`, level 2 or
  more, from the sessions). Without history every focus is equally likely. History steers nothing else:
  whoever picks a focus means it. The page says why, in one line.
- **What the week lacks** comes before that, in two of three turns, so that "Another one" still leads to strength. After two
  strength days in the last seven (three when the goal is strength or muscle), it offers cardio when there was none, and then mobility.
  - Cardio is easy, or conditioning when no region worked today or yesterday. It counts as done with 15 minutes in all, or with
    a session made mostly of circuits, intervals or an AMRAP. "Plenty" of cardio elsewhere counts too.
  - Mobility counts as done with a session of it; warm-ups do not count.
  - The app does not see walks or matches, so the line says what the routine adds, never what the user failed to do.
- **Twice a week for every region** (`coveringFocus`), the guideline: when two or more of legs, push and pull have had fewer than two
  days in the last seven, four of five turns work them together. That is full body when all have rested since the day before
  yesterday, or upper body when only the legs have not. Without any history nothing changes.
  - Simulated over 8 weeks of 45 minutes for general fitness, at home: each region works 1.7 times a week with two days, 1.8 with
    three, and 1.8 to 2.0 with four. It was 1.1 to 1.2 with three and four. Cardio or conditioning is 16 to 18% of the routines,
    and mobility 14 to 19%.
  - On consecutive days there may be nothing rested. Then it draws any strength focus, so some muscles work two days in a row.

### Longest run

`src/lib/runs.ts`, for routines and plans. A run is at most 10% longer than the longest of the last 30 days, in whole minutes: over that went with
more injuries ([criterion 14](routine-criteria.md)). It starts at 30 minutes, or 45 when running is one of the user's sports, because the app
does not see the runs outside it. Both starts, and using time for distance, are our choice.

- Who ran 20 minutes or more in one session of those days gets the run up to the limit and a walk for the rest, when the run is at
  least half of the time. So the run grows a little each time, with no jump between the lengths offered.
- Otherwise, when the time asked would pass it, easy cardio and interval days use another movement. Ready-made routines with more running are not offered.
- The text of an easy run says to add 2 or 3 minutes; the other movements add 5.
- What the user makes longer by hand is not limited, and neither are the ready-made plans.

### Coming back after a break

`src/lib/trainingBreak.ts`. After 28 days without a session, and for two weeks from the first one back, the page asks "Coming back after a
break?". It starts easier until the user chooses "As usual", because the app does not see training elsewhere. The answer is kept for that break only.

- One set or round less of everything, never below two, or one accessory less when all have two; the time in the name goes down with it. No jumps, intervals or AMRAP, and "Surprise me" has
  no conditioning. The text says to use lighter weights, as the workout still fills in the last ones.
- Easy cardio and mobility stay as they are, and no ready-made routine is offered in place of the lighter one.
- Weekly plans do not ask yet. The days and the amounts are our choice.

### Fitting the time

The target is 85 to 100% of `sessionBudgetSeconds`.

**When it is too long**, in this order:

1. **Pair** two exercises into a superset, a `circuit` of two, before removing any.
2. Then trim in the plan generator's order: finisher, accessories, sets. What was removed goes back first
   if room is left.
3. In strength, shorten the rest of the main lifts to 120 s, then 90 s. Only then does the note say that the
   session may run long.

When this leaves an exercise with a single set, the exercises with most sets give it one.

A template that starts over 10 sets per muscle is reduced before any of this.

**When it is too short**, one addition at a time until it fits:

1. A **second set** for any exercise that has only one, then the template's **extra slots**, an ordered
   list per template: what a coach would add next. For push: a second press at another angle, side delts,
   triceps, core.
2. **One more set**, main lifts first, up to 4; beginners up to 3. A lift that starts with more keeps them.
3. A **finisher**, only for general fitness, and never after a heavy lower day or on core or mobility days.
4. **Easy cardio** in 5-minute steps, up to 20 minutes (30 after intervals), only for general fitness and
   conditioning.

Conditioning circuits grow only with easy cardio. Mobility flows grow to 3 rounds and may pass the exercise
limit, because their moves are easy.

It stops at the first limit it meets, whatever the time left:

- 10 sets per muscle in the session, counted as in `src/lib/planVolume.ts`;
- 8 exercises, or 6 for beginners;
- no candidate left that fits the answers.

A note then says: "About 50 minutes. More would add little today." The name uses those real minutes too.

### Cardio in general fitness

General fitness means strength and cardio ([routine-criteria.md](routine-criteria.md), criteria 1 and 5), so
a full-body routine with that goal keeps time for easy cardio, at the end. The minutes are our choice, as data in
`fitnessCardioSeconds`:

| Session     | 20           | 30    | 45     | 60     | 75     |
| ----------- | ------------ | ----- | ------ | ------ | ------ |
| Easy cardio | As a circuit | 5 min | 10 min | 15 min | 20 min |

- The strength work is fitted to the time that is left, with the rules above. Cardio may still grow when nothing
  else can. No exercise is left with one set while there is room for a second, and two accessories with one set
  each become one with two.
- **At 20 minutes** the strength work is one circuit, for every level. It takes no barbell, cable or machine,
  which nobody can hold between rounds, and no carries. It has 3 to 5 exercises, always a leg, a push and a
  pull, and gives up the last ones when that lets it do another round.
- The other focuses and goals do not change. Weekly plans have their own rules:
  [General fitness](plan-generator.md#general-fitness).

**Cardio outside the app.** Whoever already runs or rides needs less of it here. The profile asks how much, and the
generator page too, where the answer counts for that visit. Not answered means the whole amount, because the name
promises cardio. The app does not guess it from history, which only has what was logged.

| Answer                       | 20                      | 30    | 45     | 60     | 75     |
| ---------------------------- | ----------------------- | ----- | ------ | ------ | ------ |
| Little or none, not answered | Circuit                 | 5 min | 10 min | 15 min | 20 min |
| Some                         | Circuit                 | 5 min | 5 min  | 10 min | 10 min |
| Plenty                       | Straight sets, or pairs | None  | None   | None   | None   |

"None" means that no time is kept: easy cardio still comes last if time is left, as in the other focuses. About half
for "some" is our choice.

Measured on 2026-12-27 over 324 routines per length (levels, equipment presets, sore areas, six seeds): all have
their cardio or circuit. Before, none did up to 45 minutes. The cost is strength work, about 30%
fewer sets: from 11 to 8 at 30 minutes, 15 to 11 at 45, 20 to 14 at 60 and 23 to 16 at 75.

### Skill block

A full-body routine for general fitness opens with a short block of power, balance or agility after the warm-up, from 30 minutes
on. Why, and what comes next (jumps, agility, age): [routine-criteria.md](routine-criteria.md#the-qualities).

- **They take turns**, by the shares of [Age](#age) and one draw from the seed, in a stream of its own (`skillsFor`).
  Power has the low end of the draw and balance the high end, so with age the same seed only gains.
- **Every routine has at least one.** Agility has a quarter of the turns at any age (`AGILITY_SHARE`), because it still helps past 60, so power
  stops at three quarters, from 55. With balance never, power has its turns. Sore knees rule out agility, and power has those too.
- **Agility** is one of `agilityDoses`: lateral shuffle or box shuffle for 15 s, or a shuttle run of 40 m from intermediate. 4 bouts
  with 45 s of rest, or 3 below 45 minutes and for beginners. It costs as many strength sets as power.
- **Balance and another one due:** from 60 minutes each has a block. Below that, balance takes the place of the last warm-up exercise.
- **Power** is one of `groundedPowerIds`, which nobody has to jump for: fast sit-to-stand, chest pass, rotational throw
  and kettlebell swing. 3 x 5 (3 per side) with 60 s of rest, and 2 sets below 45 minutes, where 3 ran over the time.
  A sore back leaves out the swing and the rotational throw, sore shoulders leave only the legs
  (`powerExcept`). Without equipment it is always the fast sit-to-stand.
- **Half of the power blocks are jumps**, for who is ready for them: see [The jump ladder](#the-jump-ladder).
- **Balance** is the block of [Balance work](#balance-work).
- **It counts toward the exercise limit.** When the routine is full, the last accessory gives way, never the only leg, push
  or pull exercise (`roomForSkill`).
- Its time is kept before fitting the strength work, as for cardio. `fitDay` would drop it to keep three sets of the main
  lifts.
- The description says which one it is and how to do it.
- **Strength routines** (full body, 30 minutes or more) have power or jumps before the main lift, by the same share of [Age](#age), and
  no agility. The main lifts come first: `buildFocus` also makes the routine without the block, and keeps that one when a main lift
  would lose a set or the time would run over. Muscle routines have no block.

Measured on 2026-12-27 over 216 routines per age, length and level, in strength sets for beginner, intermediate and
advanced. None lost a leg, push or pull exercise to it. 6 of 648 at 30 minutes may run a little long, and say so.

| Age             | 30 min          | 45 min             | 60 min             |
| --------------- | --------------- | ------------------ | ------------------ |
| Without a block | 7.9 / 9.0 / 8.5 | 10.4 / 12.1 / 11.2 | 12.2 / 14.6 / 15.9 |
| 40              | 6.3 / 7.2 / 7.5 | 8.5 / 8.9 / 9.1    | 10.3 / 13.5 / 14.5 |
| 55              | 6.3 / 7.0 / 7.3 | 8.3 / 8.8 / 8.8    | 10.1 / 12.3 / 12.1 |
| 70              | 6.1 / 6.9 / 7.2 | 8.1 / 8.7 / 8.5    | 10.0 / 11.8 / 11.3 |

In strength routines, sets with the block and in the same routine without it, when power is due. What gives way is
about one accessory, never the only leg, push or pull exercise. "Kept" is how often there was room.

| Minutes | Sets with the block | Sets without it    | Kept             |
| ------- | ------------------- | ------------------ | ---------------- |
| 30      | 6.0 / 6.0 / 6.0     | 6.7 / 6.9 / 6.9    | 73 / 63 / 63%    |
| 45      | 8.0 / 7.3 / 7.5     | 9.7 / 10.2 / 10.1  | 51 / 67 / 64%    |
| 60      | 12.4 / 13.2 / 12.7  | 14.3 / 15.9 / 14.3 | 100 / 59 / 37%   |
| 75      | 14.8 / 17.8 / 17.4  | 17.3 / 19.3 / 19.2 | 100 / 100 / 100% |

### Pairs

- Opposite movements only: push with pull, or a leg exercise with core or an upper-body accessory. Never
  two exercises for the same muscles.
- Beginners pair only accessories, except in the circuit of a [short routine](#cardio-in-general-fitness).
- Never the main lifts of a strength routine. In the others they are paired last.
- Never a barbell, cable or machine with another of those, a bench or a bar: in a busy gym nobody can hold
  both. Carries are never paired.
- Their set counts differ by one at most, and the pair does the smaller number.
- The rest goes after the pair, as long as the longer of the two asked for.

EMOMs and ladders stay out of the first version. They suit conditioning, and the finisher covers it.

### Another one

A new seed, the best of 8: at least half of the exercises change, and it has as little as possible from the three
routines before, too (`anotherSeed`). "Surprise me" opens with the focus that suits the week and then moves away from
the ones just shown. Unlike in plans, exercises done before get no preference: starred ones keep it. The
last result of the same answers is remembered, so opening the page tomorrow does not repeat it. When
the equipment leaves no other choice, the page says so and suggests swapping instead.

### Shorter, longer, easier, harder

The fitting rules also work on a routine the user already has, next to "I don't have this" in
`TailorBlocks`, with Undo:

- **Shorter / longer:** about 10 minutes less or more, with the rules above. Existing blocks have no
  role, so it is inferred: the first two loaded multi-joint exercises are main, isolation and core are
  accessories. Shorter takes easy cardio, then one accessory, then sets from the bottom up. Warm-ups and
  cool-downs stay. A press that cannot move 3 minutes says so.
- **Harder** moves two exercises per press, main lifts first, one step each: one more set, up to 4 (3 for
  beginners); then 2 more reps, up to 15; then a harder variation, from
  8 reps again: the next step of its family, else an alternative one level up
  ([Families](routine-tailoring.md#families)). Adding reps works about as well as adding
  weight for muscle, and weight is slightly better for strength [16], so the app never guesses a weight.
  Exercises with optional dumbbells and nothing else left to add are named as ready for a light one, when
  the user has dumbbells (`dumbbellHints`).
- **Easier** is the same steps down: a set less, never below 2; then 2 reps less, never below 5; then an
  easier variation. Weights are left alone, except where a swap clears them. The order is our choice.
- Blocks that are a unit (EMOM, ladder, for time) change rounds or time, never their exercises.

### Screen

`/routines/generate`, one page: the answers on top, the result below, so changing one updates it.

- While the result is further down than the screen shows, the bottom bar names it and goes to it: "See the routine: Full body, 30 min"
  (`useBelowView`).
- The result is `TailorBlocks` over a draft: swap, amounts and remove work as on a library page.
- Bottom bar: **Start** (saves and opens the workout) and **Save for later**. **Another one** sits next
  to the routine's title, and asks first when the user has changed something.
- A library routine that fits is one card above: "Ready-made: Home upper, 45 min".
- The page keeps a draft and shows `PlanDisclaimer`.
- Links: "Make me a routine" on the home, with "Library", "Create with AI" and "Build manually", and in `StarterPicker`. The library shows
  it when a search finds nothing.

The saved routine is a normal one, with `libraryRoutineId: null`. Names say what it is ("Upper body, 45 min")
and are numbered when taken.

## Quality

Each rule says what it rests on; the numbers point to [Sources](#sources). A rule marked "our choice" is
a cautious decision, not a finding. When a rule changes, change its row here in the same commit.

| Rule                                                        | Basis                                                                                                                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Main lifts first                                            | Strength gains are larger for what is done at the start of the session [1]                                                                                                       |
| Short sessions keep a leg, a push and a pull                | The minimum recommended when time is short [2]                                                                                                                                   |
| Pair before removing exercises                              | Less time with similar volume and long-term gains [3], about half the time in some studies [2]. It feels harder [2, 3]                                                           |
| Pair opposite movements, never the same muscles             | Opposite pairs keep the repetitions; same-muscle pairs lose volume [3]                                                                                                           |
| Beginners pair only accessories                             | Our choice. The studies are mostly on young trained men [3], and pairing heavy free-weight lifts tires more, so beginners are advised to use machines for it [2]                 |
| A new exercise before more sets, and no growing past 4 sets | 2-3 sets per exercise are enough for strength [1]; gains level off after about 2 direct sets in a session [4]. Stopping at 4 is our choice                                       |
| At most 10 sets per muscle in a session                     | Muscle gains level off after about 11, with indirect sets counted as half [4]. Little return, not a safety limit. Rounding down to 10 is our choice                              |
| Sets, reps and rest of the plan generator stay              | Rest of 1-2 minutes for beginners and 2 or more for the rest is advised in [2], but [1] found no clear effect of rest on strength. Muscle grows over a wide range of reps [1, 2] |
| Short warm-up in short sessions                             | Little support for general warm-ups when time is short; warm-up sets of the lift matter for heavy loads [2]. See [Warm-up sets](#warm-up-sets)                                   |
| At most 8 exercises, 6 for beginners                        | Our choice. Older guidelines used 8 to 10 [1]                                                                                                                                    |
| Avoid what was trained in the last two days                 | Our choice, and only a preference: none of the sources gave a recovery time. Frequency matters little when the weekly work is the same [1, 2]                                    |

**Lead lifts.** Some good exercises make a poor lead: pike holds, the holds of `stillHoldIds`, renegade rows, towel pulldowns, thrusters.
In a one-day routine the main and secondary slots take them only when nothing else fits; the stations of a
conditioning circuit are free to use them. In strength and
muscle, the same goes for exercises without equipment when there is something to load. This is our choice,
made after reading the first routines: progress there needs a load that can grow. The weekly plans keep their
own picks. Shoulder-blade drills never lead.

**A focus with no exercise.** When the answers leave none for the chosen focus, the page says so and shows no
routine. Since the fist push-up no answers do, so this only guards against changes in the catalog. "Surprise me" never lands on one.

Tests over every focus, goal, level, length, equipment preset and area to go easy on, with several seeds:

- Never over the budget, except with an `over-budget` note.
- At least 80% filled at 20, 30 and 45 minutes. When it is less, a note says why, and a coverage report
  lists those cases without failing.
- No missing equipment, excluded exercise, level above the user's without a note, or repeated exercise.
- The limits above hold, and no pair breaks its rules.
- Main lifts come before accessories, and a full-body routine always has legs, push and pull when the
  equipment allows it.
- "Another one" changes half of the exercises when there are enough candidates.

Then I read 30 generated routines, spread over the answers, and judge each one: would it make sense as a
session, in this order, for this person? Every bad one becomes a rule and a test. This finds poor routines
on paper, not how they feel: impressions from real use matter more.

## Steps

Each can be committed alone and passes `/check`.

1. **Share the engine.** Split `buildDay`; add `src/lib/routineGenerator.ts` with focus and seed, still
   without growing. _Done when_ plan snapshots are unchanged and every focus gives a routine.
2. **Fit the time.** Growing, extra slots, pairs, limits and notes. _Done when_ the tests above pass and
   the 30 routines have been read.
3. **The screen**, with the library match, draft, links and copy in en, es and eu. **First release.**
4. **Recent training.** Surprise me from history, and avoiding what was just trained. Until then,
   "Surprise me" draws a focus by the seed.
5. **Shorter, longer, easier, harder** on any routine.
6. **Fill the gaps.** Use the coverage report to add bodyweight pulls and presses to the catalog, checking
   first that no existing exercise already does the job, and library routines where few fit. _Done_ for no
   equipment: [Gaps without equipment](#gaps-without-equipment).

## Gaps without equipment

Exercises that fit the `none` preset (`exerciseFitsOptions`), for beginner / intermediate / advanced,
measured on 2026-12-30 after the additions below. A door adds one horizontal and one vertical pull:

| Pattern         | No sore area | Knees     | Lower back | Shoulders     | Wrists        |
| --------------- | ------------ | --------- | ---------- | ------------- | ------------- |
| Horizontal pull | 3 / 4 / 4    | same      | same       | same          | same          |
| Vertical pull   | 1 / 1 / 1    | same      | same       | same          | same          |
| Horizontal push | 5 / 8 / 11   | 3 / 6 / 9 | 5 / 8 / 11 | 5 / 7 / 9     | 0 / 1 / 1     |
| Vertical push   | 1 / 4 / 5    | 1 / 4 / 5 | 1 / 4 / 5  | **0 / 0 / 0** | **0 / 0 / 0** |

Added:

- **Straight-leg table row**, level 2. Bent knees, straight legs and then raised feet is the order that
  coaches give [17, 18, 19]. A table can tip, so its text asks to test it first [18, 19]. It only stands in
  for people without weights or a bar (`betterGear`): the others have better rows.
- **Fist push-up**, level 2, for sore wrists. With a straight wrist the force goes through the joint
  differently, and two small studies favor it [13, 20]; a physiotherapist and a strength coach suggest it
  as long as it does not hurt [21, 22]. Daily knuckle push-ups once led to stress fractures in the hand
  [23]. The level is our choice. It is the same work as a push-up, so slots only draw it when nothing else
  is left (`standInIds`), "Harder" never offers it, and "Surprise me" does not land on a push day that has
  nothing else. Beginners get it with the note that it is a level up.
- **Y-T-W raise** no longer needs dumbbells: they are its `optionalEquipment`. It fills the rear-delt slot.
- **Optional dumbbells** also on the walking lunge, split squat, Bulgarian split squat, step-up [28, 29, 30],
  glute bridge [31, 32], single-leg glute bridge [33], Cossack squat (light) [34], single-leg calf raise [35]
  and back extension [36]. Each text says where to hold the weight, and to wait until the exercise is easy
  without it.
- **Reverse and lateral lunge** no longer need dumbbells either: their own texts said to start without
  weight. They fill lunge slots without equipment. With dumbbells nothing changes: `canBeLoaded` and
  `dumbbellLungeIds` keep them among the loaded lifts, and without any the reverse lunge is not a heavy
  lift and gets no warm-up sets.
- **Door row and door pulldown**, level 1, with two knotted sheets shut in a door [38, 39]. They need the
  `door` equipment, which no preset has: the door must be solid and open away from the user, so that the
  pull keeps it shut [40]. The picker and both texts say so. Sitting with bent knees is our choice of start
  for the pulldown; the source lies down with straight legs and bends them to make it easier [38]. Next to a
  door the towel pulldown is no last resort, so the two take turns.
- **Wall push-up**, level 1, only for beginners without weights [41]. It stays out for sore wrists, like the
  incline push-up.
- **Knee push-up**, level 1, also only for beginners without weights: the step between the wall and the floor
  ([Families](routine-tailoring.md#families)). It stays out for sore wrists, and for sore knees, which carry the weight.
- **Raised-feet pike push-up**, level 2, on a low step of the stairs [42, 43]. The level is our choice: one
  source wants three sets of 8 to 12 on the floor first [43], and the text says to wait until those are easy.
- **Floor dip**, level 1, for the triceps slot [45, 46]. It stays out for sore shoulders and wrists. The
  bodyweight triceps extension on the wall went from level 2 to 1: the distance to the wall sets how hard it is.
- **Stand-ins for the accessory slots** (`accessoryStandIns`): without the gear that isolates the muscle, the
  diamond push-up also fills the triceps slot (it had the most triceps activity of eight exercises in a study
  of 15 women [47]), and the prone row and reverse snow angel the rear-delt slot.
  A session has at most two of the prone row, the snow angel and the Y-T-W raise (`proneLiftIds`): all three
  lift the arms face down. The time goes to core work, easy cardio or more sets.
- The library routine `no-equipment-upper`: there was no upper-body routine without equipment.

Left open, because no answer was good enough:

- **Overhead pushing with sore shoulders.** Guidelines for shoulder impingement keep the work below
  shoulder height until the pain has settled [24], and none of the pages read offers an overhead press
  without equipment [24, 25, 26, 27].
- **Overhead pushing with sore wrists.** The dolphin pose is the only candidate. Only yoga teachers back
  it, and only one of the pages read explains it.
- **A harder vertical pull, and any level 3 pull.** One coach makes the towel pulldown harder by staying on
  the toes; no second source was found.
- **A rear-delt fly or face pull on the door sheets.** One coach describes the fly [44], and no second source
  was found. The wall walk was only read in search summaries.
- **The "back widow"**, lying on the back and pushing the elbows into the floor, trains what the prone row
  does, and neither source gives it a level.

No optional dumbbells, on purpose:

- **Another exercise already is the loaded version:** bodyweight squat and sit to stand (goblet squat), table
  and prone rows (dumbbell rows).
- **The weight is not a dumbbell:** pull-ups and dips take a belt or a vest, push-ups and planks a vest or a
  plate. The catalog has none of them as equipment.
- **Jumps, landings and skills,** where speed or control matters more than load. The jump lunge is the
  exception. The step-down is slow control work, so it stays without weight too.

## Implementation

Packages for one agent each. 2 and 3 can run at the same time once 1 is in: they share no files. Copy
changes go in en, es and eu together. Nobody commits; the lead reviews the diff, runs `/check` and does the
reading in [Quality](#quality).

| Package         | Owns                                                                                                                         | Needs |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1. Engine       | `planGenerator.ts`, `planTemplates.ts`, new `routineGenerator.ts`, copy under `routineGenerator.*` except `page`             | -     |
| 2. Time fitting | New `sessionFit.ts`, `planTemplates.ts`, `routineGenerator.ts`                                                               | 1     |
| 3. Screen       | New `RoutineGeneratorPage.tsx`, `routineGeneratorOptions.ts`, `App.tsx`, home links, drafts, copy in `routineGenerator.page` | 1     |
| 4. History      | New `recentTraining.ts`, `routineGenerator.ts`, one line in the page                                                         | 2, 3  |
| 5. Adjust       | New `adjustRoutine.ts`, `TailorBlocks.tsx`                                                                                   | 2     |

### Contract

`src/lib/routineGenerator.ts` exports this from package 1 on, and later packages do not change it:

```ts
export const routineFocusIds = [
  'auto',
  'full-body',
  'upper',
  'lower',
  'push',
  'pull',
  'core',
  'conditioning',
  'cardio',
  'mobility',
  'sport',
] as const
export const routineGoalIds = ['strength', 'muscle', 'fitness'] as const
export const routineMinutes = [20, 30, 45, 60, 75] as const

export type RoutineRequest = {
  focus: RoutineFocus
  goal: RoutineGoal
  minutes: number
  experience: ExperienceLevel
  equipment: EquipmentId[]
  easeOn: EaseOnArea[]
}
export type RoutineContext = Omit<GeneratorContext, 'useLibrary'> & {
  recentTraining?: RecentTraining
}
export type GeneratedRoutine = {
  routine: RoutineInput
  /** What 'auto' became. */
  focus: Exclude<RoutineFocus, 'auto'>
  notes: GeneratorNote[]
}

/** The recent work 'auto' kept away from, for the line that says why. */
export function surpriseReason(
  requested,
  chosen,
  recent,
): { region; when: 'today' | 'yesterday' } | null
export function generateRoutine(request: RoutineRequest, context: RoutineContext): GeneratedRoutine
/** The next seed whose routine changes at least half of the exercises, or null when none does. */
export function anotherSeed(request: RoutineRequest, context: RoutineContext): number | null
/** Library routines that fit the answers, best first; none for a focus the library cannot tell. */
export function matchingLibraryRoutines(request: RoutineRequest, count?: number): DefaultRoutine[]
```

`GeneratorNoteCode` gains `short-on-purpose`, with the estimated minutes in `detail`. Package 1 adds the
code and its copy, and package 2 starts to emit it.

## Go easy on: review of the lists

The lists (`limitationRules` in `src/data/planTemplates.ts`) are shared with the weekly plans, so a change
alters both.

No guideline found gives a list of exercises to avoid. For the lower back, exercise is recommended
[5, 6] and training that includes the back and hips helped more than general exercise, with no more
problems [7]. So the lists are a cautious preference for sore days, never a claim that an exercise is
harmful, and the screen keeps saying that this is not rehabilitation.

| Area       | Also avoided                                                                                                  | Why                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Knees      | Thruster, devil press, man maker, stair climber                                                               | Fits the present list, which already avoids burpees and stair sprints. Stairs commonly hurt sore knees [9] |
| Knees      | Knee push-up                                                                                                  | Our choice. The weight rests just above the kneecap                                                        |
| Lower back | Bent-over barbell, T-bar and kettlebell rows                                                                  | The standing bent-over row had the largest spine load of the rows compared [8]                             |
| Lower back | Rowing intervals, ball slam, devil press, man maker, Russian twist                                            | Our choice. Easy rowing is already avoided, so hard rowing should be too                                   |
| Shoulders  | Cuban press, dumbbell fly, pec deck                                                                           | Arms out to the side with the forearms up, or elbows behind the body: positions to avoid [11]              |
| Shoulders  | Pullover, overhead carry, thruster, wall ball, lunge to press, snatch, devil press, man maker, burpee pull-up | Our choice. Overhead pressing is already avoided, and these hide it in another exercise                    |
| Wrists     | Burpee, burpee pull-up, bear crawl, scapular push-up, pike hold, bench dip, L-sit, downward dog, clean        | Weight on a bent-back wrist, like the push-ups already avoided. The evidence is small and mixed [13]       |

- **Lunges stay for knees.** They load the kneecap joint as much as running does and more than step-ups
  [10], but guidelines list squats and lunges among the exercises that help [9]. Preferring step-ups is a
  possible improvement.
- **Dips stay out for shoulders.** The bench dip takes the shoulder to the end of its range, the bar dip
  close to it [12].
- **Known cost:** with sore wrists and no equipment, the fist push-up is the only pushing exercise, and
  there is no overhead one. All the others put weight on a bent-back wrist.

**Jumping** is for who would rather not, or cannot, leave the floor. It avoids jump rope and double
unders, burpees (also with a pull-up), devil press, man maker, box, squat, broad, drop and pogo jumps,
jump lunges, jumping jacks, high knees, box shuffle, skater jumps, hop and hold, snap down, drop and hold, A-skips, line hops,
jump turns and the surf pop-up. Running, sprints and shuttles stay. Which exercises have jumps is our
own reading of their instructions, not a source.

## Balance work

The user says always, never or by age, the default. A session with balance work gets one balance exercise:

- right after the warm-up, because balance is best done fresh; in a mobility flow, before the circuit;
- 2 sets at the catalog target, with 30 s rest;
- drawn by the seed from `balanceIds` (tandem stance, single-leg balance, single-leg reach, tree pose);
  beginners get only the first two;
- the warm-up and the other slots never draw these exercises, so there is exactly one;
- next to a power block in a short routine, it is the last exercise of the warm-up instead.

It draws from a seeded stream of its own.

It counts toward the time and is never removed. Accessories go first. In a 20-minute session it drops to
one set before a main or secondary exercise is removed. It is not counted in the exercise limit, and "Another one"
ignores it. When every session needs it, a ready-made plan or library routine is offered only if it already trains balance.

One block per session, its size, and turning jumps off by default at that age are our own choices, not
from the guideline. Many older people can jump.

In sessions of 30 minutes or less it takes the place of the third warm-up exercise, so fewer lifts are
lost. Some still are. Measured on 2026-12-27 over 1080 strength routines per length: 128 lose a lift at
20 minutes, 228 at 30 and 161 at 45.

### Age

`ageDials` (`src/lib/ageDials.ts`) turns the age into shares of the sessions, in a straight line between two ages
(`ageCurves`). Why: [routine-criteria.md](routine-criteria.md#age-gradually). The numbers are our choice.

| Share of sessions with | Up to 40 | 50  | 60  | 65   | 70+  |
| ---------------------- | -------- | --- | --- | ---- | ---- |
| Power                  | 50%      | 67% | 83% | 92%  | 100% |
| Balance                | 25%      | 55% | 85% | 100% | 100% |
| Balance, elsewhere     | 0%       | 40% | 80% | 100% | 100% |

- The first two rows are for sessions with a skill block, where agility takes a quarter: power reaches 75% there. **Elsewhere** is any other routine or plan day, where younger people
  see nothing new and everyone has balance by 65: WHO asks for it on 3 or more days a week from that age [37].
- Without a birth year, the values are those of 40.
- **The answer beats the age.** Always and never hold at any age.
- The age goes in the context, not in the answers: it is worked out from the birth year for each routine and never stored.
- Sets, repetitions, rest and intervals do not depend on it.
- Jumps have three more values: see [The jump ladder](#the-jump-ladder).

### Sports

The sports of the profile change how often the skill block of a general fitness routine is for agility or balance
(`skillSharesBySport`, `skillShares`). Shares at 40:

| Sports                              | Agility | Balance |
| ----------------------------------- | ------- | ------- |
| None, or any other                  | 25%     | 25%     |
| Basketball, football, tennis, padel | 40%     | 25%     |
| Skiing                              | 40%     | 50%     |
| Hiking, surfing                     | 25%     | 50%     |

- With several sports, the highest share of each counts. Age adds balance on top, up to every session at 65.
- **The other answers win:** balance never stays never, and sore knees rule out agility.
- Which sports need what comes from [routine-criteria.md](routine-criteria.md#sport-by-sport). The numbers are our choice.
- Like the age, the sports go in the context and are never stored with the answers. No other routine or plan uses them, except that
  the [sport focus](#sport-focus) lists them first.

### Sport focus

One routine that prepares the body for a sport. Why: [routine-criteria.md](routine-criteria.md#criteria-for-sport-sessions).

- **The sport** is asked when the focus is chosen, with those of the profile first. A remembered sport stays, unless the profile
  names others. The goal is not asked: sets, reps and rest are those of sport plans.
- **The slots** are those of sport plans: `slotsBySport` for running, skiing, surfing, football, basketball, climbing, tennis and padel, and the general ones for the rest. Except for climbing, a leg, push or pull
  exercise that their slots leave out is not added: it is on purpose.
- **From 30 minutes it opens with power** (`sportSkills`), from the exercises that suit the sport and in the dose of the skill block. The sports
  with an agility share in `skillSharesBySport` have agility in those turns. Balance comes on top, always for
  `balanceSports` (football, basketball and skiing), by the same table for the others in it, and by age for the rest. "Never" still wins.
- **Jumps** come whenever they are due for `jumpSports` (running, basketball, football, tennis, padel), and in half of the turns for the others.
- **Yoga** is the mobility flow: a practice, not a sport to get strong for.
- **Ready-made routines** of the sport are offered, but no conditioning: preparing for a sport is not another session of it.
- **The text** says that it prepares and does not replace practice, and to leave it for another day before a match or a hard session. It never
  promises fewer injuries.

Measured on 2026-12-27 over 432 routines per sport and length. From 45 minutes nearly all have two or more exercises tagged for the sport;
the thin ones are cycling (at 20 minutes over half have fewer, at 30 one in seven), hiking at 20 minutes, and yoga for beginners. At 60 and 75 minutes some
end early, and are named by the time they take (at 75, every beginner's: six exercises do not fill it).

## The jump ladder

`src/lib/jumps.ts` decides how hard a jump may be. Why these steps: [routine-criteria.md](routine-criteria.md#the-jump-ladder).
The steps are data (`jumpLadder`), and the numbers are our choice.

| Step              | Exercises                                         | A set, up to 45                   |
| ----------------- | ------------------------------------------------- | --------------------------------- |
| 0. No jump        | `groundedPowerIds`                                | 5, or 3 per side                  |
| 1. Small bounces  | Pogo jumps, line hops, A-skips, snap down         | 10, 5 snap downs, or 5 s or 10 m  |
| 2. Jump and stop  | Squat jump, box jump, hop and hold, drop and hold | 5, 4 drops, or 3 per side         |
| 3. Travel or turn | Broad, skater and banded jump, jump turn          | 5, 6 skater jumps or 4 with bands |
| 4. Rebound        | Drop jump, jump lunge                             | 3, per side for the lunge         |

- **The first step** is 0 for beginners and 2 for the others. The last one is 1, 3 and 4.
- **Variety:** a skill block draws from the user's step and the one below it, so the same jump does not come every time.
- **Going up** takes 4 finished sessions on a step or above in the last 12 weeks (`jumpHistory`), 8 at 70. Who stops jumping
  starts lower again.
- **Age** also lowers the first step, to 1 at most from 70, and the repetitions, to 60%.
- **Soreness:** the app does not ask how the knees felt. "Go easy on" jumping or knees means no jumps, and lower back
  step 1 at most.
- **Everywhere:** no generated routine, plan or automatic swap has a jump above the step (`withJumpLimits`, worked out each
  time and never stored). The swap lists of the generators follow it too.
- **Ready-made plans and routines** go by level and age, not by history (`readyMadeJumpStep`): their author chose the jumps for
  a level.
- **In a skill block:** 3 sets with 60 s of rest (90 s for the drop jump, `restSeconds` in the ladder), 2 below 45 minutes. Never within a day of the last jumps, nor for a third time in seven
  days.
- **Sport plans** open their power days with a jump of the step, or with a throw or fast push-up if the sport uses it.
- **Jump rope, jumping jacks, high knees and burpees** are cardio and not on the ladder. Only whoever starts from step 0 at
  65 or more waits for them, until step 1.

## Warm-up sets

Lighter sets before the working sets made little or no difference at loads
of about 10 reps [14]; for loads close to the maximum they may help, and the studies disagree [15]. So:

- strength goal only, on main lifts with weights: 2 warm-up sets of 5 and 3 reps, without a load because the
  generator knows none;
- not in 20-minute sessions, which are already full;
- none for muscle or general fitness, whose sets are of 8 reps or more.

## Sources

Read on 2026-12-26. Sources 1 to 4 are about healthy adults, not injuries.

1. Currier BS, et al. American College of Sports Medicine Position Stand. Resistance Training Prescription
   for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews.
   _Med Sci Sports Exerc._ 2026;58(4):851-872. [PMC12965823](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/).
   Read: abstract, results and the first part of the discussion; the rest only searched for rest and
   recovery times. Most of its evidence is from beginners.
2. Iversen VM, Norum M, Schoenfeld BJ, Fimland MS. No Time to Lift? Designing Time-Efficient Training
   Programs for Strength and Hypertrophy: A Narrative Review. _Sports Med._ 2021;51(10):2079-2095.
   [PMC8449772](https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772/). Read: all but the end of the practical
   section. A narrative review, for people with little time and not for athletes.
3. Zhang X, Weakley J, García-Ramos A, et al. Superset Versus Traditional Resistance Training
   Prescriptions: A Systematic Review and Meta-analysis. _Sports Med._ 2025.
   [doi:10.1007/s40279-025-02176-8](https://doi.org/10.1007/s40279-025-02176-8),
   [open copy](https://eprints.leedsbeckett.ac.uk/id/eprint/11908). Read: abstract, training volume, limitations
   and conclusions. 19 studies, 313 people, mostly young trained men.
4. Remmert JF, Pelland JC, Robinson ZP, Hinson SR, Zourdos MC. Is There Too Much of a Good Thing?
   Meta-Regressions of the Effect of Per-Session Volume on Hypertrophy and Strength. SportRxiv, 2025.
   [doi:10.51224/SRXIV.537](https://doi.org/10.51224/SRXIV.537). Read: abstract. A preprint; the authors ask to
   read its cut-off points with caution.

5. National Institute for Health and Care Excellence. Low back pain and sciatica in over 16s (NG59).
   [Recommendations](https://www.nice.org.uk/guidance/ng59/chapter/Recommendations). Read: only the
   recommendations on exercise and activity.
6. George SZ, et al. Interventions for the Management of Acute and Chronic Low Back Pain: Revision 2021.
   _J Orthop Sports Phys Ther._ 2021;51(11):CPG1-CPG60.
   [PMC10508241](https://pmc.ncbi.nlm.nih.gov/articles/PMC10508241). Read: abstract and a search summary of
   its exercise recommendations.
7. Tataryn N, et al. Posterior-Chain Resistance Training Compared to General Exercise and Walking Programmes
   for the Treatment of Chronic Low Back Pain. _Sports Med Open._ 2021;7:17.
   [PMC7940464](https://pmc.ncbi.nlm.nih.gov/articles/PMC7940464/). Read: abstract and introduction. 8 studies,
   408 people.
8. Fenwick CMJ, Brown SHM, McGill SM. Comparison of different rowing exercises: trunk muscle activation and
   lumbar spine motion, load, and stiffness. _J Strength Cond Res._ 2009;23(2):350-358.
   [PubMed](https://pubmed.ncbi.nlm.nih.gov/19197209/). Read: only an excerpt of the abstract.
9. Patellofemoral Pain: Guidelines from the American Physical Therapy Association. _Am Fam Physician._ 2020.
   [AAFP](https://www.aafp.org/pubs/afp/issues/2020/1001/p442.html). Read: only a search summary.
10. Song K, et al. Patellofemoral Joint Loading Progression Across 35 Weightbearing Rehabilitation Exercises
    and Activities of Daily Living. _Am J Sports Med._ 2023;51(8):2110-2119.
    [PMC10315869](https://pmc.ncbi.nlm.nih.gov/articles/PMC10315869/). Read: abstract, results and table. 20
    healthy people, without added weight.
11. Golshani K, et al. Upper extremity weightlifting injuries: Diagnosis and management. _J Orthop._
    2017;15(1):24-27. [PMC5895929](https://pmc.ncbi.nlm.nih.gov/articles/PMC5895929/). Read: abstract and the
    passages on exercises. Advice from clinicians, not a trial.
12. McKenzie A, et al. Bench, Bar, and Ring Dips: Do Kinematics and Muscle Activity Differ? _Int J Environ Res
    Public Health._ 2022;19(20):13211. [PMC9603242](https://pmc.ncbi.nlm.nih.gov/articles/PMC9603242/). Read:
    abstract; the ranges come from a search summary. 13 experienced men.
13. Force transmission through the wrist during performance of push-ups on a hyperextended and a neutral
    wrist. _J Hand Ther._ 2018;31(3):322-330. [PubMed](https://pubmed.ncbi.nlm.nih.gov/28684196/). Read:
    abstract. 14 people. Studies on donated wrists do not all agree with it.
14. Enes A, et al. Warming up to improved performance? Effects of different specific warm-up protocols on
    neuromuscular performance in trained individuals. 2025.
    [doi:10.51224/SRXIV.559](https://doi.org/10.51224/SRXIV.559). Read: abstract. 29 trained people.
15. Ribeiro B, et al. The effect of warm-up in resistance training and strength performance: a systematic
    review. _Motricidade._ 2021;17(1):87-94. [doi:10.6063/motricidade.21143](https://doi.org/10.6063/motricidade.21143).
    Read: abstract. 11 studies.

16. Plotkin D, et al. Progressive overload without progressing load? The effects of load or repetition
    progression on muscular adaptations. _PeerJ._ 2022;10:e14142.
    [PMC9528903](https://pmc.ncbi.nlm.nih.gov/articles/PMC9528903/). Read: only a search summary. 43 trained
    people, 8 weeks, legs only.

For 17 to 36, the web pages were read by a helper agent that returned quotes; the abstracts and the
guideline [24] were read directly.

17. Ethier J. Best calisthenics workout plan. 2022.
    [Built With Science](https://builtwithscience.com/best-calisthenics-workout-plan). Read: the part on rows.
    The page gives no credentials.
18. Morrison T. Bodyweight strength at home. [Tom Morrison](https://tommorrison.uk/blog/bodyweight-strength-at-home).
    Read: the part on table rows. A mobility coach.
19. Warner J. How to do the inverted row. 2019.
    [Coach](https://www.coachweb.com/back-exercises/6907/how-to-do-the-inverted-row). Read in full. Written by a
    fitness journalist.
20. Daly BT, et al. Effect of Push-Up Position on Wrist Joint Pressures. _J Hand Surg Am._ 2018;43(4):339-345.
    [PubMed](https://pubmed.ncbi.nlm.nih.gov/29157783/). Read: abstract. 8 donated wrists.
21. Dionne C. Avoid these push-up mistakes to protect your wrists.
    [Breaking Muscle](https://breakingmuscle.com/avoid-these-push-up-mistakes-to-protect-your-wrists/). Read: the
    part on knuckle push-ups. A physiotherapist.
22. Smith S. Push-ups and wrist pain. 2022.
    [Military.com](https://www.military.com/military-fitness/ask-stew/tactical-fitness-pushups-and-wrist-pain).
    Read: the part on fists. A certified strength coach.
23. Busche MN, et al. Stress fracture of the hamate body and fourth metacarpal base following military style
    push-ups. _Knee Surg Sports Traumatol Arthrosc._ 2008;16(12):1158-1160.
    [PubMed](https://pubmed.ncbi.nlm.nih.gov/18839145/). Read: abstract. One person.
24. Hospital for Special Surgery. Shoulder Impingement Non-Operative Guidelines. 2020-2023.
    [PDF](https://www.hss.edu/files/HSSRehabilitationClinicalGuidelines-Shoulder-Impingement-Non-operative.pdf).
    Read: the four phases, not the references. Written for clinicians.
25. Hospital for Special Surgery. Exercises for Shoulder Impingement. 2026.
    [HSS](https://www.hss.edu/health-library/move-better/exercises-shoulder-impingement). Read in full.
26. Harvard Health Publishing. How to treat shoulder impingement. 2026.
    [Harvard](https://www.harvardhealth.org/pain/how-to-treat-shoulder-impingement). Read in full.
27. NHS. Shoulder pain. [NHS](https://www.nhs.uk/conditions/shoulder-pain/). Read in full.
28. Dickson J. Step-up. 2024. [BarBend](https://barbend.com/step-up/). Read in full. A certified trainer.
29. Dewar M. Split squat. 2025. [BarBend](https://barbend.com/split-squat/). Read in full. A certified strength
    coach.
30. Dickson J. Bulgarian split squat. 2024. [BarBend](https://barbend.com/bulgarian-split-squat/). Read in full.
    Also the source for the walking lunge, which it gives as an alternative.
31. Perales T. Glute bridge progressions. 2025.
    [NFPT](https://www.nfpt.com/blog/glute-bridge-progressions-adding-variety-to-a-seemingly-basic-movement).
    Read in full. The page gives no credentials.
32. Cherry H. Why the glute bridge belongs in almost every client program. 2026.
    [NASM](https://www.nasm.org/resource-center/blog/training/why-the-glute-bridge-belongs-in-almost-every-client-program).
    Read in full. A certified trainer. Says to add weight once control is good, not where to hold it.
33. Readman M. Single-leg glute bridge. 2024.
    [mindbodygreen](https://mindbodygreen.com/articles/single-leg-glute-bridge). Read in full. An editor, with a
    yoga teacher.
34. Barr A. Cossack squat. 2024. [BarBend](https://barbend.com/cossack-squat/). Read in full. A certified strength
    coach.
35. PureGym. Single-leg calf raises.
    [PureGym](https://www.puregym.com/exercises/legs/calf-exercises/single-leg-calf-raises/). Read in full. No
    author. It holds two dumbbells; one, with a hand on the wall, comes from search summaries only.
36. Matthews M. Back extensions. 2026. [Legion](https://legionathletics.com/back-extensions/). Read: about three
    quarters. A certified trainer.
37. Bull FC, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour.
    _Br J Sports Med._ 2020;54(24):1451-1462. [PMC7719906](https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/).
    Read: the recommendation for older adults.
38. Ethier J. The best at-home back workout.
    [Built With Science](https://builtwithscience.com/workouts/best-at-home-back-workout/). Read in full.
39. Back workout at home. [Coach](https://www.coachweb.com/back-workouts/8908/back-workout-at-home). Read: the
    bed sheet row.
40. TRX. How to get started with your suspension trainer.
    [TRX](https://www.trxtraining.com/train/how-to-get-started-with-your-trx-suspension-trainer). Search summary
    only: a door that opens away from you, and a hard pull to test it.
41. Wall push-ups. [Healthline](https://www.healthline.com/health/fitness-exercise/wall-pushups). Read in full.
42. CrossFit. The handstand push-up.
    [CrossFit](https://crossfit.com/essentials/hspu-and-you-master-the-movement). Read: the version with the toes
    on a box.
43. Nail the handstand push-up. [Experience Life](https://experiencelife.lifetime.life/article/nail-the-handstand-pushup-with-this-4-phase-program/).
    Read: the four phases.
44. Ethier J. The best shoulder workout at home. 2020.
    [Built With Science](https://builtwithscience.com/best-shoulder-workout-at-home/). Read in full.
45. Mazzo L. Triceps dips. 2024. [Peloton](https://www.onepeloton.com/blog/triceps-dips). Read in full. Quotes an
    instructor and an exercise scientist.
46. Yovino K. Bodyweight triceps exercises.
    [Set For Set](https://www.setforset.com/blogs/news/bodyweight-triceps-exercises). Read in full. A certified
    trainer.
47. Boehler B, et al. Best triceps exercises. 2011.
    [ACE](https://www.acefitness.org/certifiednewsarticle/1562/ace-study-identifies-best-triceps-exercises/). Read in
    full. 15 women aged 20 to 24, paid for by ACE.

The prescriptions and splits come from the plan generator and have no recorded source.

## Later

- **Growing in plans too.** Long plan sessions have the same problem, but there the limit is the week:
  more work every day adds up. Needs a weekly limit per muscle first.
- **Bringing in a routine with the user's own AI,** from a photo or a text. Changing one and creating one from words are built:
  see "Change with AI" in [routine-tailoring.md](routine-tailoring.md#change-with-ai). Creating has a tile on the home and a card under the generated routine.

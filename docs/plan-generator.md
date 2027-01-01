# Plan generator

An on-device generator that builds a training plan from a few answers: goal, experience, times a
week, session length and equipment. It sits next to the AI-assisted import described in
[training-plans.md](training-plans.md). The generator covers the common case offline and
deterministically, and the AI import stays for unusual briefs.

The routine library (`src/data/defaultRoutines/`) already holds hand-written, hand-timed split
days: full body A/B, 5x5 A/B, upper/lower, push/pull/legs and one main lift per day. Plans use them
first: as sessions in the manual editor, as **ready-made plans**, and as the generator's first choice
when one matches the answers. The generator builds routines from slots only when no ready-made plan
fits, which is mostly home and bodyweight training, short sessions and "go easy on" limitations.
See [Library routines in plans](#library-routines-in-plans).

**Status:** implemented. All six phases landed: library days, ready-made plans, the engine, the
generate flow, swaps and "go easy on" limits, and refresh. Update this file when the design
changes, and keep `training-plans.md` in step with the model.

## Goals

1. **A good plan in under a minute.** One screen of questions with sensible defaults and no free
   text.
2. **A plan that fits the user's week:** how often they can train, a time limit per session and
   the equipment they own.
3. **Trust.** The preview shows that the plan is balanced, and anything can be swapped before
   saving.
4. **It keeps working.** Week-to-week progression, and a fresh variation when the user wants one.

Non-goals for now: multi-week periodization (deload weeks, phases), calling a model, injury
rehabilitation programming.

Generated and ready-made plans are general fitness guidance, not professional advice: see
[Disclaimer](#disclaimer).

## Principles

- **Library first.** A curated library routine beats a generated one when both fit. The generator
  fills the gaps the library leaves, and those gaps show where new library routines are most
  useful.
- **The output is a plan source.** The generator emits `PlanSource` v1 (see `src/lib/planSource.ts`)
  with catalog ids and library routine ids, so the existing compile, preview and save path applies
  and exercise resolution is always exact.
- **Rules are data.** Splits, slot templates, prescriptions and limitation rules live in
  `src/data/planTemplates.ts` as plain tables that can be reviewed and tuned without touching the
  algorithm.
- **Pure and seeded.** `generatePlan` has no React, storage or clock. The same options and seed
  always give the same plan, and regenerating means changing the seed.
- **One time estimate.** Time fitting uses `routineEstimate` from `src/lib/timeEstimate.ts`, the
  same number the app shows, so the generator and the UI never disagree.

## Inputs

| Question       | Options                                                                    | Default         |
| -------------- | -------------------------------------------------------------------------- | --------------- |
| Goal           | Get stronger, build muscle, general fitness, conditioning, support a sport | General fitness |
| Sport          | One of `sportIds`, only when the goal is to support a sport                | -               |
| Times a week   | 1 to 7                                                                     | 3               |
| Session length | 20, 30, 45, 60 or 75 minutes                                               | 45              |
| Experience     | Beginner, intermediate, advanced                                           | Beginner        |
| Equipment      | Presets (none, home, full gym) that can then be edited                     | Full gym        |
| Go easy on     | Knees, lower back, shoulders, wrists, jumping (optional, multiple)         | None            |
| Other cardio   | Little, some or plenty outside the app; only for general fitness           | Not answered    |
| Balance work   | By age, always or never                                                    | By age          |

The questions are asked in this order. Those from experience on are about the user: `PersonalQuestions` asks them here, in
the routine generator and in the profile, with the same words, order and look (`Question`, `Choices`).

An optional profile (`src/lib/profile.ts`) may hold the experience, equipment, "go easy on", other cardio and
balance answers, which then stand in for these. What it answers is folded into one line, **About you**, with "Change"
(`PersonalQuestionsFold`), and only the rest is asked. A change there never writes the profile. When it has exactly one sport, a sport plan starts with that one.

A plan is a list of sessions that take turns, without weekdays ([training-plans.md](training-plans.md)), so a count is
enough. The rules that need a week, about rest between hard sessions, look at the usual one for that count: see
[Mapping days](#2-mapping-days).

Equipment presets:

- **None:** `bodyweight`, `wall`, `stairs`.
- **Home:** None plus `dumbbell`, `resistance-band`, `pull-up-bar`, `jump-rope`.
- **Full gym:** every `equipmentIds` entry except `pool` and `door`. Whoever has them ticks them.

```ts
export type GeneratorGoal = 'strength' | 'muscle' | 'fitness' | 'conditioning' | 'sport'
export type EaseOnArea = 'knees' | 'lower-back' | 'shoulders' | 'wrists' | 'jumping'

export type GeneratorOptions = {
  goal: GeneratorGoal
  sport: SportId | null // required when goal is 'sport'
  experience: 'beginner' | 'intermediate' | 'advanced'
  timesPerWeek: number // 1..7
  sessionMinutes: number
  equipment: EquipmentId[] // bodyweight is always implied
  easeOn: EaseOnArea[]
  balance?: boolean // always or never; missing goes by age
  otherCardio?: 'little' | 'some' | 'plenty' // cardio outside the app; missing means not said
}

export type GeneratorContext = {
  seed: number
  t: (key: string) => string // i18n for plan and routine names and descriptions
  language: string // for catalog names in descriptions
  favoriteKeys: readonly string[] // from src/lib/favorites.ts
  performedCatalogIds: readonly string[] // catalog ids found in session history
  useLibrary: boolean // false skips the ready-made plan match (step 0)
}

export type GeneratorNote = { code: GeneratorNoteCode; detail?: string }

export function generatePlan(
  options: GeneratorOptions,
  context: GeneratorContext,
): { source: PlanSource; notes: GeneratorNote[] }
```

`notes` explain the choices the user should know about. For example: a ready-made plan was used,
the split was simplified because the session length was too short, a slot fell back to a lower
level, a pattern had no exercise with this equipment, or limitations removed a pattern.

## Pipeline

```
GeneratorOptions + context
  0. match library plan    a ready-made plan that fits every answer -> library days, skip 1-7
  1. choose split          splits table: goal x times a week x experience
  2. map days              the templates on a usual week, to check rest
  3. fill slots            catalog filter + seeded scoring, no repeats within the plan
  4. prescribe             prescription table: goal x experience x slot role
  5. warm-up + finisher    mobility circuit matched to the day; optional finisher by goal
  6. fit time              trim until the estimate fits the session length
  7. name and describe     i18n keys, plus the progression rule in each description
  -> PlanSource v1 -> compilePlanSource -> preview -> save   (existing)
```

### 0. Matching a ready-made plan

Before building anything, `generatePlan` looks for a [ready-made plan](#ready-made-plans) that fits:

- its goals include the selected goal, and its levels include the selected experience,
- the times a week is one of its `dayCounts`,
- every routine only uses equipment the user has,
- every routine's `defaultRoutineEstimatedMinutes` is within the session length,
- for a sport goal, at least one routine is tagged with that sport,
- for general fitness from 30 minutes, at least one routine has cardio, unless the user has plenty elsewhere, and none has
  intervals when the user has some or plenty. Only "Strong and fast" has cardio, so most of these answers get a generated plan,
- no exercise in it is excluded by the "go easy on" areas.

Among the matches, plans that use weights win over band plans, and those over bodyweight ones, so gear the
user has is not left idle. Then the highest favorite and history overlap wins, then a seeded pick. The days are
mapped with step 2, the source gets `library` days instead of routines, and the result carries a
`library-plan` note naming the plan. Library routines are never trimmed or rewritten: if one
doesn't fit, the plan doesn't match. The preview offers **Build a custom plan instead**, which
reruns the generator with `useLibrary: false`.

### 1. Splits

A split is the list of day templates that take turns, each once. It is keyed by goal and the times a week,
with an experience override where it matters:

| Days | Beginner                              | Intermediate / advanced                |
| ---- | ------------------------------------- | -------------------------------------- |
| 1    | Full body                             | Full body                              |
| 2    | Full body A/B                         | Full body A/B                          |
| 3    | Full body A/B/C                       | Push / pull / legs                     |
| 4    | Upper A / lower A / upper B / lower B | Upper A / lower A / upper B / lower B  |
| 5    | Upper / lower A and B + full body     | Push / pull / legs + upper B / lower B |
| 6    | Upper A / lower A / upper B / lower B | Push / pull / legs A and B             |
| 7    | The same plus a mobility day          | Push / pull / legs A and B + mobility  |

The B days turn the emphasis around: upper B opens with a vertical press and a row (secondary:
horizontal press, vertical pull), lower B and legs B open with a hinge (secondary: squat, lunge),
push B with a vertical press, pull B with a row. A day that has a B twin in the plan is named "A"
(`Upper A`); otherwise it keeps its plain name.

Goal overrides:

- **Conditioning:** a strength circuit and an interval day take turns, and from four times a week an easy cardio day
  joins them. The circuit is the strength day.
- **Sport:** full-body strength, each day with one sport-specific accessory, and mobility. Up to twice a week it is one
  strength day; three times, strength A and B and mobility; four times, strength and mobility in turn; from five,
  strength A, mobility A, strength B, mobility B, so that two hard sessions never follow each other. At most two
  sessions a week open with a power block: strength B has it only three times a week. A sport can bring its own slots (`slotsBySport`), and then
  needs its own text in `planGenerator.routineDescriptions`: running days swap the press for
  single-leg work and add calves and shins, skiing days add single-leg and sideways work and a wall
  sit, tuck hold or split squat hold, with upper body last, football days add hamstrings and inner thighs, basketball days calves or ankles, climbing
  days a press, shoulder care and grip next to the pulls, and surfing days add a vertical pull, a pop-up, one
  shoulder-care exercise and obliques work, with the press last. Padel and tennis share theirs: sideways legs, shoulder care, the trunk turning or held from the side, and calves or forearms,
  with a shorter list below 45 minutes and one for beginners. Football, basketball and skiing days (`balanceSports`) have a balance
  exercise in the warm-up, unless the user never wants it; ready-made plans are not held to it.
  Below 30 minutes, ski sessions above beginner level have slots of their own (`sportSlotsFor`): a one-leg or sideways lunge is a main
  lift there, because the time limit drops everything else. Over 60 seeds at home without equipment, intermediates had one in 0 sessions before and in all 60 after.

- **General fitness** keeps the split of the table and adds to it: see [General fitness](#general-fitness).

If the session length is too short for a split (under 30 minutes for anything but full body),
fall back to full body and add a `split-simplified` note.

### 2. Mapping days

The source holds the split as it is, in order. To check the rules on rest, `mapRotation` puts it on a usual week for the
times a week (`defaultWeekdays`: Mon/Thu, Mon/Wed/Fri, Mon/Tue/Thu/Fri, ...), repeating it as needed and without the same
template on two days in a row. Only general fitness uses it, to keep its fast days apart. The user may train on other
days: then the plan waits, and the card suggests rest.

Measured on 2026-12-30 over 100 seeds for every goal, level and times a week, before and after plans lost their weekdays:
the only ones that changed are those that repeated a session in the week (beginners from six times, conditioning from
three and sport from two), and no plan has more than two sessions a week with power, as before.

### 3. Slots and exercise selection

```ts
type SlotRole = 'main' | 'secondary' | 'accessory'
type Slot = {
  patterns: MovementPatternId[]
  role: SlotRole
  focus?: MuscleId[]
  optional?: boolean
}
type DayTemplate = { key: string; slots: Slot[]; finisher: FinisherKind | null }
```

Example templates:

- Full body A: squat (main), h-push (main), h-pull (secondary), hinge (secondary), core
  (accessory).
- Full body B: hinge (main), v-push (main), v-pull (secondary), lunge (secondary), core
  (accessory).
- Upper: h-push, v-pull (main), v-push, h-pull (secondary), isolation for arms (accessory), then
  optional side delts.
- Lower: squat (main), hinge and lunge (secondary), core (accessory), then optional calves.
- Push, pull and legs add optional side delts, rear delts and calves. The B days add rear delts
  (upper B, pull B) or hamstring curls (lower B, legs B). Full body B and C end with an optional
  carry.

**Optional slots** (`optional: true`) are bonuses placed last, so time fitting removes them first.
When no exercise fits (no machine for hamstrings, no weights for a carry), the slot disappears
without a `slot-dropped` or `slot-level` note, and it never relaxes the level.

Candidates for a slot are catalog entries that:

- match one of the slot's patterns,
- only use equipment the user has (bodyweight is always available),
- are within the experience level cap: beginners 1, intermediate users 2, advanced users 3,
- are not excluded by the user's "go easy on" areas,
- for `main` and `secondary` slots, are not `isolation`, `mobility` or `cardio`.

For strength and muscle plans, `main` slots only take the lifts in `heavyLiftIds`
(`planTemplates.ts`), which can keep getting heavier: no wall balls, box jumps or skill moves. A
heavy lift may come back on another day before a light one takes its place. A lift whose load is optional
(the reverse lunge) counts as heavy only with dumbbells. `secondary` slots take
a heavy lift or an exercise at the user's top level (no plain glute bridge for an intermediate).
When the equipment, the level or the "go easy on" areas leave none, the slot uses the normal
candidates.

Every slot, in every goal, also skips `skillLiftIds` (snatch, clean, muscle-up, Turkish get-up, ...):
they suit a few quality reps, not straight sets of 8-12. The ski tuck hold and the surf
pop-up are there too, so they never stand in for a squat or a push-up; a slot that names its
exercises (`onlyIds`) ignores the list. The fist push-up (`standInIds`) waits in the same way. So do the chin-over-bar,
split squat, calf raise and single-leg bridge holds (`stillHoldIds`), which are no substitute for the repetitions: ski days name the
split squat hold and basketball days the calf raise one, and elsewhere they come before repeating an exercise of the week. The
exercises of `betterGear` (straight-leg table row, door row and pulldown, raised-feet pike push-up, wall
and knee push-up, floor dip, band wood chop) do for whoever has the gear listed there. For these a slot that names its exercises
makes no exception, so with a cable the chop is always the one on the cable. The wall and knee push-ups (`beginnerIds`) are only for beginners. Slots also skip
`powerIds` (box, squat, broad and drop jump, jump turn, hop and hold, snap down, drop and hold, fast sit-to-stand, plyometric push-up,
medicine ball chest pass, rotational throw) and `jumpIds` (jump lunge,
wall ball, squat jump, kettlebell swing); only conditioning circuits keep `jumpIds`. A starred exercise is never
skipped, and swaps are unaffected. If only exercises already used this week are left, an unused
skill lift within the level cap is preferred over repeating, except on the heavy main lifts of
strength and muscle plans, which stay heavy. A skipped jump is not: the slot repeats instead.

A session avoids two variants of one [family](routine-tailoring.md#families), such as two push-ups, also in the
finisher: another one is drawn only when nothing else is left for the slot, as often happens without equipment. The heavy
lifts of strength and muscle plans go first, so a pull day can have pull-ups and chin-ups. The warm-up does not count: a glute
bridge may well prepare the single-leg one.

If no candidate is left, relax the constraints in order: one level lower or higher, then the
slot's other patterns, then drop the slot and add a `slot-dropped` note.

Scoring (higher is better, then a seeded pick among the top scores):

- Level: for main slots the exact cap scores highest and one below a bit lower. For secondary and
  accessory slots the cap and one level below score the same, and two below scores a bit lower, so
  an intermediate also gets level 1 work and an advanced user level 2. Isolation exercises score
  the same at any level up to the cap: they get harder with load, not skill. So do the Pallof press, the wood chops and
  the half-kneeling lift (`trunkTurnIds`), which advanced users never drew before.
- Favorites (`favoriteKeys`) and exercises already in the history (`performedCatalogIds`) get a
  boost, so the plan feels familiar.
- For a sport goal, exercises tagged with that sport get a boost.
- Exercises that already appear in the plan are excluded, unless there's nothing else left.
- For `focus` slots, only exercises that train a focus muscle at level 2 or more qualify, and the
  overlap with `muscles` counts.
- A slot can name the exact exercises it takes (`onlyIds`) or leaves for another slot (`exceptIds`),
  when patterns and muscles can't tell them apart, like the leg hold of skiing days.

**Rotation:** when two or more different routines of the plan have an open core slot, the last one takes it from
`rotationAndSideIds`, so a plan does not only hold or bend the trunk (`trunkTurnTemplate`). A plan with one core slot, like push,
pull and legs, leaves it open. Time fitting can still remove it: it is an accessory, and with two days of 45 minutes the advanced
usually have no core work left. Over 100 seeds of general fitness at 45 minutes, the advanced plans with one of
`trunkTurnIds` went from 0% to 35% (three days) and 86% (four) in a full gym, and to 37% and 100% at home. There the
band wood chop is in 63 of the 100 plans of four days: it is the only exercise at home that joins legs and arms in a turn.

**Two exercises for home,** checked on 2026-12-30. The band chop follows [StrengthLog](https://www.strengthlog.com/high-to-low-wood-chop-with-band/):
a high anchor, side-on, almost straight arms and a controlled return. The turn of the hips and the back foot is that of our cable chop.
The side-lying external rotation follows [UMass Memorial Health](https://www.ummhealth.org/health-library/external-rotation-shoulder-side-lying-strength):
a rolled towel under the elbow, up to a little over the elbow, without rolling back. It gives 2 sets of 8 to 10; 12 is our default,
as with the band. The shoulder care of surfing and climbing days draws it from a dumbbell, without a band.

### 4. Prescriptions

The table is keyed by goal and slot role. Experience adjusts it: beginners do one set fewer, and
advanced users do one set more on main lifts.

| Goal         | Main                                                              | Secondary    | Accessory    |
| ------------ | ----------------------------------------------------------------- | ------------ | ------------ |
| Strength     | 4 x 5, 150 s                                                      | 3 x 6, 120 s | 3 x 10, 60 s |
| Muscle       | 4 x 8, 90 s                                                       | 3 x 10, 75 s | 3 x 12, 60 s |
| Fitness      | 3 x 10, 75 s                                                      | 3 x 10, 60 s | 2 x 12, 45 s |
| Conditioning | Circuit: 3-4 rounds, 40 s work or 10-15 reps, 60 s between rounds |              |
| Sport        | 3 x 6, 120 s                                                      | 3 x 8, 90 s  | 2 x 12, 45 s |

`trunkTurnIds` stop at 10 repetitions a side (`TRUNK_TURN_REPS`), in every goal.

Time-based exercises (planks, holds, carries) keep their catalog metric and scale its default
value instead of using reps. Exercises that go in turn keep their `sides`. `weightKg` is never set: the
workout opens with the last weight used (`startingLoads`), and the first session sets it.

Prescriptions are written as work + rest, like the plan source. Compiling puts them on the clock
(`buildSourceBlock` in `src/lib/planSource.ts`, which uses `setsBlock` and `circuitBlock` in `src/data/defaultRoutines/build.ts`): one window per
set or round holding work and rest, as for library routines. The window is sized at compile time, so
swapping an exercise in the preview resizes it.

### 5. Warm-up and finisher

- **Warm-up:** the first block is a circuit of three mobility exercises, one drawn by the seed for
  each of the day's first patterns (hips and ankles for lower days, thoracic spine and shoulders
  for upper days). The options per pattern are in `warmupByPattern` (`planTemplates.ts`) and are
  filtered by equipment and "go easy on" areas. It has no fixed window: two rounds,
  or one in sessions of 30 minutes or less. Per-side exercises count twice, so they are capped at 5
  reps or 20 s per side (10 reps or 30 s otherwise). A round is at most about 2:30, so the warm-up
  lasts about 5 minutes, or half that in short sessions. Interval days start with easy cardio instead: see
  [Intervals](#intervals).
- **Power:** up to two days of a sport plan open with one exercise from `powerIds` after the warm-up:
  3 x 5 (3 per side) with 90 s of rest, at any level, or the dose of the jump on the ladder. It takes a jump of the user's step on
  [the jump ladder](routine-generator.md#the-jump-ladder), so beginners start with the fast sit-to-stand, which any chair will do for. The plyometric push-up,
  the medicine ball chest pass, the rotational throw and the jump turn (`sportSpecificPowerIds`) are only for the sports
  they are tagged with, like basketball, martial arts or skiing (skiing leaves out the
  throw, as its power is for the legs: `powerExceptBySport`). A sore back rules out the rotational throw, and sore
  shoulders both throws (`powerExcept`). Sore knees rule out the jumps, not
  the push-up and the pass.
- **Finisher:** conditioning circuit days end with a short AMRAP, when the time budget allows. The AMRAP has two stations drawn by the seed from
  `finisherStations`: a cardio one (burpee, jumping jack, high knees, ...) and a strength one
  (air squat, push-up, kettlebell swing, ...). They respect the experience level cap, the equipment
  and the "go easy on" areas, and never repeat an exercise of the day.
- **Easy cardio:** interval days end with one steady effort, in the movement of the intervals, and the easy cardio day is only that
  after the warm-up. It fills the budget left after time fitting in 5-minute steps, up to the day's
  `steady` limit (20 minutes for beginners and 30 for the rest after intervals, 40 and 60 on the easy
  day). The exercise comes from `steadyCardioIds`: running is not offered to beginners, and "go easy
  on" areas can exclude some or prefer others (`preferSteadyIds`: elliptical and pool for knees). The incline walk is steady cardio too.
  Swaps stay inside the same list (`swapFitsOptions`).
- **The usual week:** `mapRotation` treats the week as a loop: when Sunday and the next Monday
  would get the same entry, the rotation starts after a gap in the week, or Sunday takes another
  entry seven times a week when the rotation has 3 or more.

### Intervals

An interval day is one movement from start to end: easy minutes, hard efforts by level, then easy cardio while
time allows. So the warm-up prepares for the work, and nobody has to find a second machine. Why the level counts, and
what is evidence and what our choice: [routine-criteria.md](routine-criteria.md#intervals-by-level). The numbers are data
in `intervalsByLevel`.

| Level        | Easy start | Hard efforts                                                       |
| ------------ | ---------- | ------------------------------------------------------------------ |
| Beginner     | 5 min      | 6 x 30 s, 60 s easy                                                |
| Intermediate | 5 min      | 4 x 2 min, 2 min easy; 8 x 30 s, 30 s easy when that does not fit  |
| Advanced     | 5 min      | 4 x 3 min, 2 min easy; 10 x 30 s, 30 s easy when that does not fit |

- When they do not fit, as in a short session with balance work, rounds go one by one, down to 4.
- When the time left is too short for easy cardio at the end, as in 20 minutes, or in 30 for the advanced, it goes
  to the easy start.
- The movement comes from `steadyCardioIds`, with the rules of easy cardio. Flat walking is no hard effort past the
  first level, so the others get it only when nothing else fits the answers.
- The text says how hard: "a few words at most". From efforts of 2 minutes (`LONG_EFFORT_SECONDS`) it adds how to pace them: not
  flat out from the start, the last as fast as the first, and hardly a word by the end.

### General fitness

From 30 minutes, a general fitness plan joins strength, cardio and power, because that is what the name promises
([routine-criteria.md](routine-criteria.md), criterion 1). `fitnessWeek` (`src/lib/fitnessWeek.ts`) decides what each routine of
the week adds to its strength work:

- **Power, jumps or quick feet** open up to two leg or full-body days, as far apart as the week allows and never back to back, Sunday
  and Monday included. A week of two or more days keeps one day without. The block is the one of single routines
  ([skill block](routine-generator.md#skill-block)): same exercises, doses, jump ladder and share of agility. With two such days,
  the draws are half a turn apart, so one has jumps at most and they differ. Balance keeps its own days, and below 60 minutes it
  moves into the warm-up of a day that opens with power.
- **Easy cardio** closes the other days, for the minutes of `fitnessCardioSeconds`. A day with power has some only when time is left.
  The mobility day has none.
- **Intervals** close one upper-body day instead, the farthest from leg work: from intermediate, three days and 45 minutes, and not for who has
  some or plenty of cardio elsewhere. They start with 3 easy minutes, as the body is warm, and take the longest efforts
  that fit (see [Intervals](#intervals)). When only walking is left, the day has easy cardio.
- **The only day of a week** has both power and cardio. If it runs over, as it can in 30 minutes, power goes.
- The strength work is fitted to the time that is left, with the steps below.

Strength and muscle plans do not change, nor do 20-minute sessions. Measured on 2026-12-30, before and after, in weekly sets of leg, push and
pull exercises for beginner, intermediate and advanced (30 plans each, over the equipment presets). Sessions used to end
well before the time asked, so most of the cardio took nothing from strength:

| Minutes | Three days                     | Four days                      |
| ------- | ------------------------------ | ------------------------------ |
| 30      | 24 / 21 / 25, now 24 / 21 / 23 | 28 / 39 / 40, now 27 / 31 / 30 |
| 45      | 24 / 21 / 25, now 24 / 21 / 24 | 28 / 43 / 49, now 28 / 37 / 39 |
| 60      | 24 / 21 / 25, now the same     | 28 / 43 / 49, now 28 / 43 / 48 |

All of them have cardio and power, and every full-body day keeps a leg, a push and a pull exercise. `src/lib/fitnessWeek.test.ts` checks it.

### 6. Time fitting

The budget is the session length minus a transition allowance (10%, at least 2 minutes). Build each
routine at full size, estimate it with `routineEstimate` over the blocks as compiled (on the
clock, through the same `buildSourceBlock`), and while it is over the budget
remove, in order (accessories marked `keep`, like a runner's calf work, only go at the very end):

1. the finisher,
2. the last accessory slot,
3. one set from each accessory,
4. one set from each secondary slot,
5. a secondary slot,
6. one set from each main lift, never going below 2 sets.

Days with balance work have one balance block right after the warm-up. Always means every day and never none. By age,
`balanceShare` gives a share of the days, rounded and spread over the sessions (`balanceTemplates`): at 45 minutes, a general
fitness plan of three days has it on one at 30, two at 50 and three at 60. Other goals start from none at 40. The block
counts toward the time and is kept. In 20-minute sessions it drops to one set before a main or secondary exercise is removed.
When every day needs it, a ready-made plan matches only if each of its routines trains balance. See "Balance work" in
[routine-generator.md](routine-generator.md#balance-work).

A day with a power block first tries to keep it (`fitAroundPower`): accessories go, then secondary
slots drop to 2 sets and main lifts to 3. If that is not enough, as in 30-minute sessions, the
block goes and the day is trimmed as above.

If the routine still doesn't fit, keep the minimum version and add a `over-budget` note. The
compile step already warns about long sessions.

### 7. Names, descriptions and progression

Plan and routine names ("Upper A", "Full body B") and descriptions come from i18n keys under
`planGenerator.*` in `src/i18n/locales/{en,es,eu}.json`, through `context.t`. Exercise names come
from the catalog, because the source references catalog ids.

The plan repeats every week and has no week count, so progression is a rule in each routine's
description rather than data. The workout prefills the last weights and suggests the next step
(`docs/workout-model.md`, "The next load"), so the texts name no amount. The suggestion also follows a lift into a new plan when
the sets and reps are the same. Over 100 seeds for each goal, level and 2 to 4 days of 45 minutes, a new week with the same answers
repeats 80% of its loaded lifts like that in a full gym and 88% at home. "Refresh exercises" repeats 5% and 11%, since it is there to change them:

The text on effort (`planGenerator.effort`) goes under "How hard" and the rule under "Progress", as in the library (`describeGenerated`):

- Strength, muscle and sport: "Stop each set with 2 or 3 reps left in you. When you complete every set, go up a little next time: confirm your sets and the workout suggests what to try".
- Fitness: the same, plus "Without a weight, add reps up to 15, then pick a harder variation".
- Conditioning: "Try to beat last time's rounds". Its circuit also says to keep a pace where you can only say a few words.
- Mobility days: the text of the mobility routine, with no weight or repetitions to add.
- Easy cardio days: "Keep a pace where you could still talk. When it feels easy, add 5 minutes".

A routine with one of `trunkTurnIds` also says to move with control and stop the set when it is lost (`effortTexts`, shared with
single routines). A routine with a power block also says to do it fresh and stop when speed drops, and one with an
`assisted` exercise says to lower the help instead of adding weight.

## Library routines in plans

Today a library routine reaches a plan only through a detour: add it from the Library, then pick it
in the plan editor, which lists only the user's routines. The AI prompt and the generator don't
know the library exists. This section connects them. None of it depends on the generator, so it
lands first (see [Phases](#phases)).

### Provenance

`Routine` gets `libraryRoutineId: string | null`. `createRoutineFromDefault` sets it, every other way of
creating a routine sets `null`, a copy of a library routine included. One that has it is read-only and
follows the library (`docs/routine-tailoring.md`). Backup validation in `src/lib/backup.ts` accepts the field. The app is
pre-release, so the type changes directly.

`libraryRoutineId` is what makes reuse reliable. Matching by name breaks as soon as the user switches
language, because library names are localized. One helper, `materializeLibraryRoutine(id,
routines, language)`, returns the user's routine with that `libraryRoutineId`, or a new `RoutineInput`
built from the library. The editor, the compiler and the Library page all use it.

### Plan editor

"Add a routine" has two groups: **My routines** and **Library** (without the routines the user has already). Picking a library
routine creates it when the plan is saved, not when it's picked, so cancelling the editor leaves nothing behind.

### Plan source: library days

`PlanSourceDay` has two forms:

```ts
export type PlanSourceDay =
  | { routine: string } // source or user routine name
  | { library: string } // library routine id
```

- **Validate:** an unknown id is a new `unknownLibraryRoutine` error with suggestions, like unknown
  exercises. A day with both `routine` and `library` is `invalidField`.
- **Compile:** `compilePlanSource` builds the routine with `materializeLibraryRoutine` in the
  user's language, reusing the user's copy when there is one. The compiler works from library data
  directly, so a library day needs no routine in the source.
- **Prompt:** `buildPlanBrief` adds a library index next to the catalog index, filtered by
  equipment: `id | name | levels | minutes | equipment`. The brief tells the AI to prefer a library
  routine when it fits the goal and session length, and to write a routine only otherwise.

### Ready-made plans

`src/data/libraryPlans.ts` holds curated plans built only from library routines:

```ts
export type LibraryPlan = {
  id: string
  goals: GeneratorGoal[]
  levels: RoutineLevelId[]
  dayCounts: number[] // times a week it suits
  rotation: string[] // library routine ids, in the order they take turns
  name: LocalizedText
  description: LocalizedText // includes the progression rule
}
```

Equipment, sports and the longest session are derived from the routines, never written by hand,
so they can't drift from the library. The first set, from routines that exist today:

| Plan                        | Goals                     | Levels                 | Days | Rotation                                                              |
| --------------------------- | ------------------------- | ---------------------- | ---- | --------------------------------------------------------------------- |
| Beginner full body          | Strength, fitness         | Beginner               | 2-3  | `full-body-a`, `full-body-b`                                          |
| Barbell 5x5                 | Strength                  | Intermediate           | 3    | `strength-5x5-a`, `strength-5x5-b`                                    |
| Big three                   | Strength                  | Intermediate, advanced | 3    | `squat-day`, `bench-day`, `deadlift-day`                              |
| Upper / lower strength      | Strength                  | Intermediate           | 4    | `upper-strength`, `lower-strength`                                    |
| Upper / lower hypertrophy   | Muscle                    | Intermediate           | 4    | `upper-hypertrophy`, `lower-hypertrophy`                              |
| Push / pull / legs          | Muscle                    | Intermediate           | 3, 6 | `push-day`, `pull-day`, `leg-day`                                     |
| Bodyweight start            | Fitness                   | Beginner               | 2-3  | `bodyweight-basics`, `bodyweight-basics-b`                            |
| Machine start               | Muscle, fitness           | Beginner               | 2-3  | `machines-a`, `machines-b`                                            |
| Move more                   | Conditioning              | Beginner               | 2-4  | `low-impact-conditioning`, `easy-cardio`                              |
| One kettlebell              | Fitness                   | Intermediate           | 2-3  | `kettlebell-full-body`, `kettlebell-basics`                           |
| Home dumbbells              | Muscle, fitness           | Intermediate           | 4    | `home-upper`, `home-lower`                                            |
| Strong and fast             | Fitness                   | Intermediate           | 3    | `strength-and-jumps`, `upper-and-intervals`, `full-body-and-rotation` |
| Beginner upper / lower      | Strength, muscle, fitness | Beginner               | 4    | `beginner-upper`, `beginner-lower`                                    |
| One band, anywhere          | Fitness                   | Beginner, intermediate | 2-3  | `band-full-body-a`, `band-full-body-b`                                |
| Strength for runners        | Sport (running)           | Intermediate           | 2    | `runner-strength-a`, `runner-strength-b`                              |
| Heavy and volume            | Strength, muscle          | Advanced               | 4    | `upper-heavy`, `lower-heavy`, `upper-volume`, `lower-volume`          |
| Start running               | Sport (running)           | Beginner               | 3-4  | `walk-run`, `runner-strength-home`                                    |
| Run and strength            | Sport (running)           | Intermediate           | 3    | `tempo-run`, `runner-strength-home`, `easy-run`                       |
| Ski preseason               | Sport (skiing)            | Intermediate           | 2    | `ski-strength`, `ski-leg-endurance`                                   |
| Get ready for the snow      | Sport (skiing)            | Beginner               | 3-4  | `ski-strength-home`, `easy-cardio`                                    |
| Ski touring preseason       | Sport (skiing)            | Intermediate           | 3    | `ski-strength`, `uphill-walk`                                         |
| Surf training               | Sport (surfing)           | Intermediate           | 2-3  | `surf-strength`, `surf-endurance`                                     |
| Get ready for the waves     | Sport (surfing)           | Beginner               | 3-4  | `surf-strength-home`, `easy-cardio`                                   |
| Strong for padel and tennis | Sport (tennis, padel)     | Intermediate           | 2    | `racket-strength`, `racket-strength-home`                             |
| Strong for swimming         | Sport (swimming)          | Intermediate           | 2    | `swim-strength`, `swim-strength-home`                                 |
| Strong for cycling          | Sport (cycling)           | Intermediate           | 2    | `cycling-strength`, `cycling-strength-home`                           |
| Strong for hiking           | Sport (hiking)            | Intermediate           | 2    | `hiking-strength`, `hiking-strength-home`                             |
| Strong for football         | Sport (football)          | Intermediate           | 2    | `football-strength`, `football-strength-home`                         |
| Strong for basketball       | Sport (basketball)        | Intermediate           | 2    | `basketball-strength`, `basketball-strength-home`                     |
| Strong for climbing         | Sport (climbing)          | Intermediate           | 2    | `climbing-strength`, `climbing-strength-home`                         |

The generator never picks "Ski touring preseason" (`onlyByChoice`), because it does not ask whether a skier climbs. It is for whoever chooses it.

**"Strong and fast"** is the week of [General fitness](#general-fitness) written by hand, in sessions of 45 minutes: squat jumps (step 2 of
the ladder, 15 landings) before the heavy lifts, 4 x 2 min on the bike after the upper-body day, and wood chops with easy cardio on
the last one. It has one fast day, where a generated week has up to two. The jumps go first because power work wants
fresh legs, the cardio last because it takes less from strength that way, and the chops after the heavy lifts because they tire the trunk.

Each ready-made plan is also browsable on its own, in a **Plans** section of the Library at
`/plans/library/:libraryPlanId`. The page shows the rotation with each routine's estimate and asks
only how many times a week, starting from the fewest it suits. Saving builds a plan source with `library` days and goes
through `compilePlanSource`, like the generator.

### Library gaps

The library is gym-heavy and mostly intermediate, which limits step 0. These additions would let a
ready-made plan cover most users, leaving the generator for unusual cases:

- **Filled:** the home dumbbell split (`home-upper` and `home-lower`, no bench or rack, the
  `home-dumbbells` plan) and a bodyweight full body B (`bodyweight-basics-b`, now paired with
  `bodyweight-basics`). `easy-intervals`, `shoulders-and-calves-care` and the front-rack carry in
  `carries-and-core` widen the beginner and add-on options. Four-day beginners have
  `beginner-upper-lower`, a single band covers `band-anywhere`, runners have
  `start-running`, `run-and-strength` and `runner-strength`, skiers have `first-ski-preseason` and
  `ski-preseason`, whose texts lead to the routines for the season (`ski-season-strength`, and the same with `-gym` or `-home`), surfers have `first-waves` and `surf-training`, and
  advanced lifters have the four-day `heavy-and-volume` split.
- **Sport plans:** martial arts has a gym and a home routine but no plan yet, and rowing has one routine.

The generator's property tests report which option combinations fall through to generated
routines. That report is the list of library routines to write next.

## Limitations ("go easy on")

Rules in `planTemplates.ts`, by area, as explicit exercise id lists and pattern or level caps:

- **Knees:** no jumps, plyometrics or running, `lunge` capped at level 1 (this also holds back the Cossack squat), no pistol or shrimp
  squats, no squat, skater, broad, drop or pogo jumps, no hop and hold, no sprints, shuttles or skips, no
  line hops or jump turns, no reverse Nordic, no surf pop-up, no incline walk (walking stays).
- **Lower back:** no barbell hinges from the floor, `hinge` limited to bridges, hip thrusts and back
  extensions, no loaded carries above level 1, no rowing machine, no Pendlay row, and the hamstring walkout is allowed as a hinge.
- **Shoulders:** no overhead barbell pressing, no dips, no swimming, no push press, Hindu or plyometric push-ups, no
  dead hang or reverse plank, `v-push` capped at level 1.
- **Wrists:** no floor push-up variations (Hindu and plyometric included), reverse plank, sun
  salutation, surf pop-up or handstand work, no renegade rows or bodyweight triceps extensions, no front squats, prefer dumbbell and
  machine presses.

- **Jumping:** every exercise with jumps, hops or both feet leaving or landing. Running stays.

A test checks that every id in these lists exists in the catalog. A dedicated catalog tag
(`stresses: Joint[]`) would be more precise, and is worth adding if these lists grow hard to
maintain.

## Preview and editing

The preview is where the generator earns trust. It reuses the import preview and adds:

- **The sessions** in order, each with its routine name and estimated time, and the times a week.
- **Weekly sets per muscle group:** for example "Quads 12 · Chest 9 · Triceps 7.5". Every set counts
  for each muscle by its `MuscleLevel` in the catalog: one set at high or very high, half at medium,
  nothing at low, for stretches or for cardio. The sets of the plan are scaled to the times a week. Shows balance at a glance.
- **Swap** on every exercise, for generated and library days alike. It opens
  `ExerciseSwapPicker`: the closest `alternativeExercises` that fit the user's equipment, level cap
  and limitations first, then the rest of the catalog. A swap is not an edit of the source: swaps
  (`PlanSwaps`, `src/lib/planSwaps.ts`) are kept per source day (`routine:<name>` or
  `library:<id>`) and applied to the compiled plan by `applyPlanSwaps`, because library routines
  hold blocks a source can't express. Everything the preview shows and saves, including the weekly
  sets, comes from the swapped plan. A library day
  never changes its routine: the swap creates a new one under a numbered name, without `libraryRoutineId`.
- **Regenerate this session** (new seed for one template on every press, retried until its exercises change) and
  **Regenerate all** (new seed). Both stay custom: a ready-made plan never comes back after choosing **Build a custom plan
  instead**. Regenerating a session drops its swaps, all of them drop with **Regenerate all**, and **Change answers** and
  **Build a custom plan instead** ask first when there are any. The plan name the user typed is kept.
- **Library days** show the library routine's name and a link to its library page. They have no
  regenerate, because library routines aren't rewritten, but they can be swapped. The user can
  also edit the copy in the routine editor after saving, or choose **Build a custom plan instead**.
- Moving between the questions and the preview scrolls to the top and focuses the title.
- **Notes** from `generatePlan`, shown as short explanations.
- The `PlanDisclaimer`, above the save button (see [Disclaimer](#disclaimer)).

Saving goes through `compilePlanSource` like an import: the routines are created first, then the
plan. Generated routines and library copies are normal routines, editable in the routine editor
afterwards. Generated routines are always created: when the user already has one with the same name,
the new one gets a numbered name ("Full body A 2"). Library days still reuse the copy with the same
`libraryRoutineId`.

**Amounts and removal.** In the preview (generator, refresh and ready-made pages, not the AI import)
an opened exercise row has steppers for sets or rounds and for its target, and a quiet "Remove
exercise". They are `BlockEdit`s next to the swaps in `PlanSwaps`, applied in order by
`editBlocks` (`src/lib/swapExercise.ts`): amounts are clamped to `limits.ts`, a timed block keeps
its spare time (`shiftedWindowSeconds`), a block left empty goes too and the routine's last exercise
stays. Consecutive changes of the same amount collapse into one entry. A removal shows an Undo line
where the row was, while it is still the last edit of that day. Saved plans have none of this.

**Drafts.** Leaving the preview without saving keeps the user's changes (`generate`, or
`generate:<planId>` when refreshing) through `useFormDraft`. A draft is only stored when the same
answers would not give the preview back: swaps, regenerated sessions or a typed name. The next visit offers it in both steps; restoring also puts back the answers. "Change answers"
and saving discard it.

## Disclaimer

Every plan surface shows `PlanDisclaimer` (`src/components/PlanDisclaimer.tsx`, copy under
`plans.disclaimer`): plans are general guidance, not professional advice, they don't replace a
coach, doctor or physiotherapist, check with a health professional first with an injury, a health
condition or after a long break, and stop if something hurts. It is already on the plans list, the
plan detail page and the AI import preview. The new surfaces add it in the same way:

- the generator page, on the questions step and in the preview above the save button,
- the ready-made plan page (`/plans/library/:libraryPlanId`), above the save button,
- the ready-made section of the Plans page.

It is a static note, not a dialog or a checkbox to accept: it stays visible without blocking. Once the user has a plan it is one
line with a link to the terms (`docs/training-plans.md`, Disclaimer). The
"go easy on" question gets its own hint, because it is the one most likely to be read as medical:
it only avoids some exercises and is not rehabilitation. Generated and ready-made descriptions
don't repeat the disclaimer, since routines are shared and edited on their own.

## Refresh

`TrainingPlan` gets `generator: { options: GeneratorOptions; seed: number; custom?: boolean } | null`,
set when the plan was generated. The app is pre-release, so the type changes directly. Backup validation in
`src/lib/backup.ts` has to accept the new field.

The plan detail page then offers **Refresh exercises** (`/plans/:planId/refresh`, `PlanRefreshPage`):
same plan, fresh exercises. It starts from the plan's own routines, so order, sets, reps and
rests stay, and `refreshSwaps` (`src/lib/planRefresh.ts`) swaps each catalog exercise for a close
alternative (`alternativeExercises`) that fits the stored answers (`swapFitsOptions`), has the same metric and is used
neither in the plan nor by another swap. Alternatives with the same kind of
equipment (cables count as machines) go first; others are used when there is none. Custom exercises, intervals and exercises without a
candidate stay. Each choice comes from the seed, the routine and the Exercise id, and choices are reserved for
every exercise before the kept ones are dropped, so keeping one never changes the others.

The page shows the shared `PlanSourcePreview` over a source whose days only name the plan's
routines: an unchanged routine is reused, an edited one is saved as a numbered copy, and the old
routines are never modified. The refresh swaps come first in a day's edits, then the user's own
(`onEdit` only touches those). Each replaced row shows what it was and **Keep** (the original
returns with its sets, reps, weight and warm-up); **Try other exercises** uses the next seed and
keeps the kept ones and the user's edits. The preview looks routines up by name, so
`ownRoutines` puts the plan's routines (also `planOnly` ones) first. When a routine is missing or
two share a name, the page only offers the way below. The times a week are the plan's current ones.
Saving creates the plan with `generator.seed` set to the seed shown (first one: old seed + 1)
and clears the draft (`refresh:<planId>`). The old plan waits. Each new routine takes over the turn of the one it
replaces (`replaced`), so the plan goes on where it was.

**Build new sessions instead** opens the generator with the stored answers and a new seed
(`/plans/generate?refresh=<planId>`): the plan's name and answers carry over, its routines do not.
A `custom` plan is generated again and never matched to a ready-made one; ready-made plans store
the answers derived from the library plan and can fall back to a generated plan from the preview.
The old plan waits.

The last generator options are also stored on their own (a `planGeneratorOptions` key behind
`src/lib/storage.ts`), so the questions start from the previous answers.

## Routes and UI

- "New plan" opens `/plans/generate`. Below its questions, **Other ways to create a plan** links to
  **Ready-made** (the Plans page's ready-made section), **Create with AI** and **Build manually**
  (`/plans/new/manual`, and `/plans/:planId/edit` when editing). Without saved answers of its own,
  the form starts from the equipment and session length answered on the home
  (`loadStarterAnswers`).
- The Library page gets a **Plans** section above the routines, and a ready-made plan page at
  `/plans/library/:libraryPlanId` (`LibraryPlanPage`): rotation, times a week, preview and save.
- The plan editor's routine picker groups **My routines** and **Library**.
- New route `/plans/generate`, served by `PlanGeneratorPage`: questions, then the preview, on one
  page with two steps. It must work at 320px and 1920px wide.
- Before that, the preview and save flow is extracted from `PlanImportPage.tsx` (608 lines) into a
  shared `PlanSourcePreview` component used by the import, ready-made plan and generator pages.
- All copy goes in the three locale catalogs. Basque terms follow the glossary referenced in
  `AGENTS.md`.

## Code map (planned)

- `src/lib/routines.ts`: `Routine.libraryRoutineId`.
- `src/data/defaultRoutines.ts`: `materializeLibraryRoutine`; `createRoutineFromDefault` sets
  `libraryRoutineId`.
- `src/data/libraryPlans.ts`: ready-made plans and their derived equipment, sports and longest
  session.
- `src/lib/planDays.ts`: the usual week for a number of times, and how a rotation falls on it (step 2).
- `src/lib/planSource.ts`: `library` days, `unknownLibraryRoutine`, materialization in the
  compiler, `buildSourceBlock`.
- `src/data/defaultRoutines/build.ts`: `setsBlock`, `circuitBlock` and `stationChangeSeconds`, shared with the library.
- `src/lib/planPrompt.ts`: the library index in the brief.
- `src/pages/LibraryPlanPage.tsx`: route `/plans/library/:libraryPlanId`.
- `src/data/planTemplates.ts`: splits, day templates, prescriptions, warm-up mapping, limitation
  rules, equipment presets.
- `src/lib/planGenerator.ts`: `generatePlan` and its helpers.
- `src/lib/random.ts`: seeded random number generator (mulberry32).
- `src/lib/planVolume.ts`: weekly sets per muscle group for the preview.
- `src/lib/planGeneratorOptions.ts`: the last answers, behind storage.
- `src/components/PlanSourcePreview.tsx`: shared preview and save, extracted from the import page.
- `src/pages/PlanGeneratorPage.tsx`: route `/plans/generate`.

## Tests

Library integration:

- Every ready-made plan's rotation names existing library routines, its `dayCounts` are within
  1-7, and its routines suit every level it lists.
- `materializeLibraryRoutine` reuses the copy with the same `libraryRoutineId`, also after a language
  change and a rename, and builds a new one otherwise.
- Plan source: a `library` day validates, an unknown id gives `unknownLibraryRoutine` with
  suggestions, `routine` plus `library` is `invalidField`, and compiling creates one routine per
  library id.
- The plan editor offers library routines and creates them only on save.
- The generator, ready-made plan and import pages show the disclaimer.
- The brief's library index respects the equipment filter.

The generator is pure and seeded, so most tests are cheap property checks over the input matrix
(every goal, every experience, 1 to 7 times a week, every session length, every equipment
preset):

- The source passes `validatePlanSource` with no errors, and every exercise resolves to a catalog
  id.
- Only equipment the user selected is used, and no exercise exceeds the level cap unless a note
  says so.
- Every routine's estimate fits the budget, or the result has an `over-budget` note.
- Step 0 picks a ready-made plan only when every condition holds, never with missing equipment, an
  over-budget routine or an excluded exercise, and never with `useLibrary: false`.
- A coverage report lists the option combinations that fall through to generated routines (see
  [Library gaps](#library-gaps)). It informs, it doesn't fail.
- The same options and seed give the same source; a different seed changes at least one exercise
  when alternatives exist.
- No exercise appears twice in a routine, and within a week only when the catalog has nothing
  else.
- Across the week, pull sets are at least equal to push sets.
- Excluded exercises never appear for the selected "go easy on" areas, and every id in the
  limitation lists exists in the catalog.
- Every compiled block is on the clock: sets with several sets or a hold are timed, circuits have a
  window not shorter than their work, circuits with a hold can be called out by exercise, and
  intervals are timed.
- With a full gym, every main lift of a strength or muscle plan is in `heavyLiftIds`.
- One snapshot per goal of a representative plan, so table changes are visible in review.
- Page tests: the questions produce a preview, a swap changes the exercise, and saving creates a
  plan and its routines.

## Phases

1. **Library in plans.** `Routine.libraryRoutineId`, `materializeLibraryRoutine`, the library group in the
   plan editor, `library` days in plan source and the library index in the AI brief. Small, and
   useful on its own.
2. **Ready-made plans.** `libraryPlans.ts`, `planDays.ts`, the extracted `PlanSourcePreview`, the
   ready-made section of the Plans page and `/plans/library/:libraryPlanId`, each with the disclaimer.
3. **Engine.** `planTemplates.ts`, `random.ts`, `planGenerator.ts` (step 0 included) and their
   tests, without limitations. Nothing visible to users.
4. **Generate flow.** Add `/plans/generate`, the weekly volume summary,
   the disclaimer and saving.
5. **Editing.** Swap, regenerate one session, and "go easy on" limitations with their hint.
6. **Keeping it fresh.** The `generator` field on plans and Refresh exercises, stored last answers,
   the sport goal, and the boost for favorites and history.

## Open questions

- **Limitations as rules or a catalog tag.** The plan starts with id lists and pattern caps; a
  `stresses` tag needs another tagging pass over the catalog.
- **Multi-week plans.** Deload weeks or phases need a plan model with weeks. Progression notes and
  Refresh cover most users for now.
- **Library growth.** Each routine added from [Library gaps](#library-gaps) moves more users to a
  ready-made plan. Decide from the coverage report whether the generator still needs every goal
  override, or whether some can wait.
- **Sport coverage.** Most sports have 20 or more tagged exercises, but `yoga` has 17. Check that each sport offered gives a sensible plan, or hide the thin ones.

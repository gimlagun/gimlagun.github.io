# Plyometrics: what to take from two coaches

An analysis of _Pliometría: 34 ejercicios en 4 fases_ (Fitness Híbrido, 44 pages, Spanish) against the catalog
and [the jump ladder](../routine-criteria.md#the-jump-ladder), read on 2026-12-29,
plus [a second coach's post](#a-second-opinion) on how to order a session and
[a two-day plan written by an AI](#a-two-day-plan-tried-against-the-app), used to test what the app can hold.

**Status:** proposals 1 and 4 and the held skater landing are built (T1). Proposals 2 and 5 are release C3 of [the roadmap](../roadmap.md). The six harder jumps and
"Reactive power" are for later.

## Conclusion

The guide is largely variations of jumps we already have, but it shows two real gaps:

- **Nobody learns to land.** No exercise is about landing on two feet and stopping, although our drop jump tells people to master
  landings first.
- **Advanced users run out of jumps.** The top step of the ladder has only the drop jump and the jump lunge.

What to do:

1. **Fix the squat jump.** Its text chains the repetitions, but the ladder counts it as a jump where every landing stops.
2. **Lower a few starting values** and the drop jump's dose.
3. **Add seven exercises:** depth drop, single-leg drop landing, kneeling jump, tuck jump, single-leg line hops, bounds and
   single-leg lateral box jump.
4. **Add two ready-made routines:** "Jump and land" (intermediate) and "Reactive power" (advanced).

**The rule for adding one:** it must train something that no catalog exercise does. Risk is not a reason to leave an exercise
out: it goes in its `risks` field, and the ladder decides who gets it in a generated routine.

## What the guide says

It has four phases, each with levels:

| Phase      | Idea                                              | Exercises | Nearest thing in the ladder                       |
| ---------- | ------------------------------------------------- | --------- | ------------------------------------------------- |
| Ankle      | Short contacts, knees and hips almost still       | 7         | Step 1, small bounces                             |
| Braking    | Drop, land, hold for 2-3 s                        | 5         | Only hop and hold (step 2), and the jump turn (3) |
| Propulsion | Jump from a dead stop: seated, paused or kneeling | 6         | Fast sit-to-stand (step 0), without leaving floor |
| Rebound    | Stretch and jump: single, continuous, from height | 16        | Steps 2 to 4                                      |

Its closing advice is to start with ankle and braking, master level 1 of each phase before moving on, and end the set when
the rebound gets slow.

Our ladder orders jumps by **how hard they are**; the guide sorts them by **what they train**, then by difficulty. Keep the
ladder: it decides what is safe for whom, which is what a generator needs. The phases are a good check on
whether each step has enough variety, and that check is what finds the missing landing.

## The 34 exercises

"Have" is the same exercise. "Covered" is a variation of one we have or would add: the same muscles and nearly the same
movement, so a second entry would add nothing. Numbers are the guide's.

| #   | Exercise                           | Verdict | Catalog exercise, and why                                                             |
| --- | ---------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| 1   | Pogo jumps                         | Have    | `pogo-jump`                                                                           |
| 2   | Continuous line jumps              | Have    | `line-hop`. Ours goes side to side, the guide's forward and back                      |
| 3   | Reactive ankle skipping            | Covered | `a-skip`, `high-knees`. Lower knees, same quick foot                                  |
| 4   | Pogo power pulses                  | Covered | `pogo-jump`, with every third one high                                                |
| 5   | Masai jumps                        | Covered | `pogo-jump`. Ours already pulls the toes up in the air                                |
| 6   | **Single-leg plate-to-plate hops** | **Add** | Sideways rebounds on the same leg. `hop-and-hold` stops, `skater-jump` changes leg    |
| 7   | Low box pogo rebounds              | Covered | `pogo-jump`. Text and photo do not clearly show the same thing                        |
| 8   | **Depth drop**                     | **Add** | Nothing lands on two feet and stops as its purpose                                    |
| 9   | Drop landing with a 90° turn       | Covered | `jump-turn`, which also holds the landing                                             |
| 10  | Box split drop downs               | Covered | `depth-drop` once added, `jump-lunge`                                                 |
| 11  | **Single-leg drop and catch**      | **Add** | Landing from a height on one leg, much harder than `hop-and-hold`                     |
| 12  | Single-leg depth land              | With 11 | The two pages describe the same exercise                                              |
| 13  | Seated jump                        | Covered | `squat-jump` with a pause: the same dead stop                                         |
| 14  | Seated jump, hands on hips         | Covered | As 13, whose text already puts the hands on the waist or chest                        |
| 15  | Squat pause jump                   | Covered | `squat-jump` with a pause                                                             |
| 16  | Seated jump to box                 | Covered | `box-jump`                                                                            |
| 17  | **Kneeling jump to feet**          | **Add** | The hips do nearly all the work, from a dead stop and without equipment               |
| 18  | Kneeling jump to split             | Covered | 17 with another landing                                                               |
| 19  | Countermovement jump               | Covered | `squat-jump`, after the fix below                                                     |
| 20  | Abalakov                           | Covered | As 19: as written, both swing the arms                                                |
| 21  | Seated jump with countermovement   | Covered | `squat-jump`                                                                          |
| 22  | **Tuck jump**                      | **Add** | Chained, it is repeated high rebounds without equipment                               |
| 23  | Pike jumps                         | Covered | 22 with straight legs: more abs and flexibility, no more for the legs                 |
| 24  | Box jump                           | Have    | `box-jump`                                                                            |
| 25  | Broad jump                         | Have    | `broad-jump`                                                                          |
| 26  | Box march                          | Covered | `box-shuffle`, `step-up`                                                              |
| 27  | Lunge jump                         | Have    | `jump-lunge`                                                                          |
| 28  | Hurdle jumps                       | Covered | 22 chained gives the same rebounds without hurdles, which we do not list as equipment |
| 29  | Skaters                            | Have    | `skater-jump`                                                                         |
| 30  | **Bounds**                         | **Add** | Long leaps from leg to leg. `a-skip` is far softer, `skater-jump` goes aside          |
| 31  | **Single-leg lateral box jump**    | **Add** | Pushing off one leg for height. Our other single-leg jumps go for distance or balance |
| 32  | Long depth jump                    | Covered | `drop-jump`, going forward. A line in its text                                        |
| 33  | Drop jump                          | Have    | `drop-jump`                                                                           |
| 34  | Drop jump to box                   | Covered | `drop-jump`, ending on a box. A line in its text                                      |

So we have 7, 19 are covered, and the other 8 become 7 new exercises.

## A second opinion

A Spanish coach's social media post, read the same day, orders a leg session the same way. It gives no sources either, so it is
another opinion that agrees, not evidence.

| Its order     | Its example   | Ours                      |
| ------------- | ------------- | ------------------------- |
| 1. Low impact | Ankle hops    | `pogo-jump`               |
| 2. Absorption | Drop landings | **Missing**: `depth-drop` |
| 3. Propulsion | Box jumps     | `box-jump`                |
| 4. Reactivity | Depth jumps   | `drop-jump`               |

**What it adds:**

- **The landing comes first among the new exercises.** Both coaches give it a phase of its own, and it is the only one of these
  four we lack.
- **Tell people why the order matters.** The post explains its order in one line per phase. "Jump and land" should do the same.

**What to be careful with:**

- **It mixes two progressions:** the order inside a session and the progress over weeks. Someone still learning to land should not
  reach drop jumps at the end of the same session. The ladder handles the weeks; a routine only handles the order.
- **The order is for learning, not a law.** Advanced users can do the most reactive jumps early, after the warm-up, while they are
  fresh. "Reactive power" fits this: its drop jumps come before the tuck jumps and bounds.
- **"Jump from a box" is misleading.** You step off: jumping off adds height and impact. Our `drop-jump` text
  already says so.
- **It gives no doses:** no repetitions, rests, box heights or number of landings.

It changes nothing in the ladder or the generators.

## A two-day plan, tried against the app

An 8-week plan written by another AI, read the same day: two short jump sessions a week before lifting, at least 72 hours apart. It
has no sources, so it is no evidence for a dose. It is useful as a test: can someone who brings a plan like this follow it here?
Mostly yes, with the gaps below.

### Exercises

| In the plan                           | In the app                                 | Gap                                                                                  |
| ------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Pogo hops, broad jump with a reset    | `pogo-jump`, `broad-jump`                  | None                                                                                 |
| Line hops                             | `line-hop`                                 | Side to side only; forward and back could be a line in its text                      |
| Skater bounds, landing held for 2 s   | `skater-jump`                              | **The text says to go straight into the next leap.** The held landing is not offered |
| Hops on one leg in every direction    | `hop-and-hold`, which stops                | **No rebounds on one leg.** The single-leg line hops proposed below cover it         |
| Step off a 20-25 cm box, stick it     | None                                       | **Missing:** the single-leg drop landing proposed below, after the depth drop        |
| Rotational ball slam                  | `medicine-ball-rotational-throw`           | Ours needs a wall. Same turn of the hips, so no new entry                            |
| Step-downs, 3 s lower                 | `step-down`                                | None                                                                                 |
| Calf raises, 3 s lower, knee bent too | `standing-calf-raise`, `seated-calf-raise` | The texts say "slowly", without seconds. The bent knee needs a machine               |

Only the skater jump is a new finding; the other two in bold confirm exercises already proposed here.

### Plans and tracking

| In the plan                                    | In the app                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| Two days a week, 72 hours apart                | Yes, by choosing the weekdays                                                        |
| Jumps as an opener before lifting              | A plan day holds one routine: put them in the strength routine, or use a second plan |
| Changes by week: box height, a lighter week 7  | **No.** A plan repeats the same week, so the user edits the routines                 |
| A ceiling of landings per session              | **No.** Landings are not counted                                                     |
| Less volume when the Achilles or knee is stiff | **No.** Only as text in the routine's description                                    |
| Measuring the broad jump again in week 8       | **No test.** See [Seeing that it works](athletic-training.md#6-seeing-that-it-works) |

These are limits to know, not work to do: one plan does not justify weekly progression or a landing counter.

### What the catalog needs for it

Three new exercises and one text give this plan all the variety it asks for. All three are already proposed below.

| Change                                                       | Day | Covers                                                                     |
| ------------------------------------------------------------ | --- | -------------------------------------------------------------------------- |
| Text: held landing in `skater-jump`                          | 1   | Skater bounds with a 2 s stop                                              |
| New: single-leg hops, **over a line and in every direction** | 1   | The clock drill. Drawn sideways; the text adds forward, back and diagonal  |
| New: depth drop                                              | 2   | The step before the next one, for weeks 1-2                                |
| New: single-leg drop landing                                 | 2   | Step off and stick. Counted by the leg that lands, which may be either one |

No new entry for the rest:

- **Rotational slam:** the wall throw trains the same turn of the hips.
- **Line hops forward and back:** a sentence in `line-hop`.
- **Bent-knee calf raise without a machine:** the same movement as the seated one. A sentence there can say how to do it on a
  bench with a dumbbell on the knee, but the entry lists only the machine as equipment, so it would not appear at home.

### What not to copy

- **It breaks its own ceiling.** Day 2 adds up to 81-96 landings with a limit of 60-80. Day 1 has 42-50.
- **It does not fit in 8-10 minutes.** The rests alone take about that long.
- **Single-leg drops in week 1.** Here they come after holding the depth drop still, on two feet.

## Proposals

### 1. The squat jump stops at each landing

The catalog says "sink straight into the next rep", and so does the figure. But the ladder puts the squat jump at step 2,
"Jump and stop", the first jump for intermediates, and "Power basics" gives it to beginners. The chained version belongs higher.

- Text: bend, jump at once, land softly, **stand still**, then the next. That is the guide's exercise 19.
- Keep a sentence for circuits: chain them only when every landing is quiet.
- Mention the harder version of exercise 15: hold the bottom for 2-3 s before jumping.
- The figure needs a pause between jumps, so its scene changes too.

This is the cheapest change, and it corrects something users get today.

### 2. Depth drop

Coaching sources treat it as the base of the depth jump [1] and as a basic exercise next to snap downs and box jumps [2].

| Field      | Value                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| Id, names  | `depth-drop`. "Drop and hold", "Caída con pausa", "Jausi eta eutsi" (check the Basque)                   |
| Target     | Reps, default 4                                                                                          |
| Tags       | Pattern `squat`, equipment `box`, level 2, category `legs`                                               |
| Sports     | Basketball, football, skiing, running                                                                    |
| Ladder     | Step 2, 4 reps                                                                                           |
| Technique  | Step off, do not jump. Land on both feet at once, balls first, then heels. Hold for 2-3 s without a step |
| Mistakes   | Stiff legs, knees falling inward, a box so high that you sink deep or the heels slam                     |
| Box height | **20-30 cm to start**, not the guide's 30-60                                                             |

We go lower than the guide because these users train alone. One coaching source starts beginners at 12-20 inches, about 30-50 cm
[3], and another reads deep knees or slamming heels as a box that is too high [4], so the text should give that sign and not
only a number.

Limits: it needs a box, so home and no-equipment presets never get it. They keep the squat jump, which after
proposal 1 also teaches the landing. Generators stop beginners at step 1, so they would only get it by choosing it.

### 3. Six harder exercises

The steps, levels and doses are our judgment. All go in `powerIds`, so they are never drawn as normal leg work.

| Exercise                    | Step | Level | A set      | Equipment | What goes in `risks`                                                             |
| --------------------------- | ---- | ----- | ---------- | --------- | -------------------------------------------------------------------------------- |
| Single-leg drop landing     | 3    | 2     | 3 per side | Box       | One leg takes the whole fall: hold depth drops still first, and start at 20 cm   |
| Kneeling jump               | 3    | 2     | 3          | None      | A short jump lands on the knees: use a mat, and get the feet well under the hips |
| Tuck jump                   | 4    | 3     | 5          | None      | Little time to prepare the landing: stop when it gets loud or the knees fall in  |
| Single-leg line hops        | 4    | 3     | 6 per side | None      | Can turn an ankle: short hops first, and wait after a recent sprain              |
| Bounds                      | 4    | 3     | 10 in all  | None      | Fast landings on one leg: about 20 m of free, even floor that is not slippery    |
| Single-leg lateral box jump | 4    | 3     | 3 per side | Box       | A missed edge scrapes the shin or throws you: low, steady box, and step down     |

- The top step goes from two exercises to six, and three of the four new ones need no equipment.
- Step 3 gains one with a box and one without equipment, for intermediates.
- **Bounds** suit running, football and basketball as an exercise inside a session, with no running-only feature.
- **Hops** need no plates: a line on the floor. Start with short hops from side to side; the guide's 40-60 cm is for later. The text also
  offers forward, back and diagonal, so one entry covers the clock drill too.

The skater jump needs no new entry: add the held landing to its text as the easier way to do it ("hold each landing for 2 s before the
next leap"), and keep the chained one for circuits.

### 4. Doses

| Exercise     | Guide, one set | Catalog default | Ladder     | Proposal                                                       |
| ------------ | -------------- | --------------- | ---------- | -------------------------------------------------------------- |
| Pogo jumps   | 10-15 s        | 20              | 10         | Keep. Low on purpose                                           |
| Line hops    | 10 s           | 20 s            | 5 s        | Default 10 s                                                   |
| Squat jump   | 6-8            | 10              | 5          | Default 6                                                      |
| Box jump     | 5-7            | 10              | 5          | Default 5                                                      |
| Broad jump   | 5-7            | 4               | 5          | Keep                                                           |
| Skater jumps | 10 s           | 20              | 6          | Default 10                                                     |
| Jump lunge   | 6-8 per leg    | 12 per side     | 3 per side | Default 6 per side                                             |
| Drop jump    | 3              | 5               | 5          | **3 in both**, and 90 s of rest instead of 60 in a skill block |

The defaults are what someone gets when adding the exercise by hand, and conditioning days use some of them too, so check
those routines after the change.

Keep our **two jump days a week at most**. The guide says 2-3, for people who came to it for plyometrics; ours are general
users, and the generator cannot see how their knees feel.

### 5. Two ready-made routines

#### Jump and land

"Jump power" is a hard session with jump lunges and swings, and "Power basics" is mostly throws and stand-ups. Neither teaches jumping in
order. Intermediate, about 30 minutes, with a box:

| Block               | Dose        | Rest | Phase                |
| ------------------- | ----------- | ---- | -------------------- |
| Pogo jumps          | 2 x 10      | 45 s | Ankle                |
| Depth drop          | 3 x 4       | 60 s | Braking              |
| Squat jump          | 3 x 5       | 75 s | Propulsion           |
| Broad jump          | 3 x 4       | 75 s | Rebound              |
| Reverse lunge       | 2 x 8 a leg | 60 s | Strength, no landing |
| Standing calf raise | 2 x 12      | 45 s | Strength, no landing |

That is 59 landings, 20 of them small bounces. A common teaching range for beginners is 80-100 contacts a session, though we only
found it in secondary sources, and one starts at 40 [5]. We stay under it.

It is also the clearest use of the idea both coaches share: one exercise per phase, in order. It ends in a broad jump and not
in a drop jump, because its users are still learning to land.

Its description should say why the order matters, for example: "Bounce, land, jump, then jump for distance: each step prepares
the next one."

#### Reactive power

Advanced, about 40 minutes, with a box and about 20 m of floor. Few repetitions and long rests: stop a set when the
rebound gets slow.

| Block                 | Dose        | Rest | Phase      |
| --------------------- | ----------- | ---- | ---------- |
| Pogo jumps            | 2 x 10      | 45 s | Ankle      |
| Kneeling jump         | 3 x 3       | 75 s | Propulsion |
| Drop jump             | 3 x 3       | 90 s | Rebound    |
| Tuck jump             | 3 x 3       | 90 s | Rebound    |
| Bounds                | 2 x 8       | 90 s | Rebound    |
| Bulgarian split squat | 3 x 6 a leg | 90 s | Strength   |

That is 72 landings, counting two for each drop jump and 20 small bounces. The tuck jumps and bounds were lowered after
[a second look](athletic-training.md#4-landing-before-jumping).

## Where not to follow the guide

- **Heights.** Depth drops from 30-60 cm at level 1 and single-leg landings from 30-50 cm at level 2 are high places to
  start for someone alone. We keep the exercises and start lower.
- **No safety limits.** It never says who should wait, how many landings a session should have, or what to do with a sore knee or Achilles.
  Ours has all three through the ladder and "Go easy on".
- **45° for the broad jump.** A study of five men calculated 19-27° as the best angle, with 31-39° as the one they preferred and
  little distance lost by it [6]. We give no angle, and should not add one.
- **Inconsistent doses.** The overview gives 20-40 s for extensive work, while its own ankle exercises last 10-15 s.
- **Level names.** Its level 1 has pike and tuck jumps. Do not map its levels to ours.
- **It has no sources**, so it counts as one coach's opinion.

**Do not copy its text, photos or videos.** It is someone else's work, and its photos appear to come from several other
people's videos. Exercises and doses are free to use; the wording and figures must be ours.

## Work involved

In this order, each on its own:

1. **Squat jump:** text in en, es and eu, and its animation and scene. The held landing of the skater jump, text only, can go with it.
2. **Doses:** `defaultValue` in `src/data/exercises.ts`, the drop jump in `jumpLadder`, and its rest, which today is the same for every
   jump of a skill block.
3. **Depth drop:**
   - the catalog entry, and the group of the drop jump in `exerciseAlternativeGroups`;
   - `jumpLadder` and `powerIds`. The second keeps it out of normal leg slots, where it would get the sets of a squat;
   - the `knees` and `jumping` lists of `limitationRules`;
   - animation and scene. `src/lib/character/scenes/drop-jump.ts` already has the box, the step off and the way back up;
   - the ladder tables in [routine-criteria.md](../routine-criteria.md) and [routine-generator.md](../routine-generator.md).
4. **"Jump and land"** in `src/data/defaultRoutines/functional.ts`.
5. **The six harder exercises**, the single-leg drop landing and the single-leg line hops first because the two-day plan needs them, with the same list as the depth drop. The single-leg drop landing can start from the scene of the
   depth drop, and the lateral hops from `hops.ts`; the kneeling jump, the box jump on one leg and the bounds need the most new drawing.
6. **"Reactive power"**, once they exist.

Found while reading the code for the depth drop and the two single-leg exercises:

- **Drop scenes:** `drop-jump.ts` holds the step off the box and the walk back up as fixed frames. Move them to a shared helper with a
  start frame, so that the three exercises use the same ones. The held landing on one leg can follow `hop-and-hold.ts`.
- **Hop scene:** `hopping` in `hops.ts` is written for two feet, but takes any pose: try it with one leg bent behind, facing the viewer
  as in `line-hop.ts`.
- **Each one also needs** a file in `src/lib/exerciseAnimations/` and its line in `index.ts`: a test fails without the scene.
- **Swap groups:** the depth drop and the single-leg landing with `hop-and-hold`, and the single-leg hops with `line-hop`.
- **Tests that may change:** the exact list of jumps in `src/lib/jumps.test.ts`, and the snapshot of the plan generator.

Check each technique against two coaching guides before writing its text: this one is a single opinion.

## Decision to make

- **Name of the depth drop:** "Drop and hold" explains itself and cannot be confused with the drop jump, but coaches search for
  "depth drop". Recommended: the clear name, with the common one in the description.

## Sources

The guide was read in full; its linked videos were not watched. The post was read as pasted text, without its author, link or
video. The two-day plan was pasted text from an AI. The sources below were read only as search summaries, so check
them before quoting a number in the app.

1. Catalyst Athletics. [Depth Drop](https://catalystathletics.com/exercise/550/Depth-Drop).
2. STACK. [How to Build a Plyo Workout for Beginners](https://www.stack.com/?p=284367).
3. Westside Barbell. [Escalating Jump Training](https://www.westside-barbell.com/a/blog/escalating-jump-training).
4. STACK, coaching articles on jumps: [Power Development, Part IV](https://www.stack.com/?p=39705) and
   [Jump 4 to 8 Inches Higher](https://www.stack.com/?p=238879). The summary did not say which one has the sign.
5. Human Kinetics. [Volume and Recovery Guidelines for Young Athletes](https://canada.humankinetics.com/blogs/excerpt/volume-and-recovery-guidelines-for-young-athletes)
   and [Fundamentals of plyometric training](https://us.humankinetics.com/blogs/excerpt/understand-the-fundamentals-of-plyometric-training).
6. Wakai M, Linthorne NP. [Optimum take-off angle in the standing long jump](https://bura.brunel.ac.uk/handle/2438/537). _Hum Mov Sci._ 2005.

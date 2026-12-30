# Athletic training: lessons from a coaching class

What Gimlagun can learn from _Los 3 tipos de entrenamiento que debes dominar_ (Raúl te entrena, 57 min, Spanish,
[video](https://www.youtube.com/watch?v=p8BZzmDPGQo)), compared with the app on 2026-12-29.

**Status:** lessons 2, 3 and 5 are live since release T2: see [plan-generator.md](../plan-generator.md), except the band chop of
lesson 2 (C5). The rest is a proposal, planned as releases T3, T4 and C3 of [the roadmap](../roadmap.md).

## Conclusion

The class says that an athletic body needs more than exercises by muscle: **intervals, a trunk that turns and transfers force, and
jumps, joined in one week**. The app has nearly all the pieces. What it lacks is the joining:

> **Our weekly plans for general fitness are only strength work.** No cardio, no power, no jumps, at any level or number of days
> we measured. The generator of single routines already includes them.

In order of value:

| #   | Lesson                                                        | Change                                     | Size   |
| --- | ------------------------------------------------------------- | ------------------------------------------ | ------ |
| 1   | Join strength, cardio and power within the week               | General fitness plans get cardio and power | Large  |
| 2   | The trunk resists movement first, then transfers force        | Advanced users can draw rotation work      | Small  |
| 3   | Long intervals improve endurance, not only short ones         | 4 x 2 min for intermediates                | Small  |
| 4   | Learn to land before jumping                                  | A landing exercise without a box           | Medium |
| 5   | Quality ends the set in jumps and rotation, not failure       | Say it for rotation too                    | Small  |
| 6   | Without a mirror to judge by, people need to see they improve | Decide later: one simple check per quality | Medium |

## 1. A week that joins everything

**The class:** the value is in fitting the pieces into one session and one week, each for a reason. Jumps go first, while the legs
are fresh.

**The app,** in weekly plans of three days and 45 minutes, 100 plans per level and equipment preset (home and full gym):

| Goal             | Plans with cardio | Plans with jumps, throws or fast sit-to-stand |
| ---------------- | ----------------- | --------------------------------------------- |
| General fitness  | 0%                | 0%                                            |
| Strength, muscle | 0%                | 0%                                            |
| Conditioning     | 100%              | 0-50%, by level and equipment                 |

- Longer weeks do not help: 60 minutes and two to six days for an intermediate in a full gym also gave none.
- None of the seven ready-made plans for general fitness has cardio. One has power work, the kettlebell swing.
- `fitnessCardioSeconds` and the skill block exist, but only single routines use them. Our own
  [criteria](../routine-criteria.md#the-qualities) call endurance something for everyone.

**Proposal:** general fitness plans follow the rules that single routines already have.

- **Power or jumps** on up to two days that are not back to back, after the warm-up and before strength. Prefer leg or full-body days, and
  use [the jump ladder](../routine-generator.md#the-jump-ladder) as it is. Balance and agility take their turns as in the skill block.
- **Easy cardio** at the end of the other days, for the minutes in `fitnessCardioSeconds`.
- **One day of intervals** a week at most, from intermediate and with three days or more. Never on a day with jumps, and preferably not
  the day before or after hard leg work.
- **Ask about cardio elsewhere,** as the routine generator does, so whoever already runs is not given more.
- **Strength and muscle plans stay as they are.** They are a deliberate choice of goal. A line can suggest an easy cardio day.
- **One ready-made plan** that shows the idea, such as "Strong and fast": a strength day with jumps, an upper-body day with
  intervals, and a full-body day with rotation and easy cardio.

The cost is strength volume: something must leave a 45-minute session. In single routines, the skill block took about 2 to 3 sets at 45 minutes.
Measure it again for plans, and keep the last leg, push and pull exercises.

## 2. A trunk that turns

Built, except at home: no exercise there links legs and arms in a turn, because the chop and the lift need a cable, and `equipment`
means that all of it is needed, so the entries cannot say "cable or band". Either add one band chop as an exercise of its own, or
teach the catalog alternatives. The first is simpler, and justified because no home exercise does this.

## 3. Longer intervals

Built. **Do not follow him on burpees.** He says that circuits are not HIIT because the muscles tire before the heart. The distinction is
useful, but circuits remain valid conditioning and people search for that name. "Bodyweight HIIT" can keep it.

## 4. Landing before jumping

**The class:** braking comes first; nobody learns to fly a plane before knowing how to land it. Then small bounces, power, and high
rebounds last. 20-60 easy contacts or 30-50 hard ones. He did not make clear if that is per session or per week.

[plyometrics.md](plyometrics.md) already found the missing landing, but its depth drop needs a box and sits at step 2. Two
changes to that proposal:

- **Add a snap down** at step 1, without equipment: rise onto the toes with the arms up, drop fast into a quarter squat, and
  hold for 2 s. Beginners now go from no jumps to bounces without learning to land. It would come before the depth drop.
- **Trim "Reactive power".** It has 62 hard landings besides the 20 small bounces. With tuck jumps at 3 x 3 and bounds at 2 x 8 it has 52, or
  43 counting each drop jump once.

He also defends fast work for older people, because fast fibers go first with age. That agrees with
[Age, gradually](../routine-criteria.md#age-gradually): nothing to change.

## 5. Stop when it gets worse

Built for rotation. When lesson 1 brings power to general fitness plans, bring its present text too.

## 6. Seeing that it works

**The class:** looks can be judged in a mirror, but jumping or endurance cannot, so he tests every few weeks, and only once the person has got past the
first quick gains.

The app shows progress by exercise, which covers strength. If we want more, the lightest option is something the user can measure alone
and log as an exercise: the distance of a broad jump, or the distance covered in a fixed time on one machine. **Not now:** lesson 1 has to
come first, or there would be nothing to measure.

## What not to take

- **Paces, heart-rate zones and the shuttle or 5-minute running tests.** Running here is only part of combined training.
- **Percentages of maximum speed.** They need a test, and words about effort work without one.
- **His interval categories.** The times he gives for "short" intervals (1-3 min) overlap with the long ones and seem at odds with
  his own table. Do not copy them.
- **The word "athletic" as a promise about looks.** We can describe what is trained, not the body someone will get.

## Order of work

1. ~~Rotation for advanced users and 4 x 2 min.~~ Live.
2. **Cardio and power in general fitness plans**, then measure sets lost and time.
3. **Snap down**, together with the depth drop of `plyometrics.md`.
4. **Texts** about quality and effort, in en, es and eu.
5. **The ready-made plan**, once 2 has settled the shape of the week.

## Decision to make

- **Should "General fitness" change, or should there be a new goal, "Athletic"?** Recommended: change general fitness. A plan with
  that name should include the heart, and a sixth goal would leave the present one incomplete.

## How far to trust this

- The class is **one coach's opinion**, and its last part sells his course. He names one author for a table and gives no
  references that can be checked.
- It was read through automatic captions. **His slides were not seen**, and they hold the exercise lists and the interval table.
- The numbers about the app come from running the generators with seeds 1 to 100, without the ready-made plan match. The proposals and doses are our judgment:
  check them against published guidance before building.

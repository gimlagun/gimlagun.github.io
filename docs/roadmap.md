# Roadmap

Releases small enough for one conversation each. Written on 2026-12-30. The reasons and details are in
[proposals/](proposals/); this file says what to do next, in what order, and who has it.

## State

| Release | What the user gets                                      | Needs  | State                    |
| ------- | ------------------------------------------------------- | ------ | ------------------------ |
| **L1**  | Suggests the next load or reps                          | -      | Live 2026-12-30, 8da0b7a |
| **L2**  | What improved, on the finish screen                     | L1     | Live 2026-12-30, 139eaf5 |
| **L3**  | Add a set or swap an exercise during a workout          | F1     | Free                     |
| **L4**  | A summary at the top of Progress                        | L2     | Free                     |
| **L5**  | Take the history out as CSV                             | -      | Free                     |
| **T1**  | Squat jump that stops at each landing, safer jump doses | -      | Live 2026-12-30, 9e1fff5 |
| **T2**  | Rotation for advanced users, longer intervals           | T1     | Live 2026-12-30, 0b504a7 |
| **T3**  | Cardio and power in general fitness plans               | T2     | Live 2026-12-30, 1afa837 |
| **T4**  | A ready-made plan that joins everything                 | T3     | Free                     |
| **F1**  | The character performs the set, in three exercises      | -      | Live 2026-12-30, 684e3a5 |
| **F2**  | Holds that are held                                     | F1     | Free                     |
| **F3**  | The character changes sides                             | F2     | Free                     |
| **F4**  | The right number of repetitions, and the special cases  | F3     | Free                     |
| **F5**  | Fix the single-arm dumbbell row animation               | -      | Free                     |
| **C1**  | Easier and harder push-ups, in order                    | -      | Free                     |
| **C2**  | The same for other families                             | C1     | Free                     |
| **C3**  | Learn to land: two exercises and a routine              | T1, F1 | Free                     |
| **C4**  | Four holds                                              | F2     | Free                     |
| **C5**  | Band chop and side-lying external rotation              | T2, F1 | Free                     |
| **A1**  | AI plans that keep ranges and a target per set          | -      | Free                     |
| **A2**  | Change a routine with your own AI                       | A1     | Free                     |

**Lanes:** L logging, T training rules, F figures, C catalog, A AI. At most **one session per lane**. L1, T1, F1, C1 and A1
can start today, side by side. With only one session, go T1, L1, L2, T2, T3, F1, F2, C1, C3, then the rest: T1 is small and
fixes something wrong, and L1 is the biggest gap with other apps.

L3 and F1 both change `src/lib/workoutStage.ts` and the workout screen, which is why L3 waits.

States: `Free`, `Taken <date>, <branch>`, `Waiting for approval`, `Live <date>, <commit>`.

## Decisions for the user

| #   | Question                                                     | Recommended               | Blocks | Answer          |
| --- | ------------------------------------------------------------ | ------------------------- | ------ | --------------- |
| D1  | Change "General fitness", or add a new goal, "Athletic"?     | Change general fitness    | T3     | Yes, 2026-12-30 |
| D2  | Name of the depth drop                                       | "Drop and hold"           | C3     | Yes, 2026-12-30 |
| D3  | Add a knee push-up, between incline and regular              | Yes, if guidance backs it | C2     | Yes, 2026-12-30 |
| D4  | Calf raise hold on one leg: its own entry, or a line of text | A line of text            | C4     | Yes, 2026-12-30 |
| D5  | The rules for suggesting the next load                       | The table in its proposal | L1     | Yes, 2026-12-30 |

"Yes" means the recommended option. Ask the user before departing from it, and add new questions here.

## How a session takes a release

1. **Take it.** Pick a `Free` release whose needs are all `Live`, in a lane where nobody else is working. Write `Taken` in the
   table first. **This file is edited only in the main checkout, never in a worktree,** so every session sees the same table.
2. **Work apart.** Use a git worktree and a branch named after the release, such as `t1-squat-jump`. Nothing unapproved goes
   on local `main`: another session may push it, and a push deploys.
3. **Read** the brief below, then only the files it names. The numbers in the proposals were measured before the current workout
   model: where the code disagrees, the code is right.
4. **Check training content** (technique, doses, who should be careful) against two published coaching guides before writing its
   text. The proposals mostly rest on one coach's opinion, or on ours.
5. **Finish:** update from `main`, `/check`, and a browser trial at 320px and 1920px if a screen changed. Set the state
   to `Waiting for approval`, show the user what changed, and wait for a yes before merging and pushing.
6. **Close:** set `Live`, move what is now true from the proposal into the permanent document the brief names, and delete a proposal
   once all of it is built. Suggest a new conversation for the next release.

If you stop halfway, write under the brief what is done and what is next. The next session has only this file.

**Shared files.** Several lanes add to `src/data/exercises.ts`, `src/data/planTemplates.ts` and the locale catalogs. Update from
`main` just before merging. Never merge `src/lib/__snapshots__/planGenerator.test.ts.snap` by hand: regenerate it and read the
difference.

## Logging (L)

All of them read [logging-and-progression.md](proposals/logging-and-progression.md). Real results on clocked sets, its first step, are already
live.

### L1. The next load

- **Read also:** "Session loads" and "Finishing and history" in `docs/workout-model.md`.
- **Packages:**
  1. A pure function with the rules and their reason, over the saved sessions, in a new file next to `src/lib/startingLoads.ts`. Tests for
     every row of the table, assisted exercises, a weight per set, sides and pounds.
  2. The suggestion in `SessionLoadsPanel` before Start, with its reason and one tap to accept or leave it.
  3. The texts of generated routines, so that they do not contradict it, and no suggestion to go up after a break (`src/lib/trainingBreak.ts`).
- **Done when:** nothing is suggested from unconfirmed sets, and no load changes without a tap.
- **Update:** `docs/workout-model.md` (Session loads), `docs/plan-generator.md` (progression).

### L2. What improved

- **Do:** on `WorkoutSummary`, up to three lines that compare with the last session, and new records. It already has the earlier sessions
  (`earlierSessions`). It must follow `ConfirmResults`: correcting a set changes the comparison.
- **Done when:** a worse session shows no scolding and no empty box.

### L3. Changes during a workout

- **Do:** add a set, live by itself. Then swap an exercise, with the picker that routines already use. `docs/workout-model.md` lists
  the swap under "Not covered".
- **Take care:** `entries`, `loads` and segment ids depend on the shape of the block, and a reload must keep the change.

### L4. Progress summary

- **Do:** workouts this week, recent bests and sets per muscle at the top of `src/pages/ProgressPage.tsx`, over the cards. Reuse the records of L2 and
  the count of `src/lib/planVolume.ts`.

### L5. CSV export

- **Do:** a button on `/data`, one row per set, with a column for confirmed. Check whether the privacy policy needs a line.

## Training (T)

### T1. Jumps that match the ladder

- **Read:** [plyometrics.md](proposals/plyometrics.md), proposals 1 and 4; `docs/exercise-figures.md`.
- **Packages:**
  1. `squat-jump`: text in three languages, animation and scene. Each landing stops; chaining is only for circuits. The held landing
     in the text of `skater-jump`.
  2. Doses: `defaultValue` of the jumps in the table, and 3 reps for `drop-jump` in `jumpLadder`. Its rest becomes 90 s, but
     `skillPower.restSeconds` is one value for every jump: let a step of the ladder have its own.
- **Files:** `src/data/exercises.ts`, `src/data/planTemplates.ts`, `powerBlock` code near `skillPower` in `src/lib/planGenerator.ts`,
  `src/lib/character/scenes/squat-jump.ts`, `src/lib/exerciseAnimations/`.
- **Done when:** text, figure and ladder agree, and library routines that relied on an old default keep their dose.
- **Update:** `docs/routine-criteria.md` (the jump ladder), `docs/routine-generator.md`.

### T2. Rotation for advanced users, and 4 x 2 min

- **Read:** [athletic-training.md](proposals/athletic-training.md), sections 2, 3 and 5.
- **Packages:**
  1. `levelScore` in `src/lib/planGenerator.ts`: core exercises with a load suit any level, like isolation. With two or more core slots
     in a week, one is from `rotationAndSideIds`. Pallof press at 10 a side.
  2. `intervalsByLevel`: 4 x 120 s with 120 s easy first for intermediates, and 8 x 30 s when it does not fit.
  3. Texts: how a long effort should feel, and "stop the set when you lose control" for rotation.
- **Done when:** over 100 seeds, advanced full-gym plans get a chop, lift or Pallof press (0% on 2026-12-29), and a 30-minute
  intermediate session fits the long intervals. Home stays at 0% until C5.
- **Update:** `docs/plan-generator.md` (slots, Intervals), `docs/routine-criteria.md` (Intervals by level).

### T3. A week that joins everything

The largest one, and the most valuable. Agree the shape of the week with the user after package 1.

- **Read:** [athletic-training.md](proposals/athletic-training.md), section 1; `docs/plan-generator.md`; in
  `docs/routine-generator.md`, the skill block and "Cardio in general fitness".
- **Packages:**
  1. **Measure today:** a test that counts, for each level, equipment preset, length and number of days, the plans with cardio and power,
     the sets per muscle and the minutes. Keep it, to compare.
  2. **Easy cardio** at the end of the days without power, from `fitnessCardioSeconds`.
  3. **Power or jumps** on up to two days that are not back to back, with the rules single routines have (`skillsFor` in
     `src/lib/routineGenerator.ts`). Share the code, do not copy it.
  4. **One interval day** at most, from intermediate and three days. Never on a jump day.
  5. **"Cardio elsewhere"** in the plan form, as in the routine form, and the descriptions in three languages.
- **Done when:** every general fitness plan of 30 minutes or more has cardio unless the user has plenty elsewhere, the last leg, push and
  pull exercises are kept, no session is over its time, and strength and muscle plans have not changed.
- **Update:** `docs/plan-generator.md`, and the comment on `fitnessCardioSeconds` that says weekly plans do not read it.

### T4. A ready-made plan: "Strong and fast"

- **Read:** the end of section 1 of [athletic-training.md](proposals/athletic-training.md); "Ready-made plans" in
  `docs/plan-generator.md`.
- **Do:** three days in `src/data/libraryPlans.ts`: strength with jumps, upper body with intervals, full body with rotation and easy cardio. New
  routines go in `src/data/defaultRoutines/`. Follow the shape that T3 settled.
- **Done when:** it passes the library tests, and the generator offers it to the right answers.

## Figures (F)

All of them read [exercise-performance.md](proposals/exercise-performance.md) and update `docs/exercise-figures.md`. A scene without
the new fields keeps looping as today, so each release can go live alone.

### F1. Trial with three exercises

- **Read also:** "Segments" and "Running a workout" in `docs/workout-model.md`.
- **Packages:**
  1. `performanceAt` in `src/lib/character/performance.ts`, pure and tested, and the fields `parts`, `reps` and `shows` in `CharacterScene`.
  2. The clock, the pause and the flip in `useLoopTime`, `CharacterFigure`, `ExerciseFigure`, `StageFigures` and `NowStrip`, with the
     start of the work passed by `src/lib/workoutStage.ts`.
  3. `deep-squat-hold`, `air-squat` and `single-arm-dumbbell-row`.
  4. A browser trial script in a folder that git keeps, for this and later releases. None exists today.
- **Done when:** the three sets in the proposal go as written, second by second, also after a pause and a reload. **The user tries them in
  a real workout before F2.**

### F2. Holds

- **Do:** `parts` for the other 30 holds, with the tests of the seam (`work` ends as it starts, `enter` starts where `exit` ends).
- **Split:** two packages of about 15 scenes.

### F3. Sides

- **Do:** `shows` for the 74 per-side scenes, with a picture of each and the side written on it. No test can tell whether the
  side is right: look at them all.
- **Also:** `wall-chest-stretch` becomes `perSide` with half the time.

### F4. Repetitions and special cases

- **Do:** `reps` for every exercise done for reps, the wait at the end, stretches with several positions, and exercises that alternate.
- **Split:** `reps` in batches, then the special cases.

### F5. The single-arm dumbbell row

Asked for by the user on 2026-12-30. Small, and it can go before F2.

- **Read:** `src/lib/character/scenes/single-arm-dumbbell-row.ts`, `src/lib/character/rows.ts`, `docs/exercise-figures.md`.
- **Fault reported by the user:** the bench cuts the standing leg. That leg is on the near side, but the knee is painted over the
  edge of the bench and the top of the shin behind it. The automatic checks find nothing.
- **Also seen in the pictures,** not confirmed by the user: at the top the elbow ends well above the back, and the forearm slants,
  with the hand nearer to the hip than the elbow, instead of hanging about upright under it.
- **Do:** paint the whole near leg in front of the bench all loop long (`tools/figures/order.ts` and "Equipment" in
  `docs/exercise-figures.md` help), and make sure that the leg does not go through it. Then check the top position against two published
  coaching guides, and fix the arm if they disagree with it. Keep `reps` and `shows`.
- **Take care:** `rows.ts` is shared. Look at the other rows too if it changes.
- **Done when:** the whole loop looks right from its own camera, side-on and mirrored, and the user agrees.

## Catalog (C)

Every new exercise needs: a text in three languages, muscles, sports, risks, an animation, a scene **with the fields of F1**, its swap group,
its place in the generator lists, and `limitationRules`.

### C1. The push-up family

- **Read:** [exercise-versions.md](proposals/exercise-versions.md), "Variants of an exercise".
- **Do:** check the order against published guidance. Add `exerciseFamilies` with tests, and use it in `variation`
  (`src/lib/adjustRoutine.ts`) before the search by level, and in swaps. No new exercises.
- **Done when:** "easier" on a push-up gives the incline one, and "harder" from the wall does not jump a step.
- **Update:** `docs/routine-tailoring.md`.

### C2. Other families

- **Do:** pull-ups, rows, single-leg squats, glute bridges, pike to handstand push-ups. Settle D3. Avoid two variants of a family in one
  generated session.

### C3. Learn to land

- **Read:** [plyometrics.md](proposals/plyometrics.md), proposals 2 and 5, and its "Work involved";
  [athletic-training.md](proposals/athletic-training.md), section 4.
- **Packages:**
  1. `depth-drop` (step 2, with a box) and `snap-down` (step 1, no equipment), with the drop frames shared with `drop-jump`.
  2. The routine "Jump and land" in `src/data/defaultRoutines/functional.ts`. Its dose was written before the snap down: decide
     whether it opens the session.
- **Done when:** beginners can get the snap down in a skill block, and nobody gets a depth drop without a box.
- **Update:** the ladder tables in `docs/routine-criteria.md` and `docs/routine-generator.md`.

### C4. Four holds

- **Read:** [isometric-holds.md](proposals/isometric-holds.md).
- **Do:** chin-over-bar hold, split squat hold, calf raise hold and single-leg bridge hold, one package each. Check levels and starting times
  first: they are only our judgment. Decide for each whether it may open a session (`poorLeadIds`).

### C5. Turning at home, and shoulders without a band

- **Read:** section 2 of [athletic-training.md](proposals/athletic-training.md).
- **Do:**
  1. A band chop, added to `rotationAndSideIds`. No home exercise links legs and arms in a turn.
  2. **Side-lying external rotation** (dumbbell, per side, level 1). The isolated rotator cuff exercises only list a band today, and
     `cuban-press`, the closest with dumbbells, is one that `docs/routine-generator.md` avoids. Consider it for the swaps of
     `external-rotation` and the shoulder-care lists.
- **Done when:** advanced users at home with a band get the chop too. T2 already gives them the Pallof press, which only needs a band.

## AI (A)

### A1. Version 2 of the plan source

- **Read:** "The routine" in `docs/workout-model.md`, "AI-assisted creation" in `docs/training-plans.md`, `src/lib/planSource.ts`,
  `src/lib/planPrompt.ts`, `src/lib/planAnswer.ts`.
- **Do:** agree the shape of the format with the user first. Then blocks as the model has them, with ranges, a target per set and repeats; the
  prompt with an example of each format. Version 1 must still import.
- **Done when:** every library routine survives export and import, and real answers from two assistants import.
- **Update:** `docs/training-plans.md`, and the format and rules in [routine-ai.md](proposals/routine-ai.md).

### A2. Change a routine

- **Read:** [routine-ai.md](proposals/routine-ai.md), after A1 has updated it.
- **Packages:** shared prompt parts; the format for one routine and the comparison of blocks; screen, review, way in from Customize and the
  privacy policy in three languages.
- **Done when:** cases 1 to 4 of its table pass by hand in two assistants. Look at the usage counts before planning the other two uses.

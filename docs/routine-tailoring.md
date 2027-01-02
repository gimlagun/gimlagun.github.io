# Tailoring a routine

Someone picks a routine because it looks good, _but_: no barbell, too many sets, a bad shoulder.
They change it on the page where they read it, after making a copy when it is the library's, and Start is
always ready. The routine editor stays for
building from scratch, reordering, timing and warm-ups.

## Rules

1. **Library routines are read-only.** The library owns their content, so it can improve them for
   everybody. "Make a copy" gives the user a routine of their own (`libraryRoutineId: null`, numbered
   name), which they can change and the library never touches again.
2. **A library routine in the user's list follows the library.** Start and "Save for later" add it
   as it is. Only the weights saved from a workout are the user's.
3. **Same tools as plans.** On the user's own routines: Swap on every exercise; steppers for sets or
   rounds and for the target; Remove. All go through `editBlocks` (`src/lib/swapExercise.ts`), so a swap
   clears the old weight, and a window keeps its spare time. Every change is written at once.
4. **Everything can be undone.** Swap, Remove, the equipment and the adjust buttons show an Undo line, while
   the blocks still are what that change wrote.

## Code

### `src/lib/libraryVersion.ts` (pure)

- `isFromLibrary(routine)`: the library owns it. A routine whose library routine was removed is the
  user's, with the content last stored.
- `followLibrary(stored, language)`: the library's current name, description and blocks, with the
  stored weights matched by catalog exercise. Ids are the same on every read. `RoutinesProvider` applies
  it to every routine it hands out and never writes the result, so sync sees no change when the library
  does. A workout that has started keeps its own copy.
- `blocksChanged(first, second)`: compares the blocks, ignoring ids, weights (warm-ups too) and the names
  of catalog exercises, which depend on the language.
- `blocksEquipment(blocks)`: the equipment the catalog exercises need, without repeats, in
  `equipmentIds` order. Optional equipment counts when the exercise has a weight.

### `src/components/CopyRoutine.tsx`

"Make a copy" (`src/hooks/useCopyRoutine.ts`), which opens the copy. It works for any
routine, the library's or the user's own, whose copy keeps its weights. It is in the bottom bar of the
library page and of a saved routine's page, only an icon on a phone, and in the menu of the routine's card. `/routines/:id/edit` of a library routine goes to its page.

### `src/components/TailorBlocks.tsx`

Controlled: `{ name, blocks, onChange(blocks) }`. Renders `RoutineBlockSummary` per block with `swap`,
`onEdit` and `canRemove`, one `ExerciseSwapPicker`, and the Undo line next to what changed. It holds the
last undoable change as `{ message, blockIndex, previous, written }` and shows it only while
`blocks` still equal `written` (compare as JSON, like `PlanRoutines`). After a change that removes the
pressed button, focus goes to the Undo line; after Undo, to the list. The picker's options come from
`swapPreferences(currentPlan)` in `src/lib/suggestions.ts`: the plan in use's or the generator's last
answers; else the stored first-run equipment with experience `advanced`, so no level is hidden; else
null. Never the defaults: nobody gave those answers.

### Two ways to swap

- **The ⇄ button** opens `ExerciseSwapPicker`: the alternatives under "Related", then "All exercises". The
  headings are rows of the virtual list, so they are as tall as the others, and they go while someone searches or
  filters. The focus goes to the dialog and not to the search box, so a phone keeps its keyboard closed.
- **The open exercise** (`swap` of `ExerciseDetails`) shows the 6 closest alternatives that fit the answers, and
  "More", which opens the picker. A chip only opens the alternative, because a swap clears the weight; "Use
  instead of …" swaps it in. Meanwhile the steppers and "Remove exercise" are hidden: they act on the original.

Both use `swapChoices` (`src/lib/swapChoices.ts`) and end in the same change and Undo line. A swap closes the
row. Plan days and plan previews use the same rows, so they have both ways. Where nothing can be swapped (library
page, shared routine) the details list every alternative, only to read.

### `src/components/SavedRoutineBlocks.tsx`

`TailorBlocks` over one of the user's own routines. Writes with `updateRoutine`. It also shows:

- when plans use the routine, that changes here change the plan too;
- when a started workout runs on it, `editor.inProgressNotice`.

### Screens

- **Library page of a routine:** Start, "Save for later" (or "Open" when it is in the list), "Make a
  copy" and Share are in a bottom bar like the editor's (`data-bottom-bar`).
- **A routine in the user's list:** Start, "Make a copy" and Share are in the bottom bar, with Edit when
  it is the user's own. The Garmin export and Delete are quiet text buttons after the blocks.
- **A library routine in a plan** offers "Make a copy" in place of Swap and Edit. The copy
  replaces the routine in that plan.
- **Plan previews:** a ready-made plan has no exercise edits. In the generator and the AI review, editing
  a library day makes a copy (`applyPlanSwaps`).

### Routine editor

Choosing a catalog exercise in place of another one is a swap too: it goes through `swapExercise`, so
the weight and the warm-up weights are cleared, amounts stay when the metric is the same, and a
window follows the new work. The picker shows the closest alternatives first. An empty or free-text exercise keeps
taking the catalog's default value; a free-text one also loses its weight.

## "I don't have this"

`TailorBlocks` keeps this, the adjust buttons and the hint about swapping in **Customize**, a
`<details>` above the blocks that starts closed, so the routine comes first. It lists the equipment the routine needs (`blocksEquipment`, without what
everybody has) as buttons. Pressing one replaces every exercise that needs it in one step, with Undo,
through `withoutEquipment` (`src/lib/withoutEquipment.ts`). A line under the buttons names the changes
and the exercises that kept it. Pressed items are remembered, so a later replacement never brings back
what was ruled out; Undo restores them too. A routine that needs nothing says so.

Rules for a replacement:

- It comes from the exercise's catalog alternatives, closest first: same movement pattern, then the
  same kind of load.
- It needs nothing missing, only what the routine already uses, the user's equipment or nothing, and is
  never of a higher level or already in the routine. It keeps the metric and respects the plan's
  preferences.
- Jumps and power work never stand in for other exercises.
- Without a weight, the reps go up to the catalog's: five heavy squats are not five air squats.
- Optional gear counts as at hand when an exercise has a weight.
- When the item is only optional (`optionalEquipment`), the exercise stays and loses its weight.
- An exercise used twice gets the same replacement. Without a close one, it stays and the line says so;
  so do intervals.

## Shorter, longer, easier, harder

Four buttons under the equipment, through `adjustRoutine` (`src/lib/adjustRoutine.ts`), with one Undo for the
whole press and a line that says what changed, or that nothing more can. The rules are in
`docs/routine-generator.md`. Like swaps, they follow the `preferences` of the routine (the generator page
passes its answers), else the last answers given elsewhere. Without a known level they assume intermediate.

To shorten one workout and not the routine, see [Shorter today](workout-model.md#shorter-today).

## Change with AI

For what the buttons cannot express: "supersets, but keep my squats heavy". Same method as plans
([training-plans.md](training-plans.md#ai-assisted-creation)): the app writes a prompt, the user runs it in their own AI and
the app checks the answer. The page is `/routines/import` (`src/pages/RoutineImportPage.tsx`), with `?change=<routineId>` or
`?library=<libraryId>`; with neither, it creates one (below). Its links come after the app's own tools: at the end of Customize, and under the blocks of a
library routine. A generated routine has to be saved first.

- **Prompt** (`src/lib/routinePrompt.ts`): the request, the routine as JSON, level, minutes, equipment and areas to go easy
  on. The rules of the format are constants of `src/lib/planPrompt.ts`, shared with plans. The catalog index always has the
  routine's own exercises, whatever equipment is ticked. The app asks for no sums, and forbids invented loads.
- **Answer** (`src/lib/routineSource.ts`): `{ routineSourceVersion: 1, name, description?, blocks }`, with the blocks of
  version 2 of the plan source. A plan pasted here is told apart, and so is a routine pasted as a plan.
- **What did not change stays:** a block of the answer that builds the same as an original one is replaced by the original,
  so nothing the format leaves out is lost. The user's own exercises keep their description in blocks that did change.
- **Review:** the app works out what was added, removed or changed and the minutes, never the AI. Notes that do not block:
  over 20% longer than asked, equipment not listed, areas to go easy on, and weights the routine did not have. Then
  `TailorBlocks`. Choosing another exercise for an unknown name builds the blocks again, so it asks before undoing edits.
- **Saving** updates the user's own routine or gives a new one; a library routine only gives a new one.

**Create from words** (`/routines/import?create`, also without the parameter) is the same page with no routine to change: "only
EMOMs", "with a partner", what the generator's form cannot say. It has a tile on the home and a card on the generator, after the routine and its tools.
The request is required: without one, the generator does the job.

- **Answers:** minutes, level, equipment and areas to go easy on are the generator's last ones, or else the known ones.
- **Prompt:** `buildRoutineCreatePrompt`. The request decides the structure and wins over the minutes, level and equipment of the
  answers; the coaching rules fill in the rest. The athlete, the coaching rules and the format are the text of the change prompt.
- **Review:** without "What changes", since nothing is there to compare. Any weight is pointed out, because the prompt asks for none
  that the user did not give.
- **Saving** always gives a new routine, counted as `routine-imported` ([usage-counts.md](usage-counts.md)).

When a prompt changes, try it again in real assistants. On 2026-12-30, "without a barbell", "30 minutes with supersets", "no jumps, my
knees hurt" and "more fun" were imported at the first try from Claude Sonnet and Haiku, without a change nobody asked for.
On 2027-01-02, four requests to create ("EMOMs only", "like a Hyrox race", one in Basque for two people, and a ladder) were tried in the same two:
7 of 8 answers were imported at the first try. The other left the time of a timed block to each of its exercises, which is now accepted.

## Families

`exerciseFamilies` (`src/data/exercises.ts`) puts the variants of an exercise in steps from easy to hard,
because `level` is too coarse: wall, incline and regular push-ups are all level 1. Variants in a step are
about as hard and differ in their aim. An exercise is in one family at most.

| Step | Push-ups                          | Pull-ups                        | Rows                         | Single-leg squats     | Glute bridges | Pike push-ups     |
| ---- | --------------------------------- | ------------------------------- | ---------------------------- | --------------------- | ------------- | ----------------- |
| 1    | Wall                              | Band-assisted, assisted machine | Door                         | Split squat           | Two legs      | Feet on the floor |
| 2    | Incline (hands on a bench)        | Negative                        | Table, knees bent            | Bulgarian split squat | Single-leg    | Feet raised       |
| 3    | Knees on the floor                | Pull-up, chin-up                | Inverted, straight-leg table | Shrimp, pistol        |               | Handstand push-up |
| 4    | Regular, on the fists             | Archer                          |                              |                       |               |                   |
| 5    | Decline (feet up), diamond, Hindu |                                 |                              |                       |               |                   |
| 6    | Archer, pseudo planche            |                                 |                              |                       |               |                   |

- **Easier and harder** (`variation` in `adjustRoutine`) take the next step first, and only then an exercise
  outside the family one level away. Harder passes over a step only when the answers rule out all of it, for
  the equipment or a sore area, and then only one step and to the same level: without a bench, the wall push-up leads
  to the knee push-up, but the split squat never to a pistol squat. Easier may skip any that cannot be done. The user's
  level and sore areas still decide what may be given.
- **Swaps** (`alternativeExercises`) list the family first, nearest steps before far ones, and then the
  alternative groups. This is also the order for "I don't have this".
- **Generators** avoid two variants of a family in one session (`outsideFamilies`): see
  [Slots and exercise selection](plan-generator.md#3-slots-and-exercise-selection).
- **Not in a family:** plyometric push-ups are power work, scapular push-ups and pull-ups train something else, and
  the muscle-up is a skill. Step-ups, step-downs and lunges are other movements, not steps toward a pistol squat. The hip
  thrust is a loaded lift. The one-arm inverted row is far harder than the inverted row, with nothing between them in the catalog.

- **Holds** are not steps of a family: seconds and repetitions do not compare. The chin-over-bar, split squat, calf raise and
  single-leg bridge holds are in the alternative groups of the exercise they stop, so a swap offers them.

What the order rests on, read on 2026-12-30:

- **Push-ups:** wall, incline, knees, floor, decline, diamond, pseudo planche and archer come in that order in
  [FitCraft's guide](https://getfitcraft.com/guides/push-up-progression), and wall, incline,
  full, narrow and archer in [Hybrid Calisthenics](https://hybridcalisthenics.com/pushups). The hands carry
  [49% of the body weight](https://breakingmuscle.com/fitness/kinetic-analysis-of-the-push-up-which-version-is-hardest) with the knees down
  and 64% in a regular push-up. With the hands on a box they carry 41% at 61 cm and 55% at 30 cm, so on a bench they carry about as
  much as with the knees down: which of the two comes first is close. Neither guide has the Hindu
  push-up or the one on the fists: their steps are our judgment.
- **Knee push-up:** its technique follows [NASM](https://www.nasm.org/resource-center/exercise-library/modified-push-up).
- **Pull-ups:** guides agree that both the assisted ones and the negatives come before the first pull-up, not on which goes
  first. Most of those found start with assistance, and
  [Garage Gym Reviews](https://www.garagegymreviews.com/pull-up-progression) with negatives. A band can take off as much
  as needed, so it is first here. [Hybrid Calisthenics](https://hybridcalisthenics.com/pullups) has the archer well after the full pull-up.
- **Rows, single-leg squats and pike push-ups:** only search summaries of several guides were read. They agree on upright
  before lying and bent before straight legs, on split squat, Bulgarian and then pistol, and on pike, raised feet and
  handstand. They do not agree on the shrimp squat: its step, next to the pistol, is our judgment.
- **Glute bridges:** our judgment. One leg lifts what two did.

## Holds: where the times come from

Read on 2026-12-30. The starting times suit someone new to each hold; none of these guides is a study of beginners.

| Hold              | Starts with | What it rests on                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chin over bar     | 10 s        | [Tom's Guide](https://www.tomsguide.com/wellness/fitness/no-pull-ups-try-the-flexed-arm-hang-to-strengthen-your-biceps-shoulders-and-back-instead) goes from 10 to 45 s, starts from a box and puts it before negatives, so it is level 1 like them. [StrongFirst](https://www.strongfirst.com/progress-first-pull/) uses the underhand grip, easier on the shoulders, and warns about the elbows |
| Split squat       | 20 s a side | [SAPT](https://sarah-walls-u4jl.squarespace.com/blog/2011/09/30/breaking-down-the-split-squat-iso-hold) teaches the position to beginners with it, 5 to 15 s at a time, with an upright shin. Other guides, read only in search summaries, start between 10 and 30 s                                                                                                                              |
| Calf raise        | 30 s        | [Kinetic Revolution](https://kinetic-revolution.com/isometric-calf-raise-for-achilles-tendinopathy) holds 45 s halfway up for a sore Achilles tendon. 30 s and the full height for healthy legs are our judgment                                                                                                                                                                                  |
| Single-leg bridge | 20 s a side | [Catalyst Athletics](https://catalystathletics.com/exercise/742/Single-Leg-Glute-Bridge-Hold/) does 5 to 15 s to warm up and 10 to 30 s as work, with the hips level                                                                                                                                                                                                                              |

## Not covered

- Swaps made during a workout, which change only that workout (`docs/workout-model.md`, Changes during a workout).

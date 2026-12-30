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

Controlled: `{ name, blocks, onChange(blocks) }`. Renders `RoutineBlockSummary` per block with `onSwap`,
`onEdit` and `canRemove`, one `ExerciseSwapPicker`, and the Undo line next to what changed. It holds the
last undoable change as `{ message, blockIndex, previous, written }` and shows it only while
`blocks` still equal `written` (compare as JSON, like `PlanSchedule`). After a change that removes the
pressed button, focus goes to the Undo line; after Undo, to the list. The picker's options come from
`swapPreferences(activePlans)` in `src/lib/suggestions.ts`: the active plan's or the generator's last
answers; else the stored first-run equipment with experience `advanced`, so no level is hidden; else
null. Never the defaults: nobody gave those answers.

### `src/components/SavedRoutineBlocks.tsx`

`TailorBlocks` over one of the user's own routines. Writes with `updateRoutine`. It also shows:

- when active plans use the routine, that changes here change the plan too;
- when a started workout runs on it, `editor.inProgressNotice`.

### Screens

- **Library page of a routine:** Start, "Save for later" (or "Open" when it is in the list), "Make a
  copy" and Share are in a bottom bar like the editor's (`data-bottom-bar`).
- **A routine in the user's list:** Start, "Make a copy" and Share are in the bottom bar, with Edit when
  it is the user's own. The Garmin export and Delete are quiet text buttons after the blocks.
- **A plan day** with a library routine offers "Make a copy" in place of Swap and Edit. The copy
  replaces the routine on every day of that plan.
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

## Families

`exerciseFamilies` (`src/data/exercises.ts`) puts the variants of an exercise in steps from easy to hard,
because `level` is too coarse: wall, incline and regular push-ups are all level 1. Variants in a step are
about as hard and differ in their aim. An exercise is in one family at most. So far there is one:

| Step | Push-ups                          |
| ---- | --------------------------------- |
| 1    | Wall                              |
| 2    | Incline (hands on a bench)        |
| 3    | Regular, on the fists             |
| 4    | Decline (feet up), diamond, Hindu |
| 5    | Archer, pseudo planche            |

- **Easier and harder** (`variation` in `adjustRoutine`) take the next step first, and only then an exercise
  outside the family one level away. Harder never skips a step: without a bench, the wall push-up has nothing
  harder until there is a step between it and the floor. Easier may skip one that cannot be done. The user's level
  and sore areas still decide what may be given.
- **Swaps** (`alternativeExercises`) list the family first, nearest steps before far ones, and then the
  alternative groups. This is also the order for "I don't have this".
- **Not in the family:** plyometric push-ups are power work, scapular push-ups train something else, and pike
  push-ups are a vertical press.

What the order rests on, read on 2026-12-30: wall, incline, floor, decline, diamond, pseudo planche and archer
come in that order in [FitCraft's guide](https://getfitcraft.com/guides/push-up-progression), and wall, incline,
full, narrow and archer in [Hybrid Calisthenics](https://hybridcalisthenics.com/pushups). A
[force plate study](https://ojs.ub.uni-konstanz.de/cpa/article/view/4457) (only its abstract read) measured the
least force on the hands with the hands raised or the knees down, and the most with the feet raised. Neither guide has the Hindu
push-up or the one on the fists: their steps are our judgment.

## Not covered

- Swaps made during a workout, which change only that workout (`docs/workout-model.md`, Changes during a workout).

# Tailoring a routine

Someone picks a routine because it looks good, _but_: no barbell, too many sets, a bad shoulder.
They change it on the page where they read it, and Start is always ready. The routine editor stays for
building from scratch, reordering, timing and warm-ups.

## Rules

1. **One version.** A library routine has exactly one version for the user, and every screen shows and
   starts that same one:
   - `saved`: their copy (`libraryId`), when they have one;
   - `draft`: changes made on the library page and not saved yet;
   - `original`: the library's.
2. **Same tools as plans.** Swap on every exercise; steppers for sets or rounds and for the target;
   Remove. All go through `editBlocks` (`src/lib/swapExercise.ts`), so a swap clears the old weight and
   timed blocks keep their spare time.
3. **No save decision.** On a library page Start saves the user's version and opens it; "Save for later"
   only saves. A saved routine is written on every change.
4. **Everything can be undone.** Swap, Remove and "Back to the original" show an Undo line, while the
   blocks still are what that change wrote.

## Code

### `src/lib/libraryVersion.ts` (pure, plus the draft storage)

- `libraryVersion(library, routines, drafts, language)` returns
  `{ kind: 'saved', routine, changed } | { kind: 'draft', routine, changed: true } | { kind: 'original', routine, changed: false }`.
  `routine` is a `Routine` when saved and a `RoutineInput` otherwise. `routines` is the listed ones
  (`useRoutines().routines`), like `materializeLibraryRoutine`.
- `changed` for a saved copy: its blocks differ from the original's. Ids, weights (warm-ups too) and the
  name of an interval block are ignored: training heavier is not a different routine, and the name
  depends on the language the copy was made in.
- `originalBlocks(library, blocks, language)`: fresh original blocks that keep the user's weight for
  every catalog exercise that is in both (the first one found when it appears twice).
- `blocksEquipment(blocks)`: the equipment the catalog exercises need, without repeats, in
  `equipmentIds` order. Optional equipment counts when the exercise has a weight. It replaces the library's equipment tags when `changed`, so a routine without
  its barbell lift does not ask for a barbell.
- Drafts live in the form drafts (`src/lib/formDrafts.ts`) under `library-routine:<id>` as
  `{ blocks: RoutineBlock[] }`, with a validator next to the others. `loadLibraryDrafts()` reads them
  all once, by library id. They are applied, not offered: the page shows what the user left.
  A draft equal to the original is removed. Saving or starting removes it.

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

`TailorBlocks` over a saved routine, for its own page and for the library page of a saved routine. Writes
with `updateRoutine`. It also shows:

- when active plans use the routine, that changes here change the plan too;
- when a started workout runs on it, `editor.inProgressNotice`;
- when it is a changed library copy, "Your version" and **Back to the original**, with Undo.

### Screens

- **Library page of a routine:** name, description, stats and tags of the user's version. A line under
  the blocks heading says that exercises can be swapped or opened to change them. A draft shows "Your
  version" and "Back to the original". Start and "Save for later" (or "Open" when saved) are in a bottom
  bar like the editor's (`data-bottom-bar`), so they are in reach after changing the last exercise.
- **The user's routine:** the same blocks. Start is in the bottom bar; Edit, Garmin and Delete stay in
  the header.
- **Library list:** a card shows the time and tags of the user's version, and "Your version" instead of
  "Added" when it is changed.
- **Start** anywhere (`useStartLibraryRoutine`) starts the user's version, drafts included.

### Routine editor

Choosing a catalog exercise in place of another one is a swap too: it goes through `swapExercise`, so
the weight and the warm-up weights are cleared, reps stay when the metric is the same and the set
duration follows. The picker shows the closest alternatives first. An empty or free-text exercise keeps
taking the catalog's default value; a free-text one also loses its weight.

## "I don't have this"

Above the hint, `TailorBlocks` lists the equipment the routine needs (`blocksEquipment`, without what
everybody has) as buttons. Pressing one replaces every exercise that needs it in one step, with Undo,
through `withoutEquipment` (`src/lib/withoutEquipment.ts`). A line under the buttons names the changes
and the exercises that kept it. Pressed items are remembered, so a later replacement never brings back
what was ruled out; Undo restores them too. "Back to the original" forgets them. A routine that needs nothing says so.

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

## Not covered

- Swapping during a workout.

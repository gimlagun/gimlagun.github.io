# The character performs the set

**Status:** agreed on 2026-12-29. F1 is built: the function, the clock, the flip and three exercises, described
in `docs/exercise-figures.md` (Performing the set). F2 to F4 of [the roadmap](../roadmap.md) are not. Checked against the new workout model on 2026-12-30: the
timeline now gives the role, side, length and start of the work, so F1 reads it directly.

Today the character repeats one short loop for ever, whatever the workout asks for. This is what it
needs to do the set itself: hold the deep squat for 20 seconds, do 8 repetitions, change sides.

## Conclusion

Almost no new drawing is needed: all 292 exercises have a scene, and most already contain the
movements we want. Three things are missing:

1. **The figure does not know the set.** `ExerciseFigure` only gets a `catalogId`: no target, side,
   clock or pause.
2. **A scene does not say what its parts are:** where it gets into position, where the work is, how
   many repetitions a loop has and which side it shows.
3. **Nothing puts the two together:** a function that says which pose belongs to this second of this
   set.

## What is wrong today

| Asked for                    | What the character does                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| Deep squat hold, 20 s        | Goes down, stays 2 s, stands up. Five times in 20 s                                 |
| Side plank, 45 s a side      | Lifts and drops the hips every 6 s, always on the right side                        |
| Dumbbell row, 8 a side       | Rows for ever with the same arm, while the screen says left and then right          |
| Air squat, 8 reps            | Squats for ever, also when the 8 are done and the rest of the window is for resting |
| Paused, or waiting for Start | Keeps moving                                                                        |

## What the character should do

| Moment                      | Character                                                                |
| --------------------------- | ------------------------------------------------------------------------ |
| Rest, or waiting for Start  | Shows the next exercise as a loop, as today, so that it can be learned   |
| Last seconds of a countdown | Goes to the start position and waits. For a hold, gets into the position |
| Work                        | Performs the set, as below                                               |
| Work done, clock still on   | Waits in the start position: what is left is rest                        |
| Pause                       | Stops where it is, and goes on from there                                |

What "performs the set" means depends on the exercise and its target:

| Kind              | Examples                    | Performance                                          |
| ----------------- | --------------------------- | ---------------------------------------------------- |
| Hold              | Deep squat hold, side plank | Into position once, breathe there until the end, out |
| Repetitions       | Air squat, row              | N repetitions, then the start position               |
| Alternating reps  | Walking lunge, dead bug     | N in total: one loop is 2                            |
| Continuous        | Running, mountain climber   | The loop until the clock or the user ends it         |
| Several positions | Neck hold, wrist stretch    | Each position for its share of the time              |

Distance and calories are continuous: nobody knows when the user gets there.

### Three sets, second by second

**Deep squat hold, 20 s**, after a 10 s countdown:

| Time        | Character                                     |
| ----------- | --------------------------------------------- |
| -10 to -1 s | Stands and waits                              |
| -1 to 0 s   | Goes down: at 0 it is at the bottom           |
| 0 to 20 s   | Stays down and breathes, about 4 s per breath |
| 20 to 21 s  | Stands up                                     |

The 20 seconds are all hold. Getting in and out is outside them.

**Air squat, 8 reps in a 45 s window:** 8 squats of 2.5 s, up to second 20. Then it stands until 45.

**Dumbbell row, 8 a side:** 8 rows with the left arm (20 s), the change, 8 with the right. When each side
has its own Done, the change comes with the tap. When both share one clock, it comes after the eighth.

## What a scene has to say

New optional fields in `CharacterScene`. A scene without them keeps looping as today: nothing is counted
or waited for.

```ts
type Part = [from: number, to: number] // loop times

/** For holds. `work` repeats without a seam for as long as the hold lasts. */
parts?: { enter: Part; work: Part; exit: Part; workSeconds: number }
/** Repetitions in one loop. Written also when it is 1; an alternating exercise has 2. */
reps?: number
/** The side the scene shows, as the workout names it. 'both': the loop does one and then the other. */
shows?: 'left' | 'right' | 'both'
```

For the deep squat hold the times are already in the file, as the stops of its `tempo`:

```ts
parts: { enter: [0, 0.25], work: [0.25, 0.71], exit: [0.71, 1], workSeconds: 8 }
```

`workSeconds` is needed because the hold was squeezed into a short loop: two breaths in 1.8 s. Over
20 seconds that would look like panting. Entry and exit keep their own speed.

### How many scenes need what

Measured on 2026-12-29 by sampling every loop, then grouped by hand.

| Scenes                                          | How many  | Needs                                                |
| ----------------------------------------------- | --------- | ---------------------------------------------------- |
| Holds that leave the position in every loop     | 27        | `parts`                                              |
| Holds that never leave it (plank, dead hang...) | 4         | `parts`, all work                                    |
| Timed exercises with several positions          | 3         | See Special cases                                    |
| Per-side exercises that show one side           | 65        | `shows`, checked one by one                          |
| Per-side exercises that show both               | 9         | `shows: 'both'`                                      |
| Exercises for reps with 2 or more in a loop     | 14        | `reps: 2` or more. `pogo-jump` has 6                 |
| Other exercises for reps                        | About 200 | `reps: 1`. Needs no drawing, only a look at the loop |
| Continuous exercises                            | The rest  | Nothing                                              |

An exercise can be in two rows: the side plank needs `parts` and `shows`.

## Changing sides

**Flip the picture.** The mirror image of a row with the left arm is a correct row with the right arm. It
needs no new scene and no new frames, equipment and walls come with it, and no part can end up in front of
the wrong one. The character then faces the other way, which also makes the change easy to see.

Rejected: mirroring the body in place, as `bothSides` does. The working arm or leg would go to the far
side, hidden by the body, and all 65 scenes would need a new camera and new checks.

- **The change itself:** finish the movement in the start position, a short fade (about 0.3 s) to
  the flipped picture, and get into position again. A real turn of the body can come later.
- **Which side is which:** `shows` must match what the screen calls left. The rule: it is the side that
  works or is stretched. In a hip flexor stretch that is the kneeling leg, in a side plank the side
  on the floor, in a bird dog the arm.
- **Time:** on a clock, a 5 s `ready` segment comes before the second side (`SIDE_CHANGE_SECONDS`). The
  character changes side in it.

## Which pose at which second

One pure function, with no React, in a new file `src/lib/character/performance.ts`:

```ts
type Task =
  | { kind: 'loop' } // library, thumbnails, rest
  | { kind: 'ready'; secondsLeft: number }
  | { kind: 'work'; target: { metric: Metric; value: number }; side: Side | null; perSide: boolean }

/** Loop time, whether the picture is flipped, and whether it is still moving. */
function performanceAt(
  scene: CharacterScene,
  loopSeconds: number,
  task: Task,
  elapsed: number,
): { t: number; flipped: boolean; moving: boolean }
```

- It is worked out from the time and never counted up, like the workout clock. A phone that slept, a reload
  and the small figure in `NowStrip` then all show the same pose.
- Time comes from the position clock of the run (`position.startedAt`, which pauses move forward, and
  `position.lead` for a countdown), not from the rounded seconds of `Stage`.
- `useLoopTime` starts counting when the figure appears. It needs a version that takes the start and the pause.
- `Stage` has the segment, the side and the target, but only a rounded clock. It has to pass the start of the
  work too.
- An untimed set that has begun has a `position.startedAt` too, so a reload keeps its place.
- `t` stays on whole frames, so the cache of drawn frames keeps working. A hold adds at most a few
  seconds of frames, never the whole 60 s.

The role, side and length come from the `Segment` of `docs/workout-model.md`, and the start from the run's
`Position`.

### Details that are easy to miss

- **`reps` has no default.** With a default of 1, an alternating exercise that nobody has marked, such as the
  dead bug, would do twice the repetitions.
- **Not every hold has a countdown.** Start on a set without a clock begins the hold at once, and so do
  holds of two minutes or more. There the character gets into position in the first second of the hold.
- **Getting out of a hold happens in the rest.** The rest has to know that the same exercise was held
  just before, and on which side. If another exercise comes next, its figure takes the place at once.
- **An EMOM of one exercise** starts the repetitions again in each window.
- **A resume moves `startedAt`,** so what identifies a performance cannot include it, or the set would begin
  again after every pause.

## Special cases

- **Users keep their own pace.** The character shows the set, it does not count the user's reps. In an
  untimed set it does the N repetitions, waits 3 s in the start position and does them again until Done.
- **The reps do not fit in the window:** it stops when the window ends. It never goes faster.
- **A hold with a target in reps** (the user changed it): each repetition is the whole loop, in and out.
- **A repetition exercise with a target in seconds:** it repeats until the end, and finishes the
  repetition it is in.
- **Per-side exercises that alternate** (`alternatingExerciseIds` in `src/lib/exerciseRef.ts`): "10 a
  side" is 10 whole loops. The workout already counts them as one set (`sides: 'alternating'`).
- **`supine-twist` shows both sides but is held:** 45 s a side needs `parts` for one side, and the flip.
- **Several positions** (`neck-isometric`, `neck-stretch`, `wrist-stretch`): the loop is stretched over the
  whole time, with slow holds and normal changes. They need a list of parts instead of one `work`.
- **`wall-chest-stretch`** says "change arms at half of the time" but is not `perSide`, so nothing would
  flip. Better to make it `perSide` with half the time.
- **Lists at the user's pace** (superset, AMRAP, ladder): nobody knows which exercise is under way, so all of
  them loop, as today.
- **Reduced motion:** the `still` pose as today, flipped for the other side. The start position while waiting.
- **Library and thumbnails:** no change.

## Checks

New tests over all scenes:

- `work` ends in the pose it starts with (1 cm) and at the same speed, so the hold has no jump.
- `enter` starts where `exit` ends.
- Every exercise with a target in time has `parts`, or is on a list of continuous ones.
- Every `perSide` exercise has `shows`.
- `performanceAt`: 20 s of deep squat are 20 s at the bottom; 8 reps are 8; the flip comes once and on
  time; the pose is the same after a pause.

Whether `shows` names the right side cannot be tested. It has to be looked at: pictures of the 65
scenes, with the side written on each.

## Order of work

1. **Trial with three exercises:** `deep-squat-hold`, `air-squat` and `single-arm-dumbbell-row`. The function,
   the clock and pause in the figure, the flip. Look at them in a real workout before going on.
2. **Holds:** `parts` for the other 30. The biggest gain, as holds are the most wrong today.
3. **Sides:** `shows` for the 74 per-side scenes, with the pictures.
4. **Repetitions:** `reps` for every exercise done for reps, and the wait at the end.
5. **Special cases:** several positions, and per-side exercises that alternate.

A scene without its fields keeps looping as today, so every step can go out on its own.

## Decisions

Agreed on 2026-12-29:

- **After the last repetition of an untimed set,** the character waits 3 s and does the set again. Staying
  still would look broken when the user is slower.
- **No repetition number beside the figure** at first. It would look as if the app were counting the user's
  reps.
- **Speed stays as it is:** about 3 s per repetition in the figure and 4 s in the time estimates, which are
  generous on purpose.
- **Changing sides in a hold gets time of its own,** so that both sides get their full time. Built since: 5 s.

# Logging and progression

What is left of two studies by the user in Claude Docs, _Gimlagun as an exercise logger_ (2026-12-28) and _Gimlagun and its
competitors_ (2026-12-27), compared with the code on 2026-12-30.

**Status:** the first step is live, the rest is not built. Planned as releases L1 to L5 of [the roadmap](../roadmap.md).

## Conclusion

The main finding was that sets on a clock were saved as planned, so history could not be trusted. **That is solved.** The next step in both
studies, **suggesting the next load**, can start now. It is also the biggest gap with other apps: six of the nine
compared offer some form of it.

| Finding                                     | Today                                                                              |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| Clocked sets never ask for the real result  | **Live.** Done in a timed window, then reps, weight and effort during its rest     |
| Holds stopped early                         | **Live.** Done saves the seconds held                                              |
| Nothing says which sets were confirmed      | **Live.** `confirmed` on each saved item                                           |
| A list of open sets on the finish screen    | **Live.** `ConfirmResults`: "All as planned", or edit each one                     |
| Rep ranges                                  | **Live** in the model and the editor                                               |
| Next load or reps                           | Missing. Last weights are filled in (`startingLoads`), and the advice is only text |
| What improved, on the finish screen         | Missing, except for the times of for-time blocks                                   |
| Adding a set or swapping an exercise midway | Missing                                                                            |
| A summary at the top of Progress            | Missing                                                                            |
| CSV export, import from other apps, plates  | Missing                                                                            |

The study also proposed a reminder at the next pause for sets that nobody confirmed. Leave it out: the finish screen already asks, and
another prompt would get in the way of a hands-free workout.

## Suggesting the next load

The rules in the study, based on StrongLifts and not tested, with what ranges now allow:

| Last time, in confirmed sets                       | Suggest                                       |
| -------------------------------------------------- | --------------------------------------------- |
| Every set at the target, not rated max             | One small step more                           |
| A range: every set at its top, not rated max       | One small step more, back to the bottom of it |
| A range: inside it                                 | The same weight, one more rep                 |
| Reps missed, or rated max                          | The same weight                               |
| Reps missed in three sessions in a row             | About 10% less                                |
| Something not confirmed, or saved before this mark | Nothing: the last weight, as today            |

- **Show the reason and let the user decline**, such as "All 3 sets of 10 last time: try 42.5 kg". Never change a load in silence.
- **The step depends on the equipment.** Dumbbells often jump 2 kg or more, which is a lot in a lateral raise: when the step is a large share of the
  weight, suggest reps first.
- **Assisted exercises go the other way:** less help is progress.
- **Without weight:** suggest reps, then the harder variant once the families exist (release C1).
- **After a break** of four weeks, never suggest more. Only the routine generator knows about breaks today, and it takes away sets, not
  weight: reuse `src/lib/trainingBreak.ts`.
- **The texts must agree.** Generated routines say "when you complete every set, add 2.5 kg" in their description.
- **Only straight sets counted in reps** at first. Circuits, AMRAPs and EMOMs are limited by the clock, not by strength.

## The rest

- **What improved:** compare with the last session of the same exercises, and name new records. Say nothing when there is nothing
  good to say. Compare confirmed sets only.
- **Changes midway:** add a set first, then swap an exercise. Both change `run.routine`, the copy that belongs to the workout, and never the saved
  routine unless the user asks.
- **Progress summary:** workouts this week, recent bests, sets per muscle. `src/lib/planVolume.ts` already counts sets per muscle for plans.
- **Data:** CSV export first, since it needs nothing new. An importer needs **a real export file** from Strong or Hevy before it is
  planned.

## What to keep

The figure and the clock stay as the workout screen. A table of sets, as in Hevy and Strong, would give up what makes the app
different. No social feed, no nutrition and no race for the biggest catalog.

## How far to trust this

The findings about the app came from reading its code. The other apps were judged by their public pages, not by training with them. Nobody has
checked yet whether people tap Done during a timed set: if they do not, most sets stay unconfirmed and suggestions are rare.

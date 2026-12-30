# Logging and progression

What is left of two studies by the user in Claude Docs, _Gimlagun as an exercise logger_ (2026-12-28) and _Gimlagun and its
competitors_ (2026-12-27), compared with the code on 2026-12-30.

**Status:** real results on clocked sets and the next load (L1) are live, the rest is not built. Planned as releases L2 to L5 of [the roadmap](../roadmap.md).

## Conclusion

The main finding was that sets on a clock were saved as planned, so history could not be trusted. **That is solved**, and so is the next step in both
studies, **suggesting the next load**: "The next load" in [the workout model](../workout-model.md).

| Finding                                     | Today                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| Clocked sets never ask for the real result  | **Live.** Done in a timed window, then reps, weight and effort during its rest |
| Holds stopped early                         | **Live.** Done saves the seconds held                                          |
| Nothing says which sets were confirmed      | **Live.** `confirmed` on each saved item                                       |
| A list of open sets on the finish screen    | **Live.** `ConfirmResults`: "All as planned", or edit each one                 |
| Rep ranges                                  | **Live** in the model and the editor                                           |
| Next load or reps                           | **Live.** `nextSteps`, offered before Start                                    |
| What improved, on the finish screen         | Missing, except for the times of for-time blocks                               |
| Adding a set or swapping an exercise midway | Missing                                                                        |
| A summary at the top of Progress            | Missing                                                                        |
| CSV export, import from other apps, plates  | Missing                                                                        |

The study also proposed a reminder at the next pause for sets that nobody confirmed. Leave it out: the finish screen already asks, and
another prompt would get in the way of a hands-free workout.

## Left from the next load

- **Without weight:** after 15 reps, suggest the harder variant once the families exist (release C1).
- **Another routine:** only the same block is compared, so a newly generated routine starts without suggestions.
- **Ready-made texts:** some library routines and plans still say "add 2.5 kg", which is not the step for dumbbells.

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

# Isometric holds: what the catalog is missing

A review of the strength holds in `src/data/exercises.ts`, made on 2026-12-29.

**Status:** proposal, nothing built. The first four holds are release C4 of [the roadmap](../roadmap.md). The gaps, levels and starting times are our own judgment, not yet
checked against published guidance.

## Conclusion

The catalog is good for core holds and thin everywhere else. Of its 292 exercises, 13 are strength
holds, and six of those are for the trunk. Four additions would cover most of what is missing:
**chin-over-bar hold, split squat hold, calf raise hold and single-leg bridge hold**.

## What we have

A strength hold is an exercise with a time target where the body stays still and a muscle works at
level 1 or more.

| Area          | Holds                                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| Trunk         | `plank`, `side-plank`, `hollow-hold`, `l-sit`, `front-lever`, `reverse-plank` |
| Shoulders     | `pike-hold`, `handstand-hold`                                                 |
| Legs          | `wall-sit`, `tuck-hold`, `copenhagen-plank`                                   |
| Grip and neck | `dead-hang`, `neck-isometric`                                                 |

Not counted:

- **Balance and yoga:** `single-leg-balance`, `tandem-stance`, `tree-pose`, `warrior-two` and
  `deep-squat-hold` are mobility, with every muscle at level 0.
- **Carries and crawls:** the trunk holds still, but the body moves.
- **Repetitions with a pause:** `pallof-press`, `bird-dog`, `dead-bug`, `hop-and-hold`.

## The gaps

| Gap                   | Today                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------ |
| Pulling, arms bent    | None. `dead-hang` is mostly grip, and nothing comes between it and `front-lever` (level 3) |
| Calves                | None                                                                                       |
| Glutes and hamstrings | Only `reverse-plank`, which trains both at level 2                                         |
| Quads on one leg      | None. `wall-sit` and `tuck-hold` use both legs, and both are level 1                       |
| Chest and triceps     | None as main work. `l-sit` has triceps at level 2                                          |

## What to add

**The rule:** a hold gets its own entry when it fills one of these gaps. If it is only an existing
exercise held still and fills none, it stays out: anyone can already set that exercise to time in the
routine editor.

In this order:

| #   | Exercise                  | Level | Start with  | Equipment     | Why                                                                  |
| --- | ------------------------- | ----- | ----------- | ------------- | -------------------------------------------------------------------- |
| 1   | Chin-over-bar hold        | 2     | 10 s        | Pull-up bar   | A step towards the first pull-up, and bent-arm strength for climbing |
| 2   | Split squat hold          | 1     | 20 s a side | None          | Loads one leg at a time, and can take weight                         |
| 3   | Calf raise hold           | 1     | 30 s        | None          | Calves for running and jumping sports. One leg is the harder version |
| 4   | Single-leg bridge hold    | 1     | 20 s a side | None          | Glutes and hamstrings. The further the heel, the more hamstring      |
| 5   | Tuck front lever          | 2     | 10 s        | Pull-up bar   | The missing step before the full front lever                         |
| 6   | Parallel bar support hold | 1     | 15 s        | Parallel bars | A step before dips and the L-sit                                     |

The first four matter most. The last two are steps towards a skill, so fewer people need them.

Numbers 2, 3 and 4 are close to `split-squat`, `standing-calf-raise` and `single-leg-glute-bridge`. They
pass the rule only because their gap is empty today.

**Left out:** two-leg glute bridge hold, superman hold and push-up hold at the bottom. The last one
would fill the chest gap, but it is `push-up` stopped halfway; a line in the description of these
three exercises could suggest the hold instead.

## Work involved

For each exercise:

1. Check the technique, the starting time and who should be careful against published coaching
   guidance, before writing its text.
2. The catalog entry in `src/data/exercises.ts`, with texts in English, Spanish and Basque (terms from
   the glossary in `AGENTS.md`), muscle levels, sports and risks.
3. Its animation and scene (`docs/exercise-figures.md`), which is most of the work. The nearest scenes
   to start from are `chin-up`, `split-squat`, `standing-calf-raise`, `single-leg-glute-bridge`,
   `front-lever` and `l-sit`.
4. Its swap group in `exerciseAlternativeGroups`. The split squat hold suits the group of `wall-sit` and
   `tuck-hold`. `front-lever` is in no group today, so the tuck version would give it its first.
5. The generators, in `src/data/planTemplates.ts`:
   - the "go easy on" lists (`limitationRules`): `dead-hang` and `reverse-plank` are already in some;
   - `skillLiftIds` for the tuck front lever, as `front-lever` is there;
   - the sport lists, if wanted: `skiHoldIds` for the split squat hold, `ankleIds` for the calf raise
     hold and `hamstringIds` for the bridge hold.
6. `poorLeadIds` in `src/lib/sessionFit.ts`, which has `wall-sit` and `pike-hold`: decide whether each new hold
   may open a session.

## Decisions to make

- **How many to add.** Recommended: the first four, then see if the other two are missed.
- **Calf raise hold on one leg:** a second entry, or a line in the text. Recommended: a line in the text.

# Exercise versions and variants

**Status:** the push-up family is built (C1 of [the roadmap](../roadmap.md)), for easier and harder and for swaps:
`docs/routine-tailoring.md`, "Families", has its rules and sources. The other families are C2. The versions are for later.

How the catalog would hold the same movement done with other equipment,
such as a lat pulldown with a cable or with a band, and how it would order the variants of an
exercise, such as the many push-ups.

There are three relations, from closest to loosest:

| Relation    | Example                         | What changes               | Where                       |
| ----------- | ------------------------------- | -------------------------- | --------------------------- |
| Version     | Cable curl, band curl           | The source of resistance   | `versionOf`                 |
| Variant     | Incline push-up, archer push-up | How hard it is, or its aim | `exerciseFamilies`          |
| Alternative | Push-up, dumbbell bench press   | The exercise               | `exerciseAlternativeGroups` |

## Decision

Each version is its own catalog entry, and `versionOf` links it to the main one. Reasons:

- Progress and history are kept by `catalogId`. Kilos on a cable and the pull of a band do not
  compare, and band exercises ask for no weight.
- Animations are found by `catalogId`, and each version needs its own.
- `equipment` lists everything an exercise needs, not a choice: `['resistance-band', 'cable']` would
  ask for both.
- The catalog already works like this (`lat-pulldown` and `band-lat-pulldown`). Only the link is
  missing: the alternative groups also hold much looser matches.

Rejected: one entry with a list of versions inside. Routines, sessions, shared links, history and
animations would all have to carry an id plus a version.

## What counts as a version

The body does the same movement and only the source of the resistance changes. Otherwise it is an
alternative, and belongs in `exerciseAlternativeGroups`:

- Version: cable curl and band curl.
- Alternative: dumbbell fly and cable fly (another position, and the load peaks elsewhere).
- Alternative: standing external rotation with a band and side-lying with a dumbbell.

## Model

A new optional field in `CatalogExercise`:

```ts
/** Same movement with other equipment: the id of the main version. */
versionOf?: string
```

A helper copies what the versions share, and an entry can override any of it:

```ts
{
  ...sharedWith(facePull),
  id: 'band-face-pull',
  versionOf: 'face-pull',
  equipment: ['resistance-band'],
  // own name, description, instructions and risks
}
```

- Shared: category, pattern, metric, default value, `perSide`, level, muscles, sports and benefits.
- Own: id, name, description, instructions, risks, equipment and animation.

Rules for the tests: `versionOf` names an existing entry that is not a version itself, and the
versions of a family have different equipment.

## Behavior

- **Swaps:** `alternativeExercises` returns the other versions first, without listing them in a group.
- **"I don't have this":** `withoutEquipment` prefers another version. Today it ranks exercises
  without a weight lower, so a band version could lose to a looser match.
- **Generators:** use the version that fits the equipment, and never two of a family in one session.
  `betterGear` in `src/data/planTemplates.ts` already lets some exercises give way to better
  equipment: see whether versions can replace part of it.
- **Library and exercise picker:** one card per family, with the choice of equipment inside. A search
  or an equipment filter that matches one version shows that one.
- **Progress:** each version keeps its own record. A link between them can come later.

## Variants of an exercise

Variants also stay separate entries: ten incline push-ups say nothing about ten archer push-ups. What
they need is an order. `level` is too coarse for it: wall, incline and regular push-ups are all level 1. In a family without steps, `adjustRoutine` moves exactly one level, so it finds nothing easier than a
level 1 exercise and jumps over the variants in between.

A family is a list of steps from easy to hard. Variants in the same step are about as hard and differ
in their aim. `jumpLadder` in `src/data/planTemplates.ts` already does this for jumps.

```ts
export const exerciseFamilies: Record<string, readonly (readonly string[])[]> = {
  'push-up': [
    ['wall-push-up'],
    ['incline-push-up'],
    ['push-up', 'fist-push-up'],
    ['decline-push-up', 'diamond-push-up', 'hindu-push-up'],
    ['archer-push-up', 'pseudo-planche-push-up'],
  ],
}
```

- The key is the main exercise, which names the family.
- An exercise is in one family at most. A version is not listed: it takes the step of its main one.
- Not every exercise with the name belongs. Plyometric push-ups are power work, scapular push-ups
  train something else, and pike push-ups are a vertical press with their own family.
- The step only compares inside a family. `level` stays, as the filter for what a user may be given.
- The order is a training judgment: check it against published guidance. The height of the hands or
  feet changes the load a lot, so the instructions should say that a lower bench is harder.

What it is for:

- **Easier and harder:** the next step of the family first, then today's search by level.
- **Swaps:** versions, then the family (nearest steps first), then the alternatives.
- **During a workout and after it:** offer the easier variant to someone who misses the reps, and the
  next one to someone who passes them comfortably.
- **Generators:** still pick by level and slot, but avoid two variants of a family in one session
  unless it is a deliberate choice, such as a push-up circuit.
- **Library:** one card per family, opening to its steps. Versions are a choice inside each variant.

A new variant earns its place when it fills a gap in the steps or has a clear aim of its own. Hand
width, tempo and pauses are notes for an exercise, not entries. In the push-up family, the gap to
consider is the knee push-up, between incline and regular.

Other families to try: pull-up (negative, band-assisted, regular, archer), table and inverted rows,
single-leg squats (split squat to pistol squat), glute bridges and pike push-ups to handstand
push-ups.

## Steps

Start with the push-up family: it does not depend on the versions, needs no new exercises or
animations, and improves "easier" and "harder" straight away.

1. _Done._ Check the order of the push-ups against published guidance. Add `exerciseFamilies` with that
   family and its tests, and use it for easier and harder and for swaps.
2. Add the other families, and decide on the knee push-up.
3. Add `versionOf`, the helper and the tests, and link the pairs that exist: `lat-pulldown` and
   `band-lat-pulldown`, `seated-cable-row` and `band-row`, `cable-curl` and `band-curl`. Check each
   against the rule for versions first.
4. Use the versions in swaps, `withoutEquipment` and the generators.
5. Group the cards in the library and the picker, by version and by family. Do it before adding many
   more versions, so the list does not fill with near-duplicates.
6. Add missing versions, the most useful first. Band: face pull, triceps pushdown, wood chop. Cable:
   external rotation, internal rotation, Pallof press.

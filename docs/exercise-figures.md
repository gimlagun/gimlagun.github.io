# Exercise figures

`ExerciseFigure` shows a catalog exercise with one of two figures:

- **Mannequin** (`src/lib/exerciseAnimations/`, drawn in `ExerciseFigure.tsx`): flat side, front or
  top view in the accent color. Every animated exercise has one, and most show it.
- **Character** (`src/lib/character/`, drawn in `CharacterFigure.tsx`): a colored person with joints
  in 3D and a fixed camera per exercise. It suits movements that turn, which are hard to read flat.

An exercise shows the character when it is listed in `characterScenes` (`scenes.ts`). Removing the
entry brings the mannequin back. The mannequin animation always stays: it sets the length of the
loop and decides whether the exercise has a figure at all.

## Moving an exercise to the character

1. Add an entry to `characterScenes` with a camera and a `still` time (the pose shown when motion is
   reduced). The body comes from one of two places:
   - `convertedById` gives depth to the mannequin animation. `LiftHints` holds what a side view
     cannot tell, such as how far apart the dumbbells are.
   - `authored` plays a `Movement` from `movements/`, with the pelvis and the chest turning
     separately. Use it for movements that turn.
2. Run `npx vitest run src/lib/character`.
3. Look at the whole loop in the app, in light and dark: hands on the equipment, feet on the floor,
   no limb through the body.

The conversion only draws barbells, `dumbbell-end` and kettlebell loads, pull-up bars, cables and flat
benches, and in front views only the kettlebell. Anything else would vanish, so the test rejects it.
Top views cannot be converted: author those.

## Files

- `body.ts`: the body, its proportions and the vector helpers. x is right, y away from the viewer, z up.
- `lift.ts`: mannequin animation to body. `perform.ts`: authored movement to body.
- `draw.ts`: body to flat SVG paths, back to front.
- Colors are the `--figure-*` tokens in `src/index.css`, for light and dark.

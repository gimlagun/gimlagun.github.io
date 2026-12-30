# Exercise figures

`ExerciseFigure` shows a catalog exercise with the **character** (`src/lib/character/`, drawn in
`CharacterFigure.tsx`): a colored person with joints in 3D and a fixed camera per exercise.

An animated exercise needs two files, and a test fails when the second is missing:

- `src/lib/exerciseAnimations/<exercise-id>.ts`: flat movement data in a side, front or top view, called
  the **mannequin** below and in the code. Nothing draws it. It sets the length of the loop, and scenes
  can take their movement (`converted`) or their equipment (`equipped`) from it.
- `src/lib/character/scenes/<exercise-id>.ts`: the scene that the app shows.

## Adding a scene

1. Read the exercise's description and the steps and mistakes of its instructions in
   `src/data/exercises.ts`. The picture must show what the steps say, even where the mannequin does not.
2. Run the picture tool. Without a scene file it shows the automatic conversion and what it loses.
3. Write the scene file. It exports `scene` and `checks`, and nothing else is edited.
   - `converted(animationOf(id), { camera, still, hints })` gives depth to the mannequin animation. Use
     it when the body moves in one plane. `hints` hold what a flat view cannot tell. To change a
     few keys, pass a copy of the animation (see `burpee.ts`).
   - `authored(movement, { camera, still })` plays keys written in the same file. Use it when the
     exercise turns, when the mannequin is a top view, when the limbs leave the plane, or when the
     conversion cannot be fixed with hints. `keys.ts` has helpers for keys made from a function.
4. Run the checks and look at the pictures: the whole loop, from its own camera and side-on. Hands on
   the equipment, feet on the floor, no limb through the body. Fix, and repeat both.

`still` is the loop time shown when motion is reduced: the most telling pose.

Scene agents edit only their own scene files. If the engine, the checks or the equipment lack
something, leave that exercise out and report what it needs.

## Commands

```sh
npx vite-node tools/figures/check.ts <ids>              # findings
npx vite-node tools/figures/pictures.ts <folder> <ids>  # one PNG per exercise, and the findings
npx vite-node tools/figures/order.ts <ids>              # parts that jump in front of each other
npx vite-node tools/figures/page.ts <file.html> <ids>   # moving figures in one page, for people
npx vite-node tools/figures/sides.ts <folder> all       # per-side scenes: left limbs red, right blue
npx vite-node tools/figures/coverage.ts                 # done, convertible and blocked
npx vitest run src/lib/character -t <id>                # the tests of one exercise
```

`all` stands for every exercise with a scene. For a closer look at part of a loop add
`--from 0.2 --to 0.4 --moments 6` to the picture tool. Write pictures outside the repository.

## Coordinates and turns

- Metres. x is right, y away from the viewer, z up; the floor is z = 0.
- A figure with `yaw: 0` faces -x, with its left side nearest to the viewer (-y). `yaw: 90` faces the
  viewer, `yaw: 180` faces +x.
- Degrees. `yaw` turns to the figure's left, `pitch` leans forward (90 is face down, -90 on the back),
  `roll` tips to the side and `twist` turns a part about its own spine, whatever its lean.
- `hip` is the middle of the hips: 0.912 standing, about 0.11 lying. An ankle over a flat foot is
  0.085 high, a wrist on the floor about 0.045.
- `knees` and `elbows` are directions the joint points to. `toes` is where the foot points, `instep`
  where its top faces. Set `instep` when the foot is not flat.
- The toes of a shoe bend up at the ball of the foot by themselves when they would go into the floor.
  For a foot that turns or lifts its heel while the ball stays planted, name its side in `onBall`:
  `feet` is then where the ball touches the floor (z = 0), `toes` the way it points along the floor
  and `heels` how many degrees the heel is up. Check it with the point `ballL` or `ballR`.
- An elbow close to the body turns outward by itself until the upper arm is clear of the ribs. A
  straight arm has no elbow to turn: move the hand out.
- `cableTo` in `keys.ts` is a cable whose short handle both hands hold.
- An arm that crosses the body needs `elbows` that point up and out, or it cuts through the ribs.
- Bones have a fixed length: a target out of reach is not reached. The checks tell.
- Between keys the movement flows on and only stops where it turns round or two keys hold a pose. For
  straight arms on an arc, use many keys (`dense`).

## Pieces for authored movements

`poses.ts` has what most movements share. Look there before working out a foot or a pose, and add to it
what a second exercise needs. Everything faces -x; `turned(pose, 90, movement)` faces the viewer.

- Second side: write the first half of the loop and wrap the movement in `bothSides(movement, facing)`.
  `dense(count, make, 0.5)` makes half a loop.
- Feet: `spot('L', x, { z, out, toesOut })` or `stance({ width, stagger, toesOut })` say where the ball
  of a foot goes, on the floor, on a box or in the air. `flat`, `onToes(spot, heel)`,
  `onHeel(spot, up)` and `onLaces` make a foot of it and `...feet({ L, R })` puts two in a key. For a
  foot whose heel moves while its ball stays, use `rolling(spot, heel)` and name it in `onBall`.
- `squat({ on, height, lean, pelvis, over })` stands, squats and hinges: it finds the hips that keep
  `over`, such as the bar, above the middle of the feet, and the knees that follow the toes. Use it
  inside `dense`: between two far keys the balance is lost.
- `squats({ on, height, tall, lean, over, tempo, hands })` gives the keys of a whole squat, on the usual
  stance and at the usual tempo. `hands` follows the depth and the lean.
- Walking and running: `gait.ts` has `WALK`, `RUN` and `SPRINT`. `striding(gait, hands)` goes with
  `equipped`; `between(a, b, share)` blends two gaits.
- Other poses: `halfKneeling`, `allFours`, `plank`, `onBack`, `onSide`, `seated`, `hanging`,
  `supported`, and `prone` in `keys.ts`. Hands on the floor need `fingers` in the movement.
- On the back, head to the left: `LYING`, `lyingSides` (the left side is the far one) and `lyingFoot`.
- `bridge(feet, lift, { arch })` lifts the hips from the floor; its scene goes in `headDown`, which keeps
  the head down. `withHead` puts the head anywhere else than on the line of the chest.
- `faceDown(lift)` lies with the arms ahead; `lift` floats arms, chest and legs.
- `kneeling(lean)` is upright on both knees, on the `mat` of `equipment/furniture.ts`.
- `sides` makes a value for each side of a figure that faces -x.
- On a bench: `lying({ incline })` or `lyingOnFloor()` is the pose, `pressing(body, { low, wide })` the hands
  of a press and `repetition` (in `keys.ts`) its tempo. `onBench(scene, bench)` paints the bench and puts the
  weights in the fists; `BENCH_CAMERA` and `INCLINE_CAMERA` suit them.
- `besideArm(rod, arm, camera)` paints a handle or a cable just behind a forearm, or in front of it.
- Hands, with `handsOnChest`: `atSides(lean)`, `onHips`, `clasped()`, `atShoulders` and
  `onBar(forward, up, width)` and `swung(angle)`. `leaning(hands, lean)` keeps the elbows in place in
  front of a chest that leans; `squats` does it by itself.
- Rows: `rows.ts` has their tempo (`rowed`), flat bent-over trunks (`bentOver`), long arms (`hangs`), elbows
  behind the back (`elbowsBack`), the body under a low bar or a table edge (`underBar`), chest down on a tilted pad
  (`chestOnPad`) and `inFists`, which keeps handles
  and band ends just behind the hand that holds them.
- On a pull-up bar, in `hanging.ts`: `hangFrom` is the pose under the bar, `pullUp` the way up and
  `onPullUpBar` the scene, with closed hands and `barOf`, the bar in pieces that hands, neck and feet pass
  in the right order. `gripped` has its checks. `burpee.ts` has the floor part of a burpee.
- Curls: `curls.ts` has their tempo, for loops of 84 frames (`CURL`), standing curls (`standingCurl`), weights on
  the palm side of the fist (`curlBar`, `dumbbellAt`), hands that bend at the wrist (`withWrists`, `raised`) and
  forearms on the thighs (`forearmsOnThighs`).
- Raises, flies and shoulder work, in `raises.ts`: `liftedAside`, `sweptAside` and `armAlong` give arms with one
  soft bend that turn in the shoulder, `armsOf` puts them in a key and `armInSpace` does so for a chest that
  leans. `raisedBy` is the tempo, `dumbbellsAcross` the weights, `flying` the fly machine from both sides,
  `rotation` a forearm that turns against a band and `backToWall` a figure with its back on a wall.
- Cables and bands, in `cables.ts`: `pulley` is the column, `cableBar`, `cableRope` and `stirrup` are what
  the hands hold with its cable, `bandBetween` a band from fist to fist and `pulldownStation` the seat
  with its roller. `PULL` is the tempo and `pinned` keeps the elbows at the sides. Place the pulley so
  that the cable never gets shorter during the pull.
- Chops, in `chops.ts`: `chopping` is the whole movement of a wood chop for whatever the hands pull, a cable or a band.
- Held up on the arms, in `supports.ts`: `onParallelBars` is the scene between two bars, with arms that
  `armsOnBars` works out from the bar upward, `onTheBars` its checks and `dipped` the tempo of a dip, for
  loops of 84 frames. `sidePlank` is a side plank with its feet on the floor or a bench, `heldUp` and
  `breathing` the rhythm of a hold, for 144 frames, `crawling` a hand or a foot that steps while the floor
  goes back, and `benchAcross` a bench that stands across the figure.
- On the back in a shallow bowl, in `core.ts`: `hollow` lifts the shoulders and the straight legs, breathes and
  tips the whole shape as one piece.
- Fast movements, in `throws.ts`: `flow` is a value that passes its stops, timed in seconds, and `frames` makes
  a key for every frame. `thrown` lets a ball leave the hands, fly with gravity and bounce; put its stops on
  whole frames. `dumbbellPlank`, `hopped` and `besideDumbbells` are the push-up on two dumbbells, the jump of
  the feet and the way up, and `facingDumbbells` the weights, for a figure whose left side is the near one.
  `targetWall` is a wall to throw at; use a small negative yaw, so that the side the ball hits is seen.
- Jumps, in `jumps.ts`, timed in frames: `jumped` makes a body from where its `weight` is, where the feet are and
  when they are in the air. The hips follow: over the feet on the floor, and on the curve of gravity in a
  flight, so the height comes from the time in the air. `Tuck` bends the legs in the air, `box` gives a box
  to land on and `half` mirrors a jump that goes back the same way. `walking` steps both feet with the
  weight over the one that stands, `opening` and `standing` turn round on the spot, `stepping` moves one foot.
  Put the top of a jump on a 24th of the loop, where the size of the picture is measured.
- Drops from a box, in `drops.ts`: `stepOff` and `fall` leave the box, `climbBack(from)` turns round and climbs up again from
  a chosen frame, and `plantedAround` has their checks. The scene adds what happens on the floor (`drop-jump.ts`, `depth-drop.ts`).
- Lifts from the floor to the shoulders and overhead, in `cleans.ts`: `timeline` writes keys by frame, slow phases
  dense and fast ones sparse. `pulling` is the pull on straight arms, `under` a body under the weight, also on its
  toes, and `elbowsRound` turns the elbows over evenly. `liftedBar` goes from the palms to the front of the shoulders.
  `dumbbellPair` and `bellClean` are the cleans of two dumbbells and one kettlebell, `cleanedBell` the kettlebell
  that turns round the hand, and `holding` gives a scene weights that need the whole body or the time.
- Small quick jumps, in `hops.ts`: `hopping` makes the keys of jumps from two feet, in which the centre of the
  weight (`centreOf`) flies with gravity. Give it the frames on the floor and in the air, the heels and the
  knees: the ankles take the fall first and the knees the rest, so a long contact or a high jump bends them more.
  `carried` and `bounce` do the same for a pose of your own and `swaying` for the way from side to side.
  `floorLine` is a line on the floor. `ropeJump` and `withRope` are a jump with a rope that turns about the hands.
  Let a loop have 48 frames or more, several jumps if need be: the checks then measure whole frames.
- Machines: `betweenLegs` in `bikes.ts` paints the frame of a bike between the two legs that swing past it.
  `strokes` in `rowing.ts` is the stroke on a rower, for any number of frames. `betweenPads` in `hipMachine.ts`
  sits between two pads that turn with the thighs. A machine whose parts depend on one exercise only, such
  as the carriage of `hack-squat.ts`, is drawn in its scene.
- Stretches: `stretched` in `stretches.ts` is a slow way in, a long hold and the way out. `headFollows` lets the
  neck bend with `face`, `palmsOn` lays open hands on a wall, and `pikeOver` and `leanOver` keep the arms and
  the back straight over hands on the floor.
- Ankles: `onStep` in `ankles.ts` stands on the edge of a step with the heels free, or on the floor from `LEVEL` up, and `kneeToWall` takes a knee
  over the toes to a wall. `standingUp` in `chairs.ts` stands up from a seat and sits down again.
- Carries: `carried` in `carries.ts` walks with short, steady steps (`CARRY`) and still weights; a hand that
  holds nothing swings. `bellInHand` is a kettlebell in the left hand and `carryChecks` has the checks.
- Equipment: `gear: dumbbells()`, or `equipped(id, movement, { camera, still, hints, bar })` instead of
  `authored` for whatever the mannequin of that exercise has, with the same names as in a conversion.
  `barInFront(scene)` paints a barbell held in front of the legs over them.

## Hints for converted side views

- `faces`: -1 looks along -x and 1 along +x. The conversion decides it from the knees and keeps it all
  loop long. Give it for straight legs that come out back to front: `hollow-hold`,
  `hollow-body-rock` and `front-lever` need `faces: 1`. A figure that turns round has to be authored.
- `handsOut`, `feetOut`, `kneesOut`: how far a hand, a foot or a bent knee is from the middle, in
  metres. `kneesOut` follows `feetOut` when left out.
- `toesOut`: degrees that the toes of a standing figure turn out.
- `toesAt`: height of a step under the balls of the feet, for calf raises over its edge.
- A foot that stands on its toes all loop long, such as in a plank, comes down to the ball by itself.
- Hints for one kind of equipment are in its file in `equipment/`.

In the mannequin's data `L` is the limb nearest to the viewer, whatever way it faces. The character's
`L` is its own left: the same limb when it faces -x, the other one when it faces +x. Then the data's
`L`, also in `loadSide`, is the character's right arm or leg, and `checks` uses the character's names,
also for equipment such as `dumbbellR`.

## Camera

`yaw` 25 to 40 and `pitch` 6 to 14 suit most side views; up to 38 of pitch for lying figures. A
figure that already faces the viewer needs 8 to 20 of yaw. Use a negative yaw for figures facing +x. Choose the side
where the working limb and the equipment are not hidden, and keep the face visible.
`wall` draws a wall at that x and only suits a yaw near 0.

## Checks

`checks` says what the scene promises, and `checks/types.ts` explains every field:

- `planted`: points that stay put, on the floor or `on` equipment or a body part, with `from` and `to`
  for part of the loop. Use `ball` for a foot that turns on
  its ball and `ankle` for one that turns round its ankle.
- `holds`: which hand holds what: `ball` or the name of the equipment.
- `touching`: contacts that belong to the exercise, with how many cm deep they may go.
- `quick`: the largest step of a joint in cm per frame, for explosive exercises. The usual limit is 12.
- `checks/lying.ts` has the contacts of a figure on its back: `onItsBench`, `onTheFloor` and `holding`.
- `accepted`: known findings with their reason. Mark a real fault that waits for a fix with `todo`.

The tests fail on a finding without a reason and on a reason without a finding. Never raise the
shared `LIMITS` to pass. The checks do not judge whether the exercise looks right: the pictures do.
The app does not load `checks`; keep them plain data.

## Equipment

`equipment/` has one file per area: `weights`, `furniture`, `lines` (bands, cables, bars, ropes) and
`machines`. An empty entry such as `rower: {}` means not drawn. To draw it, give it a `side` or a
`front` function that returns `gear` or `ball`; the exercises that use it are then
convertible. `lacks` names a variant that is still missing. Hints that only one area needs go in
that area's file. Authored scenes take their bench from `levelBench`, `inclineBench`, `tiltedPad` and
`benchPost` in `furniture.ts`.

Shapes: `rod` (a ball when both ends are the same), `disc`, `box`, `slab` (a pad at any tilt) and
`band` (through many points). Pieces are sorted by the depth of their middle: split what passes
behind and in front of the body, or move it with `back`. A box with `hides` (`plyoBox` has it) covers
the legs beyond it and not the ones on it. It goes by the foot, so a leg that stands on the floor right beside a
bench is cut by its edge: there, turn `hides` off and paint the bench first with `back` (`single-arm-dumbbell-row.ts`).
`tone` gives a second gray or the color
of walls. Gear in authored scenes needs a `name` for the checks.

## Performing the set

In a workout the character does the set: it holds for as long as the hold lasts, does the repetitions and
waits, changes sides and stops in a pause. In the library and in thumbnails it loops. So does a scene without
`parts` or `reps`, everywhere: that is right for running, carries and other continuous work.

A scene says what it has to in four optional fields, next to `still`:

- `parts`, for holds: `enter`, `work` and `exit` as loop times, and `workSeconds`, how long one pass of `work`
  takes. It repeats without a seam, so it must end as it starts, and `enter` must start where `exit` ends. A
  test checks both. The times are usually the stops of the scene's `tempo`. `heldDuring([from, to], seconds)` in
  `scene.ts` makes them for a loop that gets in, holds and gets out once; `[0, 1]` is a hold that never leaves
  its position. `work` can also be a movement that is repeated without leaving the position, such as the turn of the
  chest in `world-greatest-stretch`: such a scene has its own limit of speed in `performance.test.ts`. `supine-twist` holds the first of the two sides of its loop, the one it `shows`.
  A stretch with several positions (`neck-isometric`, `neck-stretch`, `wrist-stretch`) has the others in `then`. They
  get equal shares of the time, with whole breaths in each, and the loop between two of them is the way from one to
  the next. Without a time each lasts 10 s, round and round.
- `reps`: repetitions in one loop. Write it also when it is 1: there is no default, because an exercise that
  alternates has 2, one for each side. The loops with more than one are listed in `performance.test.ts`. Every
  repetition takes the same share of the loop and ends in a pose where the figure can wait, because a set of 5 in a
  loop of 2 stops halfway. Getting into position is not part of a repetition.
- `start`: the loop time where a set begins and the figure waits, when 0 is no pose to wait in, such as the bottom of
  a walking lunge or a kettlebell in the air.
- `shows`: the side that works or is stretched, as the workout names it, or `both`. The other side is the mirror
  image of the picture. Every per-side exercise says it, which a test checks. No test can tell whether it is
  right: look at it with `tools/figures/sides.ts`. See "Which side it shows".

### Which side it shows

`shows` is the side that works or is stretched, whatever limb moves the most:

- Lunges, squats and hinges: the leg that carries the weight, which is the front one in a split stance. Balance on
  one leg: the leg that stands. Leg swings and hip circles: the leg that swings.
- Presses, rows, raises and carries: the arm with the weight. Bird dog: the arm.
- Hip flexor and couch stretch: the kneeling leg. Side bend: the side with the arm up.
- Side plank: the side on the floor. Copenhagen plank: the top leg, whose inner thigh works.
- Turning against a cable or band, and the throw: the side the turn starts from, next to the pulley or where the
  ball is held. Supine twist and halo: the side they go to.
- Tandem stance and warrior II: the front leg.

The band walk goes to the left all loop long, and the mirrored picture to the right. The Saxon side bend alternates, as its
text says (`alternatingExerciseIds`).

`both` keeps the picture as drawn on either side. A loop asked for the other side is mirrored from its start.

A hold that is an exercise with repetitions stopped at one point needs no movement of its own: `stoppedAt` in
`stretches.ts` takes the scene, the loop time to stop at and how much it gives way (`split-squat-hold.ts`).

A hold must breathe: a pose that stands still is a photograph for as long as the hold lasts. `alive` in
`stretches.ts` lets any pose give way a little and come back, once per `work`, about 4 s in a workout. A test
fails on a hold that does not move or that moves too fast, and on an exercise done for time that has no `parts`
and is not in its list of continuous ones.

How it works:

- `performanceAt` in `src/lib/character/performance.ts` is a pure function from a task and its seconds to a loop
  time, a flip and whether it moves. Nothing is counted up, so a reload and `NowStrip` show the same pose.
- `stagePerformance` in `src/lib/stagePerformance.ts` makes the task from the run: a loop, a `ready` (rest or
  countdown) or the `work`, with the moment it began. `Stage.performance` carries it to `ExerciseFigure`.
- In a rest it gets out of the hold, loops, and waits for the last 3 s. In a countdown it waits for the last
  10 s. It gets into a hold at the end of either, or at the start of the hold when nothing came before. That takes as
  long as `enter` does, between 1 and 3 s.
  After Start now or Skip rest it is in position at once.
- After a pause it stays in its pose through the countdown and goes on from there.
- A set without a clock is shown again after 3 s, until Done. Lists, AMRAPs and work for time only loop.
- With reduced motion it is the `still` pose, or the start position while it waits.

`npx vite-node tools/trial/workout.ts <folder>` runs real workouts at 320 and 1920 px against a server that is
already running, photographs them at chosen seconds and says whether the figure moves. It takes a minute, or less
with the ids of a few trials after the address.

## Files

- `body.ts`: the body, its painted sizes and vector helpers. `scene.ts`: what scene files are made of.
- `lift.ts`: mannequin animation to body. `perform.ts`: authored movement to body, with the helpers in
  `keys.ts` and `poses.ts`.
- `draw.ts`: body to flat SVG paths, back to front. `scenes.ts`: collects the scene files.
- `checks/`: used by the tests and by `tools/figures/`, never by the app.
- Colors are the `--figure-*` tokens in `src/index.css`, for light and dark.

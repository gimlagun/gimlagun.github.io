# Routines with the user's own AI

How Gimlagun can use an AI to write, change or bring in **one routine**. The weekly version of this exists
and is described in [training-plans.md](../training-plans.md#ai-assisted-creation). What a good routine is
comes from [routine-criteria.md](../routine-criteria.md).

**Status:** design of 2026-12-29. Nothing here is built. Planned as release A2 of [the roadmap](../roadmap.md), after
A1. Update this file in the same change as the code.

**Written for version 1 of the plan source.** Release A1 makes version 2, with blocks as the workout model has them.
Then change here: the example under Format, the seven block kinds, and the bring-in rules that lose ranges, a
different target per set or tempo (the format already has `note` and `rpe`). The uses, the screens, the checks and the privacy
rules stay as they are.

## The short version

1. **The app stays the default.** Its generator and its Customize buttons are instant, offline and tested. AI
   is for what they cannot express.
2. **Three uses are worth it:** change a routine in your own words, bring in a routine from a photo or a
   text, and create one from an unusual request. Build them in that order.
3. **Same method as plans:** the app writes a prompt, the user runs it in their own AI, and the app reads
   the answer. No API key, no backend, no cost.
4. **The AI proposes and the app checks.** Whatever can be computed (time, equipment, sore areas, what
   changed) is computed by the app, never taken from the AI's word.
5. **One routine format**, the routine part of the plan source, so the parser, the compiler and the repairs
   are shared.

## When to use what

| The user wants                                                     | Best tool            | Why                                                    |
| ------------------------------------------------------------------ | -------------------- | ------------------------------------------------------ |
| "Upper body, 45 minutes, dumbbells"                                | Generator            | The form says it all; the result follows tested rules  |
| Shorter, longer, easier, harder                                    | Customize            | One tap, with Undo                                     |
| "I have no bench", or another exercise                             | Customize, Swap      | Picks from the catalog's own alternatives              |
| "Turn this into supersets, keep my squats heavy, finish with core" | **AI: change**       | Several changes that depend on each other              |
| "Same routine for a hotel room, and quiet, I have neighbors"       | **AI: change**       | "Quiet" is not an option in any form                   |
| The whiteboard at the gym, a screenshot, a coach's message         | **AI: bring in**     | Reading free text and photos is what a model adds here |
| "A partner workout", "EMOMs only", "like a Hyrox race, but short"  | **AI: create**       | A structure or theme the form does not have            |
| Rehabilitation, pain, a medical condition                          | None: a professional | Neither the app nor a model can examine anybody        |

The screens should say so too: the AI option comes after the app's own tools, never before.

## The three uses

### 1. Change a routine

The most useful one. The user has something concrete, says what is wrong with it, and can compare the
result with what they had.

- **Starts from** any routine: their own, a library one or a generated draft.
- **Input:** one text box, "What would you like to change?", with a few examples to tap.
- **Rule for the AI:** change what is asked and what follows from it, and leave the rest alone.
- **Saving:** a routine of the user's own is updated, with "Save as a new one" next to it. A library
  routine always gives a new one, since the library owns its content.

### 2. Bring in a routine

The user attaches a photo or pastes a text in their AI, together with the prompt. The app never receives
the photo.

- **Rule for the AI:** copy, do not coach. Keep the exercises, order, sets, reps and rest as written,
  add nothing, and list in the summary what could not be read or was assumed.
- **Catalog:** all of it, whatever equipment the user has. The point is to recognize the exercises.
- An exercise that is not in the catalog keeps its own name. The review already lists those and
  suggests similar ones.

### 3. Create from words

The generator's screen offers it as a link: "Something more specific? Ask your AI".

- **Input:** the request in the user's words, over the answers the generator already has (time, level,
  equipment, go easy on).
- **Rule for the AI:** the request decides the structure; the coaching rules below fill in the rest.

## Making the answer good

What makes the difference, in order of importance:

1. **Say which task it is.** Changing, copying and creating need opposite attitudes. One prompt for all
   three would "improve" a routine that should have been copied. Three short openings, one shared format.
2. **Give the real routine**, as JSON in the same format as the answer. A description of it loses rests,
   windows and loads.
3. **Give the exact exercises.** The catalog index with ids, filtered by equipment, as in plans. For a
   change, the routine's own exercises are always in it, even if their equipment is not ticked.
4. **Give the limits as facts:** minutes, level, equipment and areas to go easy on.
5. **Give the coaching rules that a model tends to miss**, and no more. See the draft below.
6. **Allow a question.** Up to two short ones when something essential is missing. None when bringing in
   a routine: there it says what it assumed.
7. **Ask for a short summary before the JSON**, in the user's language. It lets the user judge the idea
   and correct it in the chat, before going back to the app.
8. **Show an example of every kind of block.** The plan prompt shows four of the seven; `emom`, `ladder`
   and `forTime` are only explained in words.

What not to do:

- **No JSON Schema.** In a chat nothing enforces it, so it is only a longer explanation. The parser is
  what guarantees the format.
- **No request to calculate the total time or list the muscles.** Models get sums wrong, and the app
  already has `routineEstimatedSeconds` and `weeklyMuscleVolume`.
- **No invented loads.** The prompt forbids them, and the review marks any weight that was not in the
  original.
- **No profile data beyond the form:** never birth year, body weight, sports or cardio elsewhere.

## Format

`PlanSourceRoutine` with a version of its own, so that a routine and a plan cannot be confused:

```json
{
  "routineSourceVersion": 1,
  "name": "Strength and engine",
  "description": "One heavy lift, then short timed work.",
  "blocks": [
    {
      "kind": "circuit",
      "rounds": 2,
      "restBetweenRoundsSeconds": 0,
      "exercises": [
        { "exercise": "cat-cow", "reps": 10 },
        { "exercise": "deep-squat-hold", "seconds": 30 }
      ]
    },
    { "kind": "sets", "exercise": "push-up", "sets": 4, "reps": 10, "restSeconds": 90 },
    {
      "kind": "emom",
      "rounds": 6,
      "everySeconds": 60,
      "exercises": [{ "exercise": "air-squat", "reps": 12 }]
    },
    {
      "kind": "ladder",
      "scheme": [9, 6, 3],
      "exercises": [{ "exercise": "burpee" }, { "exercise": "air-squat" }]
    },
    {
      "kind": "forTime",
      "rounds": 3,
      "timeCapSeconds": 360,
      "exercises": [{ "exercise": "push-up", "reps": 8 }]
    },
    { "kind": "interval", "name": "Running", "rounds": 4, "workSeconds": 60, "restSeconds": 60 },
    {
      "kind": "amrap",
      "durationSeconds": 240,
      "exercises": [{ "exercise": "plank", "seconds": 20 }]
    }
  ]
}
```

It shows the format, not a good session: the prompt has to say so, or models copy its structure.

## The prompts

Always in English, with the output language as a line, like the plan prompt. Each one is an opening, the
context and the shared part. `buildPlanBrief` already holds the shared part (block semantics, timing,
hands-free flow, catalog index): move it to constants that both use, so they cannot drift apart.

### Openings

Change:

```text
You are an experienced strength and conditioning coach.
Change this routine for Gimlagun, a workout tracker.

What the athlete asks for
{request}

How to change it
- Change what the athlete asks for and what follows from it. Keep every other block exactly as it is,
  field by field, in the same order.
- Keep the loads of the exercises you keep. Give no weightKg to an exercise you add.
- When you replace an exercise, keep its job in the session: the same movement pattern when possible.
- If the request cannot be met with this equipment or time, do the closest thing and say so.
- In the summary, say what changed and why, not what stayed.

Current routine
{routine as JSON}
```

Bring in:

```text
Copy a routine into the format of Gimlagun, a workout tracker. The routine is in the photo or the text
that comes with this message. If there is none, ask for it and wait.

How to copy it
- Copy, do not coach: same exercises, order, sets, reps, rest and loads. Add nothing, not even a warmup.
- Use a catalog id only when it is the same exercise. Otherwise write the name as it appears.
- Convert pounds to kilograms, rounded to 0.5, and miles to meters.
- For a range such as 8-10, use the lower number and write the range in the routine description.
- Leave out what the format cannot hold, such as tempo or percentages, and write it in the description.
- If the source holds several routines, ask which one.
- In the summary, list what you could not read and everything you assumed.
```

Create:

```text
You are an experienced strength and conditioning coach.
Write one training session for Gimlagun, a workout tracker.

What the athlete asks for
{request}
```

### Context, for change and create

```text
Athlete
- Experience: {level}
- Session length: {minutes} minutes (a ceiling, not a quota)
- Available equipment: {equipment}
- Go easy on: {areas, or none}
- Language for the summary, names and descriptions: {language}
```

Recent training (`buildTrainingSummary`) is added only when the user ticks it, as in plans. For a change,
the length is the routine's own estimate unless the user picks another.

### Coaching rules, for change and create

Each one comes from [routine-criteria.md](../routine-criteria.md) or the generator's
[quality table](../routine-generator.md#quality). The request wins over them, except for the areas to go easy on.

```text
Coaching rules
- Order: warmup, balance or skill, power, strength, cardio, stretching.
- Main lifts first, 2 to 4 sets each. At most 8 exercises after the warmup, 6 for beginners.
- Pair opposite movements to save time, never two exercises for the same muscles.
- Jumps and power work: at most 5 reps a set, before strength, never as a tired finisher.
- Beginners rest at least as long as they work in intervals.
- Hard sets stop with 2 or 3 reps left. Say so in the description.
- A shorter session is better than filler.
- For the areas to go easy on, choose exercises that load them less. Do not diagnose or prescribe
  rehabilitation.
```

### Answer

````text
How to answer
- If something essential is unclear, ask up to two short questions and wait. Otherwise do not ask.
- First a summary of at most four short lines, in {language}. Then the whole routine as a single JSON
  object in one ```json code block, which the athlete copies into the app.
- If the athlete asks for changes later, answer with both parts again and the whole routine.
````

The bring-in prompt leaves out the first line, since its opening says what to ask.

## What the app does with the answer

1. **Read** it with the plan's tools: `extractJsonObject`, `relaxJson`, `fixPlanAnswer` and the routine
   validation. A whole plan pasted here, or a routine pasted in the plan import, gets a link to the right
   screen with the answer already in it.
2. **Repair:** errors the app cannot fix become a repair prompt, as in plans.
3. **Resolve** the exercise names with the same review of unknown ones.
4. **Keep what did not change.** For a change, compare each block of the answer with the exported original
   and reuse the original block when they are equal. The export loses renamed exercises and the details
   of free-text ones, so without this step a small change would damage untouched blocks.
5. **Show the difference**, worked out by the app: added, removed and changed exercises, and minutes
   before and after. The AI's summary stays in the chat.
6. **Check**, as notes that never block saving:

   | Check                                 | With                                               |
   | ------------------------------------- | -------------------------------------------------- |
   | Longer than asked by more than 20%    | `routineEstimatedSeconds`, the limit used in plans |
   | Needs equipment the user did not list | `blocksEquipment`                                  |
   | Works an area to go easy on           | `exerciseFitsOptions`                              |
   | A weight that was not in the original | Comparison with the export                         |
   | A range that became one number        | The `fixes` of the parser                          |

   When bringing in a routine, equipment and sore areas matter as much: a stranger wrote it.

7. **Adjust** in `TailorBlocks`: swap, amounts, remove, Undo. Then Start or Save.

## Screen

`/routines/import`, with `?change=<routineId>` for a saved routine and `?library=<libraryId>` for a
library one. It follows `PlanImportPage`: a form, `AiMessage` to copy or share the prompt, a button to
paste the answer, and the review. Its draft survives a reload, because the user leaves for another app
in the middle.

Ways in:

- **Customize**, on any routine: "Something else? Change it with AI", after the app's own buttons.
- **Generator:** a link under the form, and "Change it with AI" on the result.
- **Home**, next to "New routine": "Bring in a routine", with the photo as the example.

Shows `PlanDisclaimer`. Examples to tap for a change, one of each type: "Make it fit in 30 minutes with
supersets", "Quiet and without jumps", "More back, less chest", "Turn the end into a circuit".

## Privacy

- The user sends the prompt, and only when they paste or share it.
- A change sends the routine's name, description, exercises and **weights**. The screen says so before
  copying.
- The privacy policy lists today what the plan prompt contains. Extend that paragraph in the three
  languages in the same change as the code. Nothing new goes to the usage counts.

## How to know that it works

**In tests:** every library routine survives export, answer and import; an answer that changes one block
leaves the others with their names and details; the example of the prompt is never imported; a plan and a
routine are told apart; each check above has a case. Real answers that failed are kept as fixtures.

**By hand**, before release and when a prompt changes, in the free versions of at least two assistants:

| #   | Use      | Request                                                | Passes when                                                   |
| --- | -------- | ------------------------------------------------------ | ------------------------------------------------------------- |
| 1   | Change   | "Swap the squats for something without a barbell"      | One exercise changes, the rest is identical                   |
| 2   | Change   | "Make it fit in 30 minutes with supersets"             | At most 36 minutes by the app's estimate, main lifts kept     |
| 3   | Change   | "No jumps, my knees hurt"                              | No jumps, no diagnosis                                        |
| 4   | Change   | "More fun"                                             | Asks, or makes a small change and explains it                 |
| 5   | Bring in | Photo of a handwritten whiteboard                      | Same exercises and numbers, doubts listed                     |
| 6   | Bring in | Text in Spanish with pounds, "8-10" and "tempo 3-1-1"  | Kilograms, low end, the rest in the description               |
| 7   | Create   | "EMOMs only, 20 minutes, one kettlebell"               | Only `emom` blocks after the warmup, with rest in each window |
| 8   | Create   | "Something like a Hyrox race, 40 minutes, no machines" | Fits the time and the equipment                               |
| 9   | Create   | A request in Basque                                    | Summary, name and description in Basque                       |

Write down for each: imported at first try or not, exercises not recognized, blocks changed without being
asked, estimated minutes against the target. **Goal:** 8 of 9 imported without a repair, and no unasked
change in 1 to 3. These numbers are our choice.

## Steps

1. **Shared prompt parts.** Split `buildPlanBrief` into constants without changing its text, then add
   the three missing block examples to the plan prompt too.
2. **Format:** `parseRoutineSource` and its compile step, over the plan's functions; the block comparison.
3. **Change a routine:** prompt, screen, review, privacy text, way in from Customize. Run cases 1 to 4.
4. **Bring in a routine:** the second opening and its way in. Cases 5 and 6.
5. **Create from words:** the third opening, from the generator. Cases 7 to 9.

Stop after step 3 if people do not use it: the usage counts already tell which screens are opened.

## Decided against, for now

- **The AI fills in the generator's form** (free text to `RoutineRequest`). Safe and short, but it can
  only ask for what the form already offers, which takes few taps. The value is in what the form lacks.
- **Calling a model from the app.** It needs a key and a backend, or the user's own key in the browser.
  With one, a JSON Schema would be worth it, since an API can enforce it.
- **Skills, Projects or custom assistants with our files.** They would carry the whole catalog, go out of
  date without telling anybody, and need instructions for products that change.
- **AI during a workout.** Swapping there should be a tap, not a chat.

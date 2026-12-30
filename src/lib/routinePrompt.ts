import type { EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel } from '@/data/planTemplates'
import { exerciseCatalogId } from './exerciseRef'
import { exportRoutine } from './planExport'
import {
  AMOUNT_RULES,
  BLOCK_RULES,
  buildCatalogIndex,
  CATALOG_INTRO,
  FORMAT_REMINDER,
  HANDS_FREE_RULES,
  languageName,
  LONG_DEFAULT_RULE,
  SIDES_RULE,
  TIME_RULES,
  WINDOW_RULE,
} from './planPrompt'
import type { PlanSourceError } from './planSource'
import type { RoutineInput } from './routines'

/** What the prompt says about the athlete, besides the request and the routine. */
export type RoutinePromptOptions = {
  sessionMinutes: number
  equipment: EquipmentId[]
  experience: ExperienceLevel
  easeOn: EaseOnArea[]
  /** Language of the summary, the names and the description. */
  outputLanguage: string
  /** Recent training the user chose to include (`buildTrainingSummary`). */
  training?: string | null
}

export const ROUTINE_SOURCE_EXAMPLE = `{
  "routineSourceVersion": 1,
  "name": "Strength and engine",
  "description": "One heavy lift, then short timed work.",
  "blocks": [
    { "format": "timed", "rounds": 2, "workSeconds": 30, "restSeconds": 10, "exercises": [
      { "exercise": "cat-cow", "reps": 10 },
      { "exercise": "deep-squat-hold", "workSeconds": 45 }
    ]},
    { "format": "every", "rounds": 4, "restSeconds": 90, "exercises": [
      { "exercise": "push-up", "reps": [12, "8-10", "8-10", "max"], "rpe": 8, "note": "3 s down" }
    ]},
    { "format": "untilDone", "rounds": 3, "restBetweenExercisesSeconds": 15, "restBetweenRoundsSeconds": 60, "exercises": [
      { "exercise": "running", "meters": 400 },
      { "exercise": "plank", "seconds": 30 }
    ]},
    { "format": "forTime", "rounds": 3, "timeCapSeconds": 360, "exercises": [
      { "exercise": "burpee", "reps": [9, 6, 3] },
      { "exercise": "air-squat", "reps": [9, 6, 3] }
    ]},
    { "format": "amrap", "durationSeconds": 240, "repeat": { "times": 2, "restSeconds": 120 }, "exercises": [
      { "exercise": "air-squat", "reps": 10 }
    ]}
  ]
}`

const CHANGE_START = 'Change this routine for Gimlagun, a workout tracker.'
const REPAIR_START = 'Your previous routine could not be imported by Gimlagun.'

/** True for the messages that carry a routine of their own, which is never the answer. */
export function isRoutinePrompt(text: string): boolean {
  return [CHANGE_START, REPAIR_START].some((start) => text.trimStart().startsWith(start))
}

/** Text without the example routine of the prompts. */
export function withoutRoutineExample(text: string): string {
  return text.replaceAll('\r\n', '\n').replaceAll(ROUTINE_SOURCE_EXAMPLE, '')
}

/**
 * Asks for a change to one routine. Always in English, like the plan prompt, with everything the
 * AI needs in the message, so it works in a new chat.
 */
export function buildRoutineChangePrompt(
  options: RoutinePromptOptions,
  {
    request,
    routine,
    minutes,
  }: {
    request: string
    routine: Pick<RoutineInput, 'name' | 'description' | 'blocks'>
    /** How long the app thinks the routine takes now. */
    minutes: number
  },
): string {
  const language = languageName(options.outputLanguage)
  const equipment = options.equipment.length > 0 ? options.equipment.join(', ') : 'bodyweight only'
  const easeOn = options.easeOn.map((area) => area.replace('-', ' ')).join(', ')
  const catalog = buildCatalogIndex({
    equipment: options.equipment,
    alwaysIds: routine.blocks.flatMap((block) =>
      block.exercises.flatMap(({ ref }) => exerciseCatalogId(ref) ?? []),
    ),
  })

  return `${CHANGE_START}
You are an experienced strength and conditioning coach.

What the athlete asks for
${request.trim()}

How to change it
- Change what the athlete asks for and what follows from it. Keep every other block exactly as it is, field by field, in the same order.
- Keep the name, and the description unless the change makes it untrue.
- Keep the loads of the exercises you keep. Give no weightKg to an exercise you add, unless the athlete gives its load.
- When you replace an exercise, keep its job in the session: the same movement pattern when possible.
- If the request cannot be met with this equipment or time, do the closest thing and say so.
${WINDOW_RULE}

Current routine (about ${minutes} minutes by the app's estimate)
${JSON.stringify({ routineSourceVersion: 1, ...exportRoutine(routine) }, null, 1)}

Athlete
- Experience: ${options.experience}
- Session length: ${options.sessionMinutes} minutes (a ceiling, not a quota)
- Available equipment: ${equipment}
- Go easy on: ${easeOn || 'nothing in particular'}
- Language for the summary, names and descriptions: ${language}
${options.training ? `\nRecent training, from the app\n${options.training}\n` : ''}
How to answer
- If something essential is unclear, ask up to two short questions and wait. Otherwise do not ask.
- First a summary of at most four short lines, in ${language}: what changed and why, not what stayed. Then the whole routine as a single JSON object in one \`\`\`json code block, which the athlete copies into the app.
- If the athlete asks for changes later, answer with both parts again and the whole routine, not only what changed.

Coaching rules, for the parts you change (what the athlete asks for wins over them, except over the areas to go easy on)
- Order: warmup, balance or skill, power, strength, cardio, stretching.
- Main lifts first, 2 to 4 sets each. At most 8 exercises after the warmup, 6 for beginners.
- Pair opposite movements to save time, never two exercises for the same muscles.
- Jumps and power work: at most 5 reps a set, before strength, never as a tired finisher.
- Beginners rest at least as long as they work in intervals.
- Hard sets stop with 2 or 3 reps left.
- A shorter session is better than filler.
- For the areas to go easy on, or that the athlete says hurt, choose exercises that load them less. Do not diagnose or prescribe rehabilitation.

JSON rules
- routineSourceVersion must be 1. "blocks" must not be empty.
- For each exercise prefer an id from the catalog below. If nothing fits, use a short free-text name.
${AMOUNT_RULES}
- rpe and note are optional. rpe is the target effort from 1 to 10 (8 means about 2 reps in reserve). note is one short cue shown while training, such as "3 s down", in ${language}. Keep the ones the routine already has.
- warmup is optional, in an exercise: ramp-up sets before the first one, such as [{ "reps": 5, "weightKg": 20 }], only for heavy lifts. Its weightKg follows the same rule as the exercise's.
${SIDES_RULE}

Blocks
${BLOCK_RULES}

Timing
${TIME_RULES}
${LONG_DEFAULT_RULE}

Hands-free flow, for the parts you change
${HANDS_FREE_RULES}

JSON shape (it shows every format, not a good session: do not copy its structure)
${ROUTINE_SOURCE_EXAMPLE}

Catalog (id | name | default target)
${CATALOG_INTRO} The exercises of the current routine are always listed.
${catalog}
`
}

export function buildRoutineRepairPrompt(errors: PlanSourceError[], original: string): string {
  const lines = errors.map(
    (error) => `- ${error.path}: ${error.code}${error.detail ? ` (${error.detail})` : ''}`,
  )

  return `${REPAIR_START} Fix it and answer again with the whole routine as a single JSON object in one \`\`\`json code block.

Errors
${lines.join('\n')}

Format reminder
- routineSourceVersion must be 1. The routine has a "name" and "blocks", without "days".
${FORMAT_REMINDER}

Expected shape
${ROUTINE_SOURCE_EXAMPLE}

Previous answer
${original}
`
}

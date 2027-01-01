import type { TFunction } from 'i18next'
import { amountTop, isSetsBlock, targetForRound } from './blockHelpers'
import type { Run } from './runState'
import type { RunChange } from './runCues'
import { secondsToChange } from './runCues'
import { blockPreset } from './blockPreset'
import { currentSegment, needsClock, runPhase } from './runTimeline'
import type { Cue } from './sounds'
import type { Speech } from './voice'
import {
  UNNAMED_CLIP,
  exerciseClip,
  kindClips,
  rangeClips,
  repClips,
  roundClips,
  schemeClips,
  type PhraseClip,
} from './voiceClips'
import { workoutSteps } from './workout'
import { blockKind, workoutStage, type Stage, type StageItem } from './workoutStage'

/** More names than this are noise: the kind of the block says enough. */
const MAX_SPOKEN_NAMES = 3

/** A set phrase, as text and as its clip. */
const phrase = (text: string, clip: PhraseClip): Speech => ({ text, clips: [clip] })

/** Pieces said in a row. The separator is only for the text: clips have pauses of their own. */
function joined(parts: (Speech | null)[], separator: string): Speech | null {
  const said = parts.filter((part) => part !== null && part.text !== '') as Speech[]
  return said.length > 0
    ? {
        text: said.map((part) => part.text).join(separator),
        clips: said.flatMap((part) => part.clips),
      }
    : null
}

const sentences = (...parts: (Speech | null)[]) => joined(parts, '. ')

function stageAt(run: Run, now: number, t: TFunction, language: string): Stage {
  const steps = workoutSteps(run, language, (key, options) => String(t(key, { ...options })))
  return workoutStage({ run, steps, language, now })
}

function roundText(stage: Stage, t: TFunction): Speech | null {
  const { round } = stage
  if (!round || round.total < 2) {
    return null
  }

  const kind = stage.block && isSetsBlock(stage.block) ? 'set' : 'round'
  return {
    text: round.number === round.total ? t(`voice.last.${kind}`) : t(`voice.${kind}`, round),
    clips: roundClips(kind, round),
  }
}

/** What is asked of the user, by the amount: a number, a range, "as many as you can". */
function amountText({ target }: StageItem, t: TFunction): Speech | null {
  const { metric, value } = target
  if (metric === 'reps') {
    if (value === null) {
      return phrase(t('voice.asManyAsYouCan'), 'say-as-many')
    }
    if (typeof value === 'number') {
      return { text: t('workout.repCount', { count: value }), clips: repClips(value) }
    }
    return {
      text:
        value.max === null
          ? t('voice.repsOrMore', { min: value.min })
          : t('voice.repRange', { min: value.min, max: value.max }),
      clips: rangeClips(value),
    }
  }

  // The clock keeps a hold with a time; only one for as long as possible needs saying.
  return metric === 'time' && value === null
    ? phrase(t('voice.asLongAsYouCan'), 'say-as-long')
    : null
}

/** Whether the weight of this round differs from the one before: a plate to change. */
function weightChanges({ exercise }: StageItem, round: number): boolean {
  if (round === 0 || exercise.targets.length < 2) {
    return false
  }

  const weight = targetForRound(exercise, round).weightKg
  return weight !== null && weight !== targetForRound(exercise, round - 1).weightKg
}

/** "Lunge, 10 reps per side". Reps of a list that changes are said once, as its scheme. */
function itemText(item: StageItem, stage: Stage, t: TFunction, scheme: boolean): Speech | null {
  const { side, segment } = stage
  return joined(
    [
      { text: item.name, clips: [exerciseClip(item.exercise)] },
      scheme && item.varies ? null : amountText(item, t),
      // The side being worked is said on its own, which makes "per side" redundant.
      item.exercise.sides !== 'together' && side === null
        ? phrase(t('voice.perSide'), 'say-per-side')
        : null,
      segment && weightChanges(item, segment.round)
        ? phrase(t('voice.newWeight'), 'say-new-weight')
        : null,
    ],
    ', ',
  )
}

/** The reps of a list whose rounds ask for different ones: "21, 15, 9 reps". */
function schemeText(stage: Stage, t: TFunction): Speech | null {
  const { block, items } = stage
  const varying = items.find((item) => item.varies && item.target.metric === 'reps')
  if (block?.format.kind !== 'forTime' || !varying) {
    return null
  }

  const reps = varying.exercise.targets.map((target) => amountTop(target.value))
  return { text: t('voice.scheme', { reps: reps.join(', ') }), clips: schemeClips(reps) }
}

/**
 * "Squat, 5 reps, set 3 of 4": what to do, without the loads nobody keeps in mind. A list too
 * long to read out is called by its kind. `opening` is work that is new to the user: it adds the
 * exercise a long list opens with.
 */
function whatText(stage: Stage, t: TFunction, opening = false): Speech | null {
  const { block, side } = stage
  const items = stage.items.filter((item) => item.name)
  const scheme = schemeText(stage, t)
  const name =
    items.length > 0 && items.length <= MAX_SPOKEN_NAMES
      ? joined(
          items.map((item) => itemText(item, stage, t, scheme !== null)),
          '; ',
        )
      : block
        ? { text: blockKind(block, t) ?? '', clips: kindClips[blockPreset(block)] }
        : null

  const [first] = items
  const lead =
    opening && first && items.length > MAX_SPOKEN_NAMES
      ? itemText(first, stage, t, scheme !== null)
      : null

  const sideText = side ? phrase(t(`voice.sides.${side}`), `say-${side}`) : null
  return joined([name, lead, scheme, sideText, roundText(stage, t)], ', ')
}

/**
 * Work with what announces it. A clip cannot name an exercise of the user's own: it says "next
 * exercise" in place of "next", and nothing of it where it is the first one or under way.
 */
function announced(intro: 'first' | 'next' | null, what: Speech, t: TFunction): Speech {
  const unnamed = what.clips[0] === UNNAMED_CLIP
  const rest = unnamed ? what.clips.slice(1) : what.clips
  if (intro === null) {
    return { text: what.text, clips: rest }
  }

  return {
    text: t(`voice.${intro}`, { what: what.text }),
    clips: intro === 'next' && unnamed ? what.clips : [`say-${intro}`, ...rest],
  }
}

/** Whether a rest or a countdown began with this change; the end of a pause is not one. */
function breakBegan(before: Run, after: Run, now: number): boolean {
  const phase = runPhase(after, now)
  if (before.pausedAt !== null || (phase !== 'rest' && phase !== 'ready')) {
    return false
  }

  // Done in a window turns its rest on without leaving the segment, as skipping a rest does.
  return (
    before.position?.segmentId !== after.position?.segmentId ||
    before.position?.lead?.startedAt !== after.position?.lead?.startedAt ||
    before.position?.workDone !== after.position?.workDone
  )
}

/** Whether the user just started the workout, with nothing logged by the same tap. */
function workoutBegan(before: Run, after: Run): boolean {
  return (
    before.startedAt === null &&
    after.startedAt !== null &&
    !Object.values(after.entries).some((entries) => entries.some((entry) => entry.done))
  )
}

/** Whether the user moved a block and another one is up now. Before the start it is only setup. */
function blockMoved(before: Run, after: Run): boolean {
  return (
    after.startedAt !== null &&
    after.pausedAt === null &&
    before.blockOrder.join() !== after.blockOrder.join() &&
    currentSegment(before)?.blockId !== currentSegment(after)?.blockId
  )
}

const resumed = (before: Run, after: Run) => before.pausedAt !== null && after.pausedAt === null

/** Where the workout waits for the user: a setup, or work on a clock. */
function waitsForStart(run: Run, now: number): boolean {
  const segment = currentSegment(run)
  return (
    runPhase(run, now) === 'waiting' &&
    segment !== null &&
    (segment.role !== 'work' || needsClock(segment))
  )
}

/**
 * Where the workout stands, and what to do about it: get ready, press Start, or just go on.
 * `opening` is how to introduce work that is new to the user; null for work they return to.
 */
function whereText(
  run: Run,
  opening: 'first' | 'next' | null,
  now: number,
  t: TFunction,
  language: string,
): Speech | null {
  const stage = stageAt(run, now, t, language)
  if (stage.state === 'done') {
    return null
  }

  const resting = stage.clock?.kind === 'rest'
  if (resting && stage.items.length === 0) {
    // The rest at the end of the last round has nothing after it.
    return phrase(t('workout.rest'), 'say-rest')
  }

  // A list under way is no longer at the exercise it opens with.
  const begun = stage.segment?.logs.some((log) => run.entries[log.exerciseId]?.[log.index]?.done)
  const what = whatText(stage, t, opening !== null && !begun)
  if (!what) {
    return null
  }

  const intro = opening ?? (stage.state === 'next' ? 'next' : null)
  const speech = announced(intro, what, t)
  if (resting) {
    return sentences(phrase(t('workout.rest'), 'say-rest'), speech)
  }
  if (runPhase(run, now) === 'ready') {
    return sentences(speech, phrase(t('workout.getReady'), 'say-get-ready'))
  }
  return waitsForStart(run, now)
    ? sentences(speech, phrase(t('voice.pressStart'), 'say-press-start'))
    : speech
}

/**
 * What the voice adds to the cue of a change, or null: only what a beep cannot say. What comes
 * next is said when the break begins, while there is time to get there.
 */
export function speechForChange(
  { before, after, events, now, byUser }: RunChange,
  cue: Cue | null,
  t: TFunction,
  language: string,
): Speech | null {
  // Starting makes no beep, and nothing before it could say what the workout opens with.
  if (byUser && workoutBegan(before, after)) {
    return whereText(after, 'first', now, t, language)
  }
  // Neither do a move or the end of a pause, unless they made something due.
  if (byUser && cue === null) {
    if (blockMoved(before, after)) {
      return whereText(after, 'next', now, t, language)
    }
    if (resumed(before, after)) {
      return whereText(after, null, now, t, language)
    }
  }

  // Without a cue there may still be news: a rest the user began.
  const began = breakBegan(before, after, now)
  if (cue === null && !(byUser && began)) {
    return null
  }

  if (cue === 'finish') {
    return phrase(t('voice.finish'), 'say-finish')
  }
  if (cue === 'switch') {
    return phrase(t('voice.switch'), 'say-switch')
  }
  if (events.at(-1)?.type === 'cap') {
    return phrase(t('workout.timeCap'), 'say-time-cap')
  }

  const stage = stageAt(after, now, t, language)
  if (stage.state === 'done') {
    return null
  }
  const what = stage.items.length > 0 ? whatText(stage, t) : null
  const next = what && announced('next', what, t)

  if (began) {
    return runPhase(after, now) === 'rest'
      ? sentences(phrase(t('workout.rest'), 'say-rest'), next)
      : sentences(next, phrase(t('workout.getReady'), 'say-get-ready'))
  }
  if (cue === 'turn') {
    return sentences(next, phrase(t('voice.pressStart'), 'say-press-start'))
  }
  if (cue === 'start') {
    // After a break it was said when the break began: now the beep is enough.
    const phase = runPhase(before, now)
    if (phase === 'rest' || phase === 'ready') {
      return null
    }

    // The same work again only needs its number; a station has its own name.
    const was = currentSegment(before)
    const sameWork =
      was !== null &&
      stage.segment !== null &&
      was.exerciseIds.join() === stage.segment.exerciseIds.join()
    return (sameWork ? roundText(stage, t) : null) ?? whatText(stage, t)
  }

  return next
}

/** Long work is told where it is at half its time, and one minute before its end. */
const MIN_HALFWAY_SECONDS = 240
const MIN_LAST_MINUTE_SECONDS = 120

/** Seconds of the one long stretch of work on the clock, or null for anything else. */
function longWorkSeconds(run: Run, now: number): number | null {
  const segment = currentSegment(run)
  if (!segment || segment.role !== 'work' || segment.restInside || runPhase(run, now) !== 'work') {
    return null
  }

  return segment.ends.by === 'clock' ? segment.ends.seconds : segment.ends.capSeconds
}

/** What the voice says at a second of a countdown, or null. */
export function speechForSecond(
  run: Run,
  cue: Cue | null,
  now: number,
  t: TFunction,
): Speech | null {
  if (cue === 'soon') {
    return phrase(t('voice.tenSeconds'), 'say-ten-seconds')
  }

  const total = longWorkSeconds(run, now)
  if (total === null || run.pausedAt !== null) {
    return null
  }

  const left = secondsToChange(run, now)
  if (left === null) {
    return null
  }
  if (total >= MIN_HALFWAY_SECONDS && left === Math.floor(total / 2)) {
    return phrase(t('voice.halfway'), 'say-halfway')
  }
  return total >= MIN_LAST_MINUTE_SECONDS && left === 60
    ? phrase(t('voice.oneMinute'), 'say-one-minute')
    : null
}

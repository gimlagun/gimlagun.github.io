import i18n from '@/i18n'
import { getActiveWorkout, setActiveWorkout } from './activeWorkout'
import { currentLanguage } from './locale'
import { restartNow } from './nowClock'
import { advance } from './runClock'
import {
  FRESH_EVENT_MS,
  countdownCue,
  cueForRunChange,
  secondsToChange,
  type RunChange,
} from './runCues'
import type { Run, RunEvent } from './runState'
import { speechForChange, speechForSecond } from './spokenCues'
import { cueMs, playCue, readSoundEnabled, type Cue } from './sounds'
import { countEvent } from './usage'
import { readVoiceEnabled, speak, type Speech } from './voice'

type ClockListener = (run: Run, events: RunEvent[], now: number) => void
const clockListeners = new Set<ClockListener>()

/** Hears what the clock did, whoever made it do it. The announcer uses this away from the page. */
export function subscribeClockEvents(listener: ClockListener): () => void {
  clockListeners.add(listener)
  return () => {
    clockListeners.delete(listener)
  }
}

export const voiceOn = () => readSoundEnabled() && readVoiceEnabled()

/** The beep marks the exact moment and the voice follows it, never over it. */
function speakAfter(cue: Cue | null, speech: Speech | null): void {
  if (speech) {
    speak(speech, currentLanguage(), cue ? cueMs(cue) : 0)
  }
}

/** Plays the cue of a change, if it has one, and says what the beep cannot. */
export function playChange(change: RunChange): void {
  const cue = cueForRunChange(change)
  if (cue) {
    playCue(cue)
  }

  if (voiceOn()) {
    const fresh = {
      ...change,
      events: change.events.filter((event) => change.now - event.at <= FRESH_EVENT_MS),
    }
    speakAfter(cue, speechForChange(fresh, cue, i18n.t, currentLanguage()))
  }
}

let lastTick = ''

/** Counts down to a change out loud, once a second. Call it on every clock tick. */
export function playCountdown(run: Run | null, now: number): void {
  const left = run ? secondsToChange(run, now) : null
  const position = run?.position
  if (!run || left === null || !position) {
    lastTick = ''
    return
  }

  const key = `${position.segmentId}:${position.lead?.startedAt ?? position.startedAt}:${left}`
  if (key !== lastTick) {
    lastTick = key
    const cue = countdownCue(run, now)?.cue ?? null
    if (cue) {
      playCue(cue)
    }
    if (voiceOn()) {
      speakAfter(cue, speechForSecond(run, cue, now, i18n.t))
    }
  }
}

function report(before: Run, run: Run, events: RunEvent[], now: number, byUser: boolean) {
  playChange({ before, after: run, events, now, byUser })
  if (events.length > 0) {
    for (const listener of clockListeners) {
      listener(run, events, now)
    }
  }
}

/**
 * A laptop can sleep with its page visible and no event to say so: a gap this long since the
 * last look means nobody was attending what came due in it.
 */
export const MAX_ATTENDED_GAP_MS = 5000

/** When this tab last brought the workout up to date; null before the first time. */
let lastSyncAt: number | null = null

/**
 * Applies everything due up to `now` to the stored workout and plays its cues. `attended`
 * means the workout page is open and visible; what came due long before `now` is applied as
 * unattended first. Returns the workout as it is now.
 */
export function syncWorkout(attended: boolean, now: number = Date.now()): Run | null {
  if (attended && lastSyncAt !== null && now - lastSyncAt > MAX_ATTENDED_GAP_MS) {
    syncWorkout(false, now)
  }

  const workout = getActiveWorkout()
  if (!workout) {
    lastSyncAt = null
    return null
  }

  lastSyncAt = now
  const result = advance(workout, now, attended)
  if (result.run !== workout) {
    setActiveWorkout(result.run)
  }
  report(workout, result.run, result.events, now, false)
  return result.run
}

/**
 * An action of the user: first everything due up to now, then the change, then whatever the
 * change made due (a skipped rest carries on). Nothing is written when nothing changed.
 * `attended` is false for an action taken away from the workout page.
 */
export function runAction(
  change: (run: Run, now: number) => Run,
  now: number = Date.now(),
  attended: boolean = true,
): Run | null {
  const synced = syncWorkout(attended, now)
  if (!synced) {
    return null
  }

  const changed = change(synced, now)
  const result = advance(changed, now, attended)
  if (result.run !== synced) {
    setActiveWorkout(result.run)
  }
  if (synced.startedAt === null && result.run.startedAt !== null) {
    countEvent('workout-started')
  }
  report(synced, result.run, result.events, now, true)
  restartNow()
  return result.run
}

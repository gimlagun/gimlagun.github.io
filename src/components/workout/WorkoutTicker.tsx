import { useEffect } from 'react'
import { useMatch } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useDocumentVisible } from '@/hooks/useDocumentVisible'
import { useTickLeader } from '@/hooks/useTickLeader'
import { useWakeLock } from '@/hooks/useWakeLock'
import { getActiveWorkout } from '@/lib/activeWorkout'
import { subscribeNow } from '@/lib/nowClock'
import { primeSounds } from '@/lib/sounds'
import { currentLanguage } from '@/lib/locale'
import { prepareVoice, primeVoice, stopSpeaking } from '@/lib/voice'
import { playCountdown, syncWorkout, voiceOn } from '@/lib/workoutRun'

/**
 * The one thing that moves a workout in progress: it advances the clock, plays the cues and
 * keeps the screen on, on every screen. It renders nothing, and reads attendance from where
 * the user is, so it sits above the routes.
 */
export function WorkoutTicker() {
  const workout = useActiveWorkout()
  const onWorkoutPage = useMatch('/workout/:routineId') !== null
  const visible = useDocumentVisible()
  const attended = onWorkoutPage && visible
  const hasWorkout = workout !== null
  const started = workout !== null && workout.startedAt !== null

  // Once the workout has started, every screen keeps the display on, until a pause.
  useWakeLock(started && workout.pausedAt === null)

  // A reload, a call or a locked screen silences the audio until the next tap or return: any
  // tap brings it back, not only the workout's own buttons.
  useEffect(() => {
    if (!hasWorkout) {
      return
    }

    if (visible) {
      primeSounds()
      if (voiceOn()) {
        prepareVoice(currentLanguage())
      }
    }
    const prime = () => {
      primeSounds()
      primeVoice()
    }
    document.addEventListener('click', prime, true)
    return () => document.removeEventListener('click', prime, true)
  }, [hasWorkout, visible])

  // Nothing is said over a pause, or about a workout that was discarded.
  const paused = workout === null || workout.pausedAt !== null
  useEffect(() => {
    if (paused) {
      stopSpeaking()
    }
  }, [paused])

  // With several tabs open one ticks and beeps, and the others follow through storage. An
  // attended tab takes over, so the screen the user looks at is never left silent.
  const leader = useTickLeader(started, attended)

  useEffect(() => {
    if (!leader) {
      return
    }

    // What came due while nobody looked is logged first and never leads on by itself; only
    // then does the page count as attended.
    syncWorkout(false)
    if (attended) {
      syncWorkout(true)
    }

    return subscribeNow((now) => {
      syncWorkout(attended, now)
      playCountdown(getActiveWorkout(), now)
    })
  }, [leader, attended])

  return null
}

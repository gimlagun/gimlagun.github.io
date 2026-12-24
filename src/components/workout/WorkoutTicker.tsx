import { useEffect } from 'react'
import { useMatch } from 'react-router-dom'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useDocumentVisible } from '@/hooks/useDocumentVisible'
import { useWakeLock } from '@/hooks/useWakeLock'
import { getActiveWorkout } from '@/lib/activeWorkout'
import { subscribeNow } from '@/lib/nowClock'
import { playCountdown } from '@/lib/workoutCues'
import { syncWorkout } from '@/lib/workoutRun'

/**
 * The one thing that moves a workout in progress: it advances the clock, plays the cues and
 * keeps the screen on. It renders nothing, and reads attendance from where the user is, so it
 * can sit anywhere above the routes.
 */
export function WorkoutTicker() {
  const workout = useActiveWorkout()
  const onWorkoutPage = useMatch('/workout/:routineId') !== null
  const visible = useDocumentVisible()
  const attended = onWorkoutPage && visible
  const running = workout !== null

  // Once the workout has started, every screen keeps the display on, until a pause.
  useWakeLock(workout !== null && workout.startedAt !== null && workout.pausedAt === null)

  useEffect(() => {
    if (!running) {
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
  }, [running, attended])

  return null
}

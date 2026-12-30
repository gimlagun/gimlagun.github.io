import { useEffect, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { useMatch } from 'react-router-dom'
import { getAnnouncement, subscribeAnnouncement, announce } from '@/lib/announcements'
import { FRESH_EVENT_MS } from '@/lib/runCues'
import type { Run } from '@/lib/runState'
import { currentSegment, runPhase, timelineOf } from '@/lib/runTimeline'
import { subscribeClockEvents } from '@/lib/workoutRun'

/** Nothing runs on its own: the workout waits for Start, or for the user's reps and Done. */
function ledByUser(run: Run, now: number): boolean {
  const segment = currentSegment(run)
  if (!segment) {
    return false
  }

  return (
    runPhase(run, now) === 'waiting' ||
    (segment.role === 'work' && segment.ends.by === 'user' && !segment.stopwatch)
  )
}

/**
 * The app's one live region. The workout page announces its own news; away from it, this says
 * what the clock just did (a rest is over, a block is over), once and never as a number.
 */
export function WorkoutAnnouncer() {
  const { t } = useTranslation()
  const message = useSyncExternalStore(subscribeAnnouncement, getAnnouncement, getAnnouncement)
  const onWorkoutPage = useMatch('/workout/:routineId') !== null

  useEffect(() => {
    if (onWorkoutPage) {
      return
    }

    return subscribeClockEvents((workout, events, now) => {
      for (const event of events) {
        if (now - event.at > FRESH_EVENT_MS) {
          continue
        }

        if (event.type !== 'segment-over') {
          continue
        }

        const over = timelineOf(workout).find((segment) => segment.id === event.segmentId)
        if (over?.role === 'rest') {
          announce(t('workout.restOverDone'))
        } else if (over?.role === 'work' && ledByUser(workout, now)) {
          // A last round or clock ended and nothing follows on its own: the next block waits.
          announce(t('workout.blockFinished'))
        }
      }
    })
  }, [onWorkoutPage, t])

  return (
    <p role="status" className="sr-only">
      {message}
    </p>
  )
}

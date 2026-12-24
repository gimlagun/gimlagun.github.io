import { useEffect, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { useMatch } from 'react-router-dom'
import { getAnnouncement, subscribeAnnouncement, announce } from '@/lib/announcements'
import { FRESH_EVENT_MS } from '@/lib/workoutCues'
import { subscribeClockEvents } from '@/lib/workoutRun'

/**
 * The app's one live region. The workout page announces its own news; away from it, this says
 * what the clock just did (a rest is over, a block is over), once and never as a number.
 */
export function WorkoutAnnouncer() {
  const { t } = useTranslation()
  const message = useSyncExternalStore(subscribeAnnouncement, getAnnouncement)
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

        if (event.type === 'rest-over') {
          announce(t('workout.restOverDone'))
        } else if (
          (event.type === 'block-over' || event.type === 'round-over') &&
          workout.activity === null
        ) {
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

import { useEffect, useRef, useState } from 'react'
import { joinTicking, type TickSeat } from '@/lib/tickLeader'

/**
 * Whether this tab is the one that ticks the workout. Only one tab at a time is; a tab that is
 * attended (visible, on the workout page) takes the seat from one that is not, so what the
 * user looks at is never left silent. `active` is false when there is nothing to tick.
 */
export function useTickLeader(active: boolean, attended: boolean): boolean {
  const [leader, setLeader] = useState(false)
  const seat = useRef<TickSeat | null>(null)

  useEffect(() => {
    if (!active) {
      return
    }

    const joined = joinTicking(setLeader)
    seat.current = joined
    return () => {
      seat.current = null
      joined.leave()
    }
  }, [active])

  useEffect(() => {
    if (active && attended) {
      seat.current?.claim()
    }
  }, [active, attended])

  return active && leader
}

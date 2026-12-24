import { useEffect, useState } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { loadSessions, type WorkoutSession } from '@/lib/routines'

/** The stored sessions, reloaded when a sync or another tab replaces them. */
export function useSessions(): WorkoutSession[] {
  const [sessions, setSessions] = useState(loadSessions)

  useEffect(() => subscribeDataReplaced(() => setSessions(loadSessions())), [])

  return sessions
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import {
  loadFavoriteExerciseKeys,
  saveFavoriteExerciseKeys,
  toggleFavoriteExerciseKey,
} from '@/lib/favorites'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { buildExerciseProgress } from '@/lib/progression'
import { loadSessions } from '@/lib/routines'

/** The stored results by exercise, and the starred ones, reloaded when a sync replaces them. */
export function useExerciseProgress() {
  const [sessions, setSessions] = useState(loadSessions)
  const [loggedResults, setLoggedResults] = useState(loadLoggedResults)
  const [favorites, setFavorites] = useState(loadFavoriteExerciseKeys)

  useEffect(
    () =>
      subscribeDataReplaced(() => {
        setSessions(loadSessions())
        setLoggedResults(loadLoggedResults())
        setFavorites(loadFavoriteExerciseKeys())
      }),
    [],
  )

  const exercises = useMemo(
    () =>
      buildExerciseProgress([
        ...sessions,
        ...loggedResults.map((result) => ({
          id: result.id,
          finishedAt: result.performedAt,
          items: loggedResultItems(result),
        })),
      ]),
    [sessions, loggedResults],
  )

  const toggleFavorite = useCallback(
    (key: string) => {
      const next = toggleFavoriteExerciseKey(favorites, key)
      saveFavoriteExerciseKeys(next)
      setFavorites(next)
    },
    [favorites],
  )

  return { sessions, loggedResults, exercises, favorites, toggleFavorite }
}

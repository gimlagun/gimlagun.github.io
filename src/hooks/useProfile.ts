import { useCallback, useEffect, useState } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import {
  clearProfile,
  loadProfile,
  updateProfile,
  type Profile,
  type ProfileAnswers,
} from '@/lib/profile'

/** The stored profile, reloaded when a sync or another tab replaces it. */
export function useProfile(): {
  profile: Profile | null
  update: (patch: Partial<ProfileAnswers>) => boolean
  clear: () => void
} {
  const [profile, setProfile] = useState(loadProfile)

  useEffect(() => subscribeDataReplaced(() => setProfile(loadProfile())), [])

  const update = useCallback((patch: Partial<ProfileAnswers>) => {
    const stored = updateProfile(patch)
    setProfile(loadProfile())
    return stored
  }, [])

  const clear = useCallback(() => {
    clearProfile()
    setProfile(null)
  }, [])

  return { profile, update, clear }
}

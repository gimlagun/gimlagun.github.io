import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { materializeLibraryRoutine } from '@/data/defaultRoutines'
import { countEvent } from '@/lib/usage'
import { useRoutines } from './useRoutines'

/** The library routine in the user's list, added now when it is not there yet. */
export function useAddLibraryRoutine(): (libraryId: string) => { id: string } | null {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routines, createRoutine } = useRoutines()

  return (libraryId) => {
    const found = materializeLibraryRoutine(libraryId, routines, language)
    if (!found) {
      return null
    }
    if (found.kind === 'existing') {
      return found.routine
    }

    const created = createRoutine(found.routine)
    countEvent('routine-library')
    return created
  }
}

/**
 * Opens a library routine as a workout in one tap. It is added to the user's routines on
 * the way, unless it is already there.
 */
export function useStartLibraryRoutine(): (libraryId: string) => void {
  const navigate = useNavigate()
  const add = useAddLibraryRoutine()

  return (libraryId) => {
    const routine = add(libraryId)
    if (routine) {
      void navigate(`/workout/${routine.id}`)
    }
  }
}

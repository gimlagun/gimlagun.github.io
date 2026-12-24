import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { materializeLibraryRoutine } from '@/data/defaultRoutines'
import { useRoutines } from './useRoutines'

/**
 * Opens a library routine as a workout in one tap. It is saved to the user's routines on the
 * way, or their own copy is used when they already have it.
 */
export function useStartLibraryRoutine(): (libraryId: string) => void {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()
  const { routines, createRoutine } = useRoutines()

  return (libraryId) => {
    const copy = materializeLibraryRoutine(libraryId, routines, language)
    if (!copy) {
      return
    }

    const { id } = copy.kind === 'existing' ? copy.routine : createRoutine(copy.routine)
    void navigate(`/workout/${id}`)
  }
}

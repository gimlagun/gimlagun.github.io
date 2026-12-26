import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { materializeLibraryRoutine } from '@/data/defaultRoutines'
import { loadLibraryDraft, removeLibraryDraft } from '@/lib/libraryVersion'
import { countEvent } from '@/lib/usage'
import { useRoutines } from './useRoutines'

/**
 * The user's own routine for a library one: their copy, or one saved now from the library's
 * routine with the changes they left on its page. Saving it drops those changes.
 */
export function useLibraryRoutineCopy(): (libraryId: string) => { id: string } | null {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routines, createRoutine } = useRoutines()

  return (libraryId) => {
    const copy = materializeLibraryRoutine(libraryId, routines, language)
    if (!copy) {
      return null
    }
    if (copy.kind === 'existing') {
      return copy.routine
    }

    const draft = loadLibraryDraft(libraryId)
    const created = createRoutine(draft ? { ...copy.routine, blocks: draft } : copy.routine)
    countEvent('routine-library')
    removeLibraryDraft(libraryId)
    return created
  }
}

/**
 * Opens a library routine as a workout in one tap. It is saved to the user's routines on the
 * way, or their own copy is used when they already have it.
 */
export function useStartLibraryRoutine(): (libraryId: string) => void {
  const navigate = useNavigate()
  const copyOf = useLibraryRoutineCopy()

  return (libraryId) => {
    const copy = copyOf(libraryId)
    if (copy) {
      void navigate(`/workout/${copy.id}`)
    }
  }
}

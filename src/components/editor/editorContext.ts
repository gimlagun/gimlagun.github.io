import { createContext, useContext } from 'react'
import type { EditorError } from '@/lib/routineForm'
import type { Exercise } from '@/lib/blockModel'

export type EditorContextValue = {
  error: EditorError | null
  /** Removes an exercise from a block with several, so it can be undone. */
  removeExercise: (blockId: string, exercise: Exercise) => void
}

export const EditorContext = createContext<EditorContextValue>({
  error: null,
  removeExercise: () => {},
})

export function useEditor(): EditorContextValue {
  return useContext(EditorContext)
}

/** ARIA attributes that tie a control to its `FieldError`. */
export function useFieldErrorProps(fieldId: string) {
  const { error } = useEditor()
  return error?.fieldId === fieldId
    ? { 'aria-invalid': true, 'aria-describedby': `${fieldId}-error` }
    : {}
}

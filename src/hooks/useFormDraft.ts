import { useEffect, useRef, useState } from 'react'
import { loadFormDraft, removeFormDraft, saveFormDraft } from '@/lib/formDrafts'

/**
 * Keeps the unsaved content of a form in storage, so leaving the page never
 * loses it. A draft from an earlier visit is offered, not applied: the form
 * decides what to do with `offer`. Call `clear` once the form is saved or its
 * changes are discarded on purpose.
 */
export function useFormDraft<T>({
  key,
  value,
  isDraft,
}: {
  key: string
  value: T
  isDraft: (value: unknown) => value is T
}) {
  const [offer, setOffer] = useState<T | null>(() => loadFormDraft(key, isDraft))
  const [saveFailed, setSaveFailed] = useState(false)
  const closed = useRef(false)
  const serialized = JSON.stringify(value)
  const [initial] = useState(serialized)
  const dirty = serialized !== initial
  // Undoing every change puts the offered draft back instead of losing it.
  const stored = dirty ? serialized : offer ? JSON.stringify(offer) : null

  useEffect(() => {
    if (closed.current) {
      return
    }

    if (stored === null) {
      removeFormDraft(key)
      setSaveFailed(false)
    } else {
      setSaveFailed(!saveFormDraft(key, JSON.parse(stored)))
    }
  }, [key, stored])

  return {
    dirty,
    offer,
    saveFailed,
    dismissOffer: () => setOffer(null),
    clear: () => {
      closed.current = true
      removeFormDraft(key)
    },
  }
}

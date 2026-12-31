import { useTranslation } from 'react-i18next'
import type { GeneratorNote } from '@/lib/planGenerator'

/** What a generator has to say about its result. */
export function GeneratorNotes({ notes }: { notes: GeneratorNote[] }) {
  const { t } = useTranslation()

  if (notes.length === 0) {
    return null
  }

  function params(note: GeneratorNote): Record<string, unknown> {
    if (note.code === 'library-plan') {
      return { plan: note.detail ?? '' }
    }
    if (note.code === 'limitation') {
      return { area: t(`planGenerator.easeOnAreas.${note.detail ?? ''}`) }
    }
    if (note.code === 'slot-level' || note.code === 'slot-dropped') {
      return { pattern: t(`planGenerator.patterns.${note.detail ?? ''}`) }
    }
    if (note.code === 'focus-unavailable') {
      return { focus: t(`routineGenerator.focus.${note.detail ?? ''}`) }
    }
    if (note.code === 'short-on-purpose') {
      return { minutes: note.detail ?? '' }
    }

    return {}
  }

  return (
    <ul className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-detail">
      {notes.map((note, index) => (
        <li key={`${note.code}-${index}`} className="text-ink-muted">
          {t(`planGenerator.notes.${note.code}`, params(note))}
        </li>
      ))}
    </ul>
  )
}

import { useTranslation } from 'react-i18next'
import type { DefaultRoutine } from '@/data/defaultRoutines'

const tagClass =
  'rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted'

/** Level, sport and equipment tags of a library routine. */
export function LibraryRoutineTags({
  routine,
  levels = true,
  className = '',
}: {
  routine: DefaultRoutine
  /** Set to false where the levels are already said next to the tags. */
  levels?: boolean
  className?: string
}) {
  const { t } = useTranslation()

  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {(levels ? routine.levels : []).map((level) => (
        <li key={`level-${level}`} className={tagClass}>
          {t(`library.levels.${level}`)}
        </li>
      ))}
      {routine.sports.map((sport) => (
        <li key={`sport-${sport}`} className={tagClass}>
          {t(`catalog.sports.${sport}`)}
        </li>
      ))}
      {routine.equipment.map((id) => (
        <li key={`equipment-${id}`} className={tagClass}>
          {t(`catalog.equipment.${id}`)}
        </li>
      ))}
    </ul>
  )
}

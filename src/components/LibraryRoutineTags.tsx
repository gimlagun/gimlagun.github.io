import { useTranslation } from 'react-i18next'
import type { DefaultRoutine } from '@/data/defaultRoutines'

const tagClass =
  'rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted'

/** Level, sport and equipment tags of a library routine. */
export function LibraryRoutineTags({
  routine,
  className = '',
}: {
  routine: DefaultRoutine
  className?: string
}) {
  const { t } = useTranslation()

  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {routine.levels.map((level) => (
        <li key={`level-${level}`} className={tagClass}>
          {t(`library.levels.${level}`)}
        </li>
      ))}
      {routine.sports.map((sport) => (
        <li key={`sport-${sport}`} className={tagClass}>
          {t(`catalog.sports.${sport}`)}
        </li>
      ))}
      {routine.equipment.map((equipment) => (
        <li key={`equipment-${equipment}`} className={tagClass}>
          {t(`catalog.equipment.${equipment}`)}
        </li>
      ))}
    </ul>
  )
}

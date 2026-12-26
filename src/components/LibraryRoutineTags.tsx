import { useTranslation } from 'react-i18next'
import type { DefaultRoutine } from '@/data/defaultRoutines'
import type { EquipmentId } from '@/data/exercises'

const tagClass =
  'rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-ink-muted'

/** Level, sport and equipment tags of a library routine. */
export function LibraryRoutineTags({
  routine,
  equipment = routine.equipment,
  levels = true,
  className = '',
}: {
  routine: DefaultRoutine
  /** Replaces the library's equipment tags, for a version that needs other things. */
  equipment?: EquipmentId[]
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
      {equipment.map((id) => (
        <li key={`equipment-${id}`} className={tagClass}>
          {t(`catalog.equipment.${id}`)}
        </li>
      ))}
    </ul>
  )
}

import { useTranslation } from 'react-i18next'
import type { Block } from '@/lib/blockModel'
import { routineExerciseNames } from '@/lib/routineSummary'

/** The exercises of a block in its closed line: whole names, and how many more there are. */
export function BlockNames({ block }: { block: Block }) {
  const { t, i18n } = useTranslation()
  const names = routineExerciseNames([block], i18n.resolvedLanguage ?? i18n.language)

  if (names.length === 0) {
    return t('editor.unnamed')
  }

  return names.length > 3
    ? `${names.slice(0, 3).join(', ')} ${t('library.moreExercises', { count: names.length - 3 })}`
    : names.join(', ')
}

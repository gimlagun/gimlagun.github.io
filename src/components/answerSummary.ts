import type { TFunction } from 'i18next'
import type { EquipmentId } from '@/data/exercises'
import { presetForEquipment, type EaseOnArea, type ExperienceLevel } from '@/data/planTemplates'

/** The generators' shared answers in words. `easeOn` is null when there is nothing to name. */
export function answerSummary(
  answers: { experience: ExperienceLevel; equipment: EquipmentId[]; easeOn: EaseOnArea[] },
  t: TFunction,
  language: string,
): { equipment: string; experience: string; easeOn: string | null } {
  return {
    equipment: t(
      `routineGenerator.page.equipment.${presetForEquipment(answers.equipment) ?? 'custom'}`,
    ),
    experience: t(`library.levels.${answers.experience}`),
    easeOn:
      answers.easeOn.length > 0
        ? t('routineGenerator.page.easeOn', {
            areas: answers.easeOn
              .map((id) => t(`planGenerator.easeOnAreas.${id}`).toLocaleLowerCase(language))
              .join(', '),
          })
        : null,
  }
}

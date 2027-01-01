import { localizedText, type LocalizedText } from './exercises'

/** The points a routine's description can have, in the order they are read. */
export const descriptionPointIds = ['check', 'setup', 'easier', 'hard', 'progress', 'when'] as const

export type DescriptionPointId = (typeof descriptionPointIds)[number]

const labels: Record<DescriptionPointId, LocalizedText> = {
  check: { en: 'Check first', es: 'Antes de empezar', eu: 'Hasi aurretik' },
  setup: { en: 'Set up', es: 'Preparación', eu: 'Prestaketa' },
  easier: { en: 'Make it easier', es: 'Más fácil', eu: 'Errazago' },
  hard: { en: 'How hard', es: 'Esfuerzo', eu: 'Ahalegina' },
  progress: { en: 'Progress', es: 'Cómo progresar', eu: 'Nola aurreratu' },
  when: { en: 'When', es: 'Cuándo', eu: 'Noiz' },
}

/** A description in the format of `src/lib/formattedText.ts`: what it is for, then its points. */
export function describeWithPoints(
  intro: string,
  points: Partial<Record<DescriptionPointId, string>>,
  language: string,
): string {
  const list = descriptionPointIds.flatMap((id) => {
    const text = points[id]
    return text ? [`- **${localizedText(labels[id], language)}:** ${text}`] : []
  })
  return [intro, list.join('\n')].filter(Boolean).join('\n\n')
}

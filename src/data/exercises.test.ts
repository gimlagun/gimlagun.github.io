import { describe, expect, it } from 'vitest'
import { exerciseCatalog, localizedText } from './exercises'

const languages = ['en', 'es', 'eu'] as const

describe('exercise catalog', () => {
  it('has a name and description in every supported language', () => {
    for (const exercise of exerciseCatalog) {
      for (const language of languages) {
        expect(exercise.name[language].trim()).not.toBe('')
        expect(exercise.description[language].trim()).not.toBe('')
      }
    }
  })

  it('explains the benefits of every exercise and completes optional details', () => {
    for (const exercise of exerciseCatalog) {
      expect(exercise.benefits).toBeDefined()
      if (!exercise.benefits) {
        continue
      }

      for (const language of languages) {
        expect(exercise.benefits[language].trim()).not.toBe('')
      }

      for (const detail of [exercise.risks, exercise.instructions]) {
        if (!detail) {
          continue
        }
        for (const language of languages) {
          expect(detail[language].trim()).not.toBe('')
        }
      }
    }
  })

  it('localizes by base language and falls back to English', () => {
    const text = { en: 'Plank', es: 'Plancha', eu: 'Plank-a' }

    expect(localizedText(text, 'es-ES')).toBe('Plancha')
    expect(localizedText(text, 'eu')).toBe('Plank-a')
    expect(localizedText(text, 'fr')).toBe('Plank')
  })
})

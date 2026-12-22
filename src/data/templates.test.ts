import { describe, expect, it } from 'vitest'
import { createRoutineFromTemplate, routineTemplates } from './templates'

describe('routine templates', () => {
  it('cover every block format', () => {
    const kinds = new Set(
      routineTemplates.flatMap((template) => template.blocks.map((block) => block.kind)),
    )

    expect(kinds).toEqual(
      new Set(['sets', 'circuit', 'interval', 'amrap', 'emom', 'ladder', 'forTime']),
    )
  })

  it('materialize into routines with unique block ids', () => {
    for (const template of routineTemplates) {
      const routine = createRoutineFromTemplate(template, 'en')
      const ids = routine.blocks.map((block) => block.id)

      expect(routine.name.trim()).not.toBe('')
      expect(routine.blocks).toHaveLength(template.blocks.length)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('localizes template and exercise names', () => {
    const pushDay = routineTemplates.find((template) => template.id === 'push-day')
    expect(pushDay).toBeDefined()
    if (!pushDay) {
      return
    }

    const routine = createRoutineFromTemplate(pushDay, 'es')
    const firstBlock = routine.blocks[0]

    expect(routine.name).toBe('Día de empuje')
    expect(firstBlock.kind === 'sets' ? firstBlock.exercise.name : null).toBe('Press de banca')
  })
})

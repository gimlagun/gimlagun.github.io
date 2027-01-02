// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { lightTheme, withPlainColors } from './plainColors'
import { equipmentLines, homePictureSvg, pictureExercise, sharePictureSvg } from './sharePicture'

const measure = (text: string, size: number) => text.length * size * 0.5
const bounds = () => ({ x: -1, y: -2, width: 2, height: 2 })
const theme = lightTheme(readFileSync('src/index.css', 'utf8'))

describe('share pictures', () => {
  it('has a figure for every routine of the library', () => {
    for (const routine of defaultRoutines) expect(pictureExercise(routine)).toBeTruthy()
  })

  it('says the name and counts each exercise once', () => {
    const routine = libraryRoutine('bike-intervals')
    if (!routine) throw new Error('The routine is gone')
    const svg = sharePictureSvg(routine, 'en', theme, measure, bounds)
    expect(svg).toContain('Bike intervals')
    expect(svg).toContain('· 1 exercise<')
    expect(sharePictureSvg(routine, 'eu', theme, measure, bounds)).toContain('· ariketa 1<')
    expect(svg).not.toMatch(/var\(|color-mix\(/)
  })

  it('asks the question of the home in each language', () => {
    expect(homePictureSvg('en', theme, measure, bounds)).toContain('>What do you')
    expect(homePictureSvg('es', theme, measure, bounds)).toContain('>¿Qué quieres')
    expect(homePictureSvg('eu', theme, measure, bounds)).toContain('>Zer entrenatu')
  })

  it('breaks equipment between items and counts what does not fit', () => {
    expect(equipmentLines(['Barbell', 'Bench'], measure)).toEqual(['Barbell · Bench'])
    const lines = equipmentLines(Array<string>(9).fill('Resistance band'), measure)
    expect(lines).toHaveLength(2)
    expect(lines[1]).toMatch(/ · \+\d more$/)
  })
})

describe('plain colors', () => {
  it('works out variables, oklch and mixes inside mixes', () => {
    const colors = lightTheme('\n:root {\n  --a: oklch(100% 0 0);\n  --b: #000000;\n}')
    const mix = 'color-mix(in srgb, white 50%, color-mix(in srgb, var(--a) 0%, var(--b)))'
    expect(withPlainColors(`<path fill="${mix}"/>`, colors)).toBe('<path fill="#808080"/>')
    expect(() => withPlainColors('<path fill="var(--c)"/>', colors)).toThrow('--c')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canShareCalendar,
  isTimeOfDay,
  shareCalendar,
  trainingCalendar,
  type TrainingCalendar,
} from './planCalendar'

const calendar: TrainingCalendar = {
  planId: 'plan-1',
  weekdays: [4, 1],
  time: '18:00',
  minutes: 45,
  title: 'Training',
  description: 'The app says which session is next.',
  url: 'https://example.com/routines',
}

/** A Thursday at noon. */
const thursday = new Date(2026, 0, 8, 12)

const lines = (changes: Partial<TrainingCalendar> = {}, now = thursday) =>
  trainingCalendar({ ...calendar, ...changes }, now).split('\r\n')

describe('trainingCalendar', () => {
  it('repeats every week on the chosen days, in the order of the week', () => {
    expect(lines()).toEqual(
      expect.arrayContaining([
        'UID:plan-1@gimlagun',
        'DTSTART:20260108T180000',
        'DTEND:20260108T184500',
        'RRULE:FREQ=WEEKLY;WKST=MO;BYDAY=MO,TH',
        'URL:https://example.com/routines',
      ]),
    )
  })

  it('starts on a chosen day that is still to come', () => {
    expect(lines({ time: '11:00' })).toContain('DTSTART:20260112T110000')
    expect(lines({ weekdays: [4], time: '12:00' })).toContain('DTSTART:20260115T120000')
    expect(lines({ weekdays: [3] })).toContain('DTSTART:20260114T180000')
    expect(lines({ weekdays: [7] })).toContain('DTSTART:20260111T180000')
  })

  it('ends the next day when it goes past midnight', () => {
    expect(lines({ time: '23:30' })).toContain('DTEND:20260109T001500')
  })

  it('keeps its event and grows its sequence when it is taken again', () => {
    const sequence = (now: Date) =>
      Number(
        lines({}, now)
          .find((line) => line.startsWith('SEQUENCE:'))
          ?.slice(9),
      )
    expect(sequence(new Date(2026, 0, 9))).toBeGreaterThan(sequence(thursday))
    // The format only takes 32 bits.
    expect(sequence(new Date(2037, 0, 1))).toBeLessThan(2 ** 31)
  })

  it('escapes the text and leaves the link out when there is none', () => {
    const file = trainingCalendar(
      { ...calendar, title: 'Legs, arms; core\\', description: 'One\nTwo', url: null },
      thursday,
    )
    expect(file).toContain('SUMMARY:Legs\\, arms\\; core\\\\\r\n')
    expect(file).toContain('DESCRIPTION:One\\nTwo\r\n')
    expect(file).not.toContain('URL')
  })

  it('folds long lines without cutting a letter', () => {
    const description = 'Entrenamiento de mañana y añoranza '.repeat(8).trim()
    const file = trainingCalendar({ ...calendar, description, url: null }, thursday)
    for (const line of file.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
    expect(file.replaceAll('\r\n ', '')).toContain(`DESCRIPTION:${description}\r\n`)
  })
})

it('knows a time of day', () => {
  expect(['00:00', '18:05', '23:59'].every(isTimeOfDay)).toBe(true)
  expect(['', '24:00', '7:00', '12:60'].some(isTimeOfDay)).toBe(false)
})

describe('sharing', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is offered only where the browser takes the file', () => {
    vi.stubGlobal('navigator', {})
    expect(canShareCalendar()).toBe(false)
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: () => false })
    expect(canShareCalendar()).toBe(false)
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: () => true })
    expect(canShareCalendar()).toBe(true)
  })

  it('tells closing the share sheet from a failure', async () => {
    const share = vi.fn()
    vi.stubGlobal('navigator', { share })
    share.mockRejectedValueOnce(new DOMException('', 'AbortError'))
    expect(await shareCalendar('x')).toBe('cancelled')
    share.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
    expect(await shareCalendar('x')).toBe('failed')
  })
})

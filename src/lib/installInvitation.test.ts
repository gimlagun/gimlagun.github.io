import { describe, expect, it } from 'vitest'
import {
  endInstallInvitation,
  installInvitationDue,
  loadInstallInvitation,
  recordInvitationShown,
} from './installInvitation'

const at = (day: number, hour = 12) => ({
  finishedAt: new Date(2026, 11, day, hour).toISOString(),
})
const fresh = { ended: false, shownOn: [] }
const today = '2026-12-31'

describe('installInvitationDue', () => {
  it('waits for workouts on two different local days', () => {
    expect(installInvitationDue(fresh, [], today)).toBe(false)
    expect(installInvitationDue(fresh, [at(1, 0), at(1, 12), at(1, 23)], today)).toBe(false)
    expect(installInvitationDue(fresh, [at(1), at(2)], today)).toBe(true)
  })

  it('goes after five days, but not in the middle of the fifth', () => {
    const shownOn = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']
    const sessions = [at(1), at(2)]
    expect(installInvitationDue({ ended: false, shownOn }, sessions, '2026-12-30')).toBe(true)
    expect(installInvitationDue({ ended: false, shownOn }, sessions, today)).toBe(false)
  })
})

describe('the stored invitation', () => {
  it('counts a day once', () => {
    recordInvitationShown(today)
    recordInvitationShown(today)
    expect(loadInstallInvitation()).toEqual({ ended: false, shownOn: [today] })
  })

  it('ends for good', () => {
    endInstallInvitation()
    recordInvitationShown(today)
    expect(loadInstallInvitation().ended).toBe(true)
    expect(installInvitationDue(loadInstallInvitation(), [at(1), at(2)], today)).toBe(false)
  })
})

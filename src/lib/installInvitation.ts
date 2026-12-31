import { localDateKey } from './dateKey'
import { readJson, removeStored, writeJson } from './storage'
import { isRecord } from './validators'

const INVITATION_KEY = 'install-invitation'

/** Days with a finished workout before the invitation: by then the person came back. */
export const INVITATION_WORKOUT_DAYS = 2
/** Days it is shown before it goes for good without an answer. */
export const INVITATION_SHOWN_DAYS = 5

export type InstallInvitationStatus = {
  /** Declined, or installed: it is never shown again. */
  ended: boolean
  /** The local days on which it was shown. */
  shownOn: string[]
}

export function loadInstallInvitation(): InstallInvitationStatus {
  const stored = readJson<unknown>(INVITATION_KEY, null)
  return isRecord(stored)
    ? {
        ended: stored.ended === true,
        shownOn: Array.isArray(stored.shownOn)
          ? stored.shownOn.filter((day): day is string => typeof day === 'string')
          : [],
      }
    : { ended: false, shownOn: [] }
}

export function endInstallInvitation(): void {
  writeJson(INVITATION_KEY, { ended: true, shownOn: [] })
}

export function recordInvitationShown(today: string): void {
  const status = loadInstallInvitation()
  if (!status.ended && !status.shownOn.includes(today)) {
    writeJson(INVITATION_KEY, { ...status, shownOn: [...status.shownOn, today] })
  }
}

export function clearInstallInvitation(): void {
  removeStored(INVITATION_KEY)
}

/** Whether to invite somebody who can install. Whether they can is for `isInstallInvitable`. */
export function installInvitationDue(
  { ended, shownOn }: InstallInvitationStatus,
  sessions: readonly { finishedAt: string }[],
  today: string,
): boolean {
  if (ended || (shownOn.length >= INVITATION_SHOWN_DAYS && !shownOn.includes(today))) {
    return false
  }

  const days = new Set(sessions.map(({ finishedAt }) => localDateKey(new Date(finishedAt))))
  return days.size >= INVITATION_WORKOUT_DAYS
}

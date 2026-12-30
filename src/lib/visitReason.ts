import { equipmentPresets } from '@/data/planTemplates'
import { readJson, removeStored, writeJson } from './storage'
import { countEvent } from './usage'

const ANSWERED_KEY = 'visit-reason-answered'

export const visitReasons = ['sport', 'gym', 'home', 'log', 'other'] as const

export type VisitReason = (typeof visitReasons)[number]

/** Where each answer leads. A sport is still to be chosen, so it has no address here. */
export const visitReasonPaths: Record<Exclude<VisitReason, 'sport'>, string> = {
  gym: '/library?level=beginner&category=strength,hypertrophy',
  home: `/library?duration=quick&equipment=${equipmentPresets.home.join(',')}`,
  log: '/routines/new',
  other: '/library',
}

export function isVisitReasonAnswered(): boolean {
  return readJson<unknown>(ANSWERED_KEY, false) === true
}

/** Counts the answer once. The device only remembers that there was one, not which. */
export function answerVisitReason(reason: VisitReason): void {
  if (isVisitReasonAnswered()) {
    return
  }

  writeJson(ANSWERED_KEY, true)
  countEvent(`reason-${reason}`)
}

export function clearVisitReason(): void {
  removeStored(ANSWERED_KEY)
}

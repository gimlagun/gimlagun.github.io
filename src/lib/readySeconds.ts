import type { Routine } from './routines'
import { readJson, writeJson } from './storage'
import { isReadySeconds } from './validators'

const READY_SECONDS_KEY = 'ready-seconds'

/** Time to walk from the phone into position, unless the routine or the user says otherwise. */
export const DEFAULT_READY_SECONDS = 10

/** What the setting and the routine editor offer; 0 is off. */
export const readySecondsOptions = [0, 5, 10, 15, 20, 30]

/** The device setting; anything missing or invalid reads as the default. */
export function readReadySeconds(): number {
  const stored = readJson<unknown>(READY_SECONDS_KEY, null)
  return isReadySeconds(stored) ? stored : DEFAULT_READY_SECONDS
}

export function setReadySeconds(seconds: number): void {
  writeJson(READY_SECONDS_KEY, seconds)
}

/** The routine's own time to get into position, or the setting when it has none. */
export function routineReadySeconds(routine: Pick<Routine, 'readySeconds'>): number {
  return routine.readySeconds ?? readReadySeconds()
}

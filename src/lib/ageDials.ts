import type { SportId } from '@/data/exercises'
import {
  balanceSports,
  AGILITY_SHARE,
  ageCurves,
  skillSharesBySport,
  type AgeCurve,
} from '@/data/planTemplates'

export type AgeDials = Record<keyof typeof ageCurves, number>

/** Whoever gives no birth year gets the values of this age. */
const DEFAULT_AGE = 40

function valueAt({ from, to }: AgeCurve, age: number): number {
  const progress = (age - from.age) / (to.age - from.age)
  return from.value + (to.value - from.value) * Math.min(1, Math.max(0, progress))
}

/** How often power and balance come up at an age, and how jumps start and grow: docs/routine-generator.md, "Age". */
export function ageDials(age: number | null | undefined): AgeDials {
  const years = age ?? DEFAULT_AGE
  return {
    power: valueAt(ageCurves.power, years),
    balance: valueAt(ageCurves.balance, years),
    balanceElsewhere: valueAt(ageCurves.balanceElsewhere, years),
    landings: valueAt(ageCurves.landings, years),
    sessionsPerJumpStep: Math.round(valueAt(ageCurves.sessionsPerJumpStep, years)),
    firstJumpStep: Math.floor(valueAt(ageCurves.firstJumpStep, years)),
  }
}

/** The share of sessions with balance: the user's answer, or without one what the age says. */
export function balanceShare(
  answer: boolean | undefined,
  age: number | null | undefined,
  hasSkillBlock: boolean,
): number {
  if (answer !== undefined) {
    return answer ? 1 : 0
  }
  const dials = ageDials(age)
  return hasSkillBlock ? dials.balance : dials.balanceElsewhere
}

/** The same for a routine or plan day that prepares for a sport. */
export function sportBalanceShare(
  sport: SportId,
  answer: boolean | undefined,
  age: number | null | undefined,
  hasSkillBlock: boolean,
): number {
  if (answer === undefined && balanceSports.includes(sport)) {
    return 1
  }
  return hasSkillBlock && skillSharesBySport[sport]
    ? skillShares(answer, age, [sport]).balance
    : balanceShare(answer, age, false)
}

/** The shares of agility and balance in the skill block: the most that any of the sports asks for. */
export function skillShares(
  answer: boolean | undefined,
  age: number | null | undefined,
  sports: readonly SportId[] = [],
): { agility: number; balance: number } {
  const most = (key: 'agility' | 'balance', usual: number) =>
    Math.max(usual, ...sports.map((id) => skillSharesBySport[id]?.[key] ?? 0))
  const byAge = balanceShare(answer, age, true)
  const usual = ageDials(null).balance

  return {
    agility: most('agility', AGILITY_SHARE),
    // From the share of the sport at 40, age takes the same way up to every session.
    balance:
      answer === undefined ? 1 - ((1 - byAge) * (1 - most('balance', usual))) / (1 - usual) : byAge,
  }
}

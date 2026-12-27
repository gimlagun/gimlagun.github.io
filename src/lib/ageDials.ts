import { ageCurves, type AgeCurve } from '@/data/planTemplates'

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

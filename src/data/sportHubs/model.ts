import type { LocalizedText } from '../exercises'

/** Where a part of the page leads. `when` says for whom, if there is more than one. */
export type SportLink = { when?: LocalizedText } & (
  { to: 'routine' | 'plan'; id: string } | { to: 'generator' }
)

/** Studied in people who do the sport, in other people or sports, or only reasoned by us. */
export type Certainty = 'sport' | 'others' | 'reasoned'

export type SportQuality = {
  name: LocalizedText
  why: LocalizedText
  /** How much, and when in the week or the session. */
  dose: LocalizedText
  exerciseIds: string[]
  links: SportLink[]
  certainty: Certainty
  certaintyNote: LocalizedText
}

/** Days go around the sport and have no names: plans have no weekdays. */
export type SportDay = 'sport' | 'rest' | 'strength' | 'endurance' | 'cardio'

/** The page of a sport as a complete place to learn how to train for it. An empty part is left out. */
export type SportHub = {
  stages: { id: string; label: LocalizedText; advice: LocalizedText; links: SportLink[] }[]
  qualitiesTitle: LocalizedText
  /** Three to five, the most important first. */
  qualities: SportQuality[]
  mobility: LocalizedText
  /** Only for a sport whose mobility deserves more than the text. */
  mobilityTraining?: { exerciseIds: string[]; links: SportLink[] }
  /** Library routines for anyone that help in the sport too. A sport tag would rank them lower for everyone else. */
  alsoUseful?: string[]
  variantsTitle: LocalizedText
  variants: { name: LocalizedText; text: LocalizedText }[]
  sportDay: LocalizedText
  /** What an easy cardio day is in this sport, if it has a name of its own. */
  cardioDay?: LocalizedText
  weeks: { name: LocalizedText; days: SportDay[] }[]
  questions: { question: LocalizedText; answer: LocalizedText; links?: SportLink[] }[]
  /** What was studied. `sources` are places in the list below, from 1. */
  known: { text: LocalizedText; sources: number[] }[]
  sources: { name: string; url: string }[]
}

import type { StructuredResume } from '../resume-parser/extraction'
import type { Mention } from './vocabulary'

export type Input = StructuredResume
export const rubric = {
  version: 'local-en-1.0.0',
  weights: {
    keywords: 30,
    skills: 20,
    relevance: 20,
    structure: 15,
    achievements: 10,
    readability: 5,
  },
  importance: { required: 2, standard: 1, preferred: 0.5 },
  listedSkill: 0.5,
  maxWords: 35,
  maxLine: 240,
} as const
export type Rubric = {
  version: string
  weights: Record<keyof typeof rubric.weights, number>
  importance: Record<keyof typeof rubric.importance, number>
  listedSkill: number
  maxWords: number
  maxLine: number
}
export type Priority = keyof Rubric['importance'] | 'review'
export interface Source {
  section: string
  line: number
  text: string
  index: number
  offset: number | null
}
export interface Finding {
  name: string
  priority: Priority
  job: Mention
  resume?: Mention
  level: 'Applied' | 'Listed' | 'Mention only' | 'Review' | 'Not found'
  output?: boolean
  work?: Source
}
export interface Assessment {
  name: string
  earned: number | null
  available: number
  explanation: string
  evidence: Source[]
  missing: string[]
  suggestions: string[]
  limitations: string[]
}
export function points(n: number) {
  return Math.round(n * 10) / 10
}
export function assess(
  name: string,
  available: number,
  ratio: number | null,
  explanation: string,
  evidence: Source[],
  missing: string[],
  suggestion: string,
  limitations: string[],
): Assessment {
  return {
    name,
    available,
    earned:
      ratio === null
        ? null
        : points(available * Math.max(0, Math.min(1, ratio))),
    explanation,
    evidence,
    missing,
    suggestions: missing.length ? [suggestion] : [],
    limitations,
  }
}
export function validateRubric(r: Rubric) {
  const weights = Object.keys(rubric.weights).map(
    (k) => r.weights[k as keyof Rubric['weights']],
  )
  if (
    !r.version.trim() ||
    weights.some((n) => !Number.isSafeInteger(n) || n <= 0) ||
    weights.reduce((a, b) => a + b, 0) !== 100 ||
    !(
      r.importance.required > r.importance.standard &&
      r.importance.standard > r.importance.preferred &&
      r.importance.preferred > 0 &&
      r.importance.required <= 100
    ) ||
    !(r.listedSkill > 0 && r.listedSkill < 1) ||
    !Number.isSafeInteger(r.maxLine) ||
    !Number.isSafeInteger(r.maxWords) ||
    r.maxWords < 1 ||
    r.maxLine < 1
  )
    throw Error('Invalid match rubric')
}

import type { Attribution } from '../company-research/contract'
import type { Input, Rubric, Assessment } from './rubric'
import { rubric, validateRubric, points } from './rubric'
import { entries, isContact } from './normalize'
import { evidenceFor } from './evidence'
import { keywordScore, skillScore, relevanceScore } from './alignment'
import { structureScore, achievementScore, readabilityScore } from './health'
import { recommend } from './recommendations'

export function aggregate(categories: Assessment[]) {
  const earned = points(
    categories.reduce((total, c) => total + (c.earned ?? 0), 0),
  )
  const available = categories.reduce((total, c) => total + c.available, 0)
  const unavailable = categories
    .filter((c) => c.earned === null)
    .reduce((sum, c) => sum + c.available, 0)
  return { earned, available, unavailable }
}

export function analyze(
  input: Input,
  description: string,
  config: Rubric = rubric,
) {
  validateRubric(config)
  const rows = entries(input)
  const terms = evidenceFor(rows, description)
  const supported = terms.filter((t) => t.priority !== 'review')
  const empty = !rows.some(
    (row) =>
      row.section !== 'Contact' &&
      !(row.section === 'Header' && isContact(row.text)) &&
      /[\p{L}\p{N}]/u.test(row.text),
  )
  const incomplete = input.warnings.some((w) =>
    /truncat|limit reached/i.test(w),
  )
  const reason = empty
    ? 'Too little resume text to assess. Check the extraction.'
    : incomplete
      ? 'Extraction hit a limit. Review the retained text before comparing.'
      : !description.trim()
        ? 'Add a job description to estimate a match.'
        : !supported.length
          ? 'No clear supported requirements. Review the description manually.'
          : null
  const alignment = [
    keywordScore(terms, config),
    skillScore(terms, config),
    relevanceScore(terms, config),
  ]
  const quality = [
    structureScore(rows, input.warnings, config),
    achievementScore(rows, config),
    readabilityScore(rows, config),
  ]
  const categories = [...alignment, ...quality].map((part, i) => {
    if (empty || (i < 3 && reason))
      return {
        ...part,
        earned: null,
        limitations: [reason ?? '', ...part.limitations],
      }
    return part
  })
  const health = aggregate(categories.slice(3))
  const total = aggregate(categories)
  return {
    version: config.version,
    importance: config.importance,
    score: reason ? null : total.earned,
    health,
    reason,
    terms,
    categories,
    warnings: input.warnings,
    unavailable: total.unavailable,
    tips: recommend(categories),
    limited: supported.length < 3,
  }
}
export type PersonalReport = ReturnType<typeof analyze> & {
  company: string
  jobTitle: string
  source?: Attribution | undefined
}

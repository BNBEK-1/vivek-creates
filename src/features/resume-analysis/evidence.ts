import { occurrences } from './vocabulary'
import { doubtful, extractRequirements } from './requirements'
import { hasOutput, workClaim } from './work'
import type { Finding, Source } from './rubric'

const rank = {
  'Not found': 0,
  Review: 1,
  'Mention only': 2,
  Listed: 3,
  Applied: 4,
}
export function evidenceFor(rows: Source[], description: string) {
  const requested = extractRequirements(description)
  const terms = new Map<string, Finding>()
  for (const [name, { job, priority }] of requested) {
    terms.set(name, {
      name,
      job,
      priority,
      level: priority === 'review' ? 'Review' : 'Not found',
    })
  }
  for (const row of rows) {
    if (row.section === 'Contact') continue
    for (const [name, mention] of occurrences(
      row.section,
      row.line,
      row.text,
    )) {
      const current = terms.get(name)
      if (!current) continue
      const claim = workClaim(row, mention)
      const output = !!claim && hasOutput(claim)
      const level =
        current.priority === 'review' || doubtful(mention)
          ? 'Review'
          : claim
            ? 'Applied'
            : [
                  'Experience',
                  'Projects',
                  'Volunteer',
                  'Skills',
                  'Education',
                  'Certifications',
                ].includes(row.section)
              ? 'Listed'
              : 'Mention only'
      if (
        current.resume &&
        (rank[current.level] > rank[level] ||
          (current.level === level && (current.output || !output)))
      )
        continue
      terms.set(name, { ...current, resume: mention, level, output, work: row })
    }
  }
  return [...terms.values()]
}

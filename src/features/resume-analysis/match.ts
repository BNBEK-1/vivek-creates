import type { ResumeDocument } from '@/types/workflow'
import { evidenceFor } from './evidence'
import { entries } from './normalize'
import { occurrences, type Mention } from './vocabulary'
export type { Mention } from './vocabulary'

export function mentions(section: string, line: number, text: string) {
  const result = new Map<string, Mention>()
  for (const [name, item] of occurrences(section, line, text)) {
    if (!result.has(name) || !item.uncertain) result.set(name, item)
  }
  return result
}

// The compact preview flags optional terms for manual review. The dashboard
// exposes their exact weight and evidence separately.
export function compareDescription(doc: ResumeDocument, description: string) {
  return evidenceFor(
    entries({ document: doc, warnings: [], evidence: [] }),
    description,
  ).map(({ name, job, resume, priority, level }) => ({
    name,
    job,
    resume,
    status:
      priority === 'preferred' || level === 'Review'
        ? 'Review'
        : resume
          ? 'Mentioned'
          : 'Not found',
  }))
}

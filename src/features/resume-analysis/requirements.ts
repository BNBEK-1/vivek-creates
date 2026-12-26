import { occurrences, type Mention } from './vocabulary'
import type { Priority } from './rubric'

const levelPattern =
  /\b(?:must[- ]have|required|mandatory|essential|minimum qualifications?|requirements?|preferred|nice[- ]to[- ]have|optional|bonus|a plus|desired)\b/gi
const optional = /preferred|nice[- ]to[- ]have|optional|bonus|plus|desired/i
const negative =
  /\b(?:no|not|never|without|unnecessary|lacks|didn't|hasn't|isn't|aren't|n't|neither|lack|lacking|learning|unfamiliar|excluding|cannot|unable|haven't|don't)\b/i
const boundary = /[;!?]|\.(?=\s|$)|\b(?:but|however|whereas)\b/i
function clause(before: string, after: string) {
  const lead = (before.split(boundary).pop() ?? '').replace(
    /\b(?:deep|machine) learning\b|\bnot only\b/gi,
    '',
  )
  const tail = after.split(boundary)[0] ?? ''
  return { lead, tail }
}
export function doubtful(item: Mention) {
  const { lead, tail } = clause(item.before, item.after)
  return (
    /\b(?:never|unfamiliar|no experience|without|didn't|not familiar)\b/i.test(
      lead,
    ) ||
    item.uncertain ||
    negative.test(lead) ||
    /^\s*(?:is |was |experience )?(?:not\b|isn't\b|unnecessary|unfamiliar|never\b)/i.test(
      tail,
    ) ||
    /\b(?:aspiring|studying|planning to|interested in|hope to|want to|would like to|exposure to)\b/i.test(
      lead,
    )
  )
}
function priority(item: Mention, heading: Priority): Priority {
  const { lead, tail } = clause(item.before, item.after)
  if (
    item.ambiguous ||
    negative.test(lead) ||
    /^\s*\(?\s*(?:(?:is|are|experience|skills?)\s+)?(?:not\b|isn't\b|unnecessary|never\b)/i.test(
      tail,
    )
  )
    return 'review'
  const prefix = lead.match(levelPattern)?.at(-1)
  const suffix = tail.match(
    /^\s*\(?\s*(?:(?:is|are|experience|skills?)\s+)?(preferred|optional|required|mandatory|essential|a plus|nice[- ]to[- ]have|would be a plus)\b/i,
  )?.[1]
  const label = suffix ?? prefix
  if (
    /\b(?:aspiring|studying|planning to|interested in|hope to|want to|would like to|exposure to)\b/i.test(
      lead,
    )
  )
    return 'review'
  if (label && optional.test(label)) return 'preferred'
  if (!label && item.uncertain) return 'review'
  return label || /\bmust\b/i.test(lead) ? 'required' : heading
}
export function extractRequirements(description: string) {
  const requested = new Map<string, { job: Mention; priority: Priority }>()
  const rank = { review: 0, preferred: 1, standard: 2, required: 3 }
  let heading: Priority = 'standard'
  const lines = description.split(/\r\n?|\n/)
  lines.forEach((line, i) => {
    const header = line.trim().replace(/[:\s]+$/, '')
    const marker = header.match(
      /^(?:(?:minimum|key|technical|core) )?(required|requirements?|qualifications?|must[- ]have|essential|preferred|desired|optional|nice[- ]to[- ]have|bonus)(?: skills| qualifications| requirements| experience| technologies|s)?$/i,
    )
    if (marker) {
      heading = optional.test(header) ? 'preferred' : 'required'
      return
    }
    if (
      !header ||
      /^(?:benefits|about us|responsibilities|about the role|duties)$/i.test(
        header,
      )
    )
      heading = 'standard'
    for (const [name, job] of occurrences('Job description', i + 1, line)) {
      const kind = priority(job, heading)
      const prev = requested.get(name)
      if (!prev || rank[kind] > rank[prev.priority])
        requested.set(name, { job, priority: kind })
    }
  })
  return requested
}

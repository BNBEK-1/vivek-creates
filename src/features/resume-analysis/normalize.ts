import type { Input, Source } from './rubric'
export function entries(input: Input) {
  const offsets = new Map(
    input.evidence.map((e) => [e.section + ':' + e.entry, e.ranges[0]?.start]),
  )
  const rows: Source[] = []
  input.document.sections.forEach((part, index) =>
    part.entries.forEach((text, i) => {
      if (text.trim())
        rows.push({
          text,
          section: part.title,
          index,
          line: i + 1,
          offset: offsets.get(index + ':' + i) ?? null,
        })
    }),
  )
  return rows
}
export function normalizeTerm(term: string) {
  return term
    .toLowerCase()
    .replace(/[ \t\u00a0]+/g, ' ')
    .trim()
}
// Preserve the original text for evidence and description line numbers.
export function signature(entry: string) {
  return normalizeTerm(entry.replace(/^\s*[•*-]\s*/, ''))
}
export const workSections = new Set(['Experience', 'Projects', 'Volunteer'])
export function isContact(line: string) {
  return /(?:\b[\w.+-]+@[^\s@]+\.[\w-]+|(?:https?:\/\/|www\.)\S+|(?:\+?\d[ ().-]*){9,15})/i.test(
    line,
  )
}

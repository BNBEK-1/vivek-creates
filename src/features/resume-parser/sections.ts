import { isSkillLabel } from '../resume-analysis/vocabulary'
import type { ResumeSection } from '@/types/workflow'
import {
  extractionLimits,
  normalizeExtractedText,
  type ExtractionResult,
  type LocalText,
  type SectionEvidence,
  type StructuredResume,
} from './extraction'

const KNOWN_HEADINGS: Record<string, string> = {
  summary: 'Summary',
  profile: 'Summary',
  objective: 'Summary',
  'professional summary': 'Summary',
  'career objective': 'Summary',
  experience: 'Experience',
  'work experience': 'Experience',
  'professional experience': 'Experience',
  'work history': 'Experience',
  employment: 'Experience',
  internships: 'Experience',
  education: 'Education',
  qualifications: 'Education',
  skills: 'Skills',
  'technical skills': 'Skills',
  'core competencies': 'Skills',
  projects: 'Projects',
  'personal projects': 'Projects',
  certifications: 'Certifications',
  certificates: 'Certifications',
  licenses: 'Certifications',
  achievements: 'Achievements',
  awards: 'Achievements',
  languages: 'Languages',
  publications: 'Publications',
  volunteer: 'Volunteer',
  volunteering: 'Volunteer',
  'academic projects': 'Projects',
  'relevant projects': 'Projects',
  'project experience': 'Projects',
  'internship experience': 'Experience',
  'professional skills': 'Skills',
  contact: 'Contact',
  'contact information': 'Contact',
  'contact details': 'Contact',
}

function matchHeading(trimmedLine: string): {
  title: string
  known: boolean
} | null {
  if (!trimmedLine || trimmedLine.length > 60) return null
  const normalized = trimmedLine
    .replace(/[:\s]+$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()

  const knownTitle = Object.hasOwn(KNOWN_HEADINGS, normalized)
    ? KNOWN_HEADINGS[normalized]
    : undefined
  if (knownTitle) return { title: knownTitle, known: true }

  // Conservative heuristic for short standalone ALL-CAPS headings (e.g. "COURSEWORK")
  if (
    /^[A-Z][A-Z &/-]{2,38}$/.test(trimmedLine.replace(/[:\s]+$/, '')) &&
    !trimmedLine.includes('.') &&
    !/\d{4}/.test(trimmedLine)
  ) {
    return { title: trimmedLine.replace(/[:\s]+$/, ''), known: false }
  }

  return null
}

/**
 * Pure, deterministic section detector that maps extracted plain text into
 * `StructuredResume` with character-offset `Evidence` ranges referencing the
 * normalized text. Unknown headings and uncertain content stay reviewable.
 */
export function detectSections(
  input: LocalText,
  signal?: AbortSignal,
): ExtractionResult<StructuredResume> {
  if (signal?.aborted) return { ok: false, code: 'cancelled' }

  const text = normalizeExtractedText(input.text)
  if (!text) return { ok: false, code: 'empty' }
  if (text.length > extractionLimits.maxChars) {
    return { ok: false, code: 'large' }
  }

  const warnings = [...input.warnings]
  const sections: ResumeSection[] = []
  const evidence: SectionEvidence[] = []
  const unknownHeadings: string[] = []

  let currentTitle = 'Header'
  let currentEntries: string[] = []
  let currentRanges: { start: number; end: number }[] = []

  function flushSection() {
    if (currentEntries.length === 0) return
    const sectionIndex = sections.length
    sections.push({ title: currentTitle, entries: currentEntries })
    currentRanges.forEach((range, entryIndex) => {
      evidence.push({
        section: sectionIndex,
        entry: entryIndex,
        ranges: [range],
      })
    })
    currentEntries = []
    currentRanges = []
  }

  let cursor = 0
  const lines = text.split('\n')

  for (const rawLine of lines) {
    if (signal?.aborted) return { ok: false, code: 'cancelled' }

    const lineStart = cursor
    const lineEnd = lineStart + rawLine.length
    cursor = lineEnd + 1

    const trimmed = rawLine.trim()
    if (!trimmed) continue

    const leadingSpaces = rawLine.length - rawLine.trimStart().length
    const start = lineStart + leadingSpaces
    const end = start + trimmed.length

    const candidate = matchHeading(trimmed)
    const heading =
      candidate?.known ||
      (candidate &&
        currentTitle !== 'Skills' &&
        !isSkillLabel(trimmed) &&
        trimmed.length > 4 &&
        unknownHeadings.length < extractionLimits.maxSections)
        ? candidate
        : null
    if (heading) {
      if (
        sections.length + Number(currentEntries.length > 0) >=
        extractionLimits.maxSections
      ) {
        const note = 'Section limit reached; remaining text kept together.'
        if (!warnings.includes(note)) warnings.push(note)
      } else {
        flushSection()
        currentTitle = heading.title
        if (!heading.known) {
          unknownHeadings.push(heading.title)
        }
        continue
      }
    }

    if (currentEntries.length >= extractionLimits.maxEntriesPerSection) {
      const note = `Entry limit reached in "${currentTitle}"; remaining lines were truncated.`
      if (!warnings.includes(note)) warnings.push(note)
      continue
    }

    currentEntries.push(trimmed)
    currentRanges.push({ start, end })
  }

  flushSection()

  if (sections.length === 0) return { ok: false, code: 'empty' }

  if (unknownHeadings.length > 0) {
    warnings.push(
      `Review unrecognized heading(s): ${unknownHeadings.join(', ')}.`,
    )
  }

  return {
    ok: true,
    value: {
      document: { sections },
      evidence,
      warnings,
    },
  }
}

import type { ApplicationError, ResumeDocument } from '@/types/workflow'
import type { CheckedResume } from './validate'

export const extractionLimits = {
  maxBytes: 5_000_000,
  maxPages: 10,
  maxChars: 100_000,
  maxSections: 40,
  maxEntriesPerSection: 200,
  timeoutMs: 10_000,
} as const

export interface LocalText {
  text: string
  warnings: string[]
  pageCount?: number
}

export interface Evidence {
  start: number
  end: number
}

export interface SectionEvidence {
  section: number
  entry: number
  ranges: Evidence[]
}

export interface StructuredResume {
  document: ResumeDocument
  evidence: SectionEvidence[]
  warnings: string[]
}

export type ExtractionResult<T> =
  { ok: true; value: T } | { ok: false; code: ApplicationError }

export const extractionErrorMessages: Partial<
  Record<ApplicationError, string>
> = {
  invalid:
    'This file could not be read. Export a fresh PDF or DOCX and try again.',
  large:
    'This document exceeds the local processing limit (5 MB, 10 pages, or 100,000 characters).',
  protected:
    'Password-protected or encrypted documents cannot be read locally.',
  scanned:
    'No selectable text was found. This looks like a scanned or image-only document.',
  empty: 'No readable resume text was found in this document.',
  browser:
    'Local extraction is unavailable. Check the browser or reload the app.',
  timeout:
    'Local extraction took too long. Try again or choose a simpler file.',
  cancelled: 'Extraction was cancelled.',
}

/**
 * Guardrail: bundled fictional sample resumes must never enter the personal
 * extraction pipeline.
 */
export function assertPersonalResume(
  resume: Pick<CheckedResume, 'sample'>,
): ExtractionResult<true> {
  if (resume.sample) {
    return { ok: false, code: 'invalid' }
  }
  return { ok: true, value: true }
}

/**
 * Normalize raw extracted text without dropping factual content such as dates,
 * numbers, currency symbols, employers, or qualifications.
 */
export function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200b-\u200d\ufeff]/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

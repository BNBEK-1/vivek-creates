import type { ResumeDocument, JobTarget } from '@/types/workflow'
import { analyze } from '@/features/resume-analysis/engine'

export type SuggestionCategory =
  'action-verb' | 'clarity' | 'grammar' | 'keyword-review'

export interface OptimizationSuggestion {
  id: string
  sectionIndex: number
  entryIndex: number
  sectionTitle: string
  category: SuggestionCategory
  before: string
  after: string
  reason: string
  evidence: string
  /** True only when accepting performs a safe, non-inventive text rewrite. */
  applicable: boolean
  source: 'rule-based' | 'local-ai'
}

const VERB_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string, string]> = [
  [
    /^Responsible for\s+/i,
    'Handled ',
    'Confirm you performed this task before accepting. If this was only an assigned responsibility, keep the original.',
  ],
  [
    /^Helped with\s+/i,
    'Assisted with ',
    'Tightens opening phrasing while keeping your supporting role accurate.',
  ],
  [
    /^Worked on\s+/i,
    'Contributed to ',
    'Clarifies your contribution without overstating ownership.',
  ],
  [
    /^Was involved in\s+/i,
    'Participated in ',
    'Removes wordy passive phrasing while keeping the original meaning.',
  ],
  [
    /^In charge of\s+/i,
    'Accountable for ',
    'Confirm that you had responsibility for this task before accepting.',
  ],
]

// Allow only known edits. Matching digits alone cannot protect employers or skills.
export function validateFactualPreservation(
  original: string,
  proposed: string,
): { ok: true } | { ok: false; reason: string } {
  const text = original.trim()
  const trimmed = proposed.trim()
  const cleaned = text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+([,.;:])(?=\s|$)/g, '$1')
  if (
    trimmed === text ||
    trimmed === cleaned ||
    VERB_REPLACEMENTS.some(
      ([pattern, value]) =>
        pattern.test(text) && text.replace(pattern, value) === trimmed,
    )
  )
    return { ok: true }
  return {
    ok: false,
    reason:
      'Check the original entry. Only a reviewed wording or spacing change is allowed.',
  }
}

/**
 * Generates deterministic, reviewable suggestions strictly from the user's
 * current resume document and job target. Never invents skills, metrics,
 * dates, employers, or qualifications.
 */
export function buildDeterministicSuggestions(
  doc: ResumeDocument,
  target: Pick<JobTarget, 'jobTitle' | 'description'>,
  terms = analyze(
    { document: doc, warnings: [], evidence: [] },
    target.description ?? '',
  ).terms,
): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = []

  doc.sections.forEach((section, sectionIndex) => {
    section.entries.forEach((entry, entryIndex) => {
      const trimmed = entry.trim()
      if (!trimmed) return

      // 1. Action verb rewrites
      for (const [pattern, replacement, reason] of VERB_REPLACEMENTS) {
        if (pattern.test(trimmed)) {
          const after = trimmed.replace(pattern, replacement)
          if (
            after !== trimmed &&
            validateFactualPreservation(trimmed, after).ok
          ) {
            suggestions.push({
              id: `verb-${sectionIndex}-${entryIndex}`,
              sectionIndex,
              entryIndex,
              sectionTitle: section.title,
              category: 'action-verb',
              before: trimmed,
              after,
              reason,
              evidence: `${section.title}, entry ${entryIndex + 1}`,
              applicable: true,
              source: 'rule-based',
            })
          }
          break
        }
      }

      // 2. Grammar & spacing cleanup
      const cleaned = trimmed
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+([,.;:])(?=\s|$)/g, '$1')

      if (
        cleaned !== trimmed &&
        validateFactualPreservation(trimmed, cleaned).ok
      ) {
        suggestions.push({
          id: `grammar-${sectionIndex}-${entryIndex}`,
          sectionIndex,
          entryIndex,
          sectionTitle: section.title,
          category: 'grammar',
          before: trimmed,
          after: cleaned,
          reason: 'Fixes extra spaces or spacing around punctuation.',
          evidence: `${section.title}, entry ${entryIndex + 1}`,
          applicable: true,
          source: 'rule-based',
        })
      }

      // 3. Clarity review hint for very long entries (non-destructive)
      if (trimmed.length > 260) {
        suggestions.push({
          id: `clarity-${sectionIndex}-${entryIndex}`,
          sectionIndex,
          entryIndex,
          sectionTitle: section.title,
          category: 'clarity',
          before: trimmed,
          after: trimmed,
          reason:
            'This entry is long (over 260 characters). Consider splitting it into two concise bullets manually without dropping facts.',
          evidence: `${section.title}, entry ${entryIndex + 1}`,
          applicable: false,
          source: 'rule-based',
        })
      }
    })
  })

  // Manual checks use only words found in both inputs. Matching a title
  // never establishes that a candidate has a listed qualification.
  const shared = terms
    .filter((t) => t.resume && t.priority !== 'review' && t.level !== 'Review')
    .slice(0, 4)
  if (
    shared.length &&
    doc.sections.some((s) => /^(summary|profile|objective)$/i.test(s.title))
  ) {
    suggestions.push({
      id: 'summary-review',
      sectionIndex: -1,
      entryIndex: -1,
      sectionTitle: 'Summary',
      category: 'clarity',
      before: '',
      after: '',
      reason:
        'Lead with a specific contribution in your own words. Review these shared terms in context: ' +
        shared.map((x) => x.name).join(', ') +
        '. Keep only work you personally performed.',
      evidence: 'Verified text overlap, not verified qualifications',
      applicable: false,
      source: 'rule-based',
    })
  }
  // Only review terms supported by the selected description. No automatic insertion.
  for (const term of terms
    .filter((t) => t.level === 'Listed' && t.priority !== 'review')
    .slice(0, 3)) {
    suggestions.push({
      id: 'wording-' + term.name,
      sectionIndex: -1,
      entryIndex: -1,
      sectionTitle: 'Role wording',
      category: 'keyword-review',
      before: '',
      after: '',
      reason:
        'The description mentions ' +
        term.name +
        '. If accurate, explain where you used it and what you delivered. Use your own evidence.',
      evidence: 'Description line ' + term.job.line,
      applicable: false,
      source: 'rule-based',
    })
  }
  // 4. Missing keyword review items (never auto-inserted!)
  terms
    .filter((t) => t.level === 'Not found' && t.priority !== 'review')
    .map((t) => t.name)
    .slice(0, 6)
    .forEach((term, idx) => {
      suggestions.push({
        id: `kw-${idx}-${term.toLowerCase()}`,
        sectionIndex: -1,
        entryIndex: -1,
        sectionTitle: 'Target role review',
        category: 'keyword-review',
        before: '',
        after: '',
        reason: `"${term}" appears in the target role but was not found in your resume. Add it manually only if you have real experience with it.`,
        evidence: 'Not found in current resume',
        applicable: false,
        source: 'rule-based',
      })
    })

  return suggestions
}

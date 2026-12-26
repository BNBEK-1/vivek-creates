import { describe, expect, it } from 'vitest'
import {
  buildDeterministicSuggestions,
  validateFactualPreservation,
} from '@/features/optimization/suggestions'
import type { ResumeDocument } from '@/types/workflow'

describe('validateFactualPreservation', () => {
  it('allows phrasing changes that keep all numeric facts identical', () => {
    expect(
      validateFactualPreservation(
        'Responsible for 25% growth in 2024 ($1.2M).',
        'Handled 25% growth in 2024 ($1.2M).',
      ),
    ).toEqual({ ok: true })
  })

  it('blocks invented percentages, currencies, counts, or years', () => {
    expect(
      validateFactualPreservation(
        'Built sales dashboard in Python.',
        'Built sales dashboard improving revenue by 40%.',
      ).ok,
    ).toBe(false)

    expect(
      validateFactualPreservation(
        'Led migration project.',
        'Led migration project in 2022 saving $50,000.',
      ).ok,
    ).toBe(false)
  })
})

describe('buildDeterministicSuggestions', () => {
  it('produces reviewable action-verb, grammar, clarity, and keyword-review suggestions', () => {
    const doc: ResumeDocument = {
      sections: [
        {
          title: 'Experience',
          entries: [
            'Responsible for weekly SQL  reports.',
            'Built automated checks '.repeat(14).trim(),
          ],
        },
      ],
    }

    const suggestions = buildDeterministicSuggestions(doc, {
      jobTitle: 'Data Analyst',
      description: 'SQL and Tableau experience required.',
    })

    const verb = suggestions.find((s) => s.category === 'action-verb')
    expect(verb?.applicable).toBe(true)
    expect(verb?.after).toMatch(/^Handled /)

    const grammar = suggestions.find((s) => s.category === 'grammar')
    expect(grammar?.applicable).toBe(true)
    expect(grammar?.after).toBe('Responsible for weekly SQL reports.')

    const clarity = suggestions.find((s) => s.category === 'clarity')
    expect(clarity?.applicable).toBe(false)

    const kw = suggestions.find(
      (s) => s.category === 'keyword-review' && /Tableau/i.test(s.reason),
    )
    expect(kw?.applicable).toBe(false)
    expect(kw?.evidence).toBe('Not found in current resume')
  })
})

it('rejects removed metrics, duplicated claims and changed skills', () => {
  for (const after of [
    'Built SQL queries.',
    'Built 20 SQL queries and 20 APIs.',
    'Built 20 Java queries.',
  ]) {
    expect(validateFactualPreservation('Built 20 SQL queries.', after).ok).toBe(
      false,
    )
  }
})
it('keeps addresses intact and uses the same comparison vocabulary as results', () => {
  const d = {
    sections: [
      {
        title: 'Skills',
        entries: ['Postgres', 'https://example.test/me', 'dev@example.test'],
      },
    ],
  }
  const items = buildDeterministicSuggestions(d, {
    jobTitle: 'Engineer',
    description: 'PostgreSQL and SQL. No Java required.',
  })
  expect(
    items
      .filter((t) => t.evidence === 'Not found in current resume')
      .map((t) => t.id),
  ).toEqual(['kw-0-sql'])
  expect(items).toHaveLength(2)
  expect(items[0]?.reason).toContain('PostgreSQL')
  expect(items.every((s) => !s.applicable)).toBe(true)
})

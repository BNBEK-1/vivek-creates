import { describe, expect, it } from 'vitest'
import {
  assertPersonalResume,
  extractionLimits,
  normalizeExtractedText,
} from '@/features/resume-parser/extraction'
import { detectSections } from '@/features/resume-parser/sections'

describe('extraction guards and normalization', () => {
  it('rejects sample fixtures on the personal extraction path', () => {
    expect(assertPersonalResume({ sample: true })).toEqual({
      ok: false,
      code: 'invalid',
    })
    expect(assertPersonalResume({ sample: false })).toEqual({
      ok: true,
      value: true,
    })
  })

  it('normalizes line endings and zero-width characters while keeping facts', () => {
    const raw =
      '  Revenue\u00a0grew\t25% ($1.2M)\r\n2023–2025\u200b @ Acme Labs  \r\n\r\n\r\nPython, SQL  '
    expect(normalizeExtractedText(raw)).toBe(
      'Revenue grew 25% ($1.2M)\n2023–2025 @ Acme Labs\n\nPython, SQL',
    )
  })
})

describe('detectSections', () => {
  it('groups known resume sections and produces accurate evidence offsets', () => {
    const text = [
      'Aarav Mehta',
      'aarav@example.test',
      '',
      'Summary',
      'Data analyst with 2 years of SQL experience.',
      '',
      'Experience',
      'Junior Analyst, Northstar (2023–2025)',
      'Built weekly dashboards cutting reporting time by 30%.',
      '',
      'Skills',
      'Python, SQL, Excel',
    ].join('\n')

    const result = detectSections({ text, warnings: [] })
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value.document.sections.map((s) => s.title)).toEqual([
      'Header',
      'Summary',
      'Experience',
      'Skills',
    ])
    expect(result.value.warnings).toEqual([])

    const normalized = normalizeExtractedText(text)
    for (const item of result.value.evidence) {
      const entryText =
        result.value.document.sections[item.section]?.entries[item.entry]
      const range = item.ranges[0]
      expect(range).toBeDefined()
      if (!range) continue
      expect(normalized.slice(range.start, range.end)).toBe(entryText)
    }
  })

  it('flags unknown all-caps headings for manual review', () => {
    const text = [
      'Name Here',
      'COURSEWORK',
      'Linear Algebra, Probability',
      'Education',
      'B.Tech Computer Science, 2024',
    ].join('\n')

    const result = detectSections({ text, warnings: [] })
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value.document.sections.map((s) => s.title)).toEqual([
      'Header',
      'COURSEWORK',
      'Education',
    ])
    expect(result.value.warnings.some((w) => w.includes('COURSEWORK'))).toBe(
      true,
    )
  })

  it('preserves HTML-like strings as literal plain text', () => {
    const text = 'Summary\n<script>alert("xss")</script> & <img onerror=1>'
    const result = detectSections({ text, warnings: [] })
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value.document.sections[0]?.entries[0]).toBe(
      '<script>alert("xss")</script> & <img onerror=1>',
    )
  })

  it('rejects empty, oversized, and cancelled inputs cleanly', () => {
    expect(detectSections({ text: '   \n\t  ', warnings: [] })).toEqual({
      ok: false,
      code: 'empty',
    })

    expect(
      detectSections({
        text: 'a'.repeat(extractionLimits.maxChars + 1),
        warnings: [],
      }),
    ).toEqual({
      ok: false,
      code: 'large',
    })

    const controller = new AbortController()
    controller.abort()
    expect(
      detectSections(
        { text: 'Summary\nHello', warnings: [] },
        controller.signal,
      ),
    ).toEqual({
      ok: false,
      code: 'cancelled',
    })
  })
})

import { describe, expect, it } from 'vitest'
import { extractDocxText } from '@/features/resume-parser/docxExtract'
import { extractionLimits } from '@/features/resume-parser/extraction'
import { coreParts, docx, syntheticPdf } from '../fixtures/resumes'

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

function buildDocxXml(bodyInner: string) {
  return `<w:document xmlns:w="${W_NS}"><w:body>${bodyInner}</w:body></w:document>`
}

describe('extractDocxText', () => {
  it('extracts paragraphs, breaks, tabs, and preserves factual details', async () => {
    const xml = buildDocxXml(
      [
        '<w:p><w:r><w:t>Aarav Mehta</w:t></w:r></w:p>',
        '<w:p><w:r><w:t>Experience</w:t></w:r></w:p>',
        '<w:p><w:r><w:t>Analyst</w:t><w:tab/><w:t>2023–2025 ($45,000)</w:t></w:r></w:p>',
        '<w:p><w:r><w:t>Line 1</w:t><w:br/><w:t>Line 2</w:t></w:r></w:p>',
      ].join(''),
    )
    const bytes = await docx({ ...coreParts, 'word/document.xml': xml })
    const result = await extractDocxText(bytes)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.text).toBe(
      [
        'Aarav Mehta',
        'Experience',
        'Analyst 2023–2025 ($45,000)',
        'Line 1',
        'Line 2',
      ].join('\n'),
    )
    expect(result.value.warnings).toEqual([])
  })

  it('adds a reading-order warning when tables are present', async () => {
    const xml = buildDocxXml(
      '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Python</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>SQL</w:t></w:r></w:p></w:tc></w:tr></w:tbl>',
    )
    const bytes = await docx({ ...coreParts, 'word/document.xml': xml })
    const result = await extractDocxText(bytes)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.text).toContain('Python')
    expect(result.value.text).toContain('SQL')
    expect(result.value.warnings.some((w) => /table/i.test(w))).toBe(true)
  })

  it('keeps XML-escaped HTML markup as literal plain text', async () => {
    const xml = buildDocxXml(
      '<w:p><w:r><w:t>&lt;script&gt;alert(1)&lt;/script&gt;</w:t></w:r></w:p>',
    )
    const bytes = await docx({ ...coreParts, 'word/document.xml': xml })
    const result = await extractDocxText(bytes)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.text).toBe('<script>alert(1)</script>')
  })

  it('returns empty for whitespace-only DOCX documents', async () => {
    const xml = buildDocxXml('<w:p><w:r><w:t>   </w:t></w:r></w:p>')
    const bytes = await docx({ ...coreParts, 'word/document.xml': xml })
    expect(await extractDocxText(bytes)).toEqual({ ok: false, code: 'empty' })
  })

  it('rejects non-DOCX bytes, oversized buffers, and cancelled signals', async () => {
    expect(await extractDocxText(syntheticPdf)).toEqual({
      ok: false,
      code: 'invalid',
    })
    expect(
      await extractDocxText(new Uint8Array(extractionLimits.maxBytes + 1)),
    ).toEqual({
      ok: false,
      code: 'large',
    })

    const controller = new AbortController()
    controller.abort()
    expect(await extractDocxText(await docx(), controller.signal)).toEqual({
      ok: false,
      code: 'cancelled',
    })
  })
})

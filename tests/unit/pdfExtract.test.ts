import { describe, expect, it } from 'vitest'
import { extractionLimits } from '@/features/resume-parser/extraction'
import { extractPdfText } from '@/features/resume-parser/pdfExtract'
import { syntheticPdf } from '../fixtures/resumes'

// Minimal valid 1-page PDF with zero text content (simulates image-only / scanned PDF).
function buildBlankPdf(): Uint8Array {
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\n',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }
  const xrefPos = pdf.length
  pdf += `xref\n0 ${offsets.length}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}

describe('extractPdfText', () => {
  it('extracts selectable text from the synthetic Mira Shah PDF fixture', async () => {
    const result = await extractPdfText(syntheticPdf)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value.pageCount).toBe(1)
    expect(result.value.text).toContain('Mira Shah')
    expect(result.value.text.length).toBeGreaterThan(50)
  })

  it('classifies a text-free PDF page as scanned', async () => {
    const result = await extractPdfText(buildBlankPdf())
    expect(result).toEqual({ ok: false, code: 'scanned' })
  })

  it('rejects empty, oversized, malformed, and cancelled inputs', async () => {
    expect(await extractPdfText(new Uint8Array(0))).toEqual({
      ok: false,
      code: 'empty',
    })
    expect(
      await extractPdfText(new Uint8Array(extractionLimits.maxBytes + 1)),
    ).toEqual({
      ok: false,
      code: 'large',
    })
    expect(await extractPdfText(new TextEncoder().encode('not a pdf'))).toEqual(
      {
        ok: false,
        code: 'invalid',
      },
    )

    const controller = new AbortController()
    controller.abort()
    expect(await extractPdfText(syntheticPdf, controller.signal)).toEqual({
      ok: false,
      code: 'cancelled',
    })
  })
})

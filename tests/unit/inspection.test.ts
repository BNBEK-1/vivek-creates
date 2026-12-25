import { it, describe, expect } from 'vitest'
import { inspectFile } from '@/features/resume-parser/inspect'
import { formats } from '@/features/resume-parser/fileSelection'
import { syntheticPdf, docx, coreParts } from '../fixtures/resumes'

function check(data: Uint8Array, name = 'test.docx', type = '') {
  const file = new File([Uint8Array.from(data)], name, { type })
  return inspectFile(file)
}

describe('PDF envelope and MIME', () => {
  it('accepts a local PDF with or without a concrete MIME type', async () => {
    for (const type of ['', formats.pdf, 'application/octet-stream']) {
      expect(await check(syntheticPdf, 'demo.PDF', type)).toBeNull()
    }
  })
  it('rejects conflicting declarations', async () => {
    expect(await check(syntheticPdf, 'demo.pdf', formats.docx)).toMatch(/type/)
    expect(await check(syntheticPdf, 'demo.docx', formats.pdf)).toMatch(/type/)
  })
  it('rejects renamed and truncated input', async () => {
    for (const bytes of [
      Buffer.from('fictional'),
      Buffer.from('%PDF-1.7\n%%EOF'),
      Buffer.from('%PDF-1.7\nxref 0 1\nstartxref\n9\n%%EOF'),
      syntheticPdf.subarray(0, -10),
    ]) {
      expect(await check(bytes, 'demo.pdf')).toMatch(/PDF/)
    }
  })
  it('rejects a broken xref offset', async () => {
    const input = Buffer.from(
      syntheticPdf
        .toString('latin1')
        .replace(/startxref\s+\d+/, 'startxref 999999'),
      'latin1',
    )
    expect(await check(input, 'invalid.pdf')).toMatch(/PDF/)
  })
})

describe('bounded OOXML validation', () => {
  it.each([0, 6])('accepts a complete package at level %i', async (level) => {
    expect(
      await check(await docx(coreParts, level), 'role.docx', formats.docx),
    ).toBeNull()
  })
  it('rejects swapped signatures', async () => {
    expect(await check(await docx(), 'fake.pdf')).toMatch(/PDF/)
    expect(await check(syntheticPdf)).toMatch(/DOCX/)
  })
  it('rejects ordinary ZIPs and truncated data', async () => {
    expect(await check(await docx({ 'test.txt': 'x' }))).toMatch(/DOCX/)
    expect(await check((await docx()).subarray(0, -8))).toMatch(/DOCX/)
  })
  it.each([
    ['word/document.xml', '<wrong/>'],
    ['word/document.xml', coreParts['word/document.xml'].slice(0, -12)],
    [
      'word/document.xml',
      '<!DOCTYPE w:document>' + coreParts['word/document.xml'],
    ],
    [
      '_rels/.rels',
      coreParts['_rels/.rels'].replace('word/document.xml', 'word/missing.xml'),
    ],
    [
      '[Content_Types].xml',
      coreParts['[Content_Types].xml'].replace(
        'document.main',
        'template.main',
      ),
    ],
    ['word/vbaProject.bin', 'placeholder'],
    [
      '[Content_Types].xml',
      coreParts['[Content_Types].xml'].replace(
        '</Types>',
        '<Default Extension="bin" ContentType="application/vnd.ms-office.vbaProject"/></Types>',
      ),
    ],
  ])('rejects a forbidden or wrong part in %s', async (name, content) => {
    expect(await check(await docx({ ...coreParts, [name]: content }))).toMatch(
      /DOCX/,
    )
  })
  it('checks CRC even for parts unrelated to the main document', async () => {
    const bytes = await docx(
      { ...coreParts, 'word/sample.txt': 'fictional checksum fixture' },
      0,
    )
    const index = bytes.indexOf('fictional checksum')
    expect(index).toBeGreaterThan(0)
    bytes[index] = 0
    expect(await check(bytes)).toMatch(/DOCX/)
  })
  it('rejects a high expansion ratio', async () => {
    const archive = await docx({
      ...coreParts,
      'test.xml': 'a'.repeat(100_000),
    })
    expect(await check(archive)).toMatch(/DOCX/)
  })
  it('rejects an excessive entry count before expansion', async () => {
    const archive = await docx()
    archive.writeUInt16LE(257, archive.length - 14)
    archive.writeUInt16LE(257, archive.length - 12)
    expect(await check(archive)).toMatch(/DOCX/)
  })
  it('returns a fixed message for file read errors', async () => {
    const file = new File(['a'], 'example.pdf')
    file.arrayBuffer = async () => {
      throw new Error('synthetic marker')
    }
    expect(await inspectFile(file)).not.toContain('synthetic marker')
  })
})

import { describe, expect, it } from 'vitest'
import { generateDocxBlob } from '@/features/export/docxExport'
import { generatePdfBlob } from '@/features/export/pdfExport'
import {
  clampFontSize,
  clampMarginMm,
  hasExportableContent,
  sanitizeFilename,
} from '@/features/export/templates'
import { extractDocxText } from '@/features/resume-parser/docxExtract'
import { extractPdfText } from '@/features/resume-parser/pdfExtract'
import type { ExportSettings, ResumeDocument } from '@/types/workflow'

const baseSettings: ExportSettings = {
  template: 'Classic',
  size: 11,
  margin: 18,
  filename: 'synthetic-resume',
  format: 'PDF',
}

const fresherDoc: ResumeDocument = {
  sections: [
    { title: 'Header', entries: ['Riya Patel', 'riya@example.test'] },
    {
      title: 'Education',
      entries: ['BSc Statistics, 2026 — Western Hills College'],
    },
    { title: 'Skills', entries: ['Python, SQL, C++, C#, .NET'] },
  ],
}

const experiencedDoc: ResumeDocument = {
  sections: [
    { title: 'Header', entries: ['José García', 'jose@example.test'] },
    {
      title: 'Summary',
      entries: ['Senior engineer focused on reliable distributed systems.'],
    },
    {
      title: 'Experience',
      entries: [
        'Lead Engineer, Northstar (2021–2026)',
        'Managed weekly analytics pipelines handling 12,000 synthetic records.',
      ],
    },
    {
      title: 'Projects',
      entries: [
        'Built an end-to-end monitoring platform with automated alerting, clear rollback runbooks, and structured diagnostics spanning multiple internal services over three quarters.',
      ],
    },
  ],
}

const multiPageDoc: ResumeDocument = {
  sections: [
    { title: 'Header', entries: ['Åsa Lindqvist', 'asa@example.test'] },
    {
      title: 'Experience',
      entries: Array.from(
        { length: 48 },
        (_, i) =>
          `Role entry ${i + 1}: Delivered reproducible reporting workflow item ${i + 1} with clear documentation and peer review.`,
      ),
    },
  ],
}

describe('sanitizeFilename and bounds', () => {
  it('removes path traversal, reserved chars, and control characters', () => {
    expect(sanitizeFilename('../../evil:name*\u202e.pdf', 'PDF')).toBe(
      'evil-name.pdf',
    )
    expect(sanitizeFilename('   ', 'DOCX')).toBe('resume.docx')
    expect(sanitizeFilename('a'.repeat(120), 'PDF').length).toBeLessThanOrEqual(
      84,
    )
    expect(clampFontSize(4)).toBe(9)
    expect(clampFontSize(24)).toBe(13)
    expect(clampMarginMm(2)).toBe(10)
    expect(clampMarginMm(60)).toBe(30)
  })

  it('detects empty documents accurately', () => {
    expect(hasExportableContent({ sections: [] })).toBe(false)
    expect(
      hasExportableContent({
        sections: [{ title: 'Skills', entries: ['  '] }],
      }),
    ).toBe(false)
    expect(hasExportableContent(fresherDoc)).toBe(true)
  })
})

describe('round-trip DOCX export', () => {
  it.each(['Classic', 'Modern', 'Minimal'] as const)(
    'exports and reads back %s template accurately',
    async (template) => {
      const blob = await generateDocxBlob(experiencedDoc, {
        ...baseSettings,
        template,
        format: 'DOCX',
      })
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const readBack = await extractDocxText(bytes)

      expect(readBack.ok).toBe(true)
      if (!readBack.ok) return
      expect(readBack.value.text).toContain('José García')
      expect(readBack.value.text).toContain('Northstar')
      expect(readBack.value.text).toContain('12,000 synthetic records')
      expect(readBack.value.text).not.toContain('REJECTED_DRAFT_MARKER')
    },
  )

  it('preserves technical punctuation and handles missing optional sections', async () => {
    const blob = await generateDocxBlob(fresherDoc, {
      ...baseSettings,
      format: 'DOCX',
    })
    const readBack = await extractDocxText(
      new Uint8Array(await blob.arrayBuffer()),
    )
    expect(readBack.ok).toBe(true)
    if (!readBack.ok) return
    expect(readBack.value.text).toContain('C++, C#, .NET')
    expect(readBack.value.text).toContain('Riya Patel')
  })

  it('rejects empty resume exports', async () => {
    await expect(
      generateDocxBlob({ sections: [] }, { ...baseSettings, format: 'DOCX' }),
    ).rejects.toThrow(/empty/i)
  })
})

describe('round-trip PDF export', () => {
  it.each(['Classic', 'Modern', 'Minimal'] as const)(
    'exports and reads back selectable text for %s template',
    async (template) => {
      const blob = await generatePdfBlob(fresherDoc, {
        ...baseSettings,
        template,
        format: 'PDF',
      })
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const readBack = await extractPdfText(bytes)

      expect(readBack.ok).toBe(true)
      if (!readBack.ok) return
      expect(readBack.value.pageCount).toBe(1)
      expect(readBack.value.text).toContain('Riya Patel')
      expect(readBack.value.text).toContain('C++, C#, .NET')
      expect(readBack.value.text).not.toContain('REJECTED_DRAFT_MARKER')
    },
  )

  it('creates multi-page A4 PDFs cleanly without dropping entries', async () => {
    const blob = await generatePdfBlob(multiPageDoc, baseSettings)
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const readBack = await extractPdfText(bytes)

    expect(readBack.ok).toBe(true)
    if (!readBack.ok) return
    expect(readBack.value.pageCount).toBeGreaterThanOrEqual(2)
    expect(readBack.value.text).toContain('Role entry 1:')
    expect(readBack.value.text).toContain('Role entry 48:')
  })

  it('exports international names and long project descriptions cleanly', async () => {
    const blob = await generatePdfBlob(experiencedDoc, {
      ...baseSettings,
      template: 'Modern',
    })
    const readBack = await extractPdfText(
      new Uint8Array(await blob.arrayBuffer()),
    )
    expect(readBack.ok).toBe(true)
    if (!readBack.ok) return
    expect(readBack.value.text).toContain('Northstar')
    expect(readBack.value.text).toContain('12,000 synthetic records')
    expect(readBack.value.text).toContain('monitoring platform')
  })

  it('rejects empty PDF exports', async () => {
    await expect(
      generatePdfBlob({ sections: [] }, baseSettings),
    ).rejects.toThrow(/empty/i)
  })
})

it('preserves full Unicode in Word and refuses silent PDF character loss', async () => {
  const synthetic = {
    sections: [{ title: 'Header', entries: ['किरण 陈', 'alex@example.test'] }],
  }
  await expect(generatePdfBlob(synthetic, baseSettings)).rejects.toThrow(/DOCX/)
  const file = await generateDocxBlob(synthetic, {
    ...baseSettings,
    format: 'DOCX',
  })
  const read = await extractDocxText(new Uint8Array(await file.arrayBuffer()))
  expect(read.ok && read.value.text).toContain('किरण 陈')
})
it('does not omit content under an empty heading', async () => {
  const incomplete = {
    sections: [
      ...fresherDoc.sections,
      { title: ' ', entries: ['Keep this line'] },
    ],
  }
  await expect(generatePdfBlob(incomplete, baseSettings)).rejects.toThrow(
    /heading/,
  )
  await expect(
    generateDocxBlob(incomplete, { ...baseSettings, format: 'DOCX' }),
  ).rejects.toThrow(/heading/)
})

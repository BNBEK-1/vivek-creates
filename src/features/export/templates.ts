import type { ExportSettings, ResumeDocument } from '@/types/workflow'

export const A4_WIDTH_MM = 210
export const A4_HEIGHT_MM = 297

export interface TemplateStyle {
  id: ExportSettings['template']
  label: string
  description: string
  headingColor: string
  bodyColor: string
  accentHex: string
  hasRule: boolean
  uppercaseHeadings: boolean
  pdfFont: 'Times-Roman' | 'Helvetica'
  pdfBoldFont: 'Times-Bold' | 'Helvetica-Bold'
  docxFont: string
}

export const TEMPLATE_STYLES: Record<
  ExportSettings['template'],
  TemplateStyle
> = {
  Classic: {
    id: 'Classic',
    label: 'Classic',
    description: 'Traditional dark ink with horizontal section rules.',
    headingColor: '#111113',
    bodyColor: '#1C1C20',
    accentHex: '111113',
    hasRule: true,
    uppercaseHeadings: true,
    pdfFont: 'Times-Roman',
    pdfBoldFont: 'Times-Bold',
    docxFont: 'Georgia',
  },
  Modern: {
    id: 'Modern',
    label: 'Modern',
    description: 'Clean sans-serif with subtle blue accent headings.',
    headingColor: '#245BFF',
    bodyColor: '#111113',
    accentHex: '245BFF',
    hasRule: true,
    uppercaseHeadings: false,
    pdfFont: 'Helvetica',
    pdfBoldFont: 'Helvetica-Bold',
    docxFont: 'Calibri',
  },
  Minimal: {
    id: 'Minimal',
    label: 'Minimal',
    description: 'Airy neutral layout with crisp typographic hierarchy.',
    headingColor: '#111113',
    bodyColor: '#26272C',
    accentHex: 'E5E5E8',
    hasRule: false,
    uppercaseHeadings: true,
    pdfFont: 'Helvetica',
    pdfBoldFont: 'Helvetica-Bold',
    docxFont: 'Arial',
  },
}

export function mmToTwips(mm: number): number {
  return Math.round((mm / 25.4) * 1440)
}

export function mmToPoints(mm: number): number {
  return (mm / 25.4) * 72
}

export function clampFontSize(size: number): number {
  return Math.min(13, Math.max(9, Number.isFinite(size) ? size : 11))
}

export function clampMarginMm(margin: number): number {
  return Math.min(30, Math.max(10, Number.isFinite(margin) ? margin : 18))
}

/**
 * Produces a cross-platform safe download filename with no path traversal,
 * control characters, bidi overrides, or reserved characters.
 */
export function sanitizeFilename(
  raw: string,
  format: ExportSettings['format'],
): string {
  const withoutExt = raw.trim().replace(/\.(pdf|docx)$/i, '')
  const cleaned = withoutExt
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.\-\s]+|[.\-\s]+$/g, '')
    .slice(0, 80)

  const base = cleaned || 'resume'
  return `${base}.${format.toLowerCase()}`
}

export function hasExportableContent(doc: ResumeDocument): boolean {
  return doc.sections.some(
    (section) =>
      section.title.trim().length > 0 &&
      section.entries.some((entry) => entry.trim().length > 0),
  )
}

export function filterExportSections(doc: ResumeDocument) {
  if (
    doc.sections.some(
      (section) =>
        !section.title.trim() && section.entries.some((e) => e.trim()),
    )
  )
    throw new Error('Add a heading to each populated section before exporting.')
  return doc.sections
    .map((section) => ({
      title: section.title.trim(),
      entries: section.entries
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0),
    }))
    .filter((section) => section.title.length > 0 && section.entries.length > 0)
}

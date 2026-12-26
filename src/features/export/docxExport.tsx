import { BorderStyle, Document, Packer, Paragraph, TextRun } from 'docx'
import type { ExportSettings, ResumeDocument } from '@/types/workflow'
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  clampFontSize,
  clampMarginMm,
  filterExportSections,
  hasExportableContent,
  mmToTwips,
  TEMPLATE_STYLES,
} from './templates'

/**
 * Generates an ATS-friendly single-column A4 DOCX document locally in memory.
 * Personal metadata fields are deliberately left blank to prevent leakage.
 */
export async function generateDocxBlob(
  doc: ResumeDocument,
  settings: ExportSettings,
  signal?: AbortSignal,
): Promise<Blob> {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  if (!hasExportableContent(doc)) {
    throw new Error('Cannot export an empty resume.')
  }

  const style = TEMPLATE_STYLES[settings.template]
  const fontSizePt = clampFontSize(settings.size)
  const marginTwips = mmToTwips(clampMarginMm(settings.margin))
  const sections = filterExportSections(doc)

  const children: Paragraph[] = []

  sections.forEach((section, sIdx) => {
    const isHeader = sIdx === 0 && section.title.toLowerCase() === 'header'

    if (!isHeader) {
      const headingText = style.uppercaseHeadings
        ? section.title.toUpperCase()
        : section.title

      children.push(
        new Paragraph({
          spacing: { before: sIdx === 0 ? 0 : 220, after: 80 },
          keepNext: true,
          ...(style.hasRule
            ? {
                border: {
                  bottom: {
                    color: style.accentHex,
                    space: 4,
                    style: BorderStyle.SINGLE,
                    size: 6,
                  },
                },
              }
            : {}),
          children: [
            new TextRun({
              text: headingText,
              bold: true,
              font: style.docxFont,
              size: Math.round((fontSizePt + 1.5) * 2),
              color: style.headingColor.replace('#', ''),
            }),
          ],
        }),
      )
    }

    section.entries.forEach((entry, eIdx) => {
      const isNameLine = isHeader && eIdx === 0
      children.push(
        new Paragraph({
          spacing: { after: isNameLine ? 60 : 80, line: 276 },
          children: [
            new TextRun({
              text: entry,
              bold: isNameLine,
              font: style.docxFont,
              size: Math.round((isNameLine ? fontSizePt + 6 : fontSizePt) * 2),
              color: (isNameLine
                ? style.headingColor
                : style.bodyColor
              ).replace('#', ''),
            }),
          ],
        }),
      )
    })
  })

  const wordDoc = new Document({
    title: '',
    subject: '',
    creator: '',
    description: '',
    keywords: '',
    sections: [
      {
        properties: {
          page: {
            size: {
              width: mmToTwips(A4_WIDTH_MM),
              height: mmToTwips(A4_HEIGHT_MM),
            },
            margin: {
              top: marginTwips,
              right: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
            },
          },
        },
        children,
      },
    ],
  })

  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  return Packer.toBlob(wordDoc)
}

import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib'
import type { ExportSettings, ResumeDocument } from '@/types/workflow'
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  clampFontSize,
  clampMarginMm,
  filterExportSections,
  hasExportableContent,
  mmToPoints,
  TEMPLATE_STYLES,
} from './templates'

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '')
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255
  return rgb(r, g, b)
}

// Standard PDF fonts cannot represent every name. Never drop unsupported glyphs.
function toPdfSafeText(text: string): string {
  return text.normalize('NFC').replace(/\s+/gu, ' ')
}
function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
): string[] {
  const safe = toPdfSafeText(text).trim()
  if (!safe) return []
  const words = safe.split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate
      continue
    }
    if (current) lines.push(current)
    // Hard-break single tokens wider than the page width.
    if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
      let chunk = ''
      for (const ch of word) {
        const nextChunk = chunk + ch
        if (chunk && font.widthOfTextAtSize(nextChunk, fontSize) > maxWidth) {
          lines.push(chunk)
          chunk = ch
        } else {
          chunk = nextChunk
        }
      }
      current = chunk
    } else {
      current = word
    }
  }

  if (current) lines.push(current)
  return lines
}

/**
 * Generates an ATS-friendly single-column A4 PDF document locally using
 * pure-JS `pdf-lib` and standard built-in fonts. Requires zero WASM, zero
 * `unsafe-eval`, and zero external network requests under strict CSP.
 */
export async function generatePdfBlob(
  doc: ResumeDocument,
  settings: ExportSettings,
  signal?: AbortSignal,
): Promise<Blob> {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  if (!hasExportableContent(doc)) {
    throw new Error('Cannot export an empty resume.')
  }

  const style = TEMPLATE_STYLES[settings.template]
  const fontSize = clampFontSize(settings.size)
  const lineHeight = fontSize * 1.4
  const margin = mmToPoints(clampMarginMm(settings.margin))
  const pageWidth = mmToPoints(A4_WIDTH_MM)
  const pageHeight = mmToPoints(A4_HEIGHT_MM)
  const contentWidth = pageWidth - margin * 2
  const sections = filterExportSections(doc)

  const pdfDoc = await PDFDocument.create()
  pdfDoc.setTitle('')
  pdfDoc.setAuthor('')
  pdfDoc.setSubject('')
  pdfDoc.setKeywords([])
  pdfDoc.setCreator('vivek.creates')
  pdfDoc.setProducer('vivek.creates')

  const bodyFont = await pdfDoc.embedFont(
    style.pdfFont === 'Times-Roman'
      ? StandardFonts.TimesRoman
      : StandardFonts.Helvetica,
  )
  const boldFont = await pdfDoc.embedFont(
    style.pdfBoldFont === 'Times-Bold'
      ? StandardFonts.TimesRomanBold
      : StandardFonts.HelveticaBold,
  )

  const available = new Set(bodyFont.getCharacterSet())
  for (const section of sections) {
    const heading = style.uppercaseHeadings
      ? section.title.toUpperCase()
      : section.title
    for (const entry of [heading, ...section.entries]) {
      for (const ch of toPdfSafeText(entry)) {
        if (!available.has(ch.codePointAt(0)!))
          throw new Error(
            'This PDF font cannot preserve every character. Choose DOCX to keep the original text.',
          )
      }
    }
  }
  const headingColor = hexToRgb(style.headingColor)
  const bodyColor = hexToRgb(style.bodyColor)

  let page = pdfDoc.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  function ensureSpace(requiredHeight: number) {
    if (y - requiredHeight < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight])
      y = pageHeight - margin
    }
  }

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
    const section = sections[sIdx]
    if (!section) continue
    const isHeader = sIdx === 0 && section.title.toLowerCase() === 'header'

    if (!isHeader) {
      const headingSize = fontSize + 1.5
      if (sIdx > 0) y -= 8
      // Keep heading with at least one body line to prevent orphan headings.
      ensureSpace(headingSize * 1.4 + lineHeight + 6)
      const headingText = style.uppercaseHeadings
        ? section.title.toUpperCase()
        : section.title
      for (const line of wrapText(
        headingText,
        boldFont,
        headingSize,
        contentWidth,
      )) {
        ensureSpace(headingSize * 1.4 + lineHeight + 6)
        page.drawText(line, {
          x: margin,
          y: y - headingSize,
          size: headingSize,
          font: boldFont,
          color: headingColor,
        })
        y -= headingSize + 4
      }
      if (style.hasRule) {
        page.drawLine({
          start: { x: margin, y },
          end: { x: pageWidth - margin, y },
          thickness: 0.75,
          color: headingColor,
        })
        y -= 6
      } else {
        y -= 2
      }
    }

    for (let eIdx = 0; eIdx < section.entries.length; eIdx++) {
      const entry = section.entries[eIdx]
      if (!entry) continue
      const isNameLine = isHeader && eIdx === 0
      const activeSize = isNameLine ? fontSize + 6 : fontSize
      const activeLineHeight = activeSize * 1.38
      const activeFont = isNameLine ? boldFont : bodyFont
      const activeColor = isNameLine ? headingColor : bodyColor

      const lines = wrapText(entry, activeFont, activeSize, contentWidth)
      for (const line of lines) {
        ensureSpace(activeLineHeight)
        page.drawText(line, {
          x: margin,
          y: y - activeSize,
          size: activeSize,
          font: activeFont,
          color: activeColor,
        })
        y -= activeLineHeight
      }
      y -= isNameLine ? 2 : 3
    }
  }

  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  const bytes = await pdfDoc.save()
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
  if (blob.size === 0) throw new Error('Generated PDF was empty.')
  return blob
}

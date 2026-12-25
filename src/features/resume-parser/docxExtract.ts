import { SaxesParser } from 'saxes'
import { checkDocx, ProtectedDocxError } from './docx'
import {
  extractionLimits,
  normalizeExtractedText,
  type ExtractionResult,
  type LocalText,
} from './extraction'

const WORD_NAMESPACES = new Set([
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
])

function decodeXmlBytes(bytes: Uint8Array): string {
  const encoding =
    bytes[0] === 0xff ? 'utf-16le' : bytes[0] === 0xfe ? 'utf-16be' : 'utf-8'
  return new TextDecoder(encoding, { fatal: true }).decode(bytes)
}

function parseDocumentXml(
  bytes: Uint8Array,
  signal?: AbortSignal,
): ExtractionResult<LocalText> {
  if (signal?.aborted) return { ok: false, code: 'cancelled' }

  const xml = decodeXmlBytes(bytes)
  const parser = new SaxesParser({ xmlns: true })
  const warnings: string[] = []
  const chunks: string[] = []
  let charCount = 0
  let inText = false
  let depth = 0
  let sawTable = false
  let failed: 'large' | 'invalid' | 'cancelled' | null = null

  function append(piece: string) {
    if (failed) return
    charCount += piece.length
    if (charCount > extractionLimits.maxChars) {
      failed = 'large'
      return
    }
    chunks.push(piece)
  }

  parser.on('doctype', () => {
    failed = 'invalid'
  })

  parser.on('opentag', (tag) => {
    if (failed) return
    if (signal?.aborted) {
      failed = 'cancelled'
      return
    }
    depth++
    if (depth > 128) {
      failed = 'invalid'
      return
    }
    if (!WORD_NAMESPACES.has(tag.uri)) return
    if (tag.local === 't') inText = true
    else if (tag.local === 'tab') append('\t')
    else if (tag.local === 'br' || tag.local === 'cr') append('\n')
    else if (tag.local === 'tbl') sawTable = true
  })

  parser.on('text', (value) => {
    if (inText) append(value)
  })

  parser.on('closetag', (tag) => {
    if (failed) return
    depth--
    if (!WORD_NAMESPACES.has(tag.uri)) return
    if (tag.local === 't') inText = false
    else if (tag.local === 'p' || tag.local === 'tr') append('\n')
    else if (tag.local === 'tc') append(' ')
  })

  try {
    parser.write(xml).close()
  } catch {
    return { ok: false, code: 'invalid' }
  }

  if (failed) return { ok: false, code: failed }

  const text = normalizeExtractedText(chunks.join(''))
  if (!text) return { ok: false, code: 'empty' }
  if (text.length > extractionLimits.maxChars) {
    return { ok: false, code: 'large' }
  }
  if (sawTable) {
    warnings.push(
      'This DOCX includes tables. Verify reading order before editing.',
    )
  }

  return { ok: true, value: { text, warnings } }
}

/**
 * Extracts plain text locally from a DOCX byte buffer using the existing
 * bounded ZIP and XML checks. Never resolves external references or executes
 * embedded content.
 */
export async function extractDocxText(
  bytes: Uint8Array,
  signal?: AbortSignal,
): Promise<ExtractionResult<LocalText>> {
  if (signal?.aborted) return { ok: false, code: 'cancelled' }
  if (bytes.byteLength === 0) return { ok: false, code: 'empty' }
  if (bytes.byteLength > extractionLimits.maxBytes) {
    return { ok: false, code: 'large' }
  }

  let mainXml: Uint8Array | null = null
  try {
    await checkDocx(bytes, (docBytes) => {
      mainXml = docBytes
    })
  } catch (error) {
    if (error instanceof ProtectedDocxError) {
      return { ok: false, code: 'protected' }
    }
    return { ok: false, code: 'invalid' }
  }

  if (signal?.aborted) return { ok: false, code: 'cancelled' }
  if (!mainXml) return { ok: false, code: 'invalid' }

  try {
    return parseDocumentXml(mainXml, signal)
  } catch {
    return { ok: false, code: 'invalid' }
  }
}

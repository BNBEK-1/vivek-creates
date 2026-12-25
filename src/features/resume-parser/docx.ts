import {
  ZipReader,
  Uint8ArrayReader,
} from '@zip.js/zip.js/lib/zip-core-native.js'
import { SaxesParser } from 'saxes'

// Cap both claims in the directory and bytes the inflater actually produces.
const maxEntries = 256
const maxPart = 8_000_000
const maxTotal = 20_000_000
const maxRatio = 150
const types = '[Content_Types].xml'
const rels = '_rels/.rels'
const documentPath = 'word/document.xml'
const wordTypes = [
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
]

export class ProtectedDocxError extends Error {
  constructor() {
    super('Encrypted document package')
  }
}

function requireDocx(condition: unknown): asserts condition {
  if (!condition) throw new Error('Unsupported document package')
}

// Inspect only structural XML. No text handlers, DOM, entities or relationship fetching.
function checkPart(name: string, bytes: Uint8Array) {
  const parser = new SaxesParser({ xmlns: true })
  let depth = 0
  let matched = false
  parser.on('doctype', () => {
    throw new Error('DOCTYPE forbidden')
  })
  parser.on('opentag', (tag) => {
    depth++
    requireDocx(depth <= 128)
    if (name === documentPath) {
      if (depth === 1)
        requireDocx(tag.local === 'document' && wordTypes.includes(tag.uri))
      if (depth === 2 && tag.local === 'body' && wordTypes.includes(tag.uri))
        matched = true
      return
    }

    const isTypes = name === types
    const ns = isTypes
      ? 'http://schemas.openxmlformats.org/package/2006/content-types'
      : 'http://schemas.openxmlformats.org/package/2006/relationships'
    if (depth === 1)
      requireDocx(
        tag.local === (isTypes ? 'Types' : 'Relationships') && tag.uri === ns,
      )
    if (depth !== 2 || tag.uri !== ns) return
    const attrs = tag.attributes
    if (isTypes && (tag.local === 'Override' || tag.local === 'Default')) {
      const content = attrs.ContentType?.value
      requireDocx(!/macroEnabled|vbaProject/i.test(content ?? ''))
      if (
        tag.local === 'Override' &&
        attrs.PartName?.value === '/word/document.xml'
      ) {
        requireDocx(
          !matched &&
            content ===
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
        )
        matched = true
      }
    }
    if (
      !isTypes &&
      tag.local === 'Relationship' &&
      [
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',
        'http://purl.oclc.org/ooxml/officeDocument/relationships/officeDocument',
      ].includes(attrs.Type?.value ?? '')
    ) {
      requireDocx(
        !matched &&
          attrs.TargetMode?.value !== 'External' &&
          /^\/?word\/document\.xml$/.test(attrs.Target?.value ?? ''),
      )
      matched = true
    }
  })
  parser.on('closetag', () => {
    depth--
  })
  const encoding =
    bytes[0] === 0xff ? 'utf-16le' : bytes[0] === 0xfe ? 'utf-16be' : 'utf-8'
  parser.write(new TextDecoder(encoding, { fatal: true }).decode(bytes)).close()
  requireDocx(matched)
}

// Reject oversized directory counts before the ZIP reader allocates its index.
function entryCount(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  requireDocx(bytes.length >= 22 && view.getUint32(0, true) === 0x04034b50)
  for (
    let pos = bytes.length - 22;
    pos >= Math.max(0, bytes.length - 65557);
    pos--
  ) {
    if (
      view.getUint32(pos, true) !== 0x06054b50 ||
      pos + 22 + view.getUint16(pos + 20, true) !== bytes.length
    )
      continue
    const count = view.getUint16(pos + 10, true)
    requireDocx(
      view.getUint32(pos + 4, true) === 0 &&
        count === view.getUint16(pos + 8, true),
    )
    requireDocx(count >= 3 && count <= maxEntries)
    requireDocx(
      view.getUint32(pos + 12, true) + view.getUint32(pos + 16, true) === pos,
    )
    return count
  }
  throw new Error('Missing archive directory')
}

export async function checkDocx(
  bytes: Uint8Array,
  onDocumentXml?: (documentBytes: Uint8Array) => void,
) {
  const count = entryCount(bytes)
  const parts = new Set([types, rels, documentPath])
  const names = new Set<string>()
  const reader = new ZipReader(new Uint8ArrayReader(bytes), {
    useWebWorkers: false,
    checkCrc32: true,
    checkOverlappingEntry: true,
    checkAmbiguity: true,
  })
  let total = 0
  try {
    for await (const item of reader.getEntriesGenerator()) {
      const name = item.filename
      const key = name.toLowerCase()
      requireDocx(names.size < count && !names.has(key) && name.length <= 512)
      requireDocx(
        !name.startsWith('/') &&
          !name.includes('\\') &&
          !name.includes(':') &&
          !name
            .split('/')
            .some((segment) => segment === '..' || segment === '.'),
      )
      names.add(key)
      if (item.encrypted) throw new ProtectedDocxError()
      requireDocx(!item.zip64 && !item.extraFieldZip64)
      requireDocx(item.compressionMethod === 0 || item.compressionMethod === 8)
      requireDocx(!key.endsWith('vbaproject.bin') && !key.endsWith('.docm'))
      const size = item.uncompressedSize
      requireDocx(
        size <= maxPart &&
          total + size <= maxTotal &&
          size <= maxRatio * item.compressedSize,
      )
      if (item.directory) {
        requireDocx(size === 0)
        continue
      }

      // Allocate only for the three checked parts. Discard other data as it streams.
      const part = parts.has(name) ? new Uint8Array(size) : null
      let written = 0
      await item.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            requireDocx(
              written + chunk.length <= size &&
                total + chunk.length <= maxTotal,
            )
            part?.set(chunk, written)
            written += chunk.length
            total += chunk.length
          },
        }),
      )
      requireDocx(written === size)
      if (part) {
        checkPart(name, part)
        if (name === documentPath && onDocumentXml) {
          onDocumentXml(part)
        }
        parts.delete(name)
      }
    }
    requireDocx(names.size === count && parts.size === 0)
  } finally {
    await reader.close()
  }
}

import { checkDocx } from './docx'
import { formatOf, selectionError } from './fileSelection'

// Only inspect the version and final cross-reference markers, never the page streams.
function hasPdfEnvelope(bytes: Uint8Array) {
  const decoder = new TextDecoder('latin1')
  if (
    !/^%PDF-(1\.[0-7]|2\.0)[\r\n]/.test(decoder.decode(bytes.subarray(0, 10)))
  )
    return false
  const trailer = decoder.decode(bytes.subarray(-2048))
  const match = /startxref\s+(\d{1,10})\s+%%EOF[\s\0]*$/.exec(trailer)
  if (!match) return false
  const offset = Number(match[1])
  if (offset < 9 || offset >= bytes.length - trailer.length + match.index)
    return false
  const xref = decoder.decode(bytes.subarray(offset, offset + 1024))
  return (
    (/^xref\s+\d+\s+\d+\s+\d{10}\s\d{5}\s[nf]\b/.test(xref) &&
      /\btrailer\s*<</.test(trailer)) ||
    (/^\d+\s+\d+\s+obj\s*<</.test(xref) && /\/Type\s*\/XRef\b/.test(xref))
  )
}

export async function inspectFile(
  file: Pick<File, 'arrayBuffer' | 'size' | 'name' | 'type'>,
): Promise<string | null> {
  const error = selectionError(file)
  if (error) return error
  const pdf = formatOf(file.name) === 'pdf'
  const invalid = pdf
    ? 'This PDF looks incomplete or has the wrong format. Export it again.'
    : 'Choose a valid DOCX. Damaged, encrypted, macro-enabled or overly complex files are unsupported.'
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (bytes.byteLength !== file.size) return invalid
    if (pdf) return hasPdfEnvelope(bytes) ? null : invalid
    await checkDocx(bytes)
    return null
  } catch {
    // Parser exceptions may include sensitive document text. Return fixed messages only.
    return invalid
  }
}

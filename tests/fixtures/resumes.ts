import { readFileSync } from 'node:fs'
import {
  Uint8ArrayWriter,
  ZipWriter,
  TextReader,
} from '@zip.js/zip.js/lib/zip-core-native.js'
import { formats } from '../../src/features/resume-parser/fileSelection'

export const syntheticPdf = readFileSync(
  'src/features/resume-parser/Mira-Shah.pdf',
)
export const coreParts = {
  '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
  '_rels/.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
  'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Synthetic example</w:t></w:r></w:p></w:body></w:document>`,
}

export async function docx(
  parts: Record<string, string> = coreParts,
  level = 6,
) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), {
    useWebWorkers: false,
    level,
  })
  for (const [path, data] of Object.entries(parts))
    await writer.add(path, new TextReader(data))
  return Buffer.from(await writer.close())
}

export const pdfFixture = {
  name: 'synthetic.pdf',
  mimeType: formats.pdf,
  buffer: syntheticPdf,
}
export async function docxFixture() {
  return { name: 'drop.docx', mimeType: formats.docx, buffer: await docx() }
}

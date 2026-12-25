import { extractDocxText } from './docxExtract'
import { extractPdfText } from './pdfExtract'
import { detectSections } from './sections'
import type { ResumeFormat } from './fileSelection'

// This worker handles one document. Ignore PDF.js internal channel traffic.
self.onmessage = async ({
  data,
}: MessageEvent<{ bytes: Uint8Array; format: ResumeFormat }>) => {
  if (!(data?.bytes instanceof Uint8Array)) return
  if (data.format !== 'pdf' && data.format !== 'docx') {
    self.postMessage({ ok: false, code: 'invalid' })
    return
  }
  try {
    const result =
      data.format === 'pdf'
        ? await extractPdfText(data.bytes)
        : await extractDocxText(data.bytes)
    self.postMessage(result.ok ? detectSections(result.value) : result)
  } catch {
    self.postMessage({ ok: false, code: 'invalid' })
  }
}

import type {
  ExportService,
  ExportSettings,
  ResumeDocument,
} from '@/types/workflow'
import { sanitizeFilename } from './templates'

/**
 * Lazy-loaded local export service implementing the existing `ExportService`
 * contract. Neither `pdf-lib` nor `docx` is loaded until the user
 * explicitly triggers a download.
 */
export const localExportService: ExportService = {
  async generate(
    document: ResumeDocument,
    settings: ExportSettings,
    signal: AbortSignal,
  ): Promise<Blob> {
    if (settings.format === 'PDF') {
      const { generatePdfBlob } = await import('./pdfExport')
      return generatePdfBlob(document, settings, signal)
    }
    const { generateDocxBlob } = await import('./docxExport')
    return generateDocxBlob(document, settings, signal)
  },
}

/**
 * Triggers a deliberate local browser download and immediately schedules
 * object URL revocation so resume data does not linger in memory.
 */
export function triggerLocalDownload(
  blob: Blob,
  rawFilename: string,
  format: ExportSettings['format'],
): string {
  const filename = sanitizeFilename(rawFilename, format)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener noreferrer'
  try {
    document.body.appendChild(link)
    link.click()
    return filename
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

import {
  extractionLimits,
  normalizeExtractedText,
  type ExtractionResult,
  type LocalText,
} from './extraction'

interface TextContentItem {
  str?: string
  hasEOL?: boolean
}

interface PdfPageLike {
  getTextContent(): Promise<{ items: TextContentItem[] }>
  cleanup(): void
}

interface PdfDocumentLike {
  numPages: number
  getPage(pageNumber: number): Promise<PdfPageLike>
}

interface PdfLoadingTaskLike {
  promise: Promise<PdfDocumentLike>
  destroy(): Promise<void>
}

interface PdfJsModuleLike {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument(params: Record<string, unknown>): PdfLoadingTaskLike
}

let cachedModule: Promise<PdfJsModuleLike> | null = null

async function loadPdfJs(): Promise<PdfJsModuleLike> {
  if (!cachedModule) {
    cachedModule = (async () => {
      const mod =
        (await import('pdfjs-dist/legacy/build/pdf.mjs')) as unknown as PdfJsModuleLike
      if (typeof self !== 'undefined' && typeof window === 'undefined') {
        const worker =
          (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')) as {
            default: string
          }
        // Load PDF.js into our disposable worker. No external CDN or nested worker.
        await import(/* @vite-ignore */ worker.default)
      }
      return mod
    })()
  }
  return cachedModule
}

function formatPageItems(items: TextContentItem[]): string {
  const parts: string[] = []
  for (const item of items) {
    if (typeof item.str !== 'string') continue
    if (item.str.length > 0) parts.push(item.str)
    if (item.hasEOL) parts.push('\n')
  }
  return parts.join('')
}

function isPasswordError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'PasswordException'
  )
}

/**
 * Extracts plain text locally from a PDF byte buffer using lazy-loaded
 * `pdfjs-dist`. Disables eval, font loading, external fetches, and verbose
 * console logging. Always destroys the loading task to free memory.
 */
export async function extractPdfText(
  bytes: Uint8Array,
  signal?: AbortSignal,
): Promise<ExtractionResult<LocalText>> {
  if (signal?.aborted) return { ok: false, code: 'cancelled' }
  if (bytes.byteLength === 0) return { ok: false, code: 'empty' }
  if (bytes.byteLength > extractionLimits.maxBytes) {
    return { ok: false, code: 'large' }
  }

  let loadingTask: PdfLoadingTaskLike | null = null

  try {
    const pdfjs = await loadPdfJs()
    if (signal?.aborted) return { ok: false, code: 'cancelled' }

    loadingTask = pdfjs.getDocument({
      // PDF.js can take ownership. Node fixtures may be pooled Buffers.
      data: bytes.constructor === Uint8Array ? bytes : new Uint8Array(bytes),
      disableFontFace: true,
      useSystemFonts: false,
      isEvalSupported: false,
      useWorkerFetch: false,
      disableRange: true,
      disableStream: true,
      disableAutoFetch: true,
      verbosity: 0,
    })

    const doc = await loadingTask.promise
    if (signal?.aborted) return { ok: false, code: 'cancelled' }
    if (doc.numPages === 0) return { ok: false, code: 'empty' }
    if (doc.numPages > extractionLimits.maxPages) {
      return { ok: false, code: 'large' }
    }

    const pages: string[] = []
    let totalChars = 0

    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
      if (signal?.aborted) return { ok: false, code: 'cancelled' }
      const page = await doc.getPage(pageNumber)
      try {
        const content = await page.getTextContent()
        const pageText = formatPageItems(content.items)
        totalChars += pageText.length
        if (totalChars > extractionLimits.maxChars) {
          return { ok: false, code: 'large' }
        }
        pages.push(pageText)
      } finally {
        page.cleanup()
      }
    }

    const text = normalizeExtractedText(pages.join('\n\n'))
    if (!text) return { ok: false, code: 'scanned' }

    const warnings: string[] = []
    if (doc.numPages > 2) {
      warnings.push(
        `This PDF has ${doc.numPages} pages. Review extracted order carefully.`,
      )
    }

    return { ok: true, value: { text, warnings, pageCount: doc.numPages } }
  } catch (error) {
    if (signal?.aborted) return { ok: false, code: 'cancelled' }
    if (isPasswordError(error)) return { ok: false, code: 'protected' }
    return { ok: false, code: 'invalid' }
  } finally {
    try {
      await loadingTask?.destroy()
    } catch {
      /* Swallow cleanup errors so no parser text leaks. */
    }
  }
}

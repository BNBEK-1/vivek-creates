import {
  assertPersonalResume,
  extractionLimits,
  type ExtractionResult,
  type StructuredResume,
} from './extraction'

import type { CheckedResume } from './validate'

async function readBoundedBytes(
  file: File,
  signal: AbortSignal,
  deadline: number,
): Promise<ExtractionResult<Uint8Array>> {
  if (signal.aborted) return { ok: false, code: 'cancelled' }
  if (file.size === 0) return { ok: false, code: 'empty' }
  if (file.size > extractionLimits.maxBytes) return { ok: false, code: 'large' }

  return new Promise((resolve) => {
    const reader = new FileReader()
    const timer = setTimeout(
      () => finish({ ok: false, code: 'timeout' }),
      deadline - performance.now(),
    )
    function finish(result: ExtractionResult<Uint8Array>) {
      dispose()
      resolve(result)
    }

    function onAbort() {
      finish({ ok: false, code: 'cancelled' })
    }

    function dispose() {
      clearTimeout(timer)
      reader.onload = null
      reader.onerror = null
      reader.onabort = null
      if (reader.readyState === FileReader.LOADING) reader.abort()
      signal.removeEventListener('abort', onAbort)
    }

    signal.addEventListener('abort', onAbort, { once: true })
    function failed() {
      finish({ ok: false, code: 'invalid' })
    }
    reader.onerror = failed
    reader.onabort = failed
    reader.onload = () => {
      const result = reader.result
      if (!(result instanceof ArrayBuffer) || result.byteLength !== file.size) {
        failed()
        return
      }
      finish({ ok: true, value: new Uint8Array(result) })
    }
    try {
      reader.readAsArrayBuffer(file)
    } catch {
      failed()
    }
  })
}

/**
 * High-level local extraction pipeline for validated personal resumes only.
 * Rejects bundled sample fixtures and returns typed results without throwing
 * document content.
 */
export async function extractResume(
  resume: CheckedResume,
  signal: AbortSignal,
): Promise<ExtractionResult<StructuredResume>> {
  const guard = assertPersonalResume(resume)
  if (!guard.ok) return guard

  const deadline = performance.now() + extractionLimits.timeoutMs
  const bytesResult = await readBoundedBytes(
    resume.file,
    signal,
    deadline,
  ).catch(() => ({ ok: false, code: 'browser' }) as const)
  if (!bytesResult.ok) return bytesResult

  if (signal.aborted) return { ok: false, code: 'cancelled' }
  const remaining = deadline - performance.now()
  if (remaining <= 0) return { ok: false, code: 'timeout' }
  return new Promise((resolve) => {
    let worker: Worker | undefined
    function stop(result: ExtractionResult<StructuredResume>) {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      if (worker) {
        worker.onmessage = null
        worker.onmessageerror = null
        worker.onerror = null
        worker.terminate()
      }
      resolve(result)
    }
    function cancel() {
      stop({ ok: false, code: 'cancelled' })
    }
    const timer = setTimeout(
      () => stop({ ok: false, code: 'timeout' }),
      remaining,
    )
    signal.addEventListener('abort', cancel, { once: true })
    try {
      worker = new Worker(new URL('./extraction.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.onmessage = ({ data }) => {
        if (performance.now() >= deadline) stop({ ok: false, code: 'timeout' })
        else if (typeof data?.ok === 'boolean') stop(data)
      }
      worker.onerror = (e) => {
        e.preventDefault()
        stop({ ok: false, code: 'browser' })
      }
      worker.onmessageerror = () => stop({ ok: false, code: 'browser' })
      const bytes = bytesResult.value
      worker.postMessage({ bytes, format: resume.format }, [bytes.buffer])
    } catch {
      stop({ ok: false, code: 'browser' })
    }
  })
}

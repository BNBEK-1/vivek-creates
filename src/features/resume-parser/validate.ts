import { formatOf, selectionError, type ResumeFormat } from './fileSelection'

export class CheckedResume {
  private constructor(
    readonly file: File,
    readonly format: ResumeFormat,
    readonly sample: boolean,
  ) {}

  static async check(
    file: File,
    signal: AbortSignal,
    sample = false,
  ): Promise<CheckedResume | string> {
    const issue = selectionError(file)
    const format = formatOf(file.name)
    if (issue || !format) return issue ?? 'Choose a PDF or DOCX file.'
    const error = await validateFile(file, format, signal)
    return error ?? new CheckedResume(file, format, sample)
  }
}

async function validateFile(
  file: File,
  format: ResumeFormat,
  signal: AbortSignal,
): Promise<string | null> {
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')

  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('./validation.worker.ts', import.meta.url),
      { type: 'module' },
    )
    const reader = new FileReader()
    const timeout = setTimeout(
      () => finish('Checking took too long. Choose a smaller or simpler file.'),
      6000,
    )
    function cancel() {
      dispose()
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    function dispose() {
      clearTimeout(timeout)
      reader.onload = null
      reader.onerror = null
      reader.onabort = null
      if (reader.readyState === FileReader.LOADING) reader.abort()
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      worker.terminate()
      signal.removeEventListener('abort', cancel)
    }
    function finish(error: string | null) {
      dispose()
      resolve(error)
    }
    signal.addEventListener('abort', cancel, { once: true })
    worker.onmessage = (event: MessageEvent<string | null>) =>
      finish(event.data)
    worker.onerror = (event) => {
      event.preventDefault()
      finish('Could not check this file. Try another resume.')
    }
    worker.onmessageerror = () =>
      finish('Could not read this selection. Choose the file again.')
    try {
      reader.onabort = () =>
        finish('File reading was interrupted. Select the file again.')
      reader.onerror = () => finish('Unable to open the file. Choose it again.')
      reader.onload = () => {
        const bytes = reader.result
        if (!(bytes instanceof ArrayBuffer) || bytes.byteLength !== file.size) {
          finish('Incomplete selection. Choose the file again.')
          return
        }
        try {
          worker.postMessage({ bytes, format }, [bytes])
        } catch {
          finish('Unable to inspect the selection. Try again.')
        }
      }
      reader.readAsArrayBuffer(file)
    } catch {
      finish('Unable to open the file. Choose it again.')
    }
  })
}

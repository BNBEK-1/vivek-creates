import type { ApplicationError } from '@/types/workflow'
const messages: Record<ApplicationError, string> = {
  invalid: 'Invalid file. Choose a PDF or DOCX.',
  large: 'File too large. Choose a file up to 5 MB.',
  protected: 'Password-protected PDF. Select an unlocked copy.',
  scanned: 'Scanned PDF. Choose a searchable document.',
  empty: 'Empty resume. Choose a document with text.',
  browser: 'Unsupported browser. Try an updated browser.',
  acceleration: 'AI acceleration unavailable. Continue manually.',
  research: 'Research unavailable. Use the supplied job description.',
  network: 'Network failure. Check your connection and retry.',
  timeout: 'Local processing took too long. Try a smaller document.',
  cancelled: 'Processing cancelled. You can retry this example.',
  results: 'No results yet. Return to analysis.',
  export: 'Export failed. Review your settings before retrying.',
  expired:
    'This step needs an active sample session. Refresh clears local data. Choose Try a sample resume to start again.',
}
export function Recovery({
  code,
  onRecover,
  label,
}: {
  code: ApplicationError
  onRecover: () => void
  label: string
}) {
  return (
    <div className="shell py-4" role="alert">
      {messages[code]}{' '}
      <button className="button button-link" onClick={onRecover}>
        {label}
      </button>
    </div>
  )
}

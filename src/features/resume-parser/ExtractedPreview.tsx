import { historyReducer, initial } from '@/store/draft'
import { useLocation, useNavigate } from 'react-router'
import { analyze, type PersonalReport } from '../resume-analysis/engine'
import { lazy, Suspense, useReducer, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/controls'
import { extractResume } from './extract'
import { extractionErrorMessages, type StructuredResume } from './extraction'
import type { CheckedResume } from './validate'
import type { ApplicationError } from '@/types/workflow'

import { Comparison } from '../resume-analysis/Comparison'
interface Props {
  source: PersonalReport['source']
  onReport: (next: PersonalReport | null) => void
  company: string
  jobTitle: string
  description: string
  resume: CheckedResume
}

type State =
  | { status: 'idle' }
  | { status: 'extracting' }
  | { status: 'done'; data: StructuredResume }
  | { status: 'error'; code: ApplicationError }

/**
 * Explicit, opt-in local text extraction preview for validated personal
 * resumes. Extracted text stays in volatile React state and renders strictly
 * as plain text.
 */
export function ExtractedPreview({
  source,
  resume,
  description,
  onReport,
  company,
  jobTitle,
}: Props) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const controller = useRef<AbortController | null>(null)

  useEffect(() => {
    const onPageHide = () => {
      controller.current?.abort()
      controller.current = null
      setState({ status: 'idle' })
    }
    window.addEventListener('pagehide', onPageHide)
    return () => {
      controller.current?.abort()
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [resume])

  async function runExtraction() {
    controller.current?.abort()
    onReport(null)
    const task = new AbortController()
    controller.current = task
    setState({ status: 'extracting' })

    const result = await extractResume(resume, task.signal).catch(
      () => ({ ok: false, code: 'browser' }) as const,
    )
    if (task.signal.aborted) return
    controller.current = null

    if (result.ok) {
      setState({ status: 'done', data: result.value })
    } else {
      setState({ status: 'error', code: result.code })
    }
  }

  function cancelExtraction() {
    controller.current?.abort()
    controller.current = null
    setState({ status: 'error', code: 'cancelled' })
  }

  return (
    <div
      role="region"
      className="mt-4 space-y-3 [overflow-wrap:anywhere]"
      aria-label="Local text extraction"
    >
      {state.status === 'idle' && (
        <>
          <p className="text-center text-sm">
            For personal resumes, extraction and keyword checks run on this
            device.
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void runExtraction()}
          >
            Extract text locally
          </Button>
        </>
      )}

      {state.status === 'extracting' && (
        <div className="space-y-2">
          <p role="status" className="text-sm text-center">
            Extracting text locally…
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={cancelExtraction}
          >
            Cancel extraction
          </Button>
        </div>
      )}

      {state.status === 'error' && (
        <div className="space-y-2">
          <p role="alert" className="validation-error text-center">
            {extractionErrorMessages[state.code] ??
              'Could not extract text from this file.'}
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void runExtraction()}
          >
            Retry extraction
          </Button>
        </div>
      )}

      {state.status === 'done' && !resume.sample && (
        <Review
          data={state.data}
          clear={() => setState({ status: 'idle' })}
          {...{ source, company, jobTitle, description, onReport }}
        />
      )}
    </div>
  )
}

const Editor = lazy(async () => ({
  default: (await import('../optimization/PersonalEditor')).PersonalEditor,
}))
interface ReviewProps extends Omit<Props, 'resume'> {
  data: StructuredResume
  clear: () => void
}
function Review({
  data,
  description,
  onReport,
  company,
  jobTitle,
  source,
  clear,
}: ReviewProps) {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const editing = hash === '#personal-editor'
  function open(next: boolean) {
    navigate(next ? '/#personal-editor' : '/#workspace')
  }
  const [history, dispatch] = useReducer(historyReducer, data.document, initial)
  const current = history.present.doc
  const updated =
    current === data.document
      ? data
      : { document: current, warnings: data.warnings, evidence: [] }
  return (
    <div className="card space-y-3 p-4 min-w-0 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm font-semibold">
          Extracted {data.document.sections.length} section
          {data.document.sections.length === 1 ? '' : 's'} locally. In memory
          only.
        </p>
        <Button
          variant="link"
          onClick={() => {
            onReport(null)

            clear()
          }}
        >
          Clear extracted text
        </Button>
      </div>

      {data.warnings.length > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {data.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <div className="space-y-2">
        {data.document.sections.map((section, idx) => (
          <details key={`${section.title}-${idx}`} open={idx < 2}>
            <summary className="cursor-pointer text-sm font-semibold">
              {section.title} ({section.entries.length})
            </summary>
            <ul className="mt-1 space-y-1 pl-4 text-xs">
              {section.entries.map((entry, entryIdx) => (
                <li key={entryIdx} className="[overflow-wrap:anywhere]">
                  {entry}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <div
        id="personal-editor"
        tabIndex={-1}
        data-private-draft=""
        className="space-y-3"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement)
            e.preventDefault()
        }}
      >
        {editing ? (
          <Suspense fallback={<p role="status">Opening editor…</p>}>
            <Editor
              originalDocument={data.document}
              warnings={data.warnings}
              history={history}
              dispatch={(action) => {
                onReport(null)
                dispatch(action)
              }}
              target={{ jobTitle, description }}
              onClose={() => open(false)}
            />
          </Suspense>
        ) : (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => open(true)}
          >
            Open Personal Editor
          </Button>
        )}
        {current !== data.document && (
          <p className="text-sm">
            Results use your current draft. The extraction above shows the
            original.
          </p>
        )}
      </div>
      <Button
        className="w-full"
        onClick={() => {
          const report = analyze(updated, description)
          onReport({ ...report, company, jobTitle, source })
          navigate('/results')
        }}
      >
        {description.trim() ? 'View match results' : 'View resume health'} →
      </Button>
      <Comparison doc={updated.document} description={description} />
    </div>
  )
}

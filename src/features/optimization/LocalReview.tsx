import { useState, useRef, useEffect } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/controls'
import {
  detectWebGpuCapability,
  LOCAL_AI_MODELS,
  type WebGpuCapability,
} from './localAi'
import type { OptimizationSuggestion } from './suggestions'
import { packName, type ModelEvent } from './modelContract'
import { validateFactualPreservation } from './suggestions'
import type { ResumeDocument } from '@/types/workflow'

interface Props {
  doc: ResumeDocument
  options: OptimizationSuggestion[]
  role: string
  onAccept: (item: OptimizationSuggestion) => void
  onReject: (id: string) => void
}
const choice = z.strictObject({ choice: z.number().int().min(0).max(8) })
// The model selects an ID. Only the displayed, bounded local edit may be applied.
function reviewChoice(
  raw: string,
  options: OptimizationSuggestion[],
  doc: ResumeDocument,
) {
  if (raw.length > 128) return null
  try {
    const result = choice.safeParse(JSON.parse(raw))
    if (!result.success) return null
    const candidate = options[result.data.choice - 1]
    if (
      !candidate?.applicable ||
      candidate.source !== 'rule-based' ||
      doc.sections[candidate.sectionIndex]?.entries[
        candidate.entryIndex
      ]?.trim() !== candidate.before ||
      !validateFactualPreservation(candidate.before, candidate.after).ok
    )
      return null
    return candidate
  } catch {
    return null
  }
}
export function LocalReview({ doc, options, role, onAccept, onReject }: Props) {
  const [gpu, setGpu] = useState<WebGpuCapability | null>(null)
  const [consent, agree] = useState(false)
  const [message, show] = useState('Checking device compatibility…')
  const [status, setStatus] = useState<
    'offline' | 'loading' | 'ready' | 'running' | 'clearing'
  >('offline')
  const [progress, update] = useState(0)
  const [candidate, select] = useState<OptimizationSuggestion | null>(null)
  const task = useRef<Worker | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<OptimizationSuggestion[]>([])
  const permitted = options
    .filter(
      (x) =>
        x.applicable &&
        x.before.length <= 220 &&
        x.after.length <= 220 &&
        x.before !== x.after,
    )
    .slice(0, 3)
  const recommendation =
    candidate &&
    permitted.find(
      (x) =>
        x.id === candidate.id &&
        x.before === candidate.before &&
        x.after === candidate.after,
    )
  function release() {
    clearTimeout(timer.current)
    task.current?.terminate()
    task.current = null
    pending.current = []
  }
  useEffect(() => {
    let alive = true
    void detectWebGpuCapability().then((v) => {
      if (alive) {
        setGpu(v)
        show(v.reason)
      }
    })
    function stop() {
      release()
      agree(false)
      setStatus('offline')
      select(null)
      show('Stopped. Rule-based suggestions remain available.')
    }
    window.addEventListener('pagehide', stop)
    return () => {
      alive = false
      release()
      window.removeEventListener('pagehide', stop)
    }
  }, [])
  function finish(note: string) {
    release()
    show(note)
    select(null)
    agree(false)
    setStatus('offline')
  }
  function fail() {
    finish(
      'Local AI unavailable. Check WebGPU, model pack and memory. Rule-based suggestions are still available.',
    )
  }
  function run(kind: 'load' | 'suggest' | 'clear') {
    if (!consent || !gpu?.adapterAvailable) return
    select(null)
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => finish('Device operation timed out. Continue in standard mode.'),
      kind === 'load' ? 180000 : 60000,
    )
    try {
      if (!task.current)
        task.current = new Worker(
          new URL('./model.worker.ts', import.meta.url),
          {
            type: 'module',
            credentials: 'omit',
          },
        )
      const worker = task.current
      worker.onerror = (e) => {
        e.preventDefault()
        if (task.current === worker) fail()
      }
      worker.onmessageerror = () => {
        if (task.current === worker) fail()
      }
      worker.onmessage = (e: MessageEvent<ModelEvent>) => {
        if (task.current !== worker) return
        const result = e.data
        if (result.kind === 'progress') {
          if (Number.isFinite(result.fraction))
            update(Math.max(0, Math.min(1, result.fraction)))
          return
        }
        clearTimeout(timer.current)
        switch (result.kind) {
          case 'ready':
            setStatus('ready')
            show('Model loaded. No draft sent to this worker yet.')
            return
          case 'cleared':
            finish('Local model cache cleared. The host pack stays on disk.')
            return
          case 'generated': {
            const selected = reviewChoice(result.answer, pending.current, doc)
            pending.current = []
            select(selected)
            setStatus('ready')
            show(
              selected
                ? 'Local model recommendation. Verify every detail.'
                : 'No safe recommendation. Continue with the rules below.',
            )
            return
          }
          default:
            fail()
        }
      }
      if (kind === 'suggest') {
        if (!permitted.length || status !== 'ready') return
        pending.current = permitted
        const messages = JSON.stringify({
          target: role.slice(0, 100),
          options: permitted.map((item, i) => ({
            choice: i + 1,
            before: item.before,
            after: item.after,
          })),
        })
        setStatus('running')
        show('Reviewing the displayed entries on your device…')
        worker.postMessage({
          kind,
          input: { messages, choices: permitted.length },
        })
      } else {
        update(0)
        setStatus(kind === 'clear' ? 'clearing' : 'loading')
        show(
          kind === 'clear'
            ? 'Clearing public model assets…'
            : 'Loading local pack…',
        )
        worker.postMessage({ kind })
      }
    } catch {
      fail()
    }
  }
  const busy = status !== 'offline'
  return (
    <section aria-label="Device AI" className="space-y-3 border-t pt-3 text-sm">
      <p>
        <strong>SmolLM2 360M Instruct · Apache-2.0</strong> · Approx. 214 MB
        from this computer. WebGPU with shader-f16 required. Allow at least 1 GB
        of free GPU memory. Your browser may cache model files.
      </p>
      <p role="status">{message}</p>
      {status === 'loading' && (
        <progress aria-label="Loading model" value={progress} max={1} />
      )}
      <p>
        Requires a separately installed local pack. No cloud fallback. Standard
        deterministic suggestions remain fully available.
      </p>
      <label className="flex gap-2 items-start">
        <input
          className="size-5"
          type="checkbox"
          checked={consent}
          disabled={busy || !gpu?.adapterAvailable}
          onChange={(e) => agree(e.target.checked)}
        />{' '}
        I agree to load the local model and allow public model files in the
        browser cache.
      </label>
      <div className="flex flex-wrap gap-2">
        {!busy && (
          <Button
            variant="outline"
            disabled={!consent || !gpu?.adapterAvailable}
            onClick={() => run('load')}
          >
            Load local model
          </Button>
        )}
        {status === 'ready' && (
          <Button disabled={!permitted.length} onClick={() => run('suggest')}>
            Ask model to review these edits
          </Button>
        )}
        {busy && (
          <Button
            variant="outline"
            onClick={() => finish('Stopped. Standard mode is available.')}
          >
            Cancel and release model
          </Button>
        )}
        {(status === 'ready' || status === 'offline') && (
          <Button
            variant="link"
            disabled={!consent}
            onClick={() => run('clear')}
          >
            Clear model cache
          </Button>
        )}
      </div>
      {status === 'ready' && !recommendation && (
        <div>
          <p>
            Only your role and these proposed edits will be reviewed locally.
            Missing terms are never inserted.
          </p>
          {permitted.length ? (
            permitted.map((t) => (
              <p key={t.id}>
                {t.before} → {t.after}
              </p>
            ))
          ) : (
            <p>No eligible edits to review.</p>
          )}
        </div>
      )}
      {recommendation && (
        <div className="space-y-2">
          <p>Original · {recommendation.before}</p>
          <p>Proposed · {recommendation.after}</p>
          <p>{recommendation.reason}</p>
          <Button
            onClick={() => {
              onAccept(recommendation)
              select(null)
            }}
          >
            Accept reviewed change
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              onReject(recommendation.id)
              select(null)
            }}
          >
            Reject change
          </Button>
        </div>
      )}
      <details>
        <summary>Model compatibility</summary>
        <p>
          {packName} is the only enabled model. Other catalog profiles have no
          approved package.
        </p>
        {LOCAL_AI_MODELS.slice(1).map((m) => (
          <p key={m.id}>{m.label} · Disabled</p>
        ))}
      </details>
    </section>
  )
}

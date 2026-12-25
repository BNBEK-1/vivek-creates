import { useEffect, useReducer, useRef, useState, type RefObject } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/controls'
import { Recovery } from '@/components/ui/Recovery'
import {
  original,
  demonstrate,
  stages,
  score,
  keywords,
  research,
} from '@/features/resume-analysis/example'
import { initial, historyReducer } from '@/store/draft'
import type { AnalysisProgress, ExportSettings } from '@/types/workflow'
import { Studio } from '@/features/optimization/Studio'

const defaults: ExportSettings = {
  template: 'Classic',
  size: 11,
  margin: 18,
  filename: 'Mira-Shah',
  format: 'PDF',
}

export function Workflow({
  active,
  restart,
  dirtyRef,
}: {
  active: boolean
  restart: () => void
  dirtyRef: RefObject<boolean>
}) {
  const { pathname, state } = useLocation()
  const page = pathname.slice(1)
  const [progress, set] = useState<AnalysisProgress>({
    state: 'pending',
    done: 0,
  })
  const controller = useRef<AbortController | null>(null)
  const [history, dispatch] = useReducer(historyReducer, original, initial)
  const [settings, configure] = useState(defaults)
  const [reviewed, review] = useState(false)
  const complete = progress.state === 'completed'
  const changed =
    history.present.doc !== original ||
    Object.keys(history.present.review).length > 0 ||
    settings !== defaults
  useEffect(() => {
    dirtyRef.current = changed
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    if (changed) window.addEventListener('beforeunload', warn)
    return () => {
      dirtyRef.current = false
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirtyRef, changed])
  useEffect(() => () => controller.current?.abort(), [])
  async function run() {
    controller.current?.abort()
    const task = new AbortController()
    controller.current = task
    set({ state: 'in progress', done: 0 })
    try {
      await demonstrate(task.signal, (done) =>
        set({ state: 'in progress', done }),
      )
      if (!task.signal.aborted) set({ state: 'completed', done: stages.length })
    } catch {
      if (!task.signal.aborted) set({ state: 'failed', done: 0 })
    }
  }
  if (!active) return null
  if (!complete && page !== 'analysis')
    return <Navigate replace to="/analysis" state={{ missing: true }} />
  if (page === 'export' && !reviewed)
    return <Navigate replace to="/editor" state={{ missing: true }} />
  return (
    <>
      <Link
        tabIndex={0}
        className="button button-link back"
        to={
          {
            analysis: '/',
            results: '/analysis',
            editor: '/results',
            export: '/editor',
          }[page] ?? '/'
        }
      >
        ←{' '}
        {
          {
            analysis: 'Home',
            results: 'Analysis',
            editor: 'Results',
            export: 'Editor',
          }[page]
        }
      </Link>
      <div className="row">
        <div>
          <h1>
            {
              {
                analysis: 'Analyzing your resume',
                results: 'Your role match',
                editor: 'Review changes',
                export: 'Export resume',
              }[page]
            }
          </h1>
          <p>
            Mira Shah / Data Analyst at Northstar · Sample Mode — Illustrative
            Results
          </p>
        </div>
        <Button
          variant="link"
          onClick={() => {
            if (window.confirm('Start over and clear this session?')) restart()
          }}
        >
          Start over
        </Button>
      </div>
      {state?.missing && (
        <p role="status">Complete this step before continuing.</p>
      )}
      {page === 'analysis' ? (
        <section className="card analysis">
          <h2>Checking the role</h2>
          <Progress progress={progress} />
          {progress.state === 'cancelled' ? (
            <Recovery code="cancelled" onRecover={run} label="Retry" />
          ) : progress.state === 'failed' ? (
            <Recovery code="network" onRecover={run} label="Retry" />
          ) : complete ? (
            <Link tabIndex={0} className="button button-primary" to="/results">
              View sample results →
            </Link>
          ) : progress.state === 'pending' ? (
            <Button onClick={run}>Start walkthrough</Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                controller.current?.abort()
                set({ ...progress, state: 'cancelled' })
              }}
            >
              Cancel
            </Button>
          )}
        </section>
      ) : page === 'results' ? (
        <Results />
      ) : (
        <Studio
          key={page}
          exporting={page === 'export'}
          history={history}
          dispatch={dispatch}
          settings={settings}
          configure={configure}
          proceed={() => review(true)}
        />
      )}
    </>
  )
}

function Progress({ progress: p }: { progress: AnalysisProgress }) {
  return (
    <>
      <span className="sr-only" role="status">
        {p.done} of 5 · {p.state}
      </span>
      <progress value={p.done} max={5} aria-label="Sample stages" />
      <ol>
        {stages.map((name, i) => (
          <li
            key={name}
            className={
              i < p.done
                ? 'done'
                : i === p.done && p.state === 'in progress'
                  ? 'current'
                  : ''
            }
          >
            <span aria-hidden="true">
              {i < p.done
                ? '✓'
                : i === p.done && p.state === 'in progress'
                  ? '●'
                  : '○'}
            </span>{' '}
            {name}
          </li>
        ))}
      </ol>
    </>
  )
}
function Results() {
  const rows = [
    ['Keywords', '24 / 30', 'Use the language of the role brief.'],
    [
      'Skills',
      '16 / 20',
      'Python and SQL are supported by the sample projects.',
    ],
    ['Project relevance', '15 / 20', score.breakdown['Experience relevance']],
    ['Formatting', '13 / 15', score.breakdown.Formatting],
    ['Achievements', '4 / 10', score.breakdown['Achievement quality']],
    ['Readability', '4 / 5', score.breakdown.Readability],
  ]
  return (
    <>
      <div className="split results">
        <section className="card">
          <h2>Estimated match</h2>
          <div className="score">
            {score.original} → {score.proposed}
          </div>
          <p>Out of 100 · Illustrative scores</p>Original vs. proposed edits
          <div className="metrics">
            {rows.map(([name, n, copy]) => (
              <details key={name}>
                <summary>
                  {name}
                  <b>{n}</b>
                </summary>
                <p>{copy}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="card recommendations">
          <h2>What to improve</h2>
          <h3>Relevant skills</h3>
          <p>
            {keywords
              .filter((k) => k.matched)
              .map((k) => k.term)
              .join(', ')}{' '}
            appear in the sample.
          </p>
          <h3>Missing requirement</h3>
          <p>
            {keywords.find((k) => !k.matched)?.term} is preferred in this
            example. Add it only if you have used it.
          </p>
          <h3>Formatting</h3>
          <p>
            Keep project titles above their descriptions. Use a single column
            and shorten the summary.
          </p>
          <h3>Research sources</h3>
          <p>
            {research.sources[0]?.title} · {research.date}. No external listing
            verified.
          </p>
          <h3>How scoring works</h3>
          <p>
            Six weighted categories illustrate the proposed match. These fixed
            examples do not predict a shortlist or change as you edit.
          </p>
          <Link
            tabIndex={0}
            className="button button-primary w-full"
            to="/editor"
          >
            Review Optimized Resume →
          </Link>
        </section>
      </div>
      <div className="actions">
        <Link tabIndex={0} className="button button-outline" to="/#workspace">
          Edit Target Role
        </Link>
        <Link tabIndex={0} className="button button-link" to="/analysis">
          Back to Analysis
        </Link>
      </div>
    </>
  )
}

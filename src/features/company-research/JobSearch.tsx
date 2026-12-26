import { useEffect, useRef, useState } from 'react'
import { Button, Input, Select, Textarea } from '@/components/ui/controls'
import { directory, resolve } from './directory'
import {
  requestSchema,
  type Job,
  type Research,
  type Attribution,
} from './contract'
import { experience, findJobs } from './client'
import './research.css'

export type Selection = { description: string; source: Attribution }
type Props = {
  company: string
  role: string
  manual: string
  selection: Selection | null
  onChoose: (job: Selection | null) => void
  onCompany: (value: string) => void
  onManual: () => void
  onHealth: () => void
}
const fallback = 'Paste a description or continue with resume health.'
export function JobSearch({
  company,
  role,
  manual,
  selection,
  onChoose,
  onCompany,
  onManual,
  onHealth,
}: Props) {
  const [open, setOpen] = useState(false)
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<Research | null>(null)
  const [place, setPlace] = useState('')
  const [level, setLevel] = useState('')
  const [draft, select] = useState<Job | null>(null)
  const [content, setContent] = useState('')
  const task = useRef<AbortController | null>(null)
  // Retain only public responses in the mounted lookup. Changing the target remounts it.
  const recent = useRef<{ value: Research; expires: number } | null>(null)
  const companyInfo = resolve(company)
  const target = typeof companyInfo === 'string' ? null : companyInfo
  const title = role.trim()
  const valid =
    target &&
    requestSchema.safeParse({ company: target.name, role: title }).success
  const visible =
    data?.jobs.filter(
      (job) =>
        (!level || experience(job.title) === level) &&
        job.location.toLowerCase().includes(place.trim().toLowerCase()),
    ) ?? []
  useEffect(
    () => () => {
      task.current?.abort()
    },
    [],
  )
  function cancel() {
    task.current?.abort()
    task.current = null
    setLoading(false)
  }
  async function search() {
    if (!target || !valid || !consent || task.current) return
    setError('')
    if (recent.current && recent.current.expires > Date.now()) {
      setData(recent.current.value)
      return
    }
    const controller = new AbortController()
    task.current = controller
    setLoading(true)
    const timeout = setTimeout(() => controller.abort(), 21000)
    try {
      const value = await findJobs(target, title, controller.signal)
      controller.signal.throwIfAborted()
      recent.current = { value, expires: Date.now() + 120000 }
      setData(value)
    } catch (e) {
      if (task.current === controller)
        setError(
          controller.signal.aborted
            ? 'Lookup timed out.'
            : e instanceof Error &&
                /^The (job board|research service|provider)|^Too many lookups/.test(
                  e.message,
                )
              ? e.message
              : 'Connection failed. Check your network.',
        )
    } finally {
      clearTimeout(timeout)
      if (task.current === controller) {
        task.current = null
        setLoading(false)
      }
    }
  }
  function choose(job: Job) {
    select(job)
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLTextAreaElement>('.job-review textarea')
        ?.focus(),
    )
    setContent(job.description)
  }
  return (
    <div className="lookup">
      <Button
        variant="link"
        aria-expanded={open}
        aria-controls="job-lookup"
        onClick={() => {
          cancel()
          setConsent(false)
          setOpen(!open)
          if (!open && recent.current && recent.current.expires <= Date.now()) {
            setData(null)
            select(null)
            setContent('')
          }
        }}
      >
        {open ? 'Close job search' : 'Find matching jobs'}
      </Button>
      {selection && (
        <div className="selected-post">
          <strong>{selection.source.title}</strong>
          <p>
            Confirmed · Greenhouse
            {selection.source.edited ? ' · Edited locally' : ''}
          </p>
          <Button
            variant="link"
            onClick={() => {
              setOpen(true)
              if (recent.current && recent.current.expires <= Date.now()) {
                setData(null)
                setConsent(false)
              }
              select(null)
            }}
          >
            Change selected job
          </Button>
          <Button
            variant="link"
            onClick={() => {
              onChoose(null)
              select(null)
            }}
          >
            Remove selected job
          </Button>
        </div>
      )}
      {open && (
        <div
          id="job-lookup"
          role="region"
          aria-label="Public job search"
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              event.target instanceof HTMLInputElement
            )
              event.preventDefault()
          }}
          onChange={(e) => e.stopPropagation()}
        >
          <p>Supported companies</p>
          <div className="options">
            {directory.map((c) => (
              <Button
                key={c.id}
                variant="link"
                onClick={() => onCompany(c.name)}
              >
                {c.name}
              </Button>
            ))}
          </div>
          {!target ? (
            <p role="status">
              {companyInfo === 'ambiguous'
                ? 'Choose one company.'
                : company.trim()
                  ? 'This company is not supported.'
                  : 'Choose a company to search.'}{' '}
              {fallback}
            </p>
          ) : !valid ? (
            <p role="status">
              Enter a supported role such as Software Engineer, ML Intern or
              Data Analyst. Leave out names, contact details and locations.
            </p>
          ) : (
            <>
              {!data && (
                <>
                  <p>
                    Only company and role go to our research service. It
                    requests public jobs from Greenhouse by board and job ID.
                    Your resume, description, location and level stay here.
                  </p>
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={consent}
                      disabled={loading}
                      onChange={(e) => setConsent(e.target.checked)}
                    />{' '}
                    I agree to send {target.name} and {title} for this lookup.
                  </label>
                  {loading ? (
                    <>
                      <p role="status">Checking public jobs…</p>
                      <Button variant="outline" onClick={cancel}>
                        Cancel research
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      disabled={!consent}
                      onClick={() => void search()}
                    >
                      {error ? 'Retry' : 'Search Greenhouse'}
                    </Button>
                  )}
                  {error && (
                    <p role="alert">
                      {error} {fallback}
                    </p>
                  )}
                </>
              )}
              {data && (
                <>
                  <p role="status">
                    Greenhouse · Last checked{' '}
                    {new Date(data.checked).toLocaleString()} ·{' '}
                    <a
                      href={target.careers}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Careers ↗
                    </a>
                  </p>
                  {data.status !== 'available' && (
                    <p>
                      {data.status === 'empty'
                        ? 'No published openings.'
                        : data.status === 'incomplete'
                          ? 'Some descriptions are unavailable or over 15,000 characters.'
                          : 'No matching roles found.'}{' '}
                      {fallback}
                    </p>
                  )}
                  {data.jobs.length > 0 && (
                    <>
                      <p>Filter these suggestions on this device</p>
                      <div className="filters">
                        <Input
                          aria-label="Filter by location"
                          placeholder="Filter location"
                          value={place}
                          onChange={(e) => setPlace(e.target.value)}
                        />
                        <Select
                          aria-label="Filter by experience"
                          value={level}
                          onChange={(e) => setLevel(e.target.value)}
                        >
                          <option value="">All levels</option>
                          {[
                            'Internship',
                            'Entry level',
                            'Senior',
                            'Unspecified',
                          ].map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </Select>
                      </div>
                      {!visible.length && (
                        <p>
                          No results for these filters. Try another location or
                          level.
                        </p>
                      )}
                      {visible.map((job) => (
                        <article key={job.source}>
                          <h3>{job.title}</h3>
                          <p>
                            {data.company} ·{' '}
                            {job.location || 'Location unspecified'} · {job.why}
                          </p>
                          <p>
                            {(
                              job.sections.find((x) =>
                                /required|qualification/i.test(x.label),
                              )?.text ?? job.description
                            ).slice(0, 220)}
                            …
                          </p>
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Official listing ↗
                          </a>{' '}
                          ·{' '}
                          <a
                            href={job.source}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Greenhouse source ↗
                          </a>
                          <details>
                            <summary>Preview full description</summary>
                            {job.sections.map((s) => (
                              <p key={s.label}>
                                <strong>{s.label}</strong> {s.text}
                              </p>
                            ))}
                            <p className="copy">{job.description}</p>
                          </details>
                          <Button variant="outline" onClick={() => choose(job)}>
                            Select this job
                          </Button>
                        </article>
                      ))}
                    </>
                  )}
                  {draft && (
                    <div className="job-review">
                      <h3>Review {draft.title}</h3>
                      <p>
                        Read the full posting below. You may edit this local
                        copy.{' '}
                        {manual.trim()
                          ? 'Your original description stays in the field above. Choose which one to use.'
                          : ''}
                      </p>
                      <Textarea
                        aria-label="Researched job description"
                        spellCheck={false}
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                      />
                      <p>{content.length} / 15,000</p>
                      <Button
                        disabled={!content.trim() || content.length > 15000}
                        onClick={() => {
                          const { title, url, source } = draft
                          onChoose({
                            description: content,
                            source: {
                              title,
                              url,
                              source,
                              checked: data.checked,
                              provider: data.provider,
                              edited: content !== draft.description,
                            },
                          })
                          setOpen(false)
                          select(null)
                          setConsent(false)
                        }}
                      >
                        Confirm researched description
                      </Button>
                    </div>
                  )}
                  <Button
                    variant="link"
                    onClick={() => {
                      recent.current = null
                      setData(null)
                      select(null)
                      setConsent(false)
                    }}
                  >
                    Refresh listings
                  </Button>
                </>
              )}
            </>
          )}
          <div className="options">
            <Button
              variant="link"
              onClick={() => {
                cancel()
                setOpen(false)
                setConsent(false)
                onManual()
              }}
            >
              {manual.trim()
                ? 'Use original description'
                : 'Enter description manually'}
            </Button>
            <Button
              variant="link"
              onClick={() => {
                cancel()
                setOpen(false)
                setConsent(false)
                onHealth()
              }}
            >
              Use resume health only
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

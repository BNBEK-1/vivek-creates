import { useState, useRef, useLayoutEffect, type Dispatch } from 'react'
import { Link } from 'react-router'
import { Input, Textarea, Button, Select } from '@/components/ui/controls'
import { original, suggestions } from '@/features/resume-analysis/example'
import type { History, Draft, historyReducer } from '@/store/draft'
import type { ExportSettings, ResumeDocument } from '@/types/workflow'
interface Props {
  history: History
  dispatch: Dispatch<Parameters<typeof historyReducer>[1]>
  settings: ExportSettings
  configure: Dispatch<ExportSettings>
  exporting: boolean
  proceed: () => void
}
export function Studio({
  history: h,
  dispatch,
  settings,
  configure,
  exporting,
  proceed,
}: Props) {
  const [source, showOriginal] = useState(false)
  const [mobile, toggle] = useState(false)
  const { doc, review } = h.present
  const matches = suggestions.map(
    (s) =>
      doc.sections
        .find((a) => a.title === s.section)
        ?.entries.indexOf(s.before) ?? -1,
  )
  const nextSuggestion = matches.findIndex(
    (match, i) => match >= 0 && !review[i],
  )
  function change(edit: (draft: Draft) => void) {
    const copy: Draft = {
      review: { ...h.present.review },
      doc: {
        sections: h.present.doc.sections.map((part) => ({
          ...part,
          entries: [...part.entries],
        })),
      },
    }
    edit(copy)
    dispatch(copy)
    showOriginal(false)
  }
  return (
    <>
      <Button
        className="mobile-switch"
        aria-expanded={!mobile}
        aria-controls="studio-settings"
        variant="outline"
        onClick={() => {
          toggle(!mobile)
          requestAnimationFrame(() =>
            document
              .querySelector<HTMLElement>(
                mobile
                  ? '#studio-settings button:not(:disabled)'
                  : '.preview button',
              )
              ?.focus(),
          )
        }}
      >
        {mobile
          ? exporting
            ? 'Show settings'
            : 'Show editor'
          : 'Show preview'}
      </Button>
      <div className={'split studio ' + (mobile ? 'viewing' : 'editing')}>
        {exporting ? (
          <Settings value={settings} update={configure} />
        ) : (
          <section id="studio-settings" className="card edits">
            <h2>Suggested change</h2>
            {!exporting && (
              <div className="actions tools">
                <Button
                  variant="link"
                  disabled={!h.past.length}
                  onClick={() => dispatch('undo')}
                >
                  Undo
                </Button>
                <Button
                  variant="link"
                  disabled={!h.future.length}
                  onClick={() => dispatch('redo')}
                >
                  Redo
                </Button>
                <Button
                  variant="link"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Reset all changes to the original sample?',
                      )
                    ) {
                      dispatch({ doc: original, review: {} })
                      showOriginal(false)
                    }
                  }}
                >
                  Reset changes
                </Button>
              </div>
            )}
            {suggestions.map((s, i) => {
              const index = matches[i] ?? -1
              if (!review[i] && index >= 0 && i !== nextSuggestion) return null
              return (
                <div className="suggest" key={s.section}>
                  <strong>{s.section}</strong>
                  {review[i] ? (
                    <p role="status">{review[i]}</p>
                  ) : index < 0 ? (
                    <p>Source changed. Existing edits kept.</p>
                  ) : (
                    <>
                      <p>{s.before}</p>
                      <div className="proposed">{s.after}</div>
                      <p>Check that this wording reflects your work.</p>
                      <div className="actions">
                        <Button
                          onClick={() =>
                            change((d) => {
                              const part = d.doc.sections.find(
                                (a) => a.title === s.section,
                              )
                              if (part) part.entries[index] = s.after
                              d.review[i] = 'Accepted'
                            })
                          }
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() =>
                            change((d) => {
                              d.review[i] = 'Rejected'
                            })
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )
            })}

            {doc.sections.map(({ title, entries }, i) => {
              function move(by: number) {
                change(({ doc: { sections } }) => {
                  const [part] = sections.splice(i, 1)
                  if (part) sections.splice(i + by, 0, part)
                })
              }
              return (
                <details key={title}>
                  <summary>{title}</summary>
                  <div className="actions">
                    {[-1, 1].map((by) => (
                      <Button
                        key={by}
                        variant="link"
                        aria-label={
                          'Move ' + title + (by < 0 ? ' up' : ' down')
                        }
                        disabled={!doc.sections[i + by]}
                        onClick={() => move(by)}
                      >
                        {by < 0 ? '↑ Up' : '↓ Down'}
                      </Button>
                    ))}
                  </div>
                  {entries.map((text, j) => (
                    <div key={j}>
                      <Textarea
                        value={text}
                        autoComplete="off"
                        spellCheck={false}
                        aria-label={title + ' ' + (j + 1)}
                        rows={Math.min(8, Math.ceil(text.length / 45) + 1)}
                        onChange={(e) =>
                          change((d) => {
                            const section = d.doc.sections[i]
                            if (section) section.entries[j] = e.target.value
                          })
                        }
                      />
                      <Button
                        variant="link"
                        aria-label={'Remove ' + title + ' ' + (j + 1)}
                        onClick={() =>
                          change((d) => d.doc.sections[i]?.entries.splice(j, 1))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    onClick={() =>
                      change((d) => d.doc.sections[i]?.entries.push(''))
                    }
                  >
                    Add entry
                  </Button>
                </details>
              )
            })}
          </section>
        )}
        <section className="preview">
          <div className="actions">
            {['Original', 'Optimized'].map((name, i) => (
              <Button
                key={name}
                variant={source === (i === 0) ? 'primary' : 'outline'}
                aria-pressed={source === (i === 0)}
                onClick={() => showOriginal(i === 0)}
              >
                {name}
              </Button>
            ))}
          </div>
          <Paper doc={source ? original : doc} settings={settings} />
          {!exporting && (
            <Link
              tabIndex={0}
              className="button button-primary"
              onClick={proceed}
              to="/export"
            >
              Continue to export →
            </Link>
          )}
        </section>
      </div>
    </>
  )
}
function Settings({
  value: v,
  update,
}: {
  value: ExportSettings
  update: Dispatch<ExportSettings>
}) {
  return (
    <section id="studio-settings" className="card settings">
      <h2>Choose a template</h2>
      <div className="actions">
        {(['Classic', 'Modern', 'Minimal'] as const).map((template) => (
          <Button
            key={template}
            aria-describedby={'description-' + template}
            variant={template === v.template ? 'primary' : 'outline'}
            aria-pressed={template === v.template}
            onClick={() => update({ ...v, template })}
          >
            <span>
              <span aria-hidden="true">
                {template === v.template ? '●' : '○'}
              </span>{' '}
              {template}
            </span>
            <small id={'description-' + template} aria-hidden="true">
              {
                {
                  Classic: 'Traditional section rules',
                  Modern: 'Strong sans serif headings',
                  Minimal: 'Compact, quiet spacing',
                }[template]
              }
            </small>
          </Button>
        ))}
      </div>
      <label>
        Font size
        <Select
          value={v.size}
          onChange={(e) => update({ ...v, size: Number(e.target.value) })}
        >
          {[10, 11, 12, 13, 14].map((n) => (
            <option value={n} key={n}>
              {n} pt
            </option>
          ))}
        </Select>
      </label>
      <label>
        Margins
        <Select
          value={v.margin}
          onChange={(e) => update({ ...v, margin: Number(e.target.value) })}
        >
          {[12, 15, 18, 20, 25].map((n) => (
            <option value={n} key={n}>
              {n} mm
            </option>
          ))}
        </Select>
      </label>
      <label>
        Filename
        <Input
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          value={v.filename}
          onChange={(e) => update({ ...v, filename: e.target.value })}
        />
      </label>
      <div className="actions">
        {(['PDF', 'DOCX'] as const).map((format) => (
          <Button
            key={format}
            aria-pressed={v.format === format}
            variant={format === v.format ? 'primary' : 'outline'}
            onClick={() => update({ ...v, format })}
          >
            {format}
          </Button>
        ))}
      </div>
      <Button disabled>Download {v.format}</Button>
      <p>Preview only. File generation is unavailable.</p>
      <Link tabIndex={0} to="/editor" className="button button-link">
        ← Return to editor
      </Link>
    </section>
  )
}
function Paper({
  doc,
  settings: s,
}: {
  doc: ResumeDocument
  settings: ExportSettings
}) {
  const [zoom, setZoom] = useState(100)
  const [overflow, setOverflow] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = sheet.current
    if (!el) return
    const measure = () => setOverflow(el.scrollHeight > el.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [doc, s])
  return (
    <>
      <div className="actions">
        <Button
          variant="link"
          aria-label="Zoom out"
          disabled={zoom <= 60}
          onClick={() => setZoom(zoom - 20)}
        >
          −
        </Button>
        {zoom}%
        <Button
          variant="link"
          aria-label="Zoom in"
          disabled={zoom >= 200}
          onClick={() => setZoom(zoom + 20)}
        >
          +
        </Button>
        <span role="status">{overflow ? 'Exceeds one A4 page' : ''}</span>
      </div>
      <div
        className="scroll-paper"
        role="region"
        tabIndex={0}
        aria-label="Resume preview"
      >
        <div style={{ width: zoom + '%', containerType: 'inline-size' }}>
          <div
            ref={sheet}
            tabIndex={overflow ? 0 : undefined}
            className={'sheet ' + s.template}
            style={{
              padding: s.margin / 2.1 + 'cqw',
              fontSize: (s.size * 25.4) / 72 / 2.1 + 'cqw',
            }}
          >
            <div>
              {doc.sections.map(
                ({ title, entries }) =>
                  entries.some((t) => t.trim()) && (
                    <div key={title}>
                      {title !== 'Personal information' && <h3>{title}</h3>}
                      {entries.map(
                        (entry, i) =>
                          entry.trim() && (
                            <div
                              className={
                                title === 'Personal information' && !i
                                  ? 'candidate'
                                  : 'entry'
                              }
                              key={i}
                            >
                              {entry}
                            </div>
                          ),
                      )}
                    </div>
                  ),
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

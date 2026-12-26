import { useMemo, useState } from 'react'
import { Button, Input, Textarea } from '@/components/ui/controls'
import { ExportPanel } from '@/features/export/ExportPanel'
import { analyze } from '@/features/resume-analysis/engine'
import {
  buildDeterministicSuggestions,
  type OptimizationSuggestion,
} from './suggestions'
import { LocalReview } from './LocalReview'
import type { History, historyReducer } from '@/store/draft'
import type { JobTarget, ResumeDocument } from '@/types/workflow'

interface Props {
  history: History
  dispatch: (action: Parameters<typeof historyReducer>[1]) => void
  warnings: string[]
  originalDocument: ResumeDocument
  target: Pick<JobTarget, 'jobTitle' | 'description'>
  onClose: () => void
}

type ViewTab = 'edit' | 'preview' | 'compare' | 'export'

function cloneDoc(doc: ResumeDocument): ResumeDocument {
  return {
    sections: doc.sections.map((section) => ({
      title: section.title,
      entries: [...section.entries],
    })),
  }
}

export function PersonalEditor({
  originalDocument,
  target,
  onClose,
  history,
  dispatch,
  warnings,
}: Props) {
  const [limitNotice, showLimit] = useState('')
  const [tab, setTab] = useState<ViewTab>('edit')
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({})
  const [aiOpen, setAiOpen] = useState(false)
  const doc = history.present.doc

  const originalScore = useMemo(
    () =>
      analyze(
        { document: originalDocument, warnings, evidence: [] },
        target.description ?? '',
      ),
    [originalDocument, warnings, target.description],
  )
  const currentScore = useMemo(
    () =>
      doc === originalDocument
        ? originalScore
        : analyze(
            { document: doc, warnings, evidence: [] },
            target.description ?? '',
          ),
    [doc, originalScore, originalDocument, warnings, target.description],
  )
  const suggestions = useMemo(
    () => buildDeterministicSuggestions(doc, target, currentScore.terms),
    [doc, target, currentScore],
  )
  const activeSuggestions = suggestions.filter((s) => !dismissedIds[s.id])
  function display(report: typeof currentScore) {
    return report.score === null
      ? 'Health ' + report.health.earned + ' / ' + report.health.available
      : report.score + ' / 100'
  }

  function commitDoc(next: ResumeDocument) {
    const length = next.sections.reduce(
      (sum, section) =>
        sum +
        section.title.length +
        section.entries.reduce((n, t) => n + t.length, 0),
      0,
    )
    if (
      length > 105000 ||
      next.sections.length > 40 ||
      next.sections.some((x) => x.entries.length > 200)
    ) {
      showLimit(
        'Draft limit reached. Shorten the text or remove an unused entry.',
      )
      return
    }
    showLimit('')
    setDismissedIds({})
    dispatch({ doc: next, review: history.present.review })
  }

  function updateSectionTitle(sectionIndex: number, title: string) {
    const next = cloneDoc(doc)
    const section = next.sections[sectionIndex]
    if (!section) return
    section.title = title
    commitDoc(next)
  }

  function updateEntry(
    sectionIndex: number,
    entryIndex: number,
    value: string,
  ) {
    const next = cloneDoc(doc)
    const section = next.sections[sectionIndex]
    if (!section) return
    section.entries[entryIndex] = value
    commitDoc(next)
  }

  function addEntry(sectionIndex: number) {
    const next = cloneDoc(doc)
    const section = next.sections[sectionIndex]
    if (!section) return
    section.entries.push('')
    commitDoc(next)
  }

  function removeEntry(sectionIndex: number, entryIndex: number) {
    const next = cloneDoc(doc)
    const section = next.sections[sectionIndex]
    if (!section) return
    section.entries.splice(entryIndex, 1)
    commitDoc(next)
  }

  function moveEntry(sectionIndex: number, entryIndex: number, delta: -1 | 1) {
    const next = cloneDoc(doc)
    const section = next.sections[sectionIndex]
    if (!section) return
    const targetIndex = entryIndex + delta
    if (targetIndex < 0 || targetIndex >= section.entries.length) return
    const current = section.entries[entryIndex]
    const other = section.entries[targetIndex]
    if (current === undefined || other === undefined) return
    section.entries[entryIndex] = other
    section.entries[targetIndex] = current
    commitDoc(next)
  }

  function addSection() {
    const next = cloneDoc(doc)
    next.sections.push({ title: 'New Section', entries: [''] })
    commitDoc(next)
  }

  function removeSection(sectionIndex: number) {
    if (doc.sections.length <= 1) return
    const next = cloneDoc(doc)
    next.sections.splice(sectionIndex, 1)
    commitDoc(next)
  }

  function acceptSuggestion(suggestion: OptimizationSuggestion) {
    if (!suggestion.applicable) {
      setDismissedIds((prev) => ({ ...prev, [suggestion.id]: true }))
      return
    }
    const next = cloneDoc(doc)
    const section = next.sections[suggestion.sectionIndex]
    if (
      !section ||
      section.entries[suggestion.entryIndex]?.trim() !== suggestion.before
    )
      return
    section.entries[suggestion.entryIndex] = suggestion.after
    commitDoc(next)
  }

  function rejectSuggestion(id: string) {
    setDismissedIds((prev) => ({ ...prev, [id]: true }))
  }

  function resetToOriginal() {
    if (
      !window.confirm(
        'Reset all personal edits back to the original extracted resume?',
      )
    ) {
      return
    }
    commitDoc(cloneDoc(originalDocument))
    setDismissedIds({})
  }

  return (
    <section
      className="private-editor card space-y-4 p-4"
      aria-label="Personal resume editor"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">Personal Resume Editor</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            Private local editing · Separate from sample mode · Changes stay in
            memory only.
          </p>
        </div>
        <Button variant="link" onClick={onClose}>
          Close editor
        </Button>
      </div>

      {/* Live Score Summary */}
      <div className="card space-y-2 p-3" aria-label="Local resume estimate">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold" role="status">
            Local estimate: {display(currentScore)}{' '}
            <span className="text-xs">
              {' '}
              · Original {display(originalScore)}
            </span>
          </p>
          <span className="text-xs text-[var(--muted-foreground)]">
            {currentScore.version} · Not a shortlist guarantee
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {currentScore.categories.map((cat) => (
            <div key={cat.name} className="text-xs">
              <div className="flex justify-between font-medium">
                <span>{cat.name}</span>
                <span>
                  {cat.earned ?? 'Unavailable'}/{cat.available}
                </span>
              </div>
              <p className="text-[var(--muted-foreground)]">
                {cat.explanation}
              </p>
            </div>
          ))}
        </div>
        {currentScore.reason && <p>{currentScore.reason}</p>}
      </div>

      {limitNotice && <p role="alert">{limitNotice}</p>}
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap gap-2"
          aria-label="Editor views"
          role="tablist"
          onKeyDown={(e) => {
            const tabs = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="tab"]',
              ),
            )
            const i = tabs.indexOf(e.target as HTMLButtonElement)
            if (i < 0) return
            const index = (
              {
                ArrowLeft: (i + tabs.length - 1) % tabs.length,
                ArrowRight: (i + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              } as Record<string, number>
            )[e.key]
            if (typeof index === 'number') {
              e.preventDefault()
              tabs[index]?.focus()
              tabs[index]?.click()
            }
          }}
        >
          {(
            [
              ['edit', 'Edit'],
              ['preview', 'Live preview'],
              ['compare', 'Compare'],
              ['export', 'Export'],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              variant={tab === id ? 'primary' : 'outline'}
              role="tab"
              tabIndex={tab === id ? 0 : -1}
              aria-selected={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={history.past.length === 0}
            onClick={() => {
              setDismissedIds({})
              dispatch('undo')
            }}
          >
            Undo
          </Button>
          <Button
            variant="outline"
            disabled={history.future.length === 0}
            onClick={() => {
              setDismissedIds({})
              dispatch('redo')
            }}
          >
            Redo
          </Button>
          <Button variant="link" onClick={resetToOriginal}>
            Reset edits
          </Button>
        </div>
      </div>

      {/* Opt-in on-device review. */}
      <div className="card space-y-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">Optional Local AI (WebLLM)</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              Rule-based suggestions work without AI. Check your device before
              opting in.
            </p>
          </div>
          <Button
            variant="outline"
            aria-expanded={aiOpen}
            onClick={() => setAiOpen((v) => !v)}
          >
            {aiOpen ? 'Hide AI options' : 'Check local AI'}
          </Button>
        </div>

        {aiOpen && (
          <LocalReview
            doc={doc}
            options={activeSuggestions}
            role={target.jobTitle}
            onAccept={acceptSuggestion}
            onReject={rejectSuggestion}
          />
        )}
      </div>

      {/* Main Content */}
      {tab === 'edit' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">
                Sections ({doc.sections.length})
              </h4>
              <Button variant="outline" onClick={addSection}>
                Add section
              </Button>
            </div>

            {doc.sections.map((section, sIdx) => (
              <div key={sIdx} className="card space-y-2 p-3">
                <div className="flex items-center gap-2">
                  <Input
                    aria-label={`Section ${sIdx + 1} title`}
                    maxLength={Math.max(160, section.title.length)}
                    value={section.title}
                    onChange={(e) => updateSectionTitle(sIdx, e.target.value)}
                  />
                  {doc.sections.length > 1 && (
                    <Button
                      variant="link"
                      aria-label={`Remove section ${section.title}`}
                      onClick={() => removeSection(sIdx)}
                    >
                      Remove
                    </Button>
                  )}
                </div>

                {section.entries.map((entry, eIdx) => (
                  <div key={eIdx} className="space-y-1">
                    <Textarea
                      aria-label={`${section.title} entry ${eIdx + 1}`}
                      rows={2}
                      maxLength={Math.max(12000, entry.length)}
                      value={entry}
                      onChange={(e) => updateEntry(sIdx, eIdx, e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="link"
                        disabled={eIdx === 0}
                        aria-label={`Move ${section.title} entry ${eIdx + 1} up`}
                        onClick={() => moveEntry(sIdx, eIdx, -1)}
                      >
                        Move up
                      </Button>
                      <Button
                        variant="link"
                        disabled={eIdx === section.entries.length - 1}
                        aria-label={`Move ${section.title} entry ${eIdx + 1} down`}
                        onClick={() => moveEntry(sIdx, eIdx, 1)}
                      >
                        Move down
                      </Button>
                      <Button
                        variant="link"
                        aria-label={`Delete ${section.title} entry ${eIdx + 1}`}
                        onClick={() => removeEntry(sIdx, eIdx)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}

                <Button variant="outline" onClick={() => addEntry(sIdx)}>
                  Add entry
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-3" aria-label="Reviewable suggestions">
            <h4 className="text-sm font-semibold">
              Suggestions ({activeSuggestions.length} pending,{' '}
              {history.past.length} undo steps)
            </h4>
            {activeSuggestions.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                No pending suggestions right now. Your edits are still tracked
                in Undo/Redo and live score.
              </p>
            ) : (
              activeSuggestions.map((s) => (
                <div key={s.id} className="card space-y-2 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold uppercase">
                      {s.category.replace('-', ' ')}
                    </span>
                    <span className="text-[var(--muted-foreground)]">
                      {s.evidence}
                    </span>
                  </div>
                  <p>{s.reason}</p>
                  {s.applicable && (
                    <div className="space-y-1">
                      <p className="text-[var(--muted-foreground)]">
                        <strong>Before:</strong> {s.before}
                      </p>
                      <p>
                        <strong>After:</strong> {s.after}
                      </p>
                    </div>
                  )}
                  <div className="flex gap-2">
                    {s.applicable && (
                      <Button
                        variant="primary"
                        onClick={() => acceptSuggestion(s)}
                      >
                        Accept
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => rejectSuggestion(s.id)}
                    >
                      {s.applicable ? 'Reject' : 'Dismiss'}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'preview' && (
        <article
          className="card space-y-3 p-4"
          aria-label="Live resume preview"
        >
          {doc.sections.map((section, idx) => (
            <section key={`${section.title}-${idx}`} className="space-y-1">
              <h4 className="text-sm font-semibold">{section.title}</h4>
              <ul className="space-y-1 pl-4 text-xs">
                {section.entries.map((entry, eIdx) => (
                  <li key={eIdx} className="break-words">
                    {entry}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      )}

      {tab === 'compare' && (
        <div
          className="grid gap-4 md:grid-cols-2"
          aria-label="Original vs optimized comparison"
        >
          <div className="card space-y-2 p-3">
            <h4 className="text-sm font-semibold">
              Original ({display(originalScore)})
            </h4>
            {originalDocument.sections.map((section, idx) => (
              <div key={idx} className="text-xs">
                <p className="font-semibold">{section.title}</p>
                <ul className="pl-4">
                  {section.entries.map((entry, eIdx) => (
                    <li key={eIdx} className="break-words">
                      {entry}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="card space-y-2 p-3">
            <h4 className="text-sm font-semibold">
              Edited ({display(currentScore)})
            </h4>
            {doc.sections.map((section, idx) => (
              <div key={idx} className="text-xs">
                <p className="font-semibold">{section.title}</p>
                <ul className="pl-4">
                  {section.entries.map((entry, eIdx) => (
                    <li key={eIdx} className="break-words">
                      {entry}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'export' && <ExportPanel document={doc} />}
    </section>
  )
}

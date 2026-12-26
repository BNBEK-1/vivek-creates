import { Link } from 'react-router'
import { Button } from '@/components/ui/controls'
import type { PersonalReport } from './engine'
import type { Assessment, Finding, Source } from './rubric'
import { isContact } from './normalize'
import { Evidence } from './Comparison'

function Excerpt({ item }: { item: Source }) {
  const redact =
    item.section === 'Contact' ||
    (item.section === 'Header' && isContact(item.text))
  return (
    <li>
      <strong>
        {item.section} · {item.line}
      </strong>{' '}
      — {redact ? 'Contact channel detected' : item.text.slice(0, 190)}
      {!redact && item.text.length > 190 ? '…' : ''}
    </li>
  )
}
function Breakdown({ part }: { part: Assessment }) {
  return (
    <details>
      <summary>
        {part.name}
        <b>
          {part.earned ?? 'Unavailable'} / {part.available}
        </b>
      </summary>
      <p>{part.explanation}</p>
      {part.evidence.length > 0 && (
        <>
          <h3>Supporting entries</h3>
          <ul className="space-y-2">
            {part.evidence.map((row) => (
              <Excerpt key={row.index + '-' + row.line} item={row} />
            ))}
          </ul>
        </>
      )}
      {part.missing.length > 0 && (
        <p>Check in the original · {part.missing.join(' · ')}</p>
      )}
      {part.suggestions.map((tip) => (
        <p key={tip}>{tip}</p>
      ))}
      {part.limitations.map((note) => (
        <p key={note}>{note}</p>
      ))}
    </details>
  )
}

function TermList({
  items,
  label,
  empty,
}: {
  items: Finding[]
  label: string
  empty: string
}) {
  return (
    <section>
      <h3>
        {label} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p>{empty}</p>
      ) : (
        items.map((item) => (
          <details key={item.name}>
            <summary>
              {item.name} · {item.priority} · {item.level}
            </summary>
            <Evidence item={item.job} />
            {item.resume ? (
              <Evidence item={item.resume} />
            ) : (
              <p>Check your file for alternative wording or omitted text.</p>
            )}
          </details>
        ))
      )}
    </section>
  )
}
export function PersonalResults({
  report,
  onReset,
}: {
  report: PersonalReport
  onReset: () => void
}) {
  const { company, jobTitle, score, terms, health, categories, reason } = report
  const healthOnly = score === null
  return (
    <>
      <Link className="button button-link back" to="/#workspace">
        ← Resume details
      </Link>
      <div className="row">
        <div>
          <h1>{healthOnly ? 'Resume health review' : 'Your role match'}</h1>
          <p>
            {jobTitle} at {company} · Local review
          </p>
          {report.source && (
            <p className="job-source">
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={report.source.url}
              >
                {report.source.title} ↗
              </a>{' '}
              ·{' '}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={report.source.source}
              >
                {report.source.provider}
              </a>{' '}
              · Checked {new Date(report.source.checked).toLocaleString()} ·{' '}
              {report.source.edited ? 'Edited locally' : 'Confirmed posting'}
            </p>
          )}
        </div>
        <Link to="/#personal-editor" className="button button-primary">
          Edit my resume
        </Link>
        <Button variant="link" onClick={onReset}>
          Start over
        </Button>
      </div>
      <div className="split results personal">
        <section className="card">
          <h2>{healthOnly ? 'Resume health' : 'Estimated resume match'}</h2>
          {healthOnly && <p>{reason}</p>}
          {score !== null ? (
            <div className="score">{score} / 100</div>
          ) : (
            health.unavailable < health.available && (
              <div className="score">
                {health.earned} / {health.available}
              </div>
            )
          )}
          <p>
            {healthOnly
              ? 'Document checks only.'
              : 'Based on recognized terms in the description you chose.'}{' '}
            Rubric {report.version}
          </p>
          {report.unavailable > 0 && (
            <p>
              {report.unavailable} of 100 points unavailable. We keep the
              original weights.
            </p>
          )}
          {report.limited && !healthOnly && (
            <p>
              Limited coverage. Fewer than three identifiable terms support this
              estimate.
            </p>
          )}
          <div className="metrics">
            {categories.map((part) => (
              <Breakdown key={part.name} part={part} />
            ))}
          </div>
        </section>
        <section className="card recommendations">
          <h2>What to improve</h2>
          {report.warnings.length > 0 && (
            <div role="status">
              <h3>Check the extraction</h3>
              {report.warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </div>
          )}
          {!healthOnly && (
            <>
              <h3>Relevant skills</h3>
              <p>
                {terms
                  .filter((t) => t.level === 'Listed' || t.level === 'Applied')
                  .map((t) => t.name)
                  .join(', ') || 'Check the source for skill evidence.'}
              </p>
              <h3>Project relevance</h3>
              <p>
                {terms
                  .filter(
                    (t) =>
                      t.level === 'Applied' && t.work?.section === 'Projects',
                  )
                  .map((t) => t.name)
                  .join(', ') || 'No matching project action identified.'}
              </p>
            </>
          )}
          <h3>Formatting findings</h3>
          <p>
            {categories[3]?.missing.join(' · ') ||
              'Recognized structure checks passed.'}{' '}
            Text alone cannot show fonts or margins.
          </p>
          <h3>Achievements and readability</h3>
          <p>
            {categories[4]?.missing.join(' · ') ||
              'An action and measured outcome are visible.'}{' '}
            {categories[5]?.explanation}
          </p>
          {report.tips.length > 0 && (
            <>
              <h3>Recommended checks</h3>
              <ul className="list-disc pl-5 space-y-2">
                {report.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
          <h3>How scoring works</h3>
          <p>
            Each supported term counts once per category. Required ×
            {report.importance.required}, standard ×{report.importance.standard}
            , preferred ×{report.importance.preferred}. Ambiguous requirements
            stay under review. Open each category for evidence.
          </p>
          <p>
            Missing text can reflect extraction limits or different wording.
            This estimate covers a limited vocabulary and cannot verify
            qualifications or predict hiring.
          </p>
          <Link to="/#workspace" className="button button-primary w-full">
            Review resume and target role →
          </Link>
        </section>
      </div>
      {terms.length > 0 && (
        <section className="card personal">
          <h2>Keyword evidence</h2>
          <p>
            Open a term to see the description line and resume entry. Only
            selected excerpts are shown.
          </p>
          <TermList
            label="Matched keywords"
            items={terms.filter((t) => t.resume && t.level !== 'Review')}
            empty="No clear mentions."
          />
          <TermList
            label="Missing keywords"
            items={terms.filter((t) => t.level === 'Not found')}
            empty="No supported terms missing from the comparison."
          />
          <TermList
            label="Needs review"
            items={terms.filter((t) => t.level === 'Review')}
            empty="No flagged terms."
          />
        </section>
      )}
    </>
  )
}

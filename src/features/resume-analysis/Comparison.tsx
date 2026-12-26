import type { ResumeDocument } from '@/types/workflow'
import { compareDescription, type Mention } from './match'
export function Evidence({ item }: { item: Mention }) {
  return (
    <p className="text-sm [overflow-wrap:anywhere]">
      <strong>
        {item.section} · {item.line}
      </strong>{' '}
      — {item.before}
      <mark>{item.hit}</mark>
      {item.after}
    </p>
  )
}
export function Comparison({
  doc,
  description,
}: {
  doc: ResumeDocument
  description: string
}) {
  const items = compareDescription(doc, description)
  return (
    <section
      className="space-y-2 border-t pt-4"
      aria-label="Job description comparison"
    >
      <h3 className="font-semibold">Job description comparison</h3>
      {!items.length ? (
        <p className="text-sm">
          {description.trim()
            ? 'No supported keywords identified. Review the description manually.'
            : 'Add a job description to compare keywords with your resume.'}
        </p>
      ) : (
        <>
          <p className="text-sm">
            {items.filter((t) => t.status === 'Mentioned').length} mentioned ·{' '}
            {items.filter((t) => t.status === 'Not found').length} not found ·{' '}
            {items.filter((t) => t.status === 'Review').length} to review
          </p>
          <p className="text-xs">
            Only recognized terms are shown. Check each excerpt for context. A
            mention does not verify a skill or predict shortlisting.
          </p>
          {items.map((t) => (
            <details key={t.name} className="py-1">
              <summary className="cursor-pointer text-sm font-semibold">
                {t.name} · {t.status}
              </summary>
              <Evidence item={t.job} />
              {t.resume ? (
                <Evidence item={t.resume} />
              ) : (
                <p className="text-sm">
                  Check your original file. Add this only if you have relevant
                  experience.
                </p>
              )}
            </details>
          ))}
        </>
      )}
    </section>
  )
}

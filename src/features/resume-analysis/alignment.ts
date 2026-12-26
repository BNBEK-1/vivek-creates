import { assess, type Rubric, type Finding } from './rubric'

function weighted(items: Finding[], r: Rubric, credit: (t: Finding) => number) {
  let total = 0,
    earned = 0
  for (const t of items) {
    if (t.priority === 'review') continue
    const weight = r.importance[t.priority]
    total += weight
    earned += weight * credit(t)
  }
  return total ? earned / total : null
}
function sources(items: Finding[], keep: (t: Finding) => boolean) {
  return [...new Set(items.flatMap((t) => (keep(t) && t.work ? [t.work] : [])))]
}
export const affirmative = (t: Finding) =>
  t.level !== 'Review' && t.level !== 'Not found'
export function keywordScore(items: Finding[], r: Rubric) {
  return assess(
    'Keyword alignment',
    r.weights.keywords,
    weighted(items, r, (t) => Number(affirmative(t))),
    'Each supported term counts once. Required terms weigh more than preferred ones.',
    sources(items, affirmative),
    items
      .filter((t) => t.priority !== 'review' && !affirmative(t))
      .map((t) => t.name),
    'Check missing terms against the original. Include them only where you can support them.',
    [
      'Only the versioned vocabulary is compared. Review terms carry no match credit.',
    ],
  )
}
export function skillScore(items: Finding[], r: Rubric) {
  return assess(
    'Relevant skills',
    r.weights.skills,
    weighted(items, r, (t) =>
      t.level === 'Applied' ? 1 : t.level === 'Listed' ? r.listedSkill : 0,
    ),
    'Applied work gets full credit. An explicit section listing earns partial credit. A header or summary alone earns no skill points.',
    sources(items, (t) => t.level === 'Applied' || t.level === 'Listed'),
    items
      .filter((t) => t.priority !== 'review' && t.level !== 'Applied')
      .map((t) => 'Application to verify: ' + t.name),
    'If you used a listed tool, describe your own contribution and the task.',
    ['An education or certification mention does not establish proficiency.'],
  )
}
export function relevanceScore(items: Finding[], r: Rubric) {
  const applied = sources(items, (t) => t.level === 'Applied')
  const credit = (t: Finding) =>
    t.level === 'Applied' && t.work ? (t.output ? 1 : 0.5) : 0
  return assess(
    'Experience and project relevance',
    r.weights.relevance,
    weighted(items, r, credit),
    'An action linked to a term earns half credit. A concrete output in that claim earns the other half. Projects and work have equal weight.',
    applied,
    items
      .filter((t) => t.priority !== 'review' && credit(t) < 1)
      .map((t) => 'Work example to check: ' + t.name),
    'Connect a requested skill to a task and a real deliverable. A course project can show this.',
    [
      'No years, seniority or employment inferred. Only recognized work, volunteer and project sections count.',
    ],
  )
}

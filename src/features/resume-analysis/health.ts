import { assess, type Source, type Rubric } from './rubric'
import { action, workEntries } from './work'
import { isContact, signature, workSections } from './normalize'
import { occurrences } from './vocabulary'

export function structureScore(rows: Source[], warnings: string[], r: Rubric) {
  const contact = rows.find(
    (x) => ['Header', 'Contact'].includes(x.section) && isContact(x.text),
  )
  const degree = rows.find(
    (x) =>
      x.section === 'Education' &&
      /\b(?:degree|bachelor|master|school|university|diploma|college|ph\.?d|b\.?sc|m\.?sc|b\.?tech|mba|b\.?a\.?|20\d\d|19\d\d)\b/i.test(
        x.text,
      ),
  )
  const skills = rows.find(
    (x) => x.section === 'Skills' && /[\p{L}]{2}/u.test(x.text),
  )
  const work = rows.find(
    (x) => workSections.has(x.section) && /\p{L}{2}/u.test(x.text),
  )
  const headings = new Map<string, Source>()
  for (const row of rows)
    if (
      [
        'Experience',
        'Education',
        'Skills',
        'Projects',
        'Summary',
        'Volunteer',
        'Achievements',
        'Certifications',
      ].includes(row.section)
    )
      headings.set(row.section, row)
  const repeated = rows.some(
    (x) =>
      headings.get(x.section)?.index !== undefined &&
      headings.get(x.section)?.index !== x.index,
  )
  const checks: [string, Source | undefined][] = [
    ['A contact channel in the header or contact section', contact],
    ['A degree, institution or date under Education', degree],
    ['A separate skills list', skills],
    ['A populated experience, volunteer or project section', work],
    [
      'At least two distinct standard sections without duplicates or parser warnings',
      headings.size >= 2 && !repeated && !warnings.length
        ? [...headings.values()][0]
        : undefined,
    ],
  ]
  const missing = checks.filter(([, entry]) => !entry).map(([name]) => name)
  return assess(
    'Structure and formatting',
    r.weights.structure,
    (checks.length - missing.length) / checks.length,
    'Checks contact, education, skills, work organization and consistent headings. Each check has equal weight.',
    checks.flatMap(([, entry]) => (entry ? [entry] : [])),
    missing,
    'Check headings and reading order in the source. Keep entries under clear, consistent headings.',
    [
      'Visual formatting unavailable. Extracted text cannot verify fonts, margins, columns or layout.',
      ...warnings,
    ],
  )
}

const outcome =
  /\b(?:reduced|cut|increased|improved|saved|grew|boosted|lowered|decreased|raised|accelerated|shortened|achieved|doubled|lifted)\b/i
const measure =
  /\b(?:latency|revenue|sales|throughput|conversion|time|delay|errors?|costs?|accuracy|retention|defects?|savings|reliability|speed|spend|load|churn|hours?|productivity|performance|traffic|engagement|efficiency|expenses?|processing|profits?|waste|incidents?|duration|downtime|response|coverage)\b/i
function impact(text: string) {
  return text.split(/[;!?]|\.(?=\s|$)/).some((s) => {
    const start = s.search(outcome)
    if (start < 0) return false
    const result = s.slice(start, start + 120)
    return (
      measure.test(result) &&
      !/\b(?:not|never|didn.t|failed to|target|goal|forecast|expected|aim|estimated target|planned|would|could|version|v\d+)\b/i.test(
        s,
      ) &&
      /(?:\b(?:by|from|to|saved|cut)\s+)?(?:[$€£₹]\s?\d[\d,]*(?:\.\d+)?(?:[kKmM])?(?![\d./-])|\b\d[\d,]*(?:\.\d+)?\s*(?:%|percent\b|hours?\b|minutes?\b|days?\b|seconds?\b|ms\b|dollars?\b|percentage points\b))/i.test(
        result.replace(/(?:\+?\d[ ().-]*){9,15}/g, ' '),
      )
    )
  })
}
export function achievementScore(rows: Source[], r: Rubric) {
  const work = workEntries(rows)
  const metric = work.find((x) => impact(x.text))
  const example = work[0]
  const missing: string[] = []
  if (!example) missing.push('An action with a specific contribution')
  if (!metric) missing.push('A measurable change tied to an outcome')
  return assess(
    'Achievement quality',
    r.weights.achievements,
    Number(!!example) * 0.5 + Number(!!metric) * 0.5,
    'One concrete contribution earns half. A measured outcome earns the rest. The strongest example counts once.',
    metric ? [metric] : example ? [example] : [],
    missing,
    'Describe what changed. Use an outcome and a number only when you can verify both.',
    [
      'Dates, titles and dataset size alone earn no impact credit. This check cannot verify the claims.',
    ],
  )
}
export function readabilityScore(rows: Source[], r: Rubric) {
  const seen = new Set<string>()
  const examples: Source[] = []
  let count = 0,
    clear = 0
  for (const row of rows) {
    const key = signature(row.text)
    if (
      seen.has(key) ||
      row.section === 'Contact' ||
      (row.section === 'Header' && isContact(row.text)) ||
      !/\p{L}/u.test(key)
    )
      continue
    seen.add(key)
    const words = key.split(/\s+/)
    if (!action(row.text) && words.length < 5) continue
    let labels = 0
    for (const [, item] of occurrences(row.section, row.line, key))
      labels += item.hit.split(/\s+/).length
    if (labels >= words.length / 2) continue
    count++
    if (words.length <= r.maxWords && row.text.length <= r.maxLine) {
      clear++
      if (examples.length < 2) examples.push(row)
    } else if (examples.length < 3) examples.unshift(row)
  }
  return assess(
    'Readability',
    r.weights.readability,
    count ? clear / count : null,
    count
      ? clear +
          ' of ' +
          count +
          ' distinct descriptive entries fit ' +
          r.maxWords +
          ' words and ' +
          r.maxLine +
          ' characters.'
      : 'No descriptive entries long enough to check.',
    examples,
    clear < count
      ? ['A shorter version of the longest entries']
      : count
        ? []
        : ['A descriptive entry'],
    'Split long entries at a natural break and check the extracted line order.',
    [
      'This measures entry length. Sentence quality and rendered line wrapping need manual review.',
    ],
  )
}

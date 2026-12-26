import { expect, it } from 'vitest'
import { detectSections } from '@/features/resume-parser/sections'
import { analyze } from '@/features/resume-analysis/engine'
import { rubric, type Input } from '@/features/resume-analysis/rubric'
import { normalizeExtractedText } from '@/features/resume-parser/extraction'
import { mentions } from '@/features/resume-analysis/match'

const profile = [
  'alex@example.test',
  'Education',
  'BSc Statistics 2025',
  'Skills',
  'Python and SQL',
]
const line = 'Built Python and SQL dashboards and reduced response time by 25%.'
const text = [...profile, 'Projects', line].join('\n')
const jd = 'Required: Python and SQL\nPreferred: Docker'
function parse(body: string) {
  const parsed = detectSections({ text: body, warnings: [] })
  if (!parsed.ok) throw new Error('Invalid synthetic document')
  return parsed.value
}
const report = (body: string, job = jd) => analyze(parse(body), job)
const scores = (r: ReturnType<typeof analyze>) =>
  r.categories.map((c) => c.earned)
it('reconciles category points and weighting with a fixed example', () => {
  const r = report(text)
  expect(r.categories.map((c) => c.available)).toEqual([30, 20, 20, 15, 10, 5])
  expect(scores(r)).toEqual([26.7, 17.8, 17.8, 15, 10, 5])
  expect(r.score).toBe(92.3)
  expect(r.terms.map((t) => t.priority)).toEqual([
    'required',
    'required',
    'preferred',
  ])
  expect(r.terms[2]?.level).toBe('Not found')
  expect(r.tips.length).toBeGreaterThan(0)
})
it.each(['Experience', 'Academic Projects', 'Internships', 'Volunteer'])(
  'supports the full score with %s',
  (h) => {
    const r = report(text.replace('Projects', h), 'Python SQL')
    expect(r.score).toBe(100)
    expect(r.terms.every((t) => t.level === 'Applied')).toBe(true)
  },
)
it('never infers tenure or work authorization', () => {
  const r = report(
    text,
    'Requires 8 years of Python, work authorization and an MBA.',
  )
  expect(r.terms.map((t) => t.name)).toEqual(['Python'])
  expect(r.limited).toBe(true)
  expect(r.categories[2]?.limitations.join(' ')).toMatch(/years/i)
})
it('distinguishes missing, listed and applied terms', () => {
  const a = report(
    'Skills\nPython\nEducation\nSQL course\nExperience\nDatabase analyst',
    'Python SQL',
  )
  expect(scores(a).slice(0, 3)).toEqual([30, 10, 0])
  expect(
    report('Summary\nPython SQL', 'SQL Python').categories[1]?.earned,
  ).toEqual(0)
  expect(
    report('Certifications\nSQL certificate', 'SQL').categories[1]?.earned,
  ).toBe(10)
  expect(
    report('Experience\nApplied mathematics degree', 'Python').score,
  ).toBeLessThan(31)
})
it('gives no match points to unrelated or absent text', () => {
  expect(report('Skills\nFrench', 'C++').score).toBe(3)
  expect(report('Summary\nMusic production', 'Rust').score).toBe(0)
  const empty: Input = {
    document: { sections: [] },
    evidence: [],
    warnings: [],
  }
  const r = analyze(empty, 'SQL')
  expect(r.score).toBeNull()
  expect(r.categories.every((c) => c.earned === null)).toBe(true)
  expect(r.unavailable).toBe(100)
})
it.each([
  '',
  '  ',
  'Content writing in two languages',
  'No SQL required',
  'Go to market',
  'Python not needed',
])('shows only general checks for %s', (job) => {
  const r = report(text, job)
  expect(r.score).toBeNull()
  expect(scores(r)).toEqual([null, null, null, 15, 10, 5])
  expect(r.health).toEqual({ earned: 30, available: 30, unavailable: 0 })
})
it('does not redistribute unavailable checks', () => {
  const document = parse(text)
  const r = analyze(
    { ...document, warnings: ['Entry limit reached. Text truncated.'] },
    jd,
  )
  expect(r.score).toBeNull()
  expect(r.categories[3]?.earned).toBe(12)
  expect(r.health.earned).toBe(27)
  const listing = report('Skills\nSQL', 'SQL')
  expect(listing.unavailable).toBe(5)
  expect(listing.score).toBe(43)
})
it('repeats and aliases never raise coverage or quality', () => {
  const r = report(text, jd)
  const repeated = report(
    text +
      '\n' +
      (line + '\n').repeat(10) +
      'Python Python Python Python Python',
    jd + '\nPython python PYTHON',
  )
  expect(scores(repeated)).toEqual(scores(r))
  expect(
    report('Skills\nk8s k8s Kubernetes Kubernetes Kubernetes', 'K8s Kubernetes')
      .score,
  ).toBe(report('Skills\nKubernetes', 'K8s').score)
  expect(
    report('Experience\nPython SQL Python SQL Python SQL', 'Python SQL')
      .categories[2]?.earned,
  ).toBe(0)
})
it('is deterministic and does not mutate the parser output', () => {
  const source = parse(text)
  const snapshot = structuredClone(source)
  const a = analyze(source, jd)
  expect(analyze(source, jd)).toStrictEqual(a)
  expect(source).toStrictEqual(snapshot)
  for (const part of a.categories) {
    expect(part.earned).toBeGreaterThanOrEqual(0)
    expect(part.earned).toBeLessThanOrEqual(part.available)
    expect(part.explanation.length).toBeGreaterThan(10)
    expect(part.limitations.length).toBeGreaterThan(0)
  }
})
it('rejects invalid configurations and honors a separately versioned change', () => {
  const source = parse('Skills\nSQL')
  const changed = { ...rubric, version: 'test-1', listedSkill: 0.25 }
  expect(analyze(source, 'SQL', changed).score).toBe(38)
  for (const n of [-10, 0, 101, Number.NaN, Infinity]) {
    expect(() =>
      analyze(source, 'SQL', {
        ...rubric,
        weights: { ...rubric.weights, skills: n },
      }),
    ).toThrow()
  }
})
it('keeps offsets and JD line numbers for aliases', () => {
  const source = '\r\nExperience\r\n  Built a Postgres dashboard.\nSkills\nSQL'
  const r = report(
    source,
    'Requirements:\r\nPostgreSQL\r\nPreferred skills:\r\nExcel',
  )
  const term = r.terms[0]!
  expect(term.job.line).toBe(2)
  expect(term.resume?.hit).toBe('Postgres')
  expect(term.resume?.section).toBe('Experience')
  const begin = term.work!.offset! + term.resume!.start
  expect(
    normalizeExtractedText(source).slice(
      begin,
      begin + term.resume!.hit.length,
    ),
  ).toBe('Postgres')
  expect(r.terms[1]?.priority).toBe('preferred')
})
it.each([
  'No Python experience',
  'I never used Python',
  'Without Python',
  'Python not used',
  'I am learning Python',
  'Python is not my skill',
  'Unfamiliar with Python',
])('keeps %s under review', (entry) => {
  const r = report('Projects\n' + entry, 'Python')
  expect(r.terms[0]?.level).toBe('Review')
  expect(scores(r).slice(0, 3)).toEqual([0, 0, 0])
})
it('chooses the strongest source and keeps conflicting descriptions reviewable', () => {
  const r = report(
    'Skills\nPython\nProjects\nBuilt Python tools\nExperience\nNo Python',
    'Preferred: Python\nRequired: Python, SQL; Docker optional; no React required',
  )
  expect(r.terms.map((t) => t.priority)).toEqual([
    'required',
    'required',
    'preferred',
    'review',
  ])
  expect(r.terms[0]?.resume?.section).toBe('Projects')
  expect(r.terms[0]?.job.line).toBe(2)
})
it('separates boundary cases in punctuated and international text', () => {
  const row =
    'c++, c#, .nEt / JavaScript NoSQL Postgres kubernetes NodeJS POWER   BI machine learning'
  const r = report(
    'Skills\n' + row,
    'C++ C# .NET Java SQL JavaScript NoSQL PostgreSQL k8s Node.js Power BI ML',
  )
  expect(
    r.terms.filter((t) => t.level === 'Not found').map((t) => t.name),
  ).toEqual(['Java', 'SQL'])
  expect(r.terms.filter((t) => t.level === 'Listed')).toHaveLength(10)
  expect(mentions('Skills', 1, 'éSQL SQLx C+++ C## Python数据').size).toBe(0)
})
it('rejects dates, identifiers and unsupported outcomes', () => {
  for (const e of [
    '2023–2024',
    'Built 12 dashboards in 2024',
    'Built Python services with version 3.12',
    'Maintained dashboards for 555-123-4567',
    'Built Python dashboards for 300 users',
    'Built a model with target accuracy of 98%',
    'Built a report without SQL',
  ]) {
    expect(report('Projects\n' + e, 'SQL').categories[4]?.earned).toBeLessThan(
      10,
    )
  }
  expect(
    report('Projects\nReduced processing time by 24%', 'SQL').categories[4]
      ?.earned,
  ).toBe(10)
})
it('bounds scores for large inputs and isolates the sample', () => {
  for (const body of [
    'Skills\nSQL',
    'Projects\nBuilt SQL reports',
    'Summary\nNo SQL',
    text,
  ]) {
    for (const job of [
      'SQL',
      'SQL preferred',
      'Required: SQL, Docker; Python is optional',
      'SQL '.repeat(3700),
    ]) {
      const r = report(body, job)
      expect(r.score).toBeGreaterThanOrEqual(0)
      expect(r.score).toBeLessThanOrEqual(100)
      expect(JSON.stringify(r)).not.toMatch(/proposed|Mira Shah|Northstar/)
    }
  }
})

it('ties credit to the same statement and prefers a stronger later occurrence', () => {
  const weak = 'Projects\nUsed Python daily. Built a website.'
  expect(report(weak, 'Python').categories[2]?.earned).toBe(10)
  const stronger = report(weak + ' Built Python services.', 'Python')
  expect(stronger.categories[2]?.earned).toBe(20)
  expect(stronger.terms[0]?.resume?.start).toBe(
    (weak + ' Built ').split('\n')[1]!.length,
  )
  expect(
    report(
      'Projects\nBuilt a Python service but did not improve latency by 20%.',
      'Python',
    ).categories[4]?.earned,
  ).toBeLessThan(10)
})
it('recognizes inline changes of priority and reviews ambiguous language', () => {
  expect(
    report(
      text,
      'Preferred: Go to market; Excel at writing; SQL (preferred), required Python',
    ).terms.map((t) => t.priority),
  ).toEqual(['review', 'review', 'preferred', 'required'])
  expect(
    report(text, 'Preferred: SQL, required Python').terms.map(
      (t) => t.priority,
    ),
  ).toEqual(['preferred', 'required'])
})
it('withholds matches on contact-only input and entry truncation', () => {
  expect(report('alex@example.test', 'Python').score).toBeNull()
  expect(report('Skills\n' + 'Python\n'.repeat(204), 'Python').score).toBeNull()
})
it('does not reward repeated skill lists as concise descriptive entries', () => {
  const body =
    'Projects\nBuilt a dashboard using SQL ' + 'for this class '.repeat(16)
  expect(
    report(body + '\nSkills\n' + 'SQL '.repeat(10), 'SQL').categories[5]
      ?.earned,
  ).toBe(0)
})

it('resists a repeated label after an action verb', () => {
  expect(report('Projects\nUsed SQL SQL SQL SQL', 'SQL').terms[0]?.level).toBe(
    'Listed',
  )
})

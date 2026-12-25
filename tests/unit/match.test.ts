import { it, expect } from 'vitest'
import { compareDescription } from '@/features/resume-analysis/match'
import { detectSections } from '@/features/resume-parser/sections'
const check = (line: string, jd: string) =>
  compareDescription({ sections: [{ title: 'Projects', entries: [line] }] }, jd)
it('matches punctuation and never counts substrings', () => {
  expect(
    check('C++ C# .NET JavaScript NoSQL', 'C++ C# .NET Java SQL').map(
      (x) => x.status,
    ),
  ).toEqual(['Mentioned', 'Mentioned', 'Mentioned', 'Not found', 'Not found'])
})
it('deduplicates aliases and returns evidence', () => {
  const items = check('Used PostgreSQL', 'Postgres PostgreSQL')
  expect(items).toHaveLength(1)
  expect(items[0]?.resume).toMatchObject({
    section: 'Projects',
    line: 1,
    hit: 'PostgreSQL',
  })
})
it('separates ambiguous claims', () => {
  expect(check('No Python experience', 'Python')[0]?.status).toBe('Review')
  expect(check('Docker', 'Docker optional')[0]?.status).toBe('Review')
  expect(check('SQL', '')).toEqual([])
  expect(check('SQL', 'unrelated words')).toEqual([])
})
it('keeps uppercase skills and limits sections', () => {
  const res = detectSections({
    text:
      'Skills\nSQL\nPYTHON\nconstructor\n' + 'Projects\nExample\n'.repeat(60),
    warnings: [],
  })
  if (!res.ok) throw Error('Expected parsed resume')
  expect(res.value.document.sections[0]?.entries).toEqual([
    'SQL',
    'PYTHON',
    'constructor',
  ])
  expect(res.value.document.sections).toHaveLength(40)
  expect(res.value.warnings).toHaveLength(1)
})

it('retains standalone uppercase keywords and avoids matching email addresses', () => {
  const res = detectSections({
    text: 'CONTACT\nSQL\nProjects\nPYTHON\nDOCKER\nBuilt a report',
    warnings: [],
  })
  if (!res.ok) throw Error('Expected sections')
  expect(
    compareDescription(res.value.document, 'SQL Python Docker').map(
      (t) => t.status,
    ),
  ).toEqual(['Not found', 'Mentioned', 'Mentioned'])
  expect(
    check('https://example.test/python person@sql.com', 'Python SQL').map(
      (t) => t.status,
    ),
  ).toEqual(['Not found', 'Not found'])
})
it('handles technical punctuation, optional lists and context', () => {
  expect(
    check('Machine Learning, Python and SQL', 'Python SQL').map(
      (t) => t.status,
    ),
  ).toEqual(['Mentioned', 'Mentioned'])
  expect(check('Not only Python but SQL', 'Python')[0]?.status).toBe(
    'Mentioned',
  )
  expect(check('No Node.js or Python', 'Python')[0]?.status).toBe('Review')
  expect(check('Go to market', 'Golang')[0]?.status).toBe('Review')
  expect(
    check('SQL, Python', 'Preferred: SQL and Python').map((t) => t.status),
  ).toEqual(['Review', 'Review'])
})

it('excludes contact headings and preserves uppercase technology lines', () => {
  const parsed = detectSections({
    text: 'Contact Information\nPython\nWORK HISTORY\nDOCKER\nMaintained pipelines',
    warnings: [],
  })
  if (!parsed.ok) throw Error('Expected sections')
  const terms = compareDescription(parsed.value.document, 'Python Docker')
  expect(terms.map((t) => t.status)).toEqual(['Not found', 'Mentioned'])
  expect(terms[1]?.resume?.section).toBe('Experience')
})

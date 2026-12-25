import { expect, it } from 'vitest'
import {
  workspaceSchema,
  emptyFields,
  levels,
} from '@/features/optimization/workspaceSchema'

const role = workspaceSchema.omit({ resume: true })
const valid = {
  ...emptyFields,
  company: '東京 株式会社',
  jobTitle: 'Data Analyst',
}
it('requires a verified selection, even if company and role exist', () => {
  expect(workspaceSchema.safeParse(valid).success).toBe(false)
  expect(
    workspaceSchema.safeParse({ ...valid, resume: { name: 'file.pdf' } })
      .success,
  ).toBe(false)
})
it.each(['', '   ', '\n\t', '\u200B'])(
  'requires visible characters for company and title (%s)',
  (value) => {
    for (const name of ['company', 'jobTitle']) {
      expect(role.safeParse({ ...valid, [name]: value }).success).toBe(false)
    }
  },
)
it.each([
  'ألف وشركاه',
  '株式会社未来',
  'कंपनी समाधान',
  'Öztürk & Söhne S.A.',
  'L’Oréal — São Paulo',
])('trims international text for %s', (company) => {
  expect(
    role.parse({
      ...valid,
      company: '  ' + company + '  ',
      jobTitle: '  数据分析师 ',
    }),
  ).toMatchObject({ company, jobTitle: '数据分析师' })
})
it.each([
  ['company', 100],
  ['jobTitle', 150],
  ['location', 120],
  ['description', 15000],
] as const)('enforces the %s boundary', (name, limit) => {
  expect(role.safeParse({ ...valid, [name]: 'a'.repeat(limit) }).success).toBe(
    true,
  )
  expect(
    role.safeParse({ ...valid, [name]: 'a'.repeat(limit + 1) }).success,
  ).toBe(false)
})
it('only accepts the optional documented experience choices', () => {
  for (const experience of ['', ...levels])
    expect(role.safeParse({ ...valid, experience }).success).toBe(true)
  expect(role.safeParse({ ...valid, experience: 'unlisted' }).success).toBe(
    false,
  )
})

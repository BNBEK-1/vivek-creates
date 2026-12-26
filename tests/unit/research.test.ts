import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { createApp } from '../../worker/index'
import { rank } from '../../worker/rank'
import { plain, excerpts } from '../../worker/description'
import { greenhouse } from '../../worker/greenhouse'
import {
  directory,
  resolve,
} from '../../src/features/company-research/directory'
import {
  validLinks,
  requestSchema,
} from '../../src/features/company-research/contract'
import { experience } from '../../src/features/company-research/client'

const origin = 'http://127.0.0.1:5173'
const env = { LOCAL: '1' }
const input = { company: 'Grafana', role: 'Software Engineer' }
const address = 'http://127.0.0.1:8787/api/research'
const fake = vi.fn<typeof fetch>()
const row = (id: number, title = 'Software Engineer') => ({
  title,
  id,
  location: { name: 'Test City' },
  absolute_url: 'https://job-boards.greenhouse.io/grafanalabs/jobs/' + id,
})
const content =
  '&lt;h2&gt;Required skills&lt;/h2&gt;&lt;p&gt;Python &amp;amp; SQL&lt;/p&gt;'
const json = (v: unknown) => Response.json(v)
function post(
  body: unknown = input,
  headers: Record<string, string> = {},
  endpoint = createApp(),
  signal?: AbortSignal,
) {
  return endpoint.request(
    address,
    {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: signal ?? null,
    },
    env,
  )
}
let instant = Date.now()
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  instant += 61000
  vi.setSystemTime(instant)
  vi.stubGlobal('fetch', fake)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  fake.mockReset()
})

it('gates health, methods, origin, media and production bindings', async () => {
  const api = createApp()
  expect((await api.request('/api/health')).status).toBe(200)
  expect((await api.request(address)).status).toBe(405)
  expect((await post(input, { origin: origin + '.invalid' })).status).toBe(403)
  expect((await post(input, { 'content-type': 'text/plain' })).status).toBe(415)
  expect(
    (
      await api.request(
        address,
        {
          method: 'POST',
          headers: { origin, 'content-type': 'application/json' },
          body: '{}',
        },
        {},
      )
    ).status,
  ).toBe(503)
  expect(fake).not.toHaveBeenCalled()
})
it('checks Turnstile hostname and action and rejects replay before board access', async () => {
  const base = 'https://example.test'
  const api = createApp()
  const bindings = {
    APP_ORIGIN: base,
    TURNSTILE_SECRET: 'test',
    RATE_LIMIT: { limit: async () => ({ success: true }) },
  }
  const challenge = () =>
    api.request(
      base + '/api/research',
      {
        method: 'POST',
        headers: {
          origin: base,
          'content-type': 'application/json',
          'CF-Connecting-IP': '192.0.2.42',
          'X-Turnstile-Token': 'synthetic',
        },
        body: JSON.stringify(input),
      },
      bindings,
    )
  for (const response of [
    { success: false },
    { success: true, hostname: 'test.invalid', action: 'research' },
    { success: true, hostname: 'example.test', action: 'other' },
  ]) {
    fake.mockResolvedValueOnce(json(response))
    expect((await challenge()).status).toBe(403)
  }
  fake
    .mockResolvedValueOnce(
      json({ success: true, hostname: 'example.test', action: 'research' }),
    )
    .mockResolvedValueOnce(json({ jobs: [] }))
  expect((await challenge()).status).toBe(200)
  expect(fake.mock.calls[0]?.[0]).toBe(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
  )
})
it.each([
  {},
  { company: 'Figma' },
  { role: 'Data Analyst' },
  { ...input, resume: 'secret' },
  { ...input, description: 'secret' },
  { ...input, company: 'a'.repeat(101) },
  { ...input, role: 'a'.repeat(151) },
  { ...input, role: 'Jane Doe' },
  { ...input, company: 'https://example.test' },
  { ...input, role: 'person@example.test' },
  { ...input, role: '555-555-5555' },
  { ...input, location: 'Private' },
  { ...input, role: 'Data Analyst\nHistory' },
])('rejects non-business payload %#', async (body) => {
  expect(requestSchema.safeParse(body).success).toBe(false)
  const r = await post(body)
  expect(r.status).toBe(400)
  expect(await r.text()).not.toContain('secret')
  expect(fake).not.toHaveBeenCalled()
})
it('caps bytes, rejects unknown boards and reports alias conflicts', async () => {
  expect((await post({ company: 'a'.repeat(1400) })).status).toBe(413)
  expect((await post({ ...input, company: 'Unsupported' })).status).toBe(404)
  const original = directory[0]!
  expect(resolve(original.aliases[0]!)).toEqual(original)
  expect(
    resolve('Grafana', [...directory, { ...original, aliases: ['Grafana'] }]),
  ).toBe('ambiguous')
  expect(
    (
      await post(
        input,
        {},
        createApp({ ...greenhouse, resolve: () => 'ambiguous' }),
      )
    ).status,
  ).toBe(409)
  expect(fake).not.toHaveBeenCalled()
})
it('uses verified paths only, ranks, deduplicates and bounds output', async () => {
  fake.mockImplementation(async (url) => {
    const id = Number(String(url).split('/').pop())
    return id
      ? json({ ...row(id), content })
      : json({
          jobs: [
            row(1),
            row(1),
            row(22, 'Finance'),
            ...Array.from({ length: 8 }, (_, i) => row(i + 2)),
          ],
        })
  })
  const r = await post()
  expect(r.status).toBe(200)
  expect(r.headers.get('cache-control')).toBe('no-store')
  const result = await r.json()
  expect(result.jobs).toHaveLength(5)
  expect(result.jobs[0]).toMatchObject({
    title: 'Software Engineer',
    description: 'Required skills\nPython & SQL',
    location: 'Test City',
    source: 'https://boards-api.greenhouse.io/v1/boards/grafanalabs/jobs/1',
  })
  expect(new Set(result.jobs.map((job: { url: string }) => job.url)).size).toBe(
    5,
  )
  expect(fake).toHaveBeenCalledTimes(6)
  for (const [url, options] of fake.mock.calls) {
    expect(url).toMatch(
      /^https:\/\/boards-api\.greenhouse\.io\/v1\/boards\/grafanalabs\/jobs(?:\/\d+)?$/,
    )
    expect(options?.body).toBeUndefined()
    expect(options?.redirect).toBe('manual')
  }
})
it('distinguishes empty, no match, oversized copy, invalid provider and throttling', async () => {
  for (const [jobs, status] of [
    [[], 'empty'],
    [[row(2, 'Designer')], 'no_match'],
  ] as const) {
    fake.mockResolvedValueOnce(json({ jobs }))
    expect(await (await post()).json()).toMatchObject({ status, jobs: [] })
  }
  fake
    .mockResolvedValueOnce(json({ jobs: [row(1)] }))
    .mockResolvedValueOnce(json({ ...row(1), content: 'x'.repeat(15001) }))
  expect(await (await post()).json()).toMatchObject({
    status: 'incomplete',
    jobs: [],
  })
  for (const bad of [
    json({ jobs: [{}] }),
    new Response('oops'),
    Response.redirect('https://example.test'),
    json({ jobs: [], meta: { total: 1 } }),
  ]) {
    fake.mockResolvedValueOnce(bad)
    expect((await post()).status).toBe(502)
  }
  fake.mockResolvedValueOnce(new Response(null, { status: 429 }))
  expect((await post()).status).toBe(429)
  expect(
    validLinks(
      'figma',
      1,
      'https://boards.greenhouse.io.evil.test/figma/jobs/1',
    ),
  ).toBe(false)
})
it('aborts providers at the deadline and on cancellation', async () => {
  fake.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) =>
        init?.signal?.addEventListener('abort', () =>
          reject(Error('internal')),
        ),
      ),
  )
  expect((await post(input, {}, createApp(greenhouse, 25))).status).toBe(504)
  const ac = new AbortController()
  const pending = post(input, {}, createApp(), ac.signal)
  await new Promise((done) => setTimeout(done, 10))
  ac.abort()
  expect(await (await pending).json()).toEqual({ error: 'cancelled' })
})
it('limits local requests', async () => {
  const api = createApp()
  for (let i = 0; i < 20; i++)
    expect((await post({}, {}, api)).status).toBe(400)
  expect((await post({}, {}, api)).status).toBe(429)
})
it.each([
  ['AI Intern', 'Artificial Intelligence Intern'],
  ['ML Engineer Intern', 'AI Intern'],
  ['Machine Learning Intern', 'ML Engineer Intern'],
  ['Frontend Developer', 'Front End Engineer'],
  ['Backend Developer', 'Backend Engineer'],
  ['Software Engineer', 'SWE'],
  ['Data Analyst', 'DATA ANALYST'],
])('matches %s with %s', (a, b) => expect(rank(b, a)).toBeTruthy())
it.each([
  ['AI Intern', 'Senior ML Engineer'],
  ['Data Analyst', 'Database Administrator'],
  ['Software Engineer', 'Software Engineer Intern'],
  ['Entry Level Software Engineer', 'Principal Engineer'],
  ['Frontend Developer', 'Backend Engineer'],
  ['AI Intern', 'Finance Intern'],
])('excludes %s vs %s', (a, b) => expect(rank(b, a)).toBeNull())
it('strips active elements and preserves responsibility, technology and numeric context', () => {
  const body = plain(
    '<p>Responsibilities</p><script>alert(1)</script><li>Build Python apps</li><style>bad</style><p>Education: degree</p><p>Experience: 2+ years</p>',
  )
  expect(body).toBe(
    'Responsibilities\nBuild Python apps\nEducation: degree\nExperience: 2+ years',
  )
  expect(excerpts(body).map((x) => x.label)).toEqual(
    expect.arrayContaining([
      'Responsibilities',
      'Education',
      'Experience',
      'Terms in the posting',
    ]),
  )
  expect(experience('Senior Software Engineer')).toBe('Senior')
})

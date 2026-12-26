import { expect, test, type Page } from '@playwright/test'
import { pdfFixture } from '../fixtures/resumes'
const original = 'SQL and LocalOnly987'
const btn = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true })
const title = 'Software Engineer Intern'
const listing = {
  title,
  location: 'Remote',
  description:
    'Required: Python and Docker\nBuild reports. <svg onload=alert()>',
  url: 'https://job-boards.greenhouse.io/figma/jobs/123',
  source: 'https://boards-api.greenhouse.io/v1/boards/figma/jobs/123',
  sections: [{ label: 'Required skills', text: 'Python and Docker' }],
  why: 'Internship',
}
const response = {
  company: 'Figma',
  provider: 'Greenhouse',
  checked: '2026-12-01T00:00:00.000Z',
  status: 'available',
  jobs: [listing],
}
async function prepare(page: Page, company = 'Figma') {
  await page.goto('/')
  await page
    .locator('input[type=file]')
    .setInputFiles({ ...pdfFixture, name: 'Private983.pdf' })
  await page.getByRole('textbox', { name: /Company/ }).fill(company)
  await page.getByRole('textbox', { name: /Job title/ }).fill(title)
  await page.getByPlaceholder('Enter location').fill('PrivateCity')
  await page.getByRole('button', { name: /Add job description/i }).click()
  await page.getByLabel('Job description', { exact: true }).fill(original)
  await btn(page, 'Find matching jobs').click()
}
async function lookup(p: Page) {
  const go = btn(p, 'Search Greenhouse')
  await expect(go).toBeDisabled()
  await p.getByRole('checkbox', { name: /I agree/ }).check()
  await go.click()
}
async function results(p: Page) {
  await p.getByRole('button', { name: /Optimize My Resume/ }).click()
  await p.getByRole('button', { name: /Extract text locally/ }).click()
  await p
    .getByRole('button', { name: /View match results|View resume health/ })
    .click()
  await expect(p).toHaveURL(/\/results$/)
}
for (const width of [390, 834, 1440])
  test(
    'private research, review and local score ' + width,
    async ({ page, browserName }) => {
      await page.setViewportSize({ width, height: 900 })
      const sent: string[] = []
      const leaks: string[] = []
      page.on('request', (r) => {
        if (
          r.url().includes('Private983') ||
          r.url().includes('LocalOnly987') ||
          r.url().includes('PrivateCity') ||
          (r.method() !== 'GET' &&
            new URL(r.url()).pathname !== '/api/research')
        )
          leaks.push('unexpected payload')
      })
      page.on('console', (m) => {
        if (/Private983|LocalOnly987|PrivateCity/.test(m.text()))
          leaks.push('log')
      })
      await page.route('**/api/research', async (route) => {
        const r = route.request()
        sent.push(r.postData() ?? '')
        expect(r.method()).toBe('POST')
        expect(r.headers()['referer']).toBeUndefined()
        await route.fulfill({ json: response })
      })
      await prepare(page)
      expect(sent).toEqual([])
      await lookup(page)
      const article = page
        .getByRole('region', { name: 'Public job search' })
        .locator('article')
      await expect(article).toContainText(title)
      await expect(article.locator('svg')).toHaveCount(0)
      await expect(article.getByText(/Official listing/)).toHaveAttribute(
        'href',
        listing.url,
      )
      await page.getByLabel('Filter by location').fill('India')
      await expect(article).toHaveCount(0)
      await page.getByLabel('Filter by location').clear()
      await page
        .getByLabel('Filter by experience')
        .selectOption({ label: 'Internship' })
      await expect(article).toHaveCount(1)
      for (const dark of [false, true]) {
        if (dark) await page.getByRole('button', { name: /Dark mode/ }).click()
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width)
        if (process.env.CAPTURE && browserName === 'chromium') {
          await page.screenshot({
            fullPage: true,
            path:
              'designs/screenshots/phase-4/' +
              width +
              (dark ? '-dark' : '-light') +
              '.png',
          })
        }
      }
      await btn(page, 'Select this job').click()
      const draft = page.getByLabel('Researched job description')
      await expect(draft).toHaveValue(listing.description)
      await draft.fill('Required: Python and SQL\nPreferred: Kubernetes')
      await btn(page, 'Confirm researched description').click()
      await expect(
        page.getByLabel('Job description', { exact: true }),
      ).toHaveValue(original)
      await results(page)
      await expect(page.locator('.personal .score')).toHaveText('81.3 / 100')
      await expect(page.locator('.job-source')).toContainText('Edited locally')
      await expect(page.locator('.job-source a').first()).toHaveAttribute(
        'href',
        listing.url,
      )
      await page.getByRole('link', { name: /Resume details/ }).click()
      await btn(page, 'Change selected job').click()
      await btn(page, 'Use original description').click()
      await expect(
        page.getByLabel('Job description', { exact: true }),
      ).toHaveValue(original)
      await expect(
        page.getByRole('button', { name: /View match results/ }),
      ).toHaveCount(0)
      expect(leaks).toEqual([])
      expect(
        await page.evaluate(() => [
          sessionStorage.length,
          Object.values(localStorage).some((v) =>
            /Private983|LocalOnly987|PrivateCity|Software Engineer/.test(v),
          ),
          JSON.stringify(history.state).includes('LocalOnly987'),
        ]),
      ).toEqual([0, false, false])
      expect(sent).toEqual([JSON.stringify({ company: 'Figma', role: title })])
      await btn(page, 'Reset workspace').click()
      await expect(page.locator('.selected-post')).toHaveCount(0)
    },
  )
test('unsupported and declined consent preserve local review', async ({
  page,
}) => {
  let calls = 0
  await page.route('**/api/research', (r) => {
    calls++
    return r.abort()
  })
  await prepare(page, 'ExampleCo')
  await expect(page.getByText(/not supported/)).toBeVisible()
  await btn(page, 'Figma').click()
  await btn(page, 'Find matching jobs').click()
  await btn(page, 'Use resume health only').click()
  await results(page)
  await expect(page.locator('.score')).toContainText('/ 30')
  expect(calls).toBe(0)
})
test('cancel, offline, retry, no openings and manual fallback', async ({
  page,
}) => {
  let calls = 0
  await page.route('**/api/research', async (r) => {
    calls++
    if (calls === 1) {
      await new Promise((done) => setTimeout(done, 600))
      await r.fulfill({ json: response }).catch(() => undefined)
    } else if (calls === 2) await r.abort()
    else await r.fulfill({ json: { ...response, jobs: [], status: 'empty' } })
  })
  await prepare(page)
  await lookup(page)
  await expect.poll(() => calls).toBe(1)
  await btn(page, 'Cancel research').click()
  await btn(page, 'Search Greenhouse').click()
  await expect(btn(page, 'Retry')).toBeVisible()
  await btn(page, 'Retry').click()
  await expect(page.getByText(/No published openings/)).toBeVisible()
  await btn(page, 'Use original description').click()
  await expect(page.getByLabel('Job description', { exact: true })).toHaveValue(
    original,
  )
  await results(page)
  await expect(page.locator('.job-source')).toHaveCount(0)
  await expect(page.locator('main.flow')).toContainText('SQL')
})

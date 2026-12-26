import { expect, test, type Page } from '@playwright/test'
import { docx, coreParts, pdfFixture } from '../fixtures/resumes'
import { formats } from '../../src/features/resume-parser/fileSelection'
const marker = 'SyntheticMarker345'
const role = 'Data Analyst'
const action = (page: Page, name: RegExp) => page.getByRole('button', { name })
async function upload(page: Page, kind: 'pdf' | 'docx', jd: string) {
  const p = page.locator('input[type=file]')
  if (kind === 'pdf')
    await p.setInputFiles({ ...pdfFixture, name: marker + '.pdf' })
  else {
    const lines = [
      'alex@example.test',
      marker,
      'Education',
      'BSc Statistics 2025',
      'Skills',
      'Python and SQL',
      'Projects',
      'Built Python and SQL dashboards and reduced response time by 25%.',
    ]
    const xml =
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      lines.map((s) => '<w:p><w:r><w:t>' + s + '</w:t></w:r></w:p>').join('') +
      '</w:body></w:document>'
    await p.setInputFiles({
      name: marker + '.docx',
      mimeType: formats.docx,
      buffer: await docx({ ...coreParts, 'word/document.xml': xml }),
    })
  }
  await page.getByRole('textbox', { name: /Company/ }).fill('Orbit Labs')
  await page.getByRole('textbox', { name: /Job title/ }).fill(role)
  if (jd) {
    await action(page, /Add job description/i).click()
    await page.getByLabel('Job description', { exact: true }).fill(jd)
  }
  await action(page, /Optimize My Resume/).click()
  await action(page, /Extract text locally/).click()
  await expect(page.getByText(/Extracted \d+ sections? locally/)).toBeVisible({
    timeout: 12000,
  })
}
async function open(page: Page) {
  await action(page, /View match results|View resume health/).click()
  await expect(page).toHaveURL(/\/results$/)
  await expect(page.locator('main.flow')).toBeFocused()
}
test('personal evidence, invalidation and strict local privacy', async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  const problems: string[] = []
  context.on('request', (req) => {
    const url = new URL(req.url())
    if (
      url.origin !== baseURL ||
      url.search ||
      url.hash ||
      req.method() !== 'GET' ||
      req.postData() ||
      JSON.stringify(req.headers()).includes(marker) ||
      decodeURIComponent(url.href).includes(marker)
    )
      problems.push('request')
  })
  page.on('console', (msg) => {
    if (msg.text().includes(marker)) problems.push('log')
  })
  page.on('pageerror', () => problems.push('page error'))
  page.on('websocket', () => problems.push('socket'))
  await upload(
    page,
    'docx',
    'Required: Python and SQL\nPreferred: Docker\n' +
      marker +
      ' <svg onload=alert()>',
  )
  await open(page)
  await expect(page.locator('.personal .score')).toHaveText('92.3 / 100')
  await expect(page.locator('.personal .metrics summary')).toHaveCount(6)
  await expect(
    page.getByText(/Sample Mode|Illustrative example|proposed score/),
  ).toHaveCount(0)
  if (process.env.CAPTURE && page.viewportSize()?.width)
    await page.screenshot({
      fullPage: true,
      path: 'designs/screenshots/phase-3/docx.png',
    })
  await page.locator('.metrics summary').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.metrics details[open]')).toContainText(
    'Built Python',
  )
  await page
    .locator('.personal summary')
    .filter({ hasText: /Python · required/ })
    .click()
  await expect(page.locator('details[open] mark')).toHaveText([
    'Python',
    'Python',
  ])
  await expect(page.locator('main.flow')).toContainText('Docker')
  await expect(page.locator('main.flow svg')).toHaveCount(0)
  expect(
    await page.evaluate(async () => [
      location.pathname,
      location.search,
      location.hash,
      JSON.stringify(history.state).includes('SyntheticMarker345'),
      localStorage.length,
      sessionStorage.length,
      document.cookie,
      (await indexedDB.databases()).length,
      (await caches.keys()).length,
    ]),
  ).toEqual(['/results', '', '', false, 0, 0, '', 0, 0])
  await page.getByRole('link', { name: /Resume details/ }).click()
  await expect(action(page, /View match results/)).toBeVisible()
  await page.getByLabel('Job description', { exact: true }).fill('Docker')
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.score')).toHaveCount(0)
  expect(problems).toEqual([])
})
test('a personal PDF with no JD has a health review only, followed by a clean reset', async ({
  page,
}) => {
  await page.goto('/')
  await upload(page, 'pdf', '')
  await open(page)
  await expect(
    page.getByRole('heading', { name: /resume health review/i }),
  ).toBeVisible()
  await expect(page.locator('.score')).toContainText('/ 30')
  await expect(page.locator('.score')).not.toContainText('/ 100')
  await expect(
    page.getByRole('link', { name: /Review Optimized/ }),
  ).toHaveCount(0)
  await action(page, /Start over/).click()
  await expect(page.getByLabel('Company')).toHaveValue('')
  await expect(page.getByText(/Extracted \d+ sections?/)).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('.personal')).toHaveCount(0)
})
for (const width of [320, 390, 834, 1440]) {
  test('personal PDF dashboard at ' + width, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await upload(page, 'pdf', 'Required: SQL and Python\nPreferred: Kubernetes')
    await open(page)
    await expect(page.locator('.score')).toContainText('/ 100')
    await expect(page.locator('main.flow')).toContainText('Kubernetes')
    await expect(page.locator('main.flow')).not.toContainText('Sample Mode')
    await page.evaluate(() => document.fonts.ready)
    for (const dark of [false, true]) {
      if (dark) await action(page, /Dark mode/).click()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width)
      if (process.env.CAPTURE && browserName === 'chromium' && width !== 320)
        await page.screenshot({
          fullPage: true,
          path:
            'designs/screenshots/phase-3/' +
            width +
            (dark ? '-dark' : '-light') +
            '.png',
        })
    }
    await page.reload()
    await expect(page.getByRole('alert')).toContainText(
      /active sample|expired|session/i,
    )
    await expect(page.locator('.personal')).toHaveCount(0)
  })
}

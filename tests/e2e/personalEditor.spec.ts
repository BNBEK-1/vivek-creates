import { expect, test, type Page } from '@playwright/test'
import { coreParts, docx } from '../fixtures/resumes'
import { formats } from '../../src/features/resume-parser/fileSelection'

const picker = (page: Page) => page.locator('input[type=file]')
const company = (page: Page) => page.getByRole('textbox', { name: /Company/ })
const title = (page: Page) => page.getByRole('textbox', { name: /Job title/ })
const submit = (page: Page) =>
  page.getByRole('button', { name: /Optimize My Resume/ })

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
})

test('personal editor supports suggestions, undo/redo, compare, preview, and WebLLM consent check', async ({
  page,
}) => {
  const outbound: string[] = []
  page.on('request', (req) => {
    const url = new URL(req.url())
    if (
      url.protocol !== 'blob:' &&
      (url.origin !== new URL(page.url()).origin ||
        req.method() !== 'GET' ||
        req.postData() ||
        url.search ||
        url.href.includes('DraftOnly991'))
    )
      outbound.push('unexpected request')
  })
  page.on('console', (m) => {
    if (m.text().includes('DraftOnly991')) outbound.push('log')
  })
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:r><w:t>Experience</w:t></w:r></w:p>
    <w:p><w:r><w:t>Responsible for weekly SQL reports.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Skills</w:t></w:r></w:p>
    <w:p><w:r><w:t>SQL, Excel</w:t></w:r></w:p>
  </w:body></w:document>`

  const buffer = await docx({ ...coreParts, 'word/document.xml': xml })
  await picker(page).setInputFiles({
    name: 'editor-test.docx',
    mimeType: formats.docx,
    buffer,
  })
  await company(page).fill('Acme Labs')
  await title(page).fill('Data Analyst')
  await submit(page).click()

  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await page.getByRole('button', { name: /View resume health/ }).click()
  await page.getByRole('link', { name: 'Edit my resume' }).click()

  await expect(
    page.getByRole('heading', { name: 'Personal Resume Editor' }),
  ).toBeVisible()
  await expect(page.getByText(/Local estimate:/)).toBeVisible()

  // Accept deterministic action verb suggestion
  await page.getByRole('button', { name: 'Accept' }).first().click()
  const firstEntry = page.getByRole('textbox', { name: 'Experience entry 1' })
  await expect(firstEntry).toHaveValue('Handled weekly SQL reports.')

  // Undo & Redo
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(firstEntry).toHaveValue('Responsible for weekly SQL reports.')
  await page.getByRole('button', { name: 'Redo' }).click()
  await expect(firstEntry).toHaveValue('Handled weekly SQL reports.')

  // Live preview and Compare tabs
  await page.getByRole('tab', { name: 'Live preview' }).click()
  await expect(
    page
      .getByLabel('Live resume preview')
      .getByText('Handled weekly SQL reports.'),
  ).toBeVisible()

  await page.getByRole('tab', { name: 'Compare' }).click()
  await expect(
    page
      .getByLabel('Original vs optimized comparison')
      .getByText('Responsible for weekly SQL reports.'),
  ).toBeVisible()

  await page.getByRole('tab', { name: 'Edit', exact: true }).click()
  await firstEntry.fill('DraftOnly991 · Built weekly SQL reports.')
  await page.getByRole('button', { name: 'Close editor' }).click()
  await page.getByRole('button', { name: /View resume health/ }).click()
  await page.getByRole('link', { name: 'Edit my resume' }).click()
  await expect(firstEntry).toHaveValue(
    'DraftOnly991 · Built weekly SQL reports.',
  )
  await expect(page.getByText(/Health .*\/ 30/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(firstEntry).toHaveValue('Handled weekly SQL reports.')
  await page.getByRole('button', { name: 'Redo' }).click()
  for (const width of [390, 834, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width)
  }
  await page.getByRole('tab', { name: 'Edit', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Live preview' })).toBeFocused()
  await expect(page.getByLabel('Live resume preview')).toContainText(
    'DraftOnly991',
  )
  // Optional Local AI capability & disclosure panel (never downloads model)
  await page.getByRole('button', { name: 'Check local AI' }).click()
  await expect(page.getByText(/SmolLM2 360M/)).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Load local model' }),
  ).toBeDisabled()
  await expect(page.getByText(/Apache-2.0/).first()).toBeVisible()
  await expect(
    page.getByText(
      /Standard deterministic suggestions remain fully available/i,
    ),
  ).toBeVisible()
  await page.getByRole('button', { name: /View resume health/ }).click()
  await expect(page.locator('.personal .score')).toContainText('/ 30')
  await page.getByRole('link', { name: /Resume details/ }).click()
  await page.getByRole('button', { name: 'Open Personal Editor' }).click()
  await page.getByRole('tab', { name: 'Live preview' }).click()
  await expect(page.getByLabel('Live resume preview')).toContainText(
    'DraftOnly991',
  )
  await page.getByRole('button', { name: 'Clear extracted text' }).click()
  await expect(page.locator('.private-editor')).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('.personal')).toHaveCount(0)
  expect(outbound).toEqual([])
  expect(
    await page.evaluate(() =>
      [
        JSON.stringify(history.state),
        ...Object.values(localStorage),
        ...Object.values(sessionStorage),
        location.href,
      ].some((t) => t.includes('DraftOnly991')),
    ),
  ).toBe(false)
})

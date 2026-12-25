import { expect, test, type Page } from '@playwright/test'
import { coreParts, docx, pdfFixture } from '../fixtures/resumes'
import { formats } from '../../src/features/resume-parser/fileSelection'

const picker = (page: Page) => page.locator('input[type=file]')
const company = (page: Page) => page.getByRole('textbox', { name: /Company/ })
const title = (page: Page) => page.getByRole('textbox', { name: /Job title/ })
const submit = (page: Page) =>
  page.getByRole('button', { name: /Optimize My Resume/ })

function buildBlankPdf(): Buffer {
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\n',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }
  const xrefPos = pdf.length
  pdf += `xref\n0 ${offsets.length}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
})

test('extracts personal DOCX locally as literal text with zero outbound leaks', async ({
  page,
  context,
}) => {
  const marker = 'DocxPrivacyToken771'
  const violations: string[] = []
  const origin = new URL(page.url()).origin

  context.on('request', (req) => {
    const url = new URL(req.url())
    if (
      url.origin !== origin ||
      url.search ||
      url.hash ||
      JSON.stringify(req.headers()).includes(marker) ||
      req.method() !== 'GET' ||
      req.postData() ||
      decodeURIComponent(req.url()).includes(marker)
    ) {
      violations.push('request')
    }
  })
  page.on('console', (msg) => {
    if (msg.text().includes(marker)) violations.push('console')
  })

  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:r><w:t>${marker}</w:t></w:r></w:p>
    <w:p><w:r><w:t>Skills</w:t></w:r></w:p>
    <w:p><w:r><w:t>Python, SQL, &lt;em&gt;literal&lt;/em&gt;</w:t></w:r></w:p>
  </w:body></w:document>`

  const buffer = await docx({ ...coreParts, 'word/document.xml': xml })
  await picker(page).setInputFiles({
    name: 'personal.docx',
    mimeType: formats.docx,
    buffer,
  })
  await company(page).fill('Acme Labs')
  await page.getByRole('button', { name: /Add job description/i }).click()
  await page
    .getByLabel('Job description', { exact: true })
    .fill('Python, SQL, Docker and Python')
  await title(page).fill('Data Analyst')
  await submit(page).click()

  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await expect(page.getByText(/Extracted 2 sections locally/)).toBeVisible()
  await expect(page.getByText(marker)).toBeVisible()
  await expect(
    page.getByText('Python, SQL, <em>literal</em>', { exact: true }),
  ).toBeVisible()
  await expect(page.locator('em')).toHaveCount(0)

  const report = page.getByRole('region', {
    name: 'Job description comparison',
  })
  await expect(report).toContainText('2 mentioned · 1 not found')
  await report.getByText('Python · Mentioned').click()
  await expect(report.locator('details[open] mark').last()).toHaveText('Python')
  await expect(report).toContainText('Docker · Not found')
  expect(violations).toEqual([])
  expect(
    await page.evaluate(async () => [
      localStorage.length,
      sessionStorage.length,
      document.cookie,
      (await indexedDB.databases()).length,
      (await caches.keys()).length,
    ]),
  ).toEqual([0, 0, '', 0, 0])

  await page.getByRole('button', { name: 'Clear extracted text' }).click()
  await expect(page.getByText(marker)).toHaveCount(0)
  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await expect(page.getByText(marker)).toBeVisible()
  await title(page).fill('Revised title')
  await expect(report).toHaveCount(0)
  await expect(page.getByText(marker)).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Extract text locally' }),
  ).toHaveCount(0)
  expect(violations).toEqual([])
})

test('extracts personal PDF locally under strict CSP', async ({ page }) => {
  const bad: string[] = []
  const origin = new URL(page.url()).origin
  page.context().on('request', (req) => {
    const url = new URL(req.url())
    if (
      req.method() !== 'GET' ||
      req.postData() ||
      url.origin !== origin ||
      url.search ||
      url.hash ||
      /PdfMarker64|Mira[+% ]/i.test(decodeURIComponent(url.href))
    )
      bad.push('request')
  })
  page.on('console', (m) => {
    if (/PdfMarker64|Mira Shah/.test(m.text())) bad.push('console')
  })
  await picker(page).setInputFiles({ ...pdfFixture, name: 'PdfMarker64.pdf' })
  await company(page).fill('Northstar')
  await title(page).fill('Data Analyst')
  await submit(page).click()

  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await expect(page.getByText(/Extracted \d+ sections? locally/)).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByText('Mira Shah').first()).toBeVisible()
  expect(bad).toEqual([])
  expect(
    await page.evaluate(() => [
      localStorage.length,
      sessionStorage.length,
      document.cookie,
      location.search,
    ]),
  ).toEqual([0, 0, '', ''])
  await expect(page.getByText(/Add a job description to compare/)).toBeVisible()

  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await expect(
    page.getByRole('button', { name: 'Extract text locally' }),
  ).toHaveCount(0)
})

test('reports scanned PDF clearly without crashing', async ({ page }) => {
  await picker(page).setInputFiles({
    name: 'blank-scan.pdf',
    mimeType: formats.pdf,
    buffer: buildBlankPdf(),
  })
  await company(page).fill('Northstar')
  await title(page).fill('Analyst')
  await submit(page).click()

  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await expect(page.getByRole('alert')).toContainText(/scanned|image-only/i, {
    timeout: 10_000,
  })
})

async function startUpload(page: Page) {
  await picker(page).setInputFiles(pdfFixture)
  await company(page).fill('Northstar')
  await title(page).fill('Analyst')
  await submit(page).click()
  await page.getByRole('button', { name: 'Extract text locally' }).click()
}
test('cancel, retry, reset and sample remain isolated during worker loading', async ({
  page,
}) => {
  let first = true
  await page.route('**/assets/extraction.worker-*.js', async (route) => {
    if (!first) return route.continue()
    first = false
    await route.fulfill({
      contentType: 'application/javascript',
      body: 'self.onmessage=()=>{}',
    })
  })
  await startUpload(page)
  await expect(
    page.getByRole('button', { name: 'Cancel extraction' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('alert')).toContainText('cancelled')
  await page.getByRole('button', { name: 'Retry extraction' }).click()
  await expect(page.getByText(/Extracted .* locally/)).toBeVisible({
    timeout: 10000,
  })
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await page.getByRole('button', { name: 'Try a sample resume' }).click()
  await submit(page).click()
  await expect(page.getByRole('link', { name: /Explore sample/ })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Extract text locally' }),
  ).toHaveCount(0)
  await expect(page.getByText(/Extracted .* locally/)).toHaveCount(0)
})
test('a stalled parser expires cleanly, then reset clears a pending retry', async ({
  page,
}) => {
  await page.route('**/assets/extraction.worker-*.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'self.onmessage=()=>{}',
    }),
  )
  await startUpload(page)
  await expect(page.getByRole('alert')).toContainText('too long', {
    timeout: 15000,
  })
  await page.getByRole('button', { name: 'Retry extraction' }).click()
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await expect(
    page.getByRole('button', { name: 'Cancel extraction' }),
  ).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(company(page)).toHaveValue('')
})

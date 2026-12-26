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

test('exports real local DOCX and PDF files from Personal Editor with zero outbound leaks', async ({
  page,
  context,
}) => {
  const marker = 'ExportPrivateToken902'
  const violations: string[] = []
  const origin = new URL(page.url()).origin

  context.on('request', (req) => {
    const url = new URL(req.url())
    if (
      url.protocol === 'blob:' ||
      (url.origin === origin &&
        req.method() === 'GET' &&
        !req.postData() &&
        !decodeURIComponent(req.url()).includes(marker))
    ) {
      return
    }
    violations.push(req.url())
  })

  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:r><w:t>Experience</w:t></w:r></w:p>
    <w:p><w:r><w:t>Responsible for ${marker} reporting.</w:t></w:r></w:p>
    <w:p><w:r><w:t>Skills</w:t></w:r></w:p>
    <w:p><w:r><w:t>Python, SQL, C++</w:t></w:r></w:p>
  </w:body></w:document>`

  await picker(page).setInputFiles({
    name: 'export-flow.docx',
    mimeType: formats.docx,
    buffer: await docx({ ...coreParts, 'word/document.xml': xml }),
  })
  await company(page).fill('Acme Labs')
  await title(page).fill('Data Analyst')
  await submit(page).click()

  await page.getByRole('button', { name: 'Extract text locally' }).click()
  await page.getByRole('button', { name: 'Open Personal Editor' }).click()

  // Accept suggestion so only accepted changes go to export
  await page.getByRole('button', { name: 'Accept' }).first().click()

  await page.getByRole('tab', { name: 'Export' }).click()
  await expect(page.getByLabel('Export A4 preview')).toContainText(
    `Handled ${marker} reporting.`,
  )

  // Switch templates
  await page.getByRole('button', { name: 'Modern' }).click()
  await expect(page.getByLabel('Export A4 preview')).toContainText('Modern')

  // Unsafe filename gets sanitized
  await page
    .getByRole('textbox', { name: 'Export filename' })
    .fill('my:resume*')
  await expect(page.getByText('my-resume.pdf')).toBeVisible()

  // Trigger PDF download
  const pdfDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  const pdfDownload = await pdfDownloadPromise
  expect(pdfDownload.suggestedFilename()).toBe('my-resume.pdf')
  await expect(
    page.getByText(/Download requested for my-resume\.pdf/),
  ).toBeVisible()

  // Switch to DOCX and trigger DOCX download
  await page.getByLabel('Export format').selectOption('DOCX')
  await expect(page.getByText('my-resume.docx')).toBeVisible()
  const docxDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download DOCX' }).click()
  const docxDownload = await docxDownloadPromise
  expect(docxDownload.suggestedFilename()).toBe('my-resume.docx')
  await expect(
    page.getByText(/Download requested for my-resume\.docx/),
  ).toBeVisible()

  await page.getByRole('tab', { name: 'Edit', exact: true }).click()
  await page
    .getByRole('textbox', { name: 'Experience entry 1' })
    .fill('किरण मेंटर · Synthetic entry')
  await page.getByRole('tab', { name: 'Export' }).click()
  await page.getByLabel('Export format').selectOption('PDF')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: /Choose DOCX/ }),
  ).toBeVisible()
  await page.getByLabel('Export format').selectOption('DOCX')
  await expect(
    page.getByRole('button', { name: 'Download DOCX' }),
  ).toBeEnabled()
  expect(violations).toEqual([])
})

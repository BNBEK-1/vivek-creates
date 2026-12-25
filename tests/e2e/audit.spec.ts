import { expect, test } from '@playwright/test'
import { pdfFixture } from '../fixtures/resumes'

test('sample defaults can be cleared without losing the personal file', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try a sample resume' }).click()
  await expect(page.locator('.drop-title')).toHaveText('Mira-Shah.pdf')
  await page
    .locator('input[type=file]')
    .setInputFiles({ ...pdfFixture, name: 'Mira-Shah.pdf' })
  await page.getByRole('button', { name: 'Clear target fields' }).click()
  await expect(page.getByLabel('Company')).toHaveValue('')
  await expect(page.getByLabel('Job title')).toHaveValue('')
  await expect(page.locator('.drop-title')).toHaveText('Mira-Shah.pdf')
  await expect(page.locator('.optimize')).toBeDisabled()
  await expect(
    page.getByText('Sample Mode — Illustrative Results'),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await expect(
    page.getByRole('button', { name: 'Upload PDF or DOCX' }),
  ).toBeFocused()
})
test('cancel check is clickable while the reader is pending', async ({
  page,
}) => {
  await page.route('**/assets/validation.worker-*.js', () => {})
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles(pdfFixture)
  await page
    .getByRole('button', { name: 'Cancel check' })
    .click({ timeout: 4000 })
  await expect(page.locator('.dropzone')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.optimize')).toBeDisabled()
})
test('public navigation, skip link, footer and CSP stay functional', async ({
  page,
}) => {
  await page.addInitScript(() =>
    document.addEventListener(
      'securitypolicyviolation',
      () => (document.documentElement.dataset.violation = 'true'),
    ),
  )
  await page.goto('/privacy')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await skip.focus()
  await skip.press('Enter')
  await expect(page.locator('main.flow')).toBeFocused()
  await page.getByRole('button', { name: 'About' }).click()
  await page.getByRole('link', { name: 'About this project' }).click()
  await expect(page).toHaveURL(/about$/)
  await page.locator('.info').getByRole('link', { name: 'FAQ' }).click()
  await expect(page).toHaveURL(/faq$/)
  await page.getByRole('link', { name: '← Home' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('html')).not.toHaveAttribute(
    'data-violation',
    'true',
  )
})
test('unsupported browser and missing lazy chunk recover without showing results', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() =>
    Object.defineProperty(window, 'Worker', { value: undefined }),
  )
  await page.locator('input[type=file]').setInputFiles(pdfFixture)
  await expect(page.getByRole('alert')).toContainText('updated browser')
  await page.reload()
  await page.route('**/assets/Workflow-*.js', (route) => route.abort())
  await page.getByRole('button', { name: 'Try a sample resume' }).click()
  await expect(page.locator('.optimize')).toBeEnabled()
  await page.locator('.optimize').click()
  await expect(page.getByRole('alert')).toContainText('Reload')
  await page.getByRole('link', { name: 'Reload home' }).click()
  await expect(
    page.getByRole('button', { name: 'Try a sample resume' }),
  ).toBeVisible()
})

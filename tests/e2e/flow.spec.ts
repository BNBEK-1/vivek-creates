import { expect, test, type Page } from '@playwright/test'
import { pdfFixture } from '../fixtures/resumes'
const click = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click()
async function sample(page: Page, check?: (name: string) => Promise<void>) {
  await page.goto('/')
  await click(page, 'Try a sample resume')
  await expect(
    page.getByText('Sample Mode — Illustrative Results'),
  ).toBeVisible()
  await check?.('selected')
  await page.getByRole('button', { name: /Optimize My Resume/ }).click()
  await page.getByRole('link', { name: /Explore sample/ }).click()
  await expect(page.locator('main.flow')).toBeFocused()
}
test('direct entries and refresh lose the in-memory session', async ({
  page,
}) => {
  for (const path of ['analysis', 'results', 'editor', 'export']) {
    await page.goto('/' + path)
    await expect(page.getByRole('alert')).toContainText('active sample')
    await expect(page).toHaveURL(/\/$/)
  }
  await sample(page)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('active sample')
})
test('personal replacement removes demo access', async ({ page }) => {
  await sample(page)
  await page.goBack()
  await page.locator('input[type=file]').setInputFiles(pdfFixture)
  await expect(page.locator('.drop-title')).toContainText(pdfFixture.name)
  await page.locator('.optimize').click()
  await expect(page.getByText(/personal resumes/)).toBeVisible()
  await expect(page.getByText(/Explore sample/)).toHaveCount(0)
  await page.goForward()
  await expect(page.getByRole('alert')).toContainText('active sample')
})
for (const width of [
  320, 360, 375, 390, 430, 768, 834, 1024, 1280, 1440, 1920,
]) {
  test('workflow ' + width, async ({ page, baseURL }) => {
    test.setTimeout(65000)
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors: string[] = []
    page.on('pageerror', () => errors.push('error'))
    page.on('request', (r) => {
      if (
        new URL(r.url()).origin !== baseURL ||
        r.method() !== 'GET' ||
        r.url().includes('SampleEdit')
      )
        errors.push('unexpected request')
    })
    const check = async (name: string) => {
      if (['analysis', 'results', 'editor', 'export'].includes(name))
        await expect(page).toHaveURL(new RegExp('/' + name + '$'))
      if (['analysis', 'results', 'editor', 'export'].includes(name))
        await expect(
          page.locator(
            {
              analysis: '.analysis',
              results: '.results',
              editor: '.edits',
              export: '.settings',
            }[name] ?? 'main.flow',
          ),
        ).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBe(width)
      if (process.env.CAPTURE && [390, 1440].includes(width))
        await page.screenshot({
          fullPage: true,
          path: 'designs/screenshots/phase-1d/' + width + '-' + name + '.png',
        })
    }
    await page.goto('/')
    await check('home')
    await page
      .locator('input[type=file]')
      .setInputFiles({ ...pdfFixture, name: 'invalid.txt' })
    await expect(page.getByRole('alert')).toBeVisible()
    await check('invalid')
    await sample(page, check)
    await click(page, 'Start walkthrough')
    await click(page, 'Cancel')
    await expect(page.getByRole('alert')).toContainText('cancelled')
    await check('cancelled')
    await click(page, 'Retry')
    await page.getByRole('link', { name: /View sample results/ }).waitFor()
    await check('analysis')
    await page.getByRole('link', { name: /View sample results/ }).click()
    await check('results')
    await page.locator('.metrics summary').first().click()
    await page.goBack()
    await expect(page).toHaveURL(/analysis$/)
    await page.goForward()
    await page.getByRole('link', { name: /Review Optimized/ }).click()
    await check('editor')
    await click(page, 'Accept')
    await click(page, 'Reject')
    await expect(page.locator('.suggest')).toContainText([
      'Accepted',
      'Rejected',
    ])
    await page
      .locator('summary')
      .filter({ hasText: 'Personal information' })
      .click()
    const field = page.getByLabel('Personal information 1', { exact: true })
    await field.fill('SampleEdit <b>Mira</b>')
    await click(page, 'Undo')
    await expect(field).toHaveValue('Mira Shah')
    await click(page, 'Redo')
    await expect(page.locator('.candidate')).toHaveText(
      'SampleEdit <b>Mira</b>',
    )
    await click(page, 'Original')
    await expect(page.locator('.candidate')).toHaveText('Mira Shah')
    await click(page, 'Optimized')
    await click(page, 'Zoom in')
    await click(page, 'Zoom out')
    await expect(page.locator('.candidate b')).toHaveCount(0)
    await field.fill('SampleEdit '.repeat(1000))
    await expect(page.getByText('Exceeds one A4 page')).toBeVisible()
    await field.fill('Mira Shah · Sample')
    await click(page, 'Add entry')
    await click(page, 'Remove Personal information 3')
    await click(page, 'Move Personal information down')
    await click(page, 'Move Personal information up')
    if (width < 768) {
      await click(page, 'Show preview')
      await click(page, 'Show editor')
    }
    await page.getByRole('link', { name: /Continue to export/ }).click()
    await expect(page.locator('.candidate')).toHaveText('Mira Shah · Sample')
    await check('export')
    if (width === 1440) {
      await page.getByRole('link', { name: 'How it works' }).click()
      await expect(page.locator('#how-it-works')).toBeVisible()
      await page.goBack()
      await expect(page.locator('.settings')).toBeVisible()
    }

    await click(page, 'Modern')
    await expect(page.locator('.sheet.Modern')).toBeVisible()
    await click(page, 'Minimal')
    await click(page, 'DOCX')
    await page.getByLabel('Filename').fill('Mira-Shah-Northstar')
    await page.getByLabel('Margins').selectOption('25')
    await page.getByLabel('Font size').selectOption('14')
    await expect(
      page.getByRole('button', { name: 'Download DOCX' }),
    ).toBeDisabled()
    await click(page, 'Dark mode')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await check('dark')
    await page.getByRole('link', { name: /Return to editor/ }).click()
    await expect(page.locator('.candidate')).toHaveText('Mira Shah · Sample')
    page.once('dialog', (d) => d.dismiss())
    await click(page, 'Reset changes')
    await expect(page.locator('.candidate')).toHaveText('Mira Shah · Sample')
    page.once('dialog', (d) => d.accept())
    await click(page, 'Reset changes')
    await expect(page.locator('.candidate')).toHaveText('Mira Shah')
    expect(
      await page.evaluate(() =>
        JSON.stringify([
          localStorage,
          sessionStorage,
          location.href,
          window.history.state,
        ]),
      ),
    ).not.toContain('SampleEdit')
    page.once('dialog', (d) => d.accept())
    await click(page, 'Start over')
    await expect(page.getByLabel('Company')).toHaveValue('')
    await click(page, 'Dark mode')
    for (const path of ['privacy', 'about', 'faq', 'missing']) {
      await page.goto('/' + path)
      await expect(page.locator('.info h1')).toBeVisible()
      await check(path)
    }
    expect(errors).toEqual([])
  })
}

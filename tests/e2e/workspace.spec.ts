import { expect, test, type Page } from '@playwright/test'
import { pdfFixture, docxFixture } from '../fixtures/resumes'

const picker = (page: Page) => page.locator('input[type=file]')
const action = (page: Page) =>
  page.getByRole('button', { name: /Optimize My Resume/ })
const sample = (page: Page) =>
  page.getByRole('button', { name: 'Try a sample resume' })
const company = (page: Page) => page.getByRole('textbox', { name: /Company/ })
const title = (page: Page) => page.getByRole('textbox', { name: /Job title/ })

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/', { waitUntil: 'networkidle' })
})

test('keyboard picker, remove, same file and replacement retain role values', async ({
  page,
}) => {
  const upload = page.getByRole('button', { name: 'Upload PDF or DOCX' })
  await company(page).fill('Northstar')
  await title(page).fill('Data Analyst')
  await upload.focus()
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await (await chooser).setFiles(pdfFixture)
  const selected = page.locator('.drop-title')
  await expect(selected).toHaveText(pdfFixture.name)
  await expect(page.locator('.drop-hint')).toContainText(/PDF.*KB/)
  await expect(action(page)).toBeEnabled()
  await page.getByRole('button', { name: 'Remove resume' }).click()
  await expect(upload).toBeVisible()
  await expect(upload).toBeFocused()
  await expect(action(page)).toBeDisabled()
  await expect(company(page)).toHaveValue('Northstar')
  await picker(page).setInputFiles(pdfFixture)
  await expect(selected).toHaveText(pdfFixture.name)
  const replace = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Replace resume' }).click()
  await (await replace).setFiles(await docxFixture())
  await expect(selected).toHaveText('drop.docx')
  await expect(page.locator('.drop-hint')).toContainText(/DOCX.*(?:KB|B)/)
  await expect(title(page)).toHaveValue('Data Analyst')
  await expect(picker(page)).toHaveValue('')
  await page.getByRole('button', { name: 'Remove resume' }).click()
  await expect(action(page)).toBeDisabled()
})

test('picker rejects mismatched, renamed, oversized, empty and malformed files', async ({
  page,
}) => {
  const file = picker(page)
  for (const [input, reason] of [
    [{ ...pdfFixture, name: 'test.pdf.exe' }, 'PDF or DOCX'],
    [{ ...pdfFixture, mimeType: 'text/plain' }, 'type'],
    [{ ...pdfFixture, buffer: Buffer.from('ordinary text') }, 'PDF'],
    [{ ...pdfFixture, buffer: Buffer.alloc(5_000_001) }, '5 MB'],
    [{ ...pdfFixture, buffer: Buffer.alloc(0) }, 'empty'],
    [
      { name: 'plain.docx', buffer: Buffer.from('PK\\x03\\x04'), mimeType: '' },
      'DOCX',
    ],
  ] as const) {
    await file.setInputFiles(input)
    await expect(page.getByRole('alert')).toContainText(reason)
    await expect(action(page)).toBeDisabled()
    await expect(
      page.getByRole('button', { name: 'Upload PDF or DOCX' }),
    ).toHaveAttribute('aria-invalid', 'true')
  }
  await file.setInputFiles(pdfFixture)
  await expect(page.getByText(pdfFixture.name)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('submit focuses the first issue and international company names clear errors', async ({
  page,
}) => {
  await expect(action(page)).toBeDisabled()
  await page.getByLabel('Company').press('Enter')
  await expect(
    page.getByRole('button', { name: 'Upload PDF or DOCX' }),
  ).toBeFocused()
  await expect(page.getByRole('alert')).toHaveCount(3)
  await picker(page).setInputFiles(pdfFixture)
  await expect(page.getByText(pdfFixture.name)).toBeVisible()
  await title(page).press('Enter')
  await expect(company(page)).toBeFocused()
  await company(page).fill('    ')
  await title(page).fill('   ')
  await expect(action(page)).toBeDisabled()
  await company(page).fill('各国の会社 & Co.')
  await company(page).press('Enter')
  await expect(title(page)).toBeFocused()
  await title(page).fill('Data Analyst')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(action(page)).toBeEnabled()
  for (const [field, n] of [
    [company(page), 100],
    [title(page), 150],
    [page.getByLabel('Location'), 120],
  ] as const) {
    await field.fill('a'.repeat(n + 1))
    await expect(action(page)).toBeDisabled()
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await field.fill('a'.repeat(n))
    await expect(action(page)).toBeEnabled()
    await expect(field).toHaveAttribute('aria-invalid', 'false')
  }
})

test('sample is checked, description is plain text, reset releases everything', async ({
  page,
}) => {
  await sample(page).click()
  await expect(
    page.getByRole('heading', { name: 'Resume details' }),
  ).toBeFocused()
  await expect(page.locator('.drop-title')).toHaveText('Mira-Shah.pdf')
  await expect(page.locator('.drop-hint')).toContainText('Fictional sample')
  await expect(company(page)).toHaveValue('Northstar')
  await expect(title(page)).toHaveValue('Data Analyst')
  await expect(page.getByLabel('Experience level')).toHaveValue('Entry Level')
  await expect(page.getByLabel('Location')).toHaveValue('Pune, India')
  const jd = page.getByRole('textbox', { name: 'Job description' })
  await jd.fill('<em>test</em>')
  await expect(page.locator('em')).toHaveCount(0)
  await jd.fill('z'.repeat(15001))
  await expect(page.locator('#description-count')).toHaveText('15,001 / 15,000')
  await expect(page.getByRole('alert')).toHaveText(/15,000/)
  await expect(action(page)).toBeDisabled()
  await page.getByRole('button', { name: 'Hide job description' }).click()
  await title(page).press('Enter')
  await expect(jd).toBeFocused()
  await jd.fill('z'.repeat(15000))
  await expect(page.locator('#description-count')).toHaveText('15,000 / 15,000')
  await expect(action(page)).toBeEnabled()
  await action(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#validation-note')).toContainText(
    'Validation passed',
  )
  await expect(
    page.getByRole('status').filter({ hasText: 'Validation passed' }),
  ).toHaveCount(1)
  await expect(action(page)).toBeDisabled()
  await page.keyboard.press('Enter')
  await expect(page.locator('#validation-note')).toContainText(
    'No analysis has run',
  )
  await title(page).fill('Another role')
  await expect(page.locator('#validation-note')).not.toContainText(
    'Validation passed',
  )
  await expect(action(page)).toBeEnabled()
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await expect(page.locator('#job-description')).toHaveValue('')
  await expect(company(page)).toHaveValue('')
  await expect(title(page)).toHaveValue('')
  await expect(page.getByLabel('Location')).toHaveValue('')
  await expect(page.getByLabel('Experience level')).toHaveValue('')
  await expect(picker(page)).toHaveValue('')
  await expect(page.getByText('Mira-Shah.pdf')).toHaveCount(0)
  await expect(action(page)).toBeDisabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('rejected replacement releases the old file and preserves the target fields', async ({
  page,
}) => {
  await sample(page).click()
  await expect(action(page)).toBeEnabled()
  await company(page).fill('株式会社サンプル')
  await page.getByRole('button', { name: 'Hide job description' }).click()
  await picker(page).setInputFiles({
    ...pdfFixture,
    buffer: Buffer.from('renamed'),
  })
  await expect(page.getByRole('alert')).toContainText('PDF')
  await expect(action(page)).toBeDisabled()
  await expect(company(page)).toHaveValue('株式会社サンプル')
  await expect(page.getByRole('button', { name: 'Remove resume' })).toHaveCount(
    0,
  )
  await picker(page).setInputFiles(pdfFixture)
  await expect(action(page)).toBeEnabled()
  await expect(company(page)).toHaveValue('株式会社サンプル')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('pagehide clears the checked resume and any prepared input', async ({
  page,
}) => {
  await sample(page).click()
  await action(page).click()
  await expect(page.locator('#validation-note')).toContainText(
    'Validation passed',
  )
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent('pagehide', { persisted: true }),
    ),
  )
  await expect(company(page)).toHaveValue('')
  await expect(page.locator('#job-description')).toHaveValue('')
  await expect(action(page)).toBeDisabled()
  await expect(sample(page)).toBeVisible()
  await expect(page.locator('#validation-note')).not.toContainText(
    'Validation passed',
  )
})

test('a cancelled worker cannot restore stale selection after reset', async ({
  page,
}) => {
  await page.route('**/assets/validation.worker-*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await picker(page).setInputFiles(pdfFixture)
  await expect(page.locator('.dropzone')).toHaveAttribute('aria-busy', 'true')
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  await page.waitForTimeout(650)
  await expect(sample(page)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Replace resume' }),
  ).toHaveCount(0)
})

test('no outbound data during editing, submission or reset', async ({
  page,
  context,
}) => {
  const marker = 'SyntheticMarker429'
  const violations: string[] = []
  const sockets: string[] = []
  page.on('websocket', () => sockets.push('socket'))
  page.on('console', (msg) => {
    if (msg.text().includes(marker)) violations.push('console')
  })
  const origin = new URL(page.url()).origin
  context.on('request', (req) => {
    const url = new URL(req.url())
    if (
      url.origin !== origin ||
      req.method() !== 'GET' ||
      req.postData() ||
      url.search ||
      url.hash ||
      decodeURIComponent(req.url()).includes(marker) ||
      !/^\/assets\/[\w.-]+\.(js|woff2)$/.test(url.pathname) ||
      JSON.stringify(req.headers()).includes(marker)
    )
      violations.push('request')
  })
  // A synthetic comment marks the file body as well as the display name.
  const data = pdfFixture.buffer.toString('latin1')
  const buffer = Buffer.from(
    data.replace(/startxref\s/, '%' + marker + '\nstartxref\n'),
    'latin1',
  )
  expect(buffer.includes(marker)).toBe(true)
  await picker(page).setInputFiles({
    ...pdfFixture,
    name: marker + '.pdf',
    buffer,
  })
  await expect(page.locator('.drop-title')).toContainText(marker)
  await company(page).fill(marker)
  await title(page).fill(marker)
  await page.getByRole('button', { name: 'Add job description' }).click()
  await page.getByRole('textbox', { name: 'Job description' }).fill(marker)
  await action(page).click()
  await expect(page.locator('#validation-note')).toContainText(
    'Validation passed',
  )
  expect(
    await page.evaluate(async () => [
      location.search,
      location.hash,
      localStorage.length,
      sessionStorage.length,
      (await indexedDB.databases()).length,
      (await caches.keys()).length,
      document.cookie,
    ]),
  ).toEqual(['', '', 0, 0, 0, 0, ''])
  await page.getByRole('button', { name: 'Reset workspace' }).click()
  expect(violations).toEqual([])
  expect(sockets).toEqual([])
})

for (const width of [
  320, 360, 375, 390, 430, 768, 834, 1024, 1280, 1440, 1920,
]) {
  test(`selected workspace at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await sample(page).click()
    await expect(page.locator('.details-header')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const resume = page.locator('.workspace > section').first()
    const role = page.locator('.workspace > section').last()
    const rects = await Promise.all([resume.boundingBox(), role.boundingBox()])
    const [left, right] = rects
    if (!left || !right) throw new Error('Missing panel')
    if ([390, 834, 1440].includes(width)) {
      expect(Math.round(right.height)).toBe(670)
      expect(Math.round((await action(page).boundingBox())!.y - right.y)).toBe(
        582,
      )
    }
    if (width < 768) expect(left.y + left.height).toBeLessThanOrEqual(right.y)
    else expect(left.x + left.width).toBeLessThanOrEqual(right.x)
    if (width === 1440)
      expect(
        [left.x, left.y, left.width, left.height, right.x, right.width].map(
          Math.round,
        ),
      ).toEqual([144, 278, 496, 270, 664, 632])
    if (width === 834)
      expect(
        [left.x, left.y, left.width, left.height, right.x, right.width].map(
          Math.round,
        ),
      ).toEqual([40, 278, 354, 270, 418, 376])
    if (width === 390)
      expect(
        [
          left.x,
          left.y,
          left.width,
          left.height,
          right.x,
          right.y,
          right.width,
        ].map(Math.round),
      ).toEqual([20, 244, 350, 270, 20, 538, 350])
    await page.getByRole('button', { name: 'Dark mode' }).click()
    await picker(page).setInputFiles({
      ...pdfFixture,
      name: 'international-'.repeat(14) + 'long.pdf',
    })
    await expect(page.locator('.drop-title')).toContainText('international-')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
    await expect(action(page)).toBeEnabled()
  })
}
